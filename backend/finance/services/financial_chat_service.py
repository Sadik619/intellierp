
from finance.services.financial_ai_service import FinancialAIService
from finance.services.financial_ai_insights_service import (
    FinancialAIInsightsService
)
from finance.services.financial_recommendation_service import (
    FinancialRecommendationService
)


class FinancialChatService:

    @staticmethod
    def get_direct_financial_answer(question, financial_data):

        question = question.lower().strip()

        total_income = financial_data["total_income"]
        total_expenses = financial_data["total_expenses"]
        net_profit = financial_data["net_profit"]
        net_profit_margin = financial_data["net_profit_margin"]

        if "total income" in question:
            return f"Your total income is ₹{total_income:,.2f}."

        if "total expenses" in question or "total expense" in question:
            return f"Your total expenses are ₹{total_expenses:,.2f}."

        if "net profit margin" in question:
            return f"Your net profit margin is {net_profit_margin}%."

        if "net profit" in question:
            return f"Your net profit is ₹{net_profit:,.2f}."

        return None

    @staticmethod
    def is_profitability_recommendation_question(question):

        question = question.lower()

        profitability_keywords = [
            "profitability",
            "profit",
            "profit margin"
        ]

        recommendation_keywords = [
            "recommend",
            "suggest",
            "improve",
            "increase",
            "enhance",
            "how can"
        ]

        return (
            any(word in question for word in profitability_keywords)
            and any(word in question for word in recommendation_keywords)
        )

    @staticmethod
    def ask_financial_question(company_id, question):

        try:
            # 1. Retrieve company financial information
            financial_result = (
                FinancialAIInsightsService.generate_company_insights(
                    company_id
                )
            )

            if not financial_result or not financial_result.get("success"):
                return {
                    "success": False,
                    "message": (
                        financial_result.get("message", "Unable to retrieve financial data.")
                        if financial_result else "Financial insights service returned no result."
                    )
                }

            financial_data = financial_result["financial_data"]

            # 2. Check profitability recommendation question
            if FinancialChatService.is_profitability_recommendation_question(
                question
            ):

                # 3. Generate recommendations using Django
                recommendation_result = (
                    FinancialRecommendationService.generate_recommendations(
                        company_id=company_id,
                        scenario_reduction_percent=10
                    )
                )

                if not recommendation_result or not recommendation_result.get("success"):
                    return {
                        "success": False,
                        "message": (
                            recommendation_result.get("message", "Recommendation generation failed.")
                            if recommendation_result else "Recommendation service returned no result."
                        )
                    }

                # 4. Extract verified financial values
                scenario = recommendation_result["hypothetical_scenario"]
                highest = recommendation_result["highest_expense_category"]
                current = recommendation_result["current_financials"]

                # 5. Generate deterministic financial answer
                if highest:
                    answer = (
                        f"Your highest expense category is {highest['category']}, "
                        f"accounting for {highest['percentage_of_total_expenses']}% "
                        f"of total expenses.\n\n"
                        f"Consider reviewing this expense to identify possible savings.\n\n"
                        f"Hypothetical scenario: A "
                        f"{scenario['reduction_percentage']}% reduction could save "
                        f"₹{scenario['potential_savings']:,.2f}.\n\n"
                        f"Your net profit could increase from "
                        f"₹{current['net_profit']:,.2f} to "
                        f"₹{scenario['new_net_profit']:,.2f}, and your profit margin "
                        f"could increase from {current['net_profit_margin']}% to "
                        f"{scenario['new_profit_margin']}%.\n\n"
                        "This is a hypothetical scenario, not a guaranteed saving."
                    )
                else:
                    answer = (
                        "There are no recorded expense categories to analyze. "
                        "Please add expense records before generating "
                        "cost-saving recommendations."
                    )

                return {
                    "success": True,
                    "company_id": company_id,
                    "question": question,
                    "answer": answer,
                    "recommendation_data": recommendation_result,
                    "message": None
                }

            # 6. Handle basic financial questions directly using Django
            direct_answer = FinancialChatService.get_direct_financial_answer(
                question=question,
                financial_data=financial_data
            )

            if direct_answer is not None:
                return {
                    "success": True,
                    "company_id": company_id,
                    "question": question,
                    "answer": direct_answer,
                    "recommendation_data": None,
                    "message": None
                }

            # 7. Other conversational questions continue using Ollama
            ai_result = FinancialAIService.ask_question(
                question=question,
                financial_data=financial_data
            )

            return {
                "success": ai_result["success"],
                "company_id": company_id,
                "question": question,
                "answer": ai_result.get("answer"),
                "recommendation_data": None,
                "message": ai_result.get("message")
            }
        except Exception as error:

            return {
                "success": False,
                "message": str(error)
            }


        #     # 6. Ordinary questions continue using Ollama
        #     ai_result = FinancialAIService.ask_question(
        #         question=question,
        #         financial_data=financial_data
        #     )

        #     return {
        #         "success": ai_result["success"],
        #         "company_id": company_id,
        #         "question": question,
        #         "answer": ai_result.get("answer"),
        #         "recommendation_data": None,
        #         "message": ai_result.get("message")
        #     }

        # except Exception as error:

        #     return {
        #         "success": False,
        #         "message": str(error)
        #     }

    
