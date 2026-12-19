from rest_framework import serializers
from .models import (
    County,
    SubCounty,
    Facility,
    DepartmentTemplate,
    FacilityDepartment,
    ResourceNeed,
)


class SubCountySerializer(serializers.ModelSerializer):
    class Meta:
        model = SubCounty
        fields = ["id", "name", "county"]


class CountySerializer(serializers.ModelSerializer):
    sub_counties = SubCountySerializer(many=True, read_only=True)

    class Meta:
        model = County
        fields = ["id", "code", "name", "sub_counties"]


class DepartmentTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = DepartmentTemplate
        fields = ["id", "name", "slug", "icon_name"]


class ResourceNeedSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(
        source="facility_department.department.name", read_only=True
    )
    facility_id = serializers.UUIDField(
        source="facility_department.facility.id", read_only=True
    )
    facility_name = serializers.CharField(
        source="facility_department.facility.name", read_only=True
    )
    county_name = serializers.CharField(
        source="facility_department.facility.county.name", read_only=True
    )
    funding_percentage = serializers.SerializerMethodField()

    class Meta:
        model = ResourceNeed
        fields = [
            "id",
            "facility_department",
            "department_name",
            "facility_id",
            "facility_name",
            "county_name",
            "title",
            "description",
            "category",
            "target_amount",
            "raised_amount",
            "funding_percentage",
            "quantity_needed",
            "quantity_pledged",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "raised_amount", "quantity_pledged", "status", "created_at"]

    def get_funding_percentage(self, obj):
        if obj.target_amount and obj.target_amount > 0:
            pct = (obj.raised_amount / obj.target_amount) * 100
            return min(round(float(pct), 1), 100.0)
        return 0.0


class FacilityDepartmentSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.name", read_only=True)
    department_slug = serializers.CharField(source="department.slug", read_only=True)
    icon_name = serializers.CharField(source="department.icon_name", read_only=True)
    target_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    raised_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    needs = serializers.SerializerMethodField()

    class Meta:
        model = FacilityDepartment
        fields = [
            "id",
            "department",
            "department_name",
            "department_slug",
            "icon_name",
            "is_active",
            "target_amount",
            "raised_amount",
            "needs",
        ]

    def get_needs(self, obj):
        approved_needs = obj.needs.filter(status=ResourceNeed.ApprovalStatus.APPROVED)
        return ResourceNeedSerializer(approved_needs, many=True).data


class FacilityListSerializer(serializers.ModelSerializer):
    county_name = serializers.CharField(source="county.name", read_only=True)
    sub_county_name = serializers.CharField(source="sub_county.name", read_only=True)
    facility_type_display = serializers.CharField(source="get_facility_type_display", read_only=True)

    class Meta:
        model = Facility
        fields = [
            "id",
            "name",
            "kmfl_code",
            "facility_type",
            "facility_type_display",
            "county",
            "county_name",
            "sub_county",
            "sub_county_name",
            "description",
            "image_url",
            "readiness_score",
            "is_verified",
        ]


class FacilityDetailSerializer(FacilityListSerializer):
    departments = FacilityDepartmentSerializer(many=True, read_only=True)

    class Meta(FacilityListSerializer.Meta):
        fields = FacilityListSerializer.Meta.fields + ["departments"]


class FacilityCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Facility
        fields = [
            "id",
            "name",
            "kmfl_code",
            "facility_type",
            "county",
            "sub_county",
            "description",
            "image_url",
            "readiness_score",
            "is_verified",
        ]
        read_only_fields = ["id", "is_verified"]

    def validate(self, attrs):
        county = attrs.get("county")
        sub_county = attrs.get("sub_county")
        if county and sub_county and sub_county.county_id != county.id:
            raise serializers.ValidationError(
                {"sub_county": "Selected sub-county does not belong to the chosen county."}
            )
        return attrs