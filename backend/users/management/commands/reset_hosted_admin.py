from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from django.conf import settings
import os


class Command(BaseCommand):
    help = "Reset hosted IntelliERP admin password"

    def handle(self, *args, **options):
        db_host = settings.DATABASES["default"].get("HOST", "")

        if not db_host.endswith(".neon.tech"):
            raise CommandError("Not connected to Neon. Aborting.")

        username = os.getenv("RESET_ADMIN_USERNAME")
        password = os.getenv("RESET_ADMIN_PASSWORD")

        if not username or not password:
            raise CommandError("Reset environment variables are missing.")

        if len(password) < 12:
            raise CommandError("Password must contain at least 12 characters.")

        User = get_user_model()
        user = User.objects.filter(
            username=username,
            is_superuser=True
        ).first()

        if not user:
            raise CommandError("Superuser not found.")

        user.set_password(password)
        user.save(update_fields=["password"])

        self.stdout.write(
            self.style.SUCCESS("Admin password reset successfully.")
        )
