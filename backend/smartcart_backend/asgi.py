"""ASGI config for Smart Cart backend."""

import os
from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "smartcart_backend.settings")
application = get_asgi_application()
