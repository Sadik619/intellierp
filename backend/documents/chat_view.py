
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from documents.models import ChatSession, ChatMessage
from documents.chat_serializers import (
    ChatSessionSerializer,
    ChatMessageSerializer
)
from documents.services.rag_service import RAGService


class ChatSessionListCreateAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        profile = request.user.userprofile

        sessions = ChatSession.objects.filter(
            user=request.user,
            company=profile.company
        )

        serializer = ChatSessionSerializer(
            sessions,
            many=True
        )

        return Response(serializer.data)

    def post(self, request):

        profile = request.user.userprofile

        title = request.data.get("title", "New Chat")

        if not isinstance(title, str) or not title.strip():
            return Response(
                {"error": "Valid chat title is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        session = ChatSession.objects.create(
            user=request.user,
            company=profile.company,
            title=title.strip()
        )

        serializer = ChatSessionSerializer(session)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class ChatMessageAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get_session(self, request, session_id):

        profile = request.user.userprofile

        return get_object_or_404(
            ChatSession,
            id=session_id,
            user=request.user,
            company=profile.company
        )

    def get(self, request, session_id):

        session = self.get_session(request, session_id)

        messages = session.messages.all()

        serializer = ChatMessageSerializer(
            messages,
            many=True
        )

        return Response(serializer.data)

    def post(self, request, session_id):

        session = self.get_session(request, session_id)

        question = request.data.get("question", "")

        if not isinstance(question, str) or not question.strip():
            return Response(
                {"error": "Question is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        question = question.strip()

        # Save employee message
        user_message = ChatMessage.objects.create(
        session=session,
        role="USER",
        content=question
    )
        

        try:
            profile = request.user.userprofile
    
            
            # Retrieve previous conversation messages.
            # Exclude the current question because it has just been saved.

            previous_messages = list(
                session.messages
                .exclude(id=user_message.id)
                .order_by("-created_at", "-id")[:10]
            )
    
            previous_messages.reverse()
    
            chat_history = [
                {
                    "role": message.role,
                    "content": message.content
                }
                for message in previous_messages
            ]
            print("CHAT HISTORY:", chat_history)
            import logging

            logger = logging.getLogger(__name__)

            try:
                result = RAGService().ask_question(
                    question=question,
                    company_id=profile.company_id,
                    chat_history=chat_history
                )

            except Exception:
                logger.exception("Error while processing chat question")
                return Response(
                    {"error": "Unable to process your question."},
                    status=500
                )
            
            # Save AI response and sources
            assistant_message = ChatMessage.objects.create(
                session=session,
                role="ASSISTANT",
                content=result["answer"],
                sources=result.get("sources", [])
            )

            # Use first question as chat title
            if session.title == "New Chat":
                session.title = question[:255]

            session.save()

            return Response(
                {
                    "session_id": session.id,
                    "question": question,
                    "standalone_question": result.get("standalone_question"),
                    "answer": assistant_message.content,
                    "sources": assistant_message.sources,
                    "message_id": assistant_message.id
                },
                status=status.HTTP_200_OK
            )

        except Exception:
            import logging
            logging.exception("Chat processing failed")

            return Response(
                {
                    "error": "Unable to process your question."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
