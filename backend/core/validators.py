from PIL import Image
from rest_framework.exceptions import ValidationError, APIException


class TooLarge(APIException):
    status_code = 413
    default_detail = "File is too large."


def validate_image(file):
    if file.size > 2 * 1024 * 1024:
        raise TooLarge()
    try:
        image = Image.open(file)
        if image.format not in ("JPEG", "PNG", "WEBP"):
            raise ValueError()
        image.verify()
        file.seek(0)
        return {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}[image.format]
    except Exception:
        raise ValidationError({"file": "Upload a real JPEG, PNG or WebP image."})
