from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from .models import FinanceCategory, Expense, Income

from .serializers import (
    FinanceCategorySerializer,
    ExpenseSerializer,
    IncomeSerializer,
)
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from finance.services.question_router import ERPQuestionRouter
from users.models import Company
from .services.financial_intelligence_service import (
    FinancialIntelligenceService
)
from finance.services.financial_recommendation_service import (
    FinancialRecommendationService
)

from finance.services.financial_ai_service import FinancialAIService
from finance.services.financial_ai_insights_service import (
    FinancialAIInsightsService
)
from finance.services.financial_chat_service import FinancialChatService

from finance.services.chatbot_service import ChatbotService

class FinanceCategoryViewSet(viewsets.ModelViewSet):

    queryset = FinanceCategory.objects.select_related(
        "company"
    ).all().order_by("-id")

    serializer_class = FinanceCategorySerializer

    permission_classes = [AllowAny]


class ExpenseViewSet(viewsets.ModelViewSet):

    queryset = Expense.objects.select_related(
        "company",
        "category"
    ).all().order_by("-id")

    serializer_class = ExpenseSerializer

    permission_classes = [AllowAny]


class IncomeViewSet(viewsets.ModelViewSet):

    queryset = Income.objects.select_related(
        "company",
        "category"
    ).all().order_by("-id")

    serializer_class = IncomeSerializer

    permission_classes = [AllowAny]

class FinancialIntelligenceView(APIView):

    def get(self, request):

        company_id = request.query_params.get("company_id")

        if not company_id:
            return Response(
                {"error": "company_id is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company = Company.objects.get(id=company_id)

        except (Company.DoesNotExist, ValueError):
            return Response(
                {"error": "Invalid company ID."},
                status=status.HTTP_404_NOT_FOUND
            )

        summary = FinancialIntelligenceService.get_financial_summary(
            company.id
        )

        category_report = (
            FinancialIntelligenceService.get_expense_category_report(
                company.id
            )
        )

        return Response({
            "company": company.name,
            "financial_summary": summary,
            "expense_categories": category_report
        })

class MonthlyFinancialReportView(APIView):

    def get(self, request):

        company_id = request.query_params.get("company_id")
        year = request.query_params.get("year")

        if not company_id or not year:
            return Response(
                {"error": "company_id and year are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company = Company.objects.get(id=company_id)
            year = int(year)

            if not 1900 <= year <= 9999:
                raise ValueError

        except (Company.DoesNotExist, ValueError):
            return Response(
                {"error": "Invalid company ID or year."},
                status=status.HTTP_400_BAD_REQUEST
            )

        report = FinancialIntelligenceService.get_monthly_report(
            company.id,
            year
        )

        return Response({
            "company": company.name,
            "year": year,
            "monthly_report": report
        })


class FinancialAIInsightsView(APIView):

    def get(self, request):

        company_id = request.query_params.get("company_id")

        if not company_id:
            return Response(
                {"error": "company_id is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company_id = int(company_id)

            if company_id <= 0:
                raise ValueError

        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid company_id"},
                status=status.HTTP_400_BAD_REQUEST
            )

        result = FinancialAIInsightsService.generate_company_insights(
            company_id
        )

        if not result["success"]:
            return Response(
                result,
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return Response(result, status=status.HTTP_200_OK)





class FinancialChatView(APIView):

    def post(self, request):

        question = request.data.get("question")
        company_id = request.data.get("company_id", 1)
        year = request.data.get("year", 2026)

        if not question:
            return Response(
                {
                    "success": False,
                    "message": "Question is required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company_id = int(company_id)
            year = int(year)

            if company_id <= 0 or not 1900 <= year <= 9999:
                raise ValueError

        except (ValueError, TypeError):
            return Response(
                {
                    "success": False,
                    "message": "Invalid company_id or year."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            router = ERPQuestionRouter()

            result = router.route_question(
                question=question,
                company_id=company_id,
                year=year
            )

            return Response({
                "success": True,
                "question": question,
                "route": result["route"],
                "answer": result["answer"]
            })

        except Exception as error:
            return Response(
                {
                    "success": False,
                    "message": str(error)
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class WebSearchChatView(APIView):

    def post(self, request):
        try:
            question = request.data.get("question", "").strip()

            if not question:
                return Response(
                    {
                        "success": False,
                        "message": "Question is required."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            result = FinancialAIService.ask_question_with_web_search(
                question=question
            )

            if not result.get("success"):
                return Response(
                    result,
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except Exception as error:
            return Response(
                {
                    "success": False,
                    "message": str(error)
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class UnifiedChatbotView(APIView):

    def post(self, request):
        try:
            question = request.data.get("question", "").strip()
            company_id = request.data.get("company_id")

            if not question:
                return Response(
                    {
                        "success": False,
                        "message": "Question is required."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            result = ChatbotService.ask_question(
                question=question,
                company_id=company_id
            )

            if not result.get("success"):
                return Response(
                    result,
                    status=status.HTTP_400_BAD_REQUEST
                )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except Exception as error:
            return Response(
                {
                    "success": False,
                    "message": str(error)
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class FinancialRecommendationAPIView(APIView):

    def get(self, request):

        company_id = request.query_params.get("company_id")

        if not company_id:
            return Response(
                {"success": False, "message": "company_id is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company_id = int(company_id)

            # Step 1: Calculate recommendations using Django
            recommendation_data = (
                FinancialRecommendationService.generate_recommendations(
                    company_id=company_id,
                    scenario_reduction_percent=10
                )
            )

            if not recommendation_data.get("success"):
                return Response(
                    recommendation_data,
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Step 2: Generate AI explanation using Ollama
            ai_result = (
                FinancialAIService
                .generate_financial_recommendation_explanation(
                    recommendation_data
                )
            )

            # Step 3: Return both results
            return Response({
                "success": True,
                "financial_data": recommendation_data,
                "ai_explanation": ai_result.get("ai_explanation"),
                "ai_success": ai_result.get("success", False)
            })

        except ValueError:
            return Response(
                {"success": False, "message": "Invalid company_id"},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception as error:
            return Response(
                {"success": False, "message": str(error)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class FinancialDashboardView(APIView):

    def get(self, request):

        company_id = request.query_params.get("company_id")
        year = request.query_params.get("year")

        # Validate required parameters
        if not company_id or not year:
            return Response(
                {
                    "success": False,
                    "message": "company_id and year are required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            company_id = int(company_id)
            year = int(year)

            if company_id <= 0 or not 1900 <= year <= 9999:
                raise ValueError

            # Step 1: Overall financial summary
            # financial_summary = (
            #     FinancialIntelligenceService.get_financial_summary(
            #         company_id
            #     )
            # )
            financial_summary = (
                FinancialIntelligenceService.get_financial_summary_by_year(
                    company_id, year
                )
            )
            total_income = float(
                financial_summary["total_income"]
            )

            total_expenses = float(
                financial_summary["total_expenses"]
            )

            net_balance = total_income - total_expenses

            profit_margin = (
                (net_balance / total_income) * 100
                if total_income > 0 else 0
            )

            financial_summary["net_profit_margin"] = round(
                profit_margin, 2
            )
            # Step 2: Monthly financial report
            monthly_report = (
                FinancialIntelligenceService.get_monthly_report(
                    company_id,
                    year
                )
            )
            profit_trend = []

            for item in monthly_report:
                income = float(item["income"])
                expenses = float(item["expenses"])
                net_profit = income - expenses

                profit_trend.append({
                    "month": item["month"],
                    "income": income,
                    "expenses": expenses,
                    "net_profit": net_profit
                })
            # Step 3: Expense category breakdown
            # expense_categories = (
            #     FinancialIntelligenceService.get_expense_category_report(
            #         company_id
            #     )
            # )
            expense_categories = (
                FinancialIntelligenceService.get_expense_category_report_by_year(
                    company_id, year
                )
            )
            # Step 4: Find highest expense category
            highest_expense_category = (
                expense_categories[0]
                if expense_categories else None
            )
            reduction_percent = request.query_params.get(
                "reduction_percent", 10
            )
            try:
                reduction_percent = float(reduction_percent)

                if not 0 <= reduction_percent <= 100:
                    raise ValueError

            except (ValueError, TypeError):
                return Response(
                    {
                        "success": False,
                        "message": "reduction_percent must be between 0 and 100."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            recommendation_data = (
                FinancialRecommendationService.generate_recommendations(
                    company_id=company_id,
                    scenario_reduction_percent=reduction_percent,
                    year=year
                )
            )
            return Response({
                "success": True,
                "company_id": company_id,
                "year": year,
                "financial_summary": financial_summary,
                "monthly_report": monthly_report,
                "profit_trend": profit_trend,
                "expense_categories": expense_categories,
                "highest_expense_category": highest_expense_category,
                "expense_scenario_analysis": recommendation_data,
                "reduction_percent": reduction_percent,
            })

        except ValueError:
            return Response(
                {
                    "success": False,
                    "message": "Invalid company_id or year."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception as error:
            return Response(
                {
                    "success": False,
                    "message": str(error)
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
