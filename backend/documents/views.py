
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated

from documents.serializers import DocumentSerializer
from documents.services.document_service import DocumentProcessingService
from documents.services.rag_service import RAGService
import logging
logger = logging.getLogger(__name__)
class DocumentUploadAPIView(APIView):

    permission_classes = [IsAuthenticated]

    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):

        try:
            profile = request.user.userprofile
        except Exception:
            return Response(
                {"error": "User company profile not found."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = DocumentSerializer(data=request.data)

        if serializer.is_valid():

            document = serializer.save(
                company=profile.company,
                uploaded_by=request.user
            )

            try:
                result = DocumentProcessingService.process_document(
                    document.id
                )

                return Response(
                    result,
                    status=status.HTTP_201_CREATED
                )

            except Exception as exc:
                logger.exception(
                    "Document processing failed for document_id=%s",
                    document.id
                )

                document.delete()

                return Response(
                    {
                        "error": "Document processing failed.",
                        "details": str(exc)
                    },
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class DocumentChatAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        question = request.data.get("question", "")

        if not isinstance(question, str) or not question.strip():
            return Response(
                {"error": "Question is required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        import logging

        logger = logging.getLogger(__name__)
        try:
            profile = request.user.userprofile

            result = RAGService().ask_question(
                question=question.strip(),
                company_id=profile.company_id
            )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except Exception as exc:
            logger.exception("RAG chatbot error")

            return Response(
                {
                    "error": "Unable to process your question.",
                    "details": str(exc)
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        # except Exception:
        #     return Response(
        #         {"error": "Unable to process your question."},
        #         status=status.HTTP_500_INTERNAL_SERVER_ERROR
        #     )
