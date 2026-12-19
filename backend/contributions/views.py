from django.db.models import Sum
from django.db.models.functions import TruncMonth
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Contribution
from .serializers import TransparencyLedgerSerializer, EquipmentPledgeCreateSerializer


class TransparencyLedgerListView(generics.ListAPIView):
    """Public ledger tracking verified payments, equipment pledges, and deliveries."""
    serializer_class = TransparencyLedgerSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = Contribution.objects.select_related(
            "facility", "facility__county", "facility_department__department"
        ).exclude(status=Contribution.DeliveryStatus.PENDING_PAYMENT)

        county_id = self.request.query_params.get("county")
        facility_id = self.request.query_params.get("facility")
        department_id = self.request.query_params.get("department")
        status_filter = self.request.query_params.get("status")

        if county_id:
            qs = qs.filter(facility__county_id=county_id)
        if facility_id:
            qs = qs.filter(facility_id=facility_id)
        if department_id:
            qs = qs.filter(facility_department__department_id=department_id)
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs


class TransparencySummaryView(APIView):
    """Aggregates for charts on Screen 7 (by department and by month)."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        valid_contributions = Contribution.objects.exclude(
            status__in=[
                Contribution.DeliveryStatus.PENDING_PAYMENT,
                Contribution.DeliveryStatus.FAILED,
            ]
        )

        by_department = list(
            valid_contributions.values("facility_department__department__name")
            .annotate(total_kes=Sum("amount_kes"))
            .order_by("-total_kes")
        )

        by_month = list(
            valid_contributions.annotate(month=TruncMonth("created_at"))
            .values("month")
            .annotate(total_kes=Sum("amount_kes"))
            .order_by("month")
        )

        return Response(
            {
                "total_kes_tracked": valid_contributions.aggregate(total=Sum("amount_kes"))["total"] or 0,
                "by_department": by_department,
                "by_month": by_month,
            }
        )


class EquipmentPledgeCreateView(generics.CreateAPIView):
    serializer_class = EquipmentPledgeCreateSerializer
    permission_classes = [permissions.AllowAny]


class MyImpactJourneyView(APIView):
    """Donor Impact Journey dashboard data (Screen 6)."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user_contributions = Contribution.objects.filter(donor=request.user).select_related(
            "facility", "facility_department__department"
        )
        paid_or_delivered = user_contributions.filter(
            status__in=[Contribution.DeliveryStatus.PAID, Contribution.DeliveryStatus.DELIVERED]
        )
        total_given = paid_or_delivered.aggregate(total=Sum("amount_kes"))["total"] or 0
        facilities_count = (
            user_contributions.exclude(status=Contribution.DeliveryStatus.PENDING_PAYMENT)
            .values("facility_id")
            .distinct()
            .count()
        )
        equipment_pledges_count = user_contributions.filter(
            contribution_type=Contribution.ContributionType.EQUIPMENT_PLEDGE
        ).count()

        return Response(
            {
                "summary": {
                    "total_given_kes": total_given,
                    "facilities_supported": facilities_count,
                    "equipment_pledges": equipment_pledges_count,
                },
                "contributions": TransparencyLedgerSerializer(user_contributions, many=True).data,
            }
        )


class ContributionDeliveryStatusView(APIView):
    """Allows County Officers / Admins to update equipment delivery status."""
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        if request.user.role not in ("COUNTY_OFFICER",) and not request.user.is_staff:
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        contribution = generics.get_object_or_404(Contribution, pk=pk)
        new_status = request.data.get("status")
        valid_statuses = {choice[0] for choice in Contribution.DeliveryStatus.choices}
        if new_status not in valid_statuses:
            return Response({"detail": "Invalid delivery status."}, status=400)

        contribution.status = new_status
        contribution.save(update_fields=["status", "updated_at"])
        return Response(TransparencyLedgerSerializer(contribution).data)