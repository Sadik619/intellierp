
import re

from finance.services.financial_agent import FinancialAgent


class ERPQuestionRouter:

    def __init__(self):
        self.financial_agent = FinancialAgent()

    def route_question(
        self,
        question,
        company_id=1,
        year=2026
    ):

        question_lower = question.lower().strip()

        # Extract year if the user mentions one
        year_match = re.search(
            r"\b(19\d{2}|20\d{2}|21\d{2})\b",
            question_lower
        )

        if year_match:
            year = int(year_match.group())

        # -----------------------------------------
        # 1. Expense Analysis Questions
        # -----------------------------------------

        expense_analysis_keywords = [
            "why are my expenses high",
            "why expenses are high",
            "expense breakdown",
            "highest expense",
            "where is my money going",
            "analyze my expenses",
            "analyse my expenses",
            "expense analysis",
            "which expense is highest"
        ]

        if any(
            keyword in question_lower
            for keyword in expense_analysis_keywords
        ):

            answer = self.financial_agent.generate_expense_analysis(
                question=question,
                company_id=company_id,
                year=year
            )

            return {
                "route": "expense_analysis_chain",
                "answer": answer
            }

        # -----------------------------------------
        # 2. Financial Advice Questions
        # -----------------------------------------

        advice_keywords = [
            "improve",
            "recommend",
            "suggest",
            "how can i",
            "financial performance",
            "financial health",
            "reduce expenses",
            "increase profit"
        ]

        if any(
            keyword in question_lower
            for keyword in advice_keywords
        ):

            answer = self.financial_agent.generate_financial_advice(
                question=question,
                company_id=company_id,
                year=year
            )

            return {
                "route": "financial_advice_chain",
                "answer": answer
            }

        # -----------------------------------------
        # 3. Educational / Definition Questions
        # -----------------------------------------

        definition_keywords = [
            "explain what",
            "what does",
            "what is the meaning",
            "define ",
            "meaning of"
        ]

        if any(
            keyword in question_lower
            for keyword in definition_keywords
        ):

            response = self.financial_agent.llm.invoke(question)

            return {
                "route": "general_llm",
                "answer": response.content
            }

        # -----------------------------------------
        # 4. Simple Financial Data Questions
        # -----------------------------------------

        simple_financial_keywords = [
            "revenue",
            "total income",
            "total expenses",
            "expenses",
            "net profit",
            "profit margin"
        ]

        is_simple_financial = any(
            keyword in question_lower
            for keyword in simple_financial_keywords
        )

        if is_simple_financial:

            answer = self.financial_agent.ask(
                question,
                company_id=company_id
            )

            return {
                "route": "django_python",
                "answer": answer
            }

        # -----------------------------------------
        # 5. General Questions - LangChain Agent
        # -----------------------------------------

        response = self.financial_agent.agent.invoke({
            "messages": [
                {
                    "role": "user",
                    "content": question
                }
            ]
        })

        return {
            "route": "langchain_agent",
            "answer": response["messages"][-1].content
        }
