from django.urls import path
from .views import (
    TransparencyLedgerListView,
    TransparencySummaryView,
    EquipmentPledgeCreateView,
    MyImpactJourneyView,
    ContributionDeliveryStatusView,
)

urlpatterns = [
    path("ledger/", TransparencyLedgerListView.as_view(), name="ledger-list"),
    path("ledger/summary/", TransparencySummaryView.as_view(), name="ledger-summary"),
    path("pledges/", EquipmentPledgeCreateView.as_view(), name="equipment-pledge"),
    path("my-impact/", MyImpactJourneyView.as_view(), name="my-impact"),
    path("<uuid:pk>/status/", ContributionDeliveryStatusView.as_view(), name="contribution-status"),
]