
from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin

from .models import (
    Company,
    UserProfile,
    Department,
    Module,
    SubModule,
    UserModuleAccess,
    UserSubModuleAccess,
)


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "email", "phone")
    search_fields = ("name", "email")


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    extra = 1
    max_num = 1
    can_delete = False

    fields = (
        "company",
        "role",
        "department_access",
        "auth_provider",
        "microsoft_user_id",
    )

    readonly_fields = ("microsoft_user_id",)


# Replace Django's default User admin with our custom version.
admin.site.unregister(User)


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    inlines = [UserProfileInline]

    list_display = (
        "username",
        "email",
        "first_name",
        "last_name",
        "is_staff",
        "is_active",
    )

    search_fields = ("username", "email")

    list_filter = ("is_staff", "is_active")
