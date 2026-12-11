
from rest_framework.permissions import BasePermission


def get_user_role(user):
    if not user or not user.is_authenticated:
        return None

    profile = getattr(user, "userprofile", None)

    if not profile:
        return None

    return profile.role


class IsAdminRole(BasePermission):
    """
    Only ADMIN users can access this API.
    """

    def has_permission(self, request, view):
        return get_user_role(request.user) == "ADMIN"


class IsEmployeeOrAdmin(BasePermission):
    """
    Both ADMIN and EMPLOYEE can access this API.
    """

    def has_permission(self, request, view):
        return get_user_role(request.user) in [
            "ADMIN",
            "EMPLOYEE",
        ]


class IsAdminOrReadOnly(BasePermission):
    """
    ADMIN: Full access.
    EMPLOYEE: Read-only access.
    """

    def has_permission(self, request, view):
        role = get_user_role(request.user)

        if role == "ADMIN":
            return True

        if role == "EMPLOYEE":
            return request.method in [
                "GET",
                "HEAD",
                "OPTIONS",
            ]

        return False
