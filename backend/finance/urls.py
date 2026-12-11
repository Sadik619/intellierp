
from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    FinanceCategoryViewSet,
    ExpenseViewSet,
    IncomeViewSet,
    FinancialIntelligenceView,
    MonthlyFinancialReportView,
    FinancialAIInsightsView,
    FinancialChatView,
    WebSearchChatView,
    UnifiedChatbotView,
    FinancialRecommendationAPIView,
    FinancialDashboardView
)
router = DefaultRouter()

router.register("finance-categories", FinanceCategoryViewSet)
router.register("expenses", ExpenseViewSet)
router.register("incomes", IncomeViewSet)

urlpatterns = [
    path(
        "financial-intelligence/",
        FinancialIntelligenceView.as_view(),
        name="financial-intelligence"
    ),
    path(
        "monthly-financial-report/",
        MonthlyFinancialReportView.as_view(),
        name="monthly-financial-report"
    ),
    path(
        "financial-ai-insights/",
        FinancialAIInsightsView.as_view(),
        name="financial-ai-insights"
    ),
    path(
        "financial-chat/",
        FinancialChatView.as_view(),
        name="financial-chat"
    ),
    path(
        "web-search-chat/",
        WebSearchChatView.as_view(),
        name="web-search-chat"
    ),
    path(
        "chatbot/",
        UnifiedChatbotView.as_view(),
        name="unified-chatbot"
    ),
    path(
        "financial-recommendations/",
        FinancialRecommendationAPIView.as_view(),
        name="financial-recommendations"
    ),
    path(
    "financial-dashboard/",
    FinancialDashboardView.as_view(),
    name="financial-dashboard"
),
] + router.urls
