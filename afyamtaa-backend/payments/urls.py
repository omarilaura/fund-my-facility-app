from django.urls import path
from .views import InitiateMpesaDonationView, MpesaCallbackView, PaymentStatusView

urlpatterns = [
    path("mpesa/stk-push/", InitiateMpesaDonationView.as_view(), name="mpesa-stk-push"),
    path("mpesa/callback/", MpesaCallbackView.as_view(), name="mpesa-callback"),
    path("status/<uuid:contribution_id>/", PaymentStatusView.as_view(), name="payment-status"),
]