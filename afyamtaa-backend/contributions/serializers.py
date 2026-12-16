from rest_framework import serializers
from .models import Contribution


class TransparencyLedgerSerializer(serializers.ModelSerializer):
    donor_display_name = serializers.SerializerMethodField()
    department_name = serializers.CharField(
        source="facility_department.department.name", read_only=True
    )
    facility_name = serializers.CharField(source="facility.name", read_only=True)
    county_name = serializers.CharField(source="facility.county.name", read_only=True)

    class Meta:
        model = Contribution
        fields = [
            "id",
            "created_at",
            "donor_display_name",
            "facility",
            "facility_name",
            "county_name",
            "department_name",
            "contribution_type",
            "amount_kes",
            "equipment_description",
            "equipment_quantity",
            "mpesa_receipt_number",
            "status",
        ]

    def get_donor_display_name(self, obj):
        return "Anonymous Well-Wisher" if obj.is_anonymous else obj.donor_display_name


class EquipmentPledgeCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Contribution
        fields = [
            "id",
            "facility",
            "facility_department",
            "resource_need",
            "donor_display_name",
            "is_anonymous",
            "equipment_description",
            "equipment_quantity",
            "phone_number",
        ]

    def create(self, validated_data):
        request = self.context.get("request")
        user = request.user if request and request.user.is_authenticated else None
        if user and not validated_data.get("donor_display_name"):
            validated_data["donor_display_name"] = user.organization_name or user.full_name

        contribution = Contribution.objects.create(
            donor=user,
            contribution_type=Contribution.ContributionType.EQUIPMENT_PLEDGE,
            status=Contribution.DeliveryStatus.PLEDGED,
            **validated_data,
        )
        if contribution.resource_need:
            need = contribution.resource_need
            need.quantity_pledged += contribution.equipment_quantity
            need.save(update_fields=["quantity_pledged"])
        return contribution