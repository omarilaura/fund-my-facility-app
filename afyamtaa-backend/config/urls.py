from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    # OpenAPI schema & Swagger UI
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    # Domain endpoints
    path("api/auth/", include("accounts.urls")),
    path("api/facilities/", include("facilities.urls")),
    path("api/contributions/", include("contributions.urls")),
    path("api/payments/", include("payments.urls")),
]