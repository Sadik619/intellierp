from django.db import migrations


def migrate_employee_to_author(apps, schema_editor):
    UserProfile = apps.get_model("users", "UserProfile")

    UserProfile.objects.filter(role="EMPLOYEE").update(
        role="AUTHOR"
    )


def reverse_author_to_employee(apps, schema_editor):
    UserProfile = apps.get_model("users", "UserProfile")

    UserProfile.objects.filter(role="AUTHOR").update(
        role="EMPLOYEE"
    )


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0005_userprofile_department_access_and_more"),
    ]

    operations = [
        migrations.RunPython(
            migrate_employee_to_author,
            reverse_author_to_employee
        ),
    ]