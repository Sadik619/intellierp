
from django.urls import path

from documents.views import (
    DocumentUploadAPIView,
    DocumentChatAPIView
)
from documents.chat_view import ChatSessionListCreateAPIView,ChatMessageAPIView
urlpatterns = [
    path(
        "upload/",
        DocumentUploadAPIView.as_view(),
        name="document-upload"
    ),
    path(
        "chat/",
        DocumentChatAPIView.as_view(),
        name="document-chat"
    ),
    # Your existing document endpoints here

    path("chat-sessions/", ChatSessionListCreateAPIView.as_view()),
    path(
        "chat-sessions/<int:session_id>/messages/",
        ChatMessageAPIView.as_view()
    ),
]
