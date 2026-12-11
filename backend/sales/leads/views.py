from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Lead
from .serializers import LeadSerializer


class LeadViewSet(viewsets.ModelViewSet):

    serializer_class = LeadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        company = self.request.user.userprofile.company

        return Lead.objects.filter(
            company=company
        ).select_related("assigned_to")

    def perform_create(self, serializer):
        company = self.request.user.userprofile.company

        serializer.save(company=company)
