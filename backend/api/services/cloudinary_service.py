"""Cloudinary image storage service."""

import logging

from django.conf import settings

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


def is_cloudinary_configured() -> bool:
    return bool(
        settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
        and settings.CLOUDINARY_API_SECRET
    )


def _configure_cloudinary():
    import cloudinary

    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )


def upload_image(file_obj, folder: str = "smart_cart") -> dict:
    """
    Validate and upload an uploaded Django file object to Cloudinary.
    Returns: {"secure_url": str, "public_id": str}
    """
    if not is_cloudinary_configured():
        raise RuntimeError("Cloudinary credentials are not configured in backend/.env.")

    content_type = getattr(file_obj, "content_type", "")
    if content_type and content_type not in ALLOWED_IMAGE_TYPES:
        raise ValueError("Unsupported image format. Please upload JPEG, PNG, WEBP, or GIF.")

    if getattr(file_obj, "size", 0) > MAX_IMAGE_BYTES:
        raise ValueError("Image size exceeds the 5 MB limit.")

    try:
        import cloudinary.uploader
    except ImportError as exc:
        raise RuntimeError("cloudinary Python package is not installed.") from exc

    _configure_cloudinary()
    result = cloudinary.uploader.upload(
        file_obj,
        folder=folder,
        resource_type="image",
        overwrite=True,
    )
    return {
        "secure_url": result["secure_url"],
        "public_id": result["public_id"],
    }


def delete_image(public_id: str) -> None:
    if not public_id or not is_cloudinary_configured():
        return
    try:
        import cloudinary.uploader

        _configure_cloudinary()
        cloudinary.uploader.destroy(public_id, resource_type="image")
    except Exception as exc:
        logger.warning("Failed to delete Cloudinary asset %s: %s", public_id, exc)
