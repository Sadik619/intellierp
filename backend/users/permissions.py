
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

from rest_framework.permissions import BasePermission, SAFE_METHODS


# class RolePermission(BasePermission):
#     """
#     Central role-based permissions for IntelliERP.
#     """

#     ROLE_ACTIONS = {
#         "ADMIN": {"list", "retrieve", "create", "update",
#                   "partial_update", "destroy", "custom"},
#         "AUTHOR": {"list", "retrieve", "create"},
#         "EDITOR": {"list", "retrieve", "create",
#                    "update", "partial_update"},
#         "VIEWER": {"list", "retrieve"},
#     }

#     def has_permission(self, request, view):
#         user = request.user

#         if not user or not user.is_authenticated:
#             return False

#         profile = getattr(user, "userprofile", None)
#         if not profile or not user.is_active:
#             return False

#         role = profile.role
#         action = getattr(view, "action", None)

#         # Safe read operations
#         if request.method in SAFE_METHODS:
#             return action in self.ROLE_ACTIONS.get(role, set())

#         # Write operations
#         return action in self.ROLE_ACTIONS.get(role, set())


from rest_framework.permissions import BasePermission


def get_user_role(user):
    if not user or not user.is_authenticated or not user.is_active:
        return None

    profile = getattr(user, "userprofile", None)

    if not profile:
        return None

    return profile.role


class RolePermission(BasePermission):

    ROLE_ACTIONS = {
        "ADMIN": {
            "read", "create", "update", "delete",
            "confirm", "fulfill", "dispatch", "receive",
        },
        "AUTHOR": {"read", "create"},
        "EDITOR": {
            "read", "create", "update",
            "fulfill", "dispatch", "receive",
        },
        "VIEWER": {"read"},
    }

    VIEWSET_ACTIONS = {
        "list": "read",
        "retrieve": "read",
        "create": "create",
        "update": "update",
        "partial_update": "update",
        "destroy": "delete",
    }

    def has_permission(self, request, view):
        role = get_user_role(request.user)

        if role not in self.ROLE_ACTIONS:
            return False

        # ViewSet standard actions
        action = getattr(view, "action", None)

        if action:
            permission_action = self.VIEWSET_ACTIONS.get(action)

            # Custom ViewSet actions must be explicitly configured.
            if permission_action is None:
                permission_action = getattr(
                    view, "role_action_map", {}
                ).get(action)

        else:
            # APIViews must explicitly declare their permission action.
            permission_action = getattr(view, "role_action", None)

        if permission_action is None:
            return False

        return permission_action in self.ROLE_ACTIONS[role]
