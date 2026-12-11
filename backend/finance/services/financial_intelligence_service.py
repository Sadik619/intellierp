from django.db.models import Sum
from django.db.models.functions import TruncMonth

from finance.models import Income, Expense


class FinancialIntelligenceService:

    @staticmethod
    def get_financial_summary(company_id):

        total_income = Income.objects.filter(
            company_id=company_id
        ).aggregate(
            total=Sum("amount")
        )["total"] or 0

        total_expenses = Expense.objects.filter(
            company_id=company_id
        ).aggregate(
            total=Sum("amount")
        )["total"] or 0

        net_balance = total_income - total_expenses

        return {
            "total_income": str(total_income),
            "total_expenses": str(total_expenses),
            "net_balance": str(net_balance)
        }

    @staticmethod
    def get_monthly_report(company_id, year):

        income_data = Income.objects.filter(
            company_id=company_id, 
            income_date__year=year
        ).annotate(
            month=TruncMonth("income_date")
        ).values(
            "month"
        ).annotate(
            total=Sum("amount")
        ).order_by("month")

        expense_data = Expense.objects.filter(
            company_id=company_id,
            expense_date__year=year
        ).annotate(
            month=TruncMonth("expense_date")
        ).values(
            "month"
        ).annotate(
            total=Sum("amount")
        ).order_by("month")

        income_by_month = {
            row["month"].month: row["total"]
            for row in income_data
        }

        expense_by_month = {
            row["month"].month: row["total"]
            for row in expense_data
        }

        report = []

        for month in range(1, 13):

            income = income_by_month.get(month, 0)
            expense = expense_by_month.get(month, 0)

            report.append({
                "month": month,
                "income": str(income),
                "expenses": str(expense),
                "net_balance": str(income - expense)
            })

        return report

    @staticmethod
    def get_expense_category_report(company_id):

        categories = Expense.objects.filter(
            company_id=company_id
        ).values(
            "category__id",
            "category__name"
        ).annotate(
            total=Sum("amount")
        ).order_by("-total")

        return [
            {
                "category_id": row["category__id"],
                "category_name": row["category__name"],
                "total_expense": str(row["total"])
            }
            for row in categories
        ]
    @staticmethod
    def get_financial_summary_by_year(company_id, year):
        total_income = Income.objects.filter(
            company_id=company_id,
            income_date__year=year
        ).aggregate(total=Sum("amount"))["total"] or 0

        total_expenses = Expense.objects.filter(
            company_id=company_id,
            expense_date__year=year
        ).aggregate(total=Sum("amount"))["total"] or 0

        net_balance = total_income - total_expenses

        profit_margin = (
            (net_balance / total_income) * 100
            if total_income > 0 else 0
        )

        return {
            "total_income": str(total_income),
            "total_expenses": str(total_expenses),
            "net_balance": str(net_balance),
            "net_profit_margin": round(profit_margin, 2)
        }


    @staticmethod
    def get_expense_category_report_by_year(company_id, year):
        categories = (
            Expense.objects.filter(
                company_id=company_id,
                expense_date__year=year
            )
            .values("category__id", "category__name")
            .annotate(total=Sum("amount"))
            .order_by("-total")
        )

        return [
            {
                "category_id": row["category__id"],
                "category_name": row["category__name"],
                "total_expense": str(row["total"])
            }
            for row in categories
        ]