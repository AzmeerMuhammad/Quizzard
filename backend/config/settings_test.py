# File-backed SQLite exercises writer locks across independent connections.
import os
from .settings import *  # noqa: F403

DATABASES["default"]["TEST"] = {
    "NAME": os.getenv("QUIZZARD_TEST_DB", str(BASE_DIR / "test_db.sqlite3")),
    "MIRROR": None,
}  # noqa: F405
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
