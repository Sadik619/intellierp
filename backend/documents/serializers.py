
from rest_framework import serializers
from documents.models import Document


class DocumentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Document

        fields = [
            "id",
            "name",
            "file",
            "company",
            "uploaded_by",
            "created_at"
        ]

        read_only_fields = [
            "id",
            "company",
            "uploaded_by",
            "created_at"
        ]
