import uuid
from django.db import models


class MpesaTransaction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    contribution = models.OneToOneField(
        "contributions.Contribution", on_delete=models.CASCADE, related_name="mpesa_tx"
    )
    merchant_request_id = models.CharField(max_length=100, unique=True)
    checkout_request_id = models.CharField(max_length=100, unique=True)
    phone_number = models.CharField(max_length=20)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    result_code = models.IntegerField(null=True, blank=True)
    result_desc = models.TextField(blank=True)
    mpesa_receipt_number = models.CharField(max_length=50, blank=True)
    raw_callback_payload = models.JSONField(default=dict, blank=True)
    is_processed = models.BooleanField(default=False)  # Prevents duplicate callback crediting
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.checkout_request_id} - {self.mpesa_receipt_number or 'Pending'}"