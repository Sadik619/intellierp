
from rest_framework import viewsets, status
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response

from rest_framework_simplejwt.tokens import RefreshToken

from .models import Company, UserProfile
from .serializers import CompanySerializer
from .services.microsoft_auth_service import MicrosoftAuthService


class CompanyViewSet(viewsets.ModelViewSet):

    queryset = Company.objects.all().order_by("-id")
    serializer_class = CompanySerializer
    permission_classes = [AllowAny]


class MicrosoftLoginAPIView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        microsoft_token = request.data.get("access_token")

        if not microsoft_token:
            return Response(
                {"error": "Microsoft access token is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate the Microsoft access token.
        claims = MicrosoftAuthService.validate_access_token(
            microsoft_token
        )
        
        print("Verified Microsoft tenant ID:", claims.get("tid"))
        print("Verified Microsoft object ID:", claims.get("oid"))

        microsoft_user_id = claims["microsoft_user_id"]

        # Find the profile explicitly linked to this Microsoft identity.
        try:
            profile = (
                UserProfile.objects
                .select_related("user", "company")
                .get(microsoft_user_id=microsoft_user_id)
            )

        except UserProfile.DoesNotExist:
            return Response(
                {
                    "error": "Microsoft account is not linked to an IntelliERP user.",
                    "message": "Ask your company administrator to link your account."
                },
                status=status.HTTP_403_FORBIDDEN
            )

        user = profile.user

        if not user.is_active:
            return Response(
                {"error": "This IntelliERP account is inactive."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Generate IntelliERP JWT tokens.
        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Microsoft login successful.",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": profile.role,
                    "company_id": profile.company_id,
                    "company_name": profile.company.name,
                }
            },
            status=status.HTTP_200_OK
        )
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import UserProfile


class CurrentUserAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = UserProfile.objects.select_related(
            "company"
        ).get(user=request.user)

        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "role": profile.role,
            "company_id": profile.company_id,
            "company_name": profile.company.name,
        })

