import json

from langchain_core.tools import tool

# Import your existing financial intelligence service here
from finance.services.financial_intelligence_service import (
    FinancialIntelligenceService
)


@tool
def get_financial_summary(company_id: int, year: int) -> str:
    """
    Retrieve the financial summary for a company for a given year.
    Returns total income, expenses, net profit and profit margin.
    """

    try:
        summary = (
            FinancialIntelligenceService.get_financial_summary_by_year(
                company_id,
                year
            )
        )

        total_income = float(summary["total_income"])
        total_expenses = float(summary["total_expenses"])

        net_profit = total_income - total_expenses

        profit_margin = (
            (net_profit / total_income) * 100
            if total_income > 0 else 0
        )

        result = {
            "company_id": company_id,
            "year": year,
            "total_revenue": total_income,
            "total_expenses": total_expenses,
            "net_profit": round(net_profit, 2),
            "profit_margin": round(profit_margin, 2)
        }

        return json.dumps(result)

    except Exception as error:
        return json.dumps({
            "error": str(error)
        })