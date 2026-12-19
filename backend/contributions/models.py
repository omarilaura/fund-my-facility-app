import uuid
from django.conf import settings
from django.db import models


class Contribution(models.Model):
    class ContributionType(models.TextChoices):
        MPESA_CASH = "MPESA_CASH", "M-Pesa Financial Contribution"
        EQUIPMENT_PLEDGE = "EQUIPMENT_PLEDGE", "Medical Equipment Donation"
        SPONSORSHIP = "SPONSORSHIP", "Departmental Sponsorship"

    class DeliveryStatus(models.TextChoices):
        PENDING_PAYMENT = "PENDING_PAYMENT", "Awaiting Payment"
        PAID = "PAID", "Paid / Verified"
        PLEDGED = "PLEDGED", "Equipment Pledged"
        PROCURED = "PROCURED", "Procured / In Transit"
        DELIVERED = "DELIVERED", "Delivered to Ward"
        FAILED = "FAILED", "Failed / Cancelled"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    donor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="contributions",
    )
    donor_display_name = models.CharField(max_length=255, default="Anonymous Well-Wisher")
    is_anonymous = models.BooleanField(default=False)

    facility = models.ForeignKey("facilities.Facility", on_delete=models.PROTECT, related_name="contributions")
    facility_department = models.ForeignKey(
        "facilities.FacilityDepartment", on_delete=models.PROTECT, related_name="contributions"
    )
    resource_need = models.ForeignKey(
        "facilities.ResourceNeed",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="contributions",
    )

    contribution_type = models.CharField(max_length=25, choices=ContributionType.choices)
    amount_kes = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    equipment_description = models.CharField(max_length=255, blank=True)
    equipment_quantity = models.PositiveIntegerField(default=0)

    # Audit & Receipt Tracking (Screen 7)
    mpesa_receipt_number = models.CharField(max_length=50, unique=True, null=True, blank=True)
    phone_number = models.CharField(max_length=20, blank=True)
    status = models.CharField(max_length=25, choices=DeliveryStatus.choices, default=DeliveryStatus.PENDING_PAYMENT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.donor_display_name} -> {self.facility.name} (KES {self.amount_kes})"