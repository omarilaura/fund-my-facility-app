import uuid
from decimal import Decimal
from django.conf import settings
from django.db import models
from django.db.models import Sum


class County(models.Model):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=10, unique=True)  

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "Counties"

    def __str__(self):
        return self.name


class SubCounty(models.Model):
    county = models.ForeignKey(County, on_delete=models.CASCADE, related_name="sub_counties")
    name = models.CharField(max_length=100)

    class Meta:
        ordering = ["name"]
        unique_together = ("county", "name")
        verbose_name_plural = "Sub-Counties"

    def __str__(self):
        return f"{self.name} ({self.county.name})"


class Facility(models.Model):
    class FacilityType(models.TextChoices):
        NATIONAL_REFERRAL = "NATIONAL_REFERRAL", "National Referral Hospital (Level 6)"
        COUNTY_REFERRAL = "COUNTY_REFERRAL", "County Referral Hospital (Level 5)"
        SUB_COUNTY_HOSPITAL = "SUB_COUNTY_HOSPITAL", "Sub-County Hospital (Level 4)"
        HEALTH_CENTER = "HEALTH_CENTER", "Health Centre (Level 3)"
        DISPENSARY = "DISPENSARY", "Dispensary (Level 2)"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    kmfl_code = models.CharField(max_length=50, unique=True, help_text="Kenya Master Health Facility List Code")
    facility_type = models.CharField(max_length=30, choices=FacilityType.choices)
    county = models.ForeignKey(County, on_delete=models.PROTECT, related_name="facilities")
    sub_county = models.ForeignKey(SubCounty, on_delete=models.PROTECT, related_name="facilities")
    description = models.TextField(blank=True)
    image_url = models.URLField(blank=True)
    admin_user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="managed_facility",
    )
    readiness_score = models.PositiveSmallIntegerField(default=50, help_text="Percentage 0-100")
    is_verified = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} — {self.county.name} County"


class DepartmentTemplate(models.Model):
    """Master list of the 14 clinical departments across fundmyfacility."""
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(unique=True)
    icon_name = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return self.name


class FacilityDepartment(models.Model):
    """Links a specific hospital to one of the 14 clinical departments."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    facility = models.ForeignKey(Facility, on_delete=models.CASCADE, related_name="departments")
    department = models.ForeignKey(DepartmentTemplate, on_delete=models.PROTECT)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ("facility", "department")

    @property
    def target_amount(self):
        return (
            self.needs.filter(status__in=["APPROVED", "FULFILLED"]).aggregate(
                total=Sum("target_amount")
            )["total"]
            or Decimal("0.00")
        )

    @property
    def raised_amount(self):
        needs_raised = (
            self.needs.filter(status__in=["APPROVED", "FULFILLED"]).aggregate(
                total=Sum("raised_amount")
            )["total"]
            or Decimal("0.00")
        )
        # Also include direct PAID M-Pesa contributions when no specific ResourceNeed was targeted
        unallocated_paid = (
            self.contributions.filter(
                status="PAID",
                resource_need__isnull=True,
            ).aggregate(total=Sum("amount_kes"))["total"]
            or Decimal("0.00")
        )
        return needs_raised + unallocated_paid

    def __str__(self):
        return f"{self.department.name} @ {self.facility.name}"


class ResourceNeed(models.Model):
    class SupportCategory(models.TextChoices):
        FINANCIAL = "FINANCIAL", "Financial / Ward Upgrade"
        EQUIPMENT = "EQUIPMENT", "Medical Equipment"
        SPONSORSHIP = "SPONSORSHIP", "Departmental Sponsorship"

    class ApprovalStatus(models.TextChoices):
        PENDING = "PENDING", "Pending County Officer Approval"
        APPROVED = "APPROVED", "Approved & Live"
        REJECTED = "REJECTED", "Rejected"
        FULFILLED = "FULFILLED", "Fully Funded / Fulfilled"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    facility_department = models.ForeignKey(
        FacilityDepartment, on_delete=models.CASCADE, related_name="needs"
    )
    title = models.CharField(max_length=255)  
    description = models.TextField()
    category = models.CharField(max_length=20, choices=SupportCategory.choices, default=SupportCategory.FINANCIAL)
    target_amount = models.DecimalField(max_digits=12, decimal_places=2)
    raised_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    quantity_needed = models.PositiveIntegerField(default=1)
    quantity_pledged = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=ApprovalStatus.choices, default=ApprovalStatus.PENDING)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="reviewed_needs"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} ({self.facility_department})"