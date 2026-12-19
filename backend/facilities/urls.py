from django.urls import path
from .views import (
    CountyListView,
    SubCountyListView,
    DepartmentTemplateListView,
    FacilityListView,
    FacilityDetailView,
    ResourceNeedCreateView,
    GovernanceQueueListView,
    ResourceNeedDecisionView,
)

urlpatterns = [
    path("counties/", CountyListView.as_view(), name="county-list"),
    path("sub-counties/", SubCountyListView.as_view(), name="subcounty-list"),
    path("departments/", DepartmentTemplateListView.as_view(), name="department-list"),
    path("", FacilityListView.as_view(), name="facility-list"),
    path("<uuid:pk>/", FacilityDetailView.as_view(), name="facility-detail"),
    path("needs/", ResourceNeedCreateView.as_view(), name="need-create"),
    path("governance/queue/", GovernanceQueueListView.as_view(), name="governance-queue"),
    path("needs/<uuid:pk>/decision/", ResourceNeedDecisionView.as_view(), name="need-decision"),
]