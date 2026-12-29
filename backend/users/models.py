
from django.db import models
from django.contrib.auth.models import User


class Company(models.Model):
    name = models.CharField(max_length=200)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class UserProfile(models.Model):

    ROLE_CHOICES = [
        ("ADMIN", "Admin"),
        ("EMPLOYEE", "Employee"),
        ("AUTHOR", "Author"),
        ("EDITOR", "Editor"),
        ("VIEWER", "Viewer"),
    ]

    DEPARTMENT_ACCESS_CHOICES = [
        ("ROOT", "Root"),
        ("ASSIGNED", "Assigned Modules"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="userprofile"
    )

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="user_profiles"
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="VIEWER"
    )

    department_access = models.CharField(
        max_length=20,
        choices=DEPARTMENT_ACCESS_CHOICES,
        default="ASSIGNED"
    )

    microsoft_user_id = models.CharField(
        max_length=255,
        unique=True,
        null=True,
        blank=True
    )

    auth_provider = models.CharField(
        max_length=20,
        default="local"
    )

    def __str__(self):
        return f"{self.user.username} - {self.role}"


class Department(models.Model):

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="departments"
    )

    name = models.CharField(max_length=100)

    code = models.SlugField(max_length=100)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["company", "code"],
                name="unique_department_code_per_company"
            )
        ]

    def __str__(self):
        return f"{self.company.name} - {self.name}"


class Module(models.Model):

    department = models.ForeignKey(
        Department,
        on_delete=models.CASCADE,
        related_name="modules"
    )

    name = models.CharField(max_length=100)

    code = models.SlugField(max_length=100)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["department", "code"],
                name="unique_module_code_per_department"
            )
        ]

    def __str__(self):
        return f"{self.department.name} - {self.name}"


class SubModule(models.Model):

    module = models.ForeignKey(
        Module,
        on_delete=models.CASCADE,
        related_name="submodules"
    )

    name = models.CharField(max_length=100)

    code = models.SlugField(max_length=100)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["module", "code"],
                name="unique_submodule_code_per_module"
            )
        ]

    def __str__(self):
        return f"{self.module.name} - {self.name}"


class UserModuleAccess(models.Model):

    user_profile = models.ForeignKey(
        UserProfile,
        on_delete=models.CASCADE,
        related_name="module_access"
    )

    module = models.ForeignKey(
        Module,
        on_delete=models.CASCADE,
        related_name="user_assignments"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user_profile", "module"],
                name="unique_user_module_access"
            )
        ]

    def __str__(self):
        return f"{self.user_profile.user.username} - {self.module.name}"


class UserSubModuleAccess(models.Model):

    user_profile = models.ForeignKey(
        UserProfile,
        on_delete=models.CASCADE,
        related_name="submodule_access"
    )

    submodule = models.ForeignKey(
        SubModule,
        on_delete=models.CASCADE,
        related_name="user_assignments"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user_profile", "submodule"],
                name="unique_user_submodule_access"
            )
        ]

    def __str__(self):
        return f"{self.user_profile.user.username} - {self.submodule.name}"
