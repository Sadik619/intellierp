
from finance.services.chatbot_router_service import ChatbotRouterService
from finance.services.financial_chat_service import FinancialChatService
from finance.services.financial_ai_service import FinancialAIService
from finance.services.financial_ai_insights_service import FinancialAIInsightsService
from finance.services.web_search_service import WebSearchService


class ChatbotService:

    @classmethod
    def ask_question(cls, question, company_id=None):

        try:
            # Step 1: Classify the question
            classification = ChatbotRouterService.classify_question(
                question
            )

            route = classification["route"]

            # Step 2: Financial database questions
            if route == "finance":

                if not company_id:
                    return {
                        "success": False,
                        "message": "Company ID is required for financial questions."
                    }

                result = FinancialChatService.ask_financial_question(
                    company_id=company_id,
                    question=question
                )

                return {
                    **result,
                    "route": route
                }

            # Step 3: Internet search questions
            elif route == "web":

                result = FinancialAIService.ask_question_with_web_search(
                    question=question
                )

                return {
                    **result,
                    "route": route
                }

            # Step 4: Questions requiring both sources
            elif route == "both":

                if not company_id:
                    return {
                        "success": False,
                        "message": "Company ID is required for combined questions."
                    }

                # Get company financial data
                financial_result = (
                    FinancialAIInsightsService.generate_company_insights(
                        company_id=company_id
                    )
                )

                if not financial_result.get("success"):
                    return financial_result

                financial_data = financial_result["financial_data"]

                # Search the internet
                web_result = WebSearchService.search_web(
                    query=question,
                    max_results=5
                )

                if not web_result.get("success"):
                    return web_result

                # Combine both sources
                context = {
                    "company_financial_data": financial_data,
                    "internet_search_results": web_result["results"]
                }

                ai_result = FinancialAIService.generate_answer_from_context(
                    question=question,
                    context=context
                )

                return {
                    **ai_result,
                    "route": route,
                    "company_id": company_id,
                    "sources": web_result["results"],
                    "financial_data": financial_data
                }

            # Step 5: General questions
            else:

                result = FinancialAIService.generate_answer_from_context(
                    question=question,
                    context="No company financial data or web search results were supplied. Answer using general knowledge."
                )

                return {
                    **result,
                    "route": route
                }

        except Exception as error:
            return {
                "success": False,
                "message": str(error)
            }
