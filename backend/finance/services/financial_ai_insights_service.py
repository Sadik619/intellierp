
from django.db.models import Sum, Count

from finance.models import Income, Expense
from finance.services.financial_ai_service import FinancialAIService


class FinancialAIInsightsService:

    @staticmethod
    def generate_company_insights(company_id):

        try:
            # 1. Fetch company income and expense records
            incomes = Income.objects.filter(company_id=company_id)
            expenses = Expense.objects.filter(company_id=company_id)

            # 2. Calculate total income and record count
            income_summary = incomes.aggregate(
                total=Sum("amount"),
                count=Count("id")
            )

            # 3. Calculate total expenses and record count
            expense_summary = expenses.aggregate(
                total=Sum("amount"),
                count=Count("id")
            )

            # 4. Convert Decimal values to float
            total_income = float(income_summary["total"] or 0)
            total_expenses = float(expense_summary["total"] or 0)

            # 5. Calculate net profit
            net_profit = total_income - total_expenses

            # 6. Calculate net profit margin
            net_profit_margin = (
                (net_profit / total_income) * 100
                if total_income > 0 else 0
            )

            # 7. Income category breakdown
            income_categories = list(
                incomes.values("category__name").annotate(
                    total=Sum("amount")
                ).order_by("-total")
            )

            income_categories = [
                {
                    "category": item["category__name"],
                    "amount": float(item["total"] or 0)
                }
                for item in income_categories
            ]

            # 8. Expense category breakdown
            expense_categories = list(
                expenses.values("category__name").annotate(
                    total=Sum("amount")
                ).order_by("-total")
            )

            expense_categories = [
                {
                    "category": item["category__name"],
                    "amount": float(item["total"] or 0)
                }
                for item in expense_categories
            ]

            # 9. Find highest expense category
            highest_expense_category = (
                max(
                    expense_categories,
                    key=lambda item: item["amount"]
                )
                if expense_categories else None
            )

            # 10. Calculate highest expense percentage
            highest_expense_percentage = (
                (highest_expense_category["amount"] / total_expenses) * 100
                if highest_expense_category and total_expenses > 0
                else 0
            )

            # 11. Prepare financial information for Llama
            financial_data = {
                "company_id": company_id,
                "total_income": total_income,
                "total_expenses": total_expenses,
                "net_profit": net_profit,
                "net_profit_margin": round(net_profit_margin, 2),
                "income_records": income_summary["count"],
                "expense_records": expense_summary["count"],
                "income_categories": income_categories,
                "expense_categories": expense_categories,
                "highest_expense_category": highest_expense_category,
                "highest_expense_percentage": round(
                    highest_expense_percentage, 2
                )
            }

            # 12. Generate AI explanation
            ai_result = FinancialAIService.generate_insights(
                financial_data=financial_data
            )

            return {
                "success": ai_result["success"],
                "financial_data": financial_data,
                "ai_insights": ai_result.get("insights"),
                "message": ai_result.get("message")
            }

        except Exception as error:

            return {
                "success": False,
                "message": str(error)
            }
