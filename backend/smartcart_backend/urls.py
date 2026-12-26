"""Root URL configuration for Smart Cart backend."""

from pathlib import Path
from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, Http404
from django.urls import include, path, re_path

FRONTEND_DIR = Path(settings.FRONTEND_DIR).resolve()
ALLOWED_STATIC_DIRS = {"css", "js", "data", "screens"}


def serve_frontend_index(request):
    index_file = FRONTEND_DIR / "index.html"
    if not index_file.exists():
        raise Http404("Frontend index.html not found.")
    return FileResponse(open(index_file, "rb"), content_type="text/html; charset=utf-8")


def serve_frontend_asset(request, folder, filename):
    if folder not in ALLOWED_STATIC_DIRS:
        raise Http404("Asset folder not allowed.")

    target = (FRONTEND_DIR / folder / filename).resolve()
    expected_root = (FRONTEND_DIR / folder).resolve()
    if not str(target).startswith(str(expected_root)) or not target.is_file():
        raise Http404("Asset not found.")

    return FileResponse(open(target, "rb"))


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("api.urls")),
    path("", serve_frontend_index, name="frontend-index"),
    re_path(
        r"^(?P<folder>css|js|data|screens)/(?P<filename>.+)$",
        serve_frontend_asset,
        name="frontend-asset",
    ),
]
