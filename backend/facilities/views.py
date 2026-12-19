from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import (
    County,
    SubCounty,
    Facility,
    DepartmentTemplate,
    FacilityDepartment,
    ResourceNeed,
)
from .serializers import (
    CountySerializer,
    SubCountySerializer,
    FacilityListSerializer,
    FacilityDetailSerializer,
    FacilityCreateSerializer,
    DepartmentTemplateSerializer,
    ResourceNeedSerializer,
)


class IsSuperUser(permissions.BasePermission):
    """Allows write access only to authenticated Django superusers."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_superuser
        )


class CountyListView(generics.ListAPIView):
    queryset = County.objects.prefetch_related("sub_counties").all()
    serializer_class = CountySerializer
    permission_classes = [permissions.AllowAny]


class SubCountyListView(generics.ListAPIView):
    serializer_class = SubCountySerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = SubCounty.objects.select_related("county").all()
        county_id = self.request.query_params.get("county")
        if county_id:
            qs = qs.filter(county_id=county_id)
        return qs


class DepartmentTemplateListView(generics.ListAPIView):
    queryset = DepartmentTemplate.objects.all()
    serializer_class = DepartmentTemplateSerializer
    permission_classes = [permissions.AllowAny]


class FacilityListView(generics.ListCreateAPIView):
    """Lists verified facilities publicly; allows superusers to create new hospitals."""

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsSuperUser()]
        return [permissions.AllowAny()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return FacilityCreateSerializer
        return FacilityListSerializer

    def get_queryset(self):
        qs = Facility.objects.select_related("county", "sub_county").filter(is_verified=True)
        county_id = self.request.query_params.get("county")
        sub_county_id = self.request.query_params.get("sub_county")
        facility_type = self.request.query_params.get("facility_type")
        department_id = self.request.query_params.get("department")
        search = self.request.query_params.get("search")

        if county_id:
            qs = qs.filter(county_id=county_id)
        if sub_county_id:
            qs = qs.filter(sub_county_id=sub_county_id)
        if facility_type:
            qs = qs.filter(facility_type=facility_type)
        if department_id:
            qs = qs.filter(
                departments__department_id=department_id,
                departments__is_active=True,
            ).distinct()
        if search:
            qs = qs.filter(name__icontains=search)
        return qs.order_by("-created_at", "name")

    @transaction.atomic
    def perform_create(self, serializer):
        facility = serializer.save(is_verified=True)
        templates = DepartmentTemplate.objects.all()
        FacilityDepartment.objects.bulk_create(
            [
                FacilityDepartment(facility=facility, department=dept, is_active=True)
                for dept in templates
            ],
            ignore_conflicts=True,
        )


class FacilityDetailView(generics.RetrieveAPIView):
    queryset = Facility.objects.select_related("county", "sub_county").prefetch_related(
        "departments__department", "departments__needs"
    )
    serializer_class = FacilityDetailSerializer
    permission_classes = [permissions.AllowAny]


class ResourceNeedCreateView(generics.CreateAPIView):
    """Allows healthcare facilities / authorized staff to submit resource needs."""
    serializer_class = ResourceNeedSerializer
    permission_classes = [permissions.IsAuthenticated]


class GovernanceQueueListView(generics.ListAPIView):
    """County Program Officers & Admins review pending/approved facility needs."""
    serializer_class = ResourceNeedSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = ResourceNeed.objects.select_related(
            "facility_department__department",
            "facility_department__facility__county",
        ).order_by("-created_at")

        status_filter = self.request.query_params.get("status", "PENDING")
        if status_filter:
            qs = qs.filter(status=status_filter)

        if user.role == "COUNTY_OFFICER" and user.assigned_county:
            qs = qs.filter(facility_department__facility__county=user.assigned_county)
        return qs


class ResourceNeedDecisionView(APIView):
    """Approve or reject a submitted facility need."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        user = request.user
        if user.role not in ("COUNTY_OFFICER",) and not user.is_staff:
            return Response(
                {"detail": "Only County Program Officers or Administrators can review needs."},
                status=status.HTTP_403_FORBIDDEN,
            )

        need = get_object_or_404(ResourceNeed, pk=pk)
        decision = request.data.get("decision")  # "APPROVE" or "REJECT"
        if decision == "APPROVE":
            need.status = ResourceNeed.ApprovalStatus.APPROVED
        elif decision == "REJECT":
            need.status = ResourceNeed.ApprovalStatus.REJECTED
        else:
            return Response({"detail": "Invalid decision. Use APPROVE or REJECT."}, status=400)

        need.reviewed_by = user
        need.save(update_fields=["status", "reviewed_by"])
        return Response(ResourceNeedSerializer(need).data, status=status.HTTP_200_OK)