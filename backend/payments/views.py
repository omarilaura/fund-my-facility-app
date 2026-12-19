from decimal import Decimal
from django.db import transaction
from django.db.models import F, Sum
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from contributions.models import Contribution
from facilities.models import Facility, FacilityDepartment, ResourceNeed
from .daraja import initiate_stk_push, normalize_kenyan_phone
from .models import MpesaTransaction


def recalculate_facility_readiness(facility: Facility) -> None:
    """Recomputes and persists facility.readiness_score from all approved/fulfilled needs."""
    totals = ResourceNeed.objects.filter(
        facility_department__facility=facility,
        status__in=[
            ResourceNeed.ApprovalStatus.APPROVED,
            ResourceNeed.ApprovalStatus.FULFILLED,
        ],
    ).aggregate(
        total_target=Sum("target_amount"),
        total_raised=Sum("raised_amount"),
    )

    total_target = totals["total_target"] or Decimal("0.00")
    total_raised = totals["total_raised"] or Decimal("0.00")

    if total_target > 0:
        pct = (total_raised / total_target) * Decimal("100")
        facility.readiness_score = min(100, max(0, round(float(pct))))
        facility.save(update_fields=["readiness_score"])


class InitiateMpesaDonationView(APIView):
    """Creates a pending Contribution and triggers an M-Pesa STK Push."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        facility_id = request.data.get("facility_id")
        department_id = request.data.get("facility_department_id")
        need_id = request.data.get("resource_need_id")
        amount = request.data.get("amount_kes")
        phone = request.data.get("phone_number", "")
        donor_name = request.data.get("donor_display_name", "")
        is_anonymous = bool(request.data.get("is_anonymous", False))

        facility = get_object_or_404(Facility, pk=facility_id)
        facility_dept = get_object_or_404(
            FacilityDepartment, pk=department_id, facility=facility
        )
        resource_need = (
            get_object_or_404(
                ResourceNeed, pk=need_id, facility_department=facility_dept
            )
            if need_id
            else None
        )

        try:
            amount_decimal = Decimal(str(amount))
            if amount_decimal < 1:
                return Response(
                    {"detail": "Amount must be at least KES 1."}, status=400
                )
            formatted_phone = normalize_kenyan_phone(phone)
        except Exception as exc:
            return Response({"detail": str(exc)}, status=400)

        user = request.user if request.user.is_authenticated else None
        resolved_name = donor_name or (
            (user.organization_name or user.full_name)
            if user
            else "Community Donor"
        )

        contribution = Contribution.objects.create(
            donor=user,
            donor_display_name=resolved_name,
            is_anonymous=is_anonymous,
            facility=facility,
            facility_department=facility_dept,
            resource_need=resource_need,
            contribution_type=Contribution.ContributionType.MPESA_CASH,
            amount_kes=amount_decimal,
            phone_number=formatted_phone,
            status=Contribution.DeliveryStatus.PENDING_PAYMENT,
        )

        try:
            daraja_res = initiate_stk_push(
                phone_number=formatted_phone,
                amount=int(amount_decimal),
                account_reference=f"AFYA-{facility.kmfl_code[-6:]}",
                transaction_desc=f"{facility_dept.department.name}",
            )
        except Exception as exc:
            contribution.status = Contribution.DeliveryStatus.FAILED
            contribution.save(update_fields=["status"])
            return Response(
                {"detail": f"Failed to initiate M-Pesa STK Push: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        mpesa_tx = MpesaTransaction.objects.create(
            contribution=contribution,
            merchant_request_id=daraja_res.get("MerchantRequestID", ""),
            checkout_request_id=daraja_res.get("CheckoutRequestID", ""),
            phone_number=formatted_phone,
            amount=amount_decimal,
        )

        return Response(
            {
                "contribution_id": str(contribution.id),
                "checkout_request_id": mpesa_tx.checkout_request_id,
                "customer_message": daraja_res.get(
                    "CustomerMessage", "Success. Request accepted for processing"
                ),
            },
            status=status.HTTP_201_CREATED,
        )


class MpesaCallbackView(APIView):
    """Safaricom Daraja STK Push callback handler."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        stk_callback = request.data.get("Body", {}).get("stkCallback", {})
        checkout_request_id = stk_callback.get("CheckoutRequestID")
        result_code = stk_callback.get("ResultCode")
        result_desc = stk_callback.get("ResultDesc", "")

        if not checkout_request_id:
            return Response({"ResultCode": 0, "ResultDesc": "Accepted"})

        with transaction.atomic():
            mpesa_tx = (
                MpesaTransaction.objects.select_for_update()
                .filter(checkout_request_id=checkout_request_id)
                .first()
            )
            if not mpesa_tx or mpesa_tx.is_processed:
                return Response({"ResultCode": 0, "ResultDesc": "Already processed"})

            mpesa_tx.result_code = result_code
            mpesa_tx.result_desc = result_desc
            mpesa_tx.raw_callback_payload = request.data
            mpesa_tx.is_processed = True

            contribution = mpesa_tx.contribution

            if result_code == 0:
                metadata_items = stk_callback.get("CallbackMetadata", {}).get(
                    "Item", []
                )
                receipt_no = ""
                for item in metadata_items:
                    if item.get("Name") == "MpesaReceiptNumber":
                        receipt_no = str(item.get("Value", ""))

                mpesa_tx.mpesa_receipt_number = receipt_no
                contribution.mpesa_receipt_number = receipt_no or None
                contribution.status = Contribution.DeliveryStatus.PAID
                contribution.save(
                    update_fields=["mpesa_receipt_number", "status", "updated_at"]
                )

                facility = Facility.objects.select_for_update().get(
                    pk=contribution.facility_id
                )

                if contribution.resource_need_id:
                    need = ResourceNeed.objects.select_for_update().get(
                        pk=contribution.resource_need_id
                    )
                    need.raised_amount = F("raised_amount") + contribution.amount_kes
                    need.save(update_fields=["raised_amount"])
                    need.refresh_from_db(
                        fields=["raised_amount", "target_amount", "status"]
                    )
                    if (
                        need.target_amount > 0
                        and need.raised_amount >= need.target_amount
                    ):
                        need.status = ResourceNeed.ApprovalStatus.FULFILLED
                        need.save(update_fields=["status"])

                elif contribution.facility_department_id:
                    dept_needs = list(
                        ResourceNeed.objects.select_for_update().filter(
                            facility_department_id=contribution.facility_department_id,
                            status=ResourceNeed.ApprovalStatus.APPROVED,
                        )
                    )
                    remaining_targets = [
                        max(Decimal("0.00"), n.target_amount - n.raised_amount)
                        for n in dept_needs
                    ]
                    total_gap = sum(remaining_targets)

                    if total_gap > 0 and contribution.amount_kes > 0:
                        allocated = Decimal("0.00")
                        for idx, n in enumerate(dept_needs):
                            if idx == len(dept_needs) - 1:
                                share = contribution.amount_kes - allocated
                            else:
                                share = (
                                    contribution.amount_kes
                                    * remaining_targets[idx]
                                    / total_gap
                                ).quantize(Decimal("0.01"))
                                allocated += share

                            n.raised_amount = F("raised_amount") + share
                            n.save(update_fields=["raised_amount"])
                            n.refresh_from_db(
                                fields=["raised_amount", "target_amount", "status"]
                            )
                            if (
                                n.target_amount > 0
                                and n.raised_amount >= n.target_amount
                            ):
                                n.status = ResourceNeed.ApprovalStatus.FULFILLED
                                n.save(update_fields=["status"])

                recalculate_facility_readiness(facility)
            else:
                contribution.status = Contribution.DeliveryStatus.FAILED
                contribution.save(update_fields=["status", "updated_at"])

            mpesa_tx.save()

        return Response(
            {"ResultCode": 0, "ResultDesc": "Callback processed successfully"}
        )


class PaymentStatusView(APIView):
    """Frontend polls this endpoint to see if M-Pesa STK Push succeeded or failed."""
    permission_classes = [permissions.AllowAny]

    def get(self, request, contribution_id):
        contribution = get_object_or_404(Contribution, pk=contribution_id)
        result_desc = ""
        if hasattr(contribution, "mpesa_tx") and contribution.mpesa_tx:
            result_desc = contribution.mpesa_tx.result_desc

        return Response(
            {
                "contribution_id": str(contribution.id),
                "status": contribution.status,
                "mpesa_receipt_number": contribution.mpesa_receipt_number,
                "result_desc": result_desc,
                "amount_kes": str(contribution.amount_kes),
            }
        )