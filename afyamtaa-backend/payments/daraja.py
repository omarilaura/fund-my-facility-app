import base64
from datetime import datetime
import requests
from django.conf import settings


def normalize_kenyan_phone(phone: str) -> str:
    cleaned = "".join(ch for ch in phone.strip() if ch.isdigit())
    if cleaned.startswith("0") and len(cleaned) == 10:
        return "254" + cleaned[1:]
    if cleaned.startswith("254") and len(cleaned) == 12:
        return cleaned
    raise ValueError("Enter a valid Kenyan Safaricom M-Pesa phone number (e.g., 0712345678 or 254712345678).")


def get_mpesa_access_token() -> str:
    base_url = (
        "https://sandbox.safaricom.co.ke"
        if settings.MPESA_ENV == "sandbox"
        else "https://api.safaricom.co.ke"
    )
    url = f"{base_url}/oauth/v1/generate?grant_type=client_credentials"
    response = requests.get(
        url,
        auth=(settings.MPESA_CONSUMER_KEY, settings.MPESA_CONSUMER_SECRET),
        timeout=15,
    )
    response.raise_for_status()
    return response.json()["access_token"]


def initiate_stk_push(phone_number: str, amount: int, account_reference: str, transaction_desc: str) -> dict:
    formatted_phone = normalize_kenyan_phone(phone_number)
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    raw_password = f"{settings.MPESA_SHORTCODE}{settings.MPESA_PASSKEY}{timestamp}"
    password = base64.b64encode(raw_password.encode("utf-8")).decode("utf-8")

    access_token = get_mpesa_access_token()
    base_url = (
        "https://sandbox.safaricom.co.ke"
        if settings.MPESA_ENV == "sandbox"
        else "https://api.safaricom.co.ke"
    )
    url = f"{base_url}/mpesa/stkpush/v1/processrequest"

    payload = {
        "BusinessShortCode": settings.MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": int(amount),
        "PartyA": formatted_phone,
        "PartyB": settings.MPESA_SHORTCODE,
        "PhoneNumber": formatted_phone,
        "CallBackURL": settings.MPESA_CALLBACK_URL,
        "AccountReference": account_reference[:12],
        "TransactionDesc": transaction_desc[:13],
    }
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }
    resp = requests.post(url, json=payload, headers=headers, timeout=20)
    resp.raise_for_status()
    return resp.json()