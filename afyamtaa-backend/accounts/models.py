import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        INDIVIDUAL = "INDIVIDUAL", "Individual"
        COMMUNITY_GROUP = "COMMUNITY_GROUP", "Community Group (Chama / Church)"
        NGO = "NGO", "NGO & Foundation"
        CORPORATE = "CORPORATE", "Corporate Sponsor"
        FACILITY = "FACILITY", "Healthcare Facility"
        COUNTY_OFFICER = "COUNTY_OFFICER", "County Program Officer"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=255)
    phone_number = models.CharField(max_length=20, blank=True)  # Format: 2547....
    role = models.CharField(max_length=25, choices=Role.choices, default=Role.INDIVIDUAL)

    # Role-specific fields
    organization_name = models.CharField(max_length=255, blank=True)
    registration_number = models.CharField(max_length=100, blank=True)
    assigned_county = models.ForeignKey(
        "facilities.County",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="program_officers",
    )
    is_verified = models.BooleanField(default=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username", "full_name"]

    def __str__(self):
        return f"{self.full_name} ({self.get_role_display()})"