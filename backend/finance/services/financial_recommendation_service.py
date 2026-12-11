
from decimal import Decimal

from django.db.models import Sum

from finance.models import Income, Expense


class FinancialRecommendationService:

    @staticmethod
    def generate_recommendations(company_id, scenario_reduction_percent=10,year=None):

        try:
            income_queryset = Income.objects.filter(
                company_id=company_id
            )

            expense_queryset = Expense.objects.filter(
                company_id=company_id
            )

            if year is not None:
                income_queryset = income_queryset.filter(
                    income_date__year=year
                )

                expense_queryset = expense_queryset.filter(
                    expense_date__year=year
                )

            # 2. Calculate total income and expenses
            total_income = Decimal(
                str(income_queryset.aggregate(total=Sum("amount"))["total"] or 0)
            )

            total_expenses = Decimal(
                str(expense_queryset.aggregate(total=Sum("amount"))["total"] or 0)
            )

            # 3. Calculate current net profit
            net_profit = total_income - total_expenses

            # 4. Calculate current profit margin
            net_profit_margin = (
                (net_profit / total_income) * 100
                if total_income > 0 else Decimal("0")
            )

            # 5. Get expense category breakdown
            expense_categories = list(
                expense_queryset.values("category__name").annotate(
                    total=Sum("amount")
                ).order_by("-total")
            )

            category_data = [
                {
                    "category": item["category__name"] or "Uncategorized",
                    "amount": Decimal(str(item["total"] or 0))
                }
                for item in expense_categories
            ]

            # 6. Identify the highest expense category
            highest_expense_category = (
                category_data[0] if category_data else None
            )

            if highest_expense_category and total_expenses > 0:
                highest_expense_percentage = (
                    highest_expense_category["amount"]
                    / total_expenses
                ) * 100
            else:
                highest_expense_percentage = Decimal("0")

            # 7. Validate reduction percentage
            reduction_percent = Decimal(str(scenario_reduction_percent))

            if not Decimal("0") <= reduction_percent <= Decimal("100"):
                return {
                    "success": False,
                    "message": (
                        "Scenario reduction percentage must be between 0 and 100."
                    )
                }

            # 8. Calculate savings on the highest expense category
            potential_savings = Decimal("0")

            if highest_expense_category:
                potential_savings = (
                    highest_expense_category["amount"]
                    * reduction_percent / Decimal("100")
                )

            # 9. Calculate hypothetical financial results
            new_total_expenses = total_expenses - potential_savings
            new_net_profit = total_income - new_total_expenses

            new_profit_margin = (
                (new_net_profit / total_income) * 100
                if total_income > 0 else Decimal("0")
            )

            # 9A. Calculate savings for every expense category
            category_wise_scenarios = []

            for item in category_data:
                category_saving = (
                    item["amount"] * reduction_percent / Decimal("100")
                )

                category_wise_scenarios.append({
                    "category": item["category"],
                    "current_amount": float(item["amount"]),
                    "potential_savings": float(category_saving),
                    "revised_amount": float(
                        item["amount"] - category_saving
                    )
                })

            # 9B. Calculate combined savings across all categories
            total_category_savings = sum(
                (
                    item["amount"] * reduction_percent / Decimal("100")
                    for item in category_data
                ),
                Decimal("0")
            )

            all_categories_new_expenses = (
                total_expenses - total_category_savings
            )

            all_categories_new_profit = (
                total_income - all_categories_new_expenses
            )

            all_categories_new_margin = (
                (all_categories_new_profit / total_income) * 100
                if total_income > 0 else Decimal("0")
            )

            # 10. Generate rule-based recommendations
            recommendations = []

            if highest_expense_category:
                category_name = highest_expense_category["category"]

                recommendations.append(
                    f"Review the {category_name} expense and explore "
                    "whether it can be reduced without affecting operations."
                )

            if total_expenses > 0:
                recommendations.append(
                    "Review recurring expenses regularly and identify "
                    "unnecessary or avoidable spending."
                )

            if any(
                "electricity" in item["category"].lower()
                for item in category_data
            ):
                recommendations.append(
                    "Review electricity usage and consider energy-saving "
                    "measures where practical."
                )

            if total_income <= 0:
                recommendations.append(
                    "Record and monitor income before evaluating "
                    "profitability."
                )

            # 11. Prepare JSON-friendly response
            return {
                "success": True,
                "company_id": company_id,
                "year": year,
                "current_financials": {
                    "total_income": float(total_income),
                    "total_expenses": float(total_expenses),
                    "net_profit": float(net_profit),
                    "net_profit_margin": round(
                        float(net_profit_margin), 2
                    )
                },

                "highest_expense_category": (
                    {
                        "category": highest_expense_category["category"],
                        "amount": float(
                            highest_expense_category["amount"]
                        ),
                        "percentage_of_total_expenses": round(
                            float(highest_expense_percentage), 2
                        )
                    }
                    if highest_expense_category else None
                ),

                "hypothetical_scenario": {
                    "description": (
                        f"If the highest expense category were reduced "
                        f"by {float(reduction_percent)}%"
                    ),
                    "reduction_percentage": float(reduction_percent),
                    "potential_savings": float(potential_savings),
                    "new_total_expenses": float(new_total_expenses),
                    "new_net_profit": float(new_net_profit),
                    "new_profit_margin": round(
                        float(new_profit_margin), 2
                    )
                },

                "category_wise_scenarios": category_wise_scenarios,

                "all_categories_scenario": {
                    "reduction_percentage": float(reduction_percent),
                    "total_potential_savings": float(total_category_savings),
                    "new_total_expenses": float(all_categories_new_expenses),
                    "new_net_profit": float(all_categories_new_profit),
                    "new_profit_margin": round(
                        float(all_categories_new_margin), 2
                    )
                },

                "recommendations": recommendations
            }

        except Exception as error:
            return {
                "success": False,
                "message": str(error)
            }
