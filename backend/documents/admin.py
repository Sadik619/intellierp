from django.contrib import admin

# Register your models here.
from django.contrib import admin
from documents.models import ChatSession, ChatMessage


@admin.register(ChatSession)
class ChatSessionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "title",
        "user",
        "company",
        "created_at",
        "updated_at",
    )

    list_filter = ("company", "created_at")
    search_fields = ("title", "user__username")


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "session",
        "role",
        "created_at",
    )

    list_filter = ("role", "created_at")
