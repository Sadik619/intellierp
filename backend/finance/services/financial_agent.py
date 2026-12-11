
import json
import re

from django.db.models import Sum

from langchain_ollama import ChatOllama
from langchain.agents import create_agent
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

from finance.models import Expense
from finance.services.financial_tools import get_financial_summary


class FinancialAgent:

    def __init__(self):

        self.llm = ChatOllama(
            model="llama3.2:1b",
            temperature=0
        )

        # -----------------------------------------
        # 1. Expense Analysis Chain
        # -----------------------------------------

        self.expense_analysis_prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                """
                You are a financial analysis assistant
                for an Indian ERP application.

                Analyze the actual expense data supplied
                by the system.

                Your responsibilities:
                1. Identify the largest expense category.
                2. Explain how expenses are distributed.
                3. Explain where expenses are concentrated.
                4. Suggest practical cost reduction strategies.

                Rules:
                - Use only the supplied data.
                - Never invent amounts or percentages.
                - Do not change the supplied figures.
                - Do not assume an expense is unnecessary.
                - Do not claim expenses are objectively high
                  without a budget or comparison.
                - Clearly distinguish observations from suggestions.
                - Use simple business language.
                """
            ),
            (
                "human",
                """
                User question: {question}

                Financial year: {year}

                Actual expense data:
                {expense_data}

                Explain the expense distribution and
                provide practical recommendations.
                """
            )
        ])

        self.expense_analysis_chain = (
            self.expense_analysis_prompt
            | self.llm
            | StrOutputParser()
        )

        # -----------------------------------------
        # 2. Financial Advice Chain
        # -----------------------------------------

        self.advice_prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                """
                You are a financial analysis assistant
                for an Indian ERP application.

                Analyze only the financial data provided.

                Rules:
                - Use Indian Rupees (INR).
                - Do not invent financial figures.
                - Do not invent historical comparisons.
                - Give practical recommendations.
                - Clearly distinguish facts from suggestions.
                """
            ),
            (
                "human",
                """
                Financial data:
                {financial_data}

                User question:
                {question}

                Explain the company's financial position
                and suggest practical improvements.
                """
            )
        ])

        self.advice_chain = (
            self.advice_prompt
            | self.llm
            | StrOutputParser()
        )

        # -----------------------------------------
        # 3. LangChain Tools and Agent
        # -----------------------------------------

        self.tools = [
            get_financial_summary
        ]

        self.agent = create_agent(
            model=self.llm,
            tools=self.tools,
            system_prompt="""
            You are an intelligent financial assistant
            for an Indian ERP application.

            Always use Indian Rupees (INR).
            Never invent financial figures.
            Explain financial concepts clearly.
            Do not invent financial comparisons.
            """
        )

    # -----------------------------------------
    # Format Indian currency
    # -----------------------------------------

    @staticmethod
    def format_inr(amount):

        amount = round(float(amount), 2)
        sign = "-" if amount < 0 else ""
        number = f"{abs(amount):.2f}"

        integer, decimal = number.split(".")

        if len(integer) > 3:
            last_three = integer[-3:]
            remaining = integer[:-3]

            groups = []

            while len(remaining) > 2:
                groups.insert(0, remaining[-2:])
                remaining = remaining[:-2]

            if remaining:
                groups.insert(0, remaining)

            integer = ",".join(groups + [last_three])

        return f"{sign}₹{integer}.{decimal}"

    # -----------------------------------------
    # Get actual financial summary
    # -----------------------------------------

    def get_summary(self, company_id, year):

        result = get_financial_summary.invoke({
            "company_id": company_id,
            "year": year
        })

        data = json.loads(result)

        if "error" in data:
            raise ValueError(data["error"])

        return data

    # -----------------------------------------
    # Get expense breakdown from PostgreSQL
    # -----------------------------------------

    def get_expense_breakdown(self, company_id, year):

        expenses = (
            Expense.objects
            .filter(
                company_id=company_id,
                expense_date__year=year
            )
            .values("category__name")
            .annotate(total=Sum("amount"))
            .order_by("-total")
        )

        total_expenses = sum(
            float(item["total"] or 0)
            for item in expenses
        )

        if total_expenses == 0:
            return {
                "total_expenses": 0,
                "categories": [],
                "message": f"No expenses found for {year}."
            }

        categories = []

        for item in expenses:

            amount = float(item["total"] or 0)

            percentage = (
                amount / total_expenses
            ) * 100

            categories.append({
                "category": item["category__name"],
                "amount": round(amount, 2),
                "percentage": round(percentage, 2)
            })

        return {
            "year": year,
            "total_expenses": round(total_expenses, 2),
            "categories": categories
        }

    # -----------------------------------------
    # Generate Expense Analysis
    # -----------------------------------------

    def generate_expense_analysis(
        self,
        question,
        company_id=1,
        year=2026
    ):

        expense_data = self.get_expense_breakdown(
            company_id=company_id,
            year=year
        )

        if not expense_data["categories"]:
            return expense_data["message"]

        # Identify highest expense using Python
        highest_expense = max(
            expense_data["categories"],
            key=lambda item: item["amount"]
        )

        # Format verified figures using Python
        expense_summary = {
            "year": year,
            "total_expenses": self.format_inr(
                expense_data["total_expenses"]
            ),
            "highest_expense_category": (
                highest_expense["category"]
            ),
            "highest_expense_amount": self.format_inr(
                highest_expense["amount"]
            ),
            "categories": [
                {
                    "category": item["category"],
                    "amount": self.format_inr(item["amount"]),
                    "percentage": f'{item["percentage"]:.2f}%'
                }
                for item in expense_data["categories"]
            ]
        }

        return self.expense_analysis_chain.invoke({
            "question": question,
            "year": year,
            "expense_data": json.dumps(
                expense_summary,
                indent=2
            )
        })

    # -----------------------------------------
    # Simple financial questions
    # -----------------------------------------

    def ask(self, question, company_id=1):

        year_match = re.search(
            r"\b(19\d{2}|20\d{2}|21\d{2})\b",
            question
        )

        year = int(year_match.group()) if year_match else 2026

        question_lower = question.lower()

        financial_keywords = [
            "revenue",
            "income",
            "expense",
            "profit",
            "margin",
            "financial performance",
            "financial health"
        ]

        if any(word in question_lower for word in financial_keywords):

            data = self.get_summary(company_id, year)

            revenue = data["total_revenue"]
            expenses = data["total_expenses"]
            profit = data["net_profit"]
            margin = data["profit_margin"]

            if (
                "financial performance" in question_lower
                or "financial health" in question_lower
            ):
                return (
                    f"Financial summary for {year}:\n\n"
                    f"Revenue: {self.format_inr(revenue)}\n"
                    f"Expenses: {self.format_inr(expenses)}\n"
                    f"Net Profit: {self.format_inr(profit)}\n"
                    f"Profit Margin: {margin}%"
                )

            if "revenue" in question_lower or "income" in question_lower:
                return (
                    f"Your company's revenue in {year} is "
                    f"{self.format_inr(revenue)}."
                )

            if "expense" in question_lower:
                return (
                    f"Your company's total expenses in {year} are "
                    f"{self.format_inr(expenses)}."
                )

            if "margin" in question_lower:
                return (
                    f"Your company's profit margin in {year} is "
                    f"{margin}%."
                )

            if "profit" in question_lower:
                return (
                    f"Your company's net profit in {year} is "
                    f"{self.format_inr(profit)}."
                )

        response = self.agent.invoke({
            "messages": [
                {"role": "user", "content": question}
            ]
        })

        return response["messages"][-1].content

    # -----------------------------------------
    # Generate Financial Advice
    # -----------------------------------------

    def generate_financial_advice(
        self,
        question,
        company_id=1,
        year=2026
    ):

        financial_data = self.get_summary(
            company_id,
            year
        )

        financial_summary = (
            f"Financial Summary for {year}\n"
            f"Revenue: {self.format_inr(financial_data['total_revenue'])}\n"
            f"Expenses: {self.format_inr(financial_data['total_expenses'])}\n"
            f"Net Profit: {self.format_inr(financial_data['net_profit'])}\n"
            f"Profit Margin: {financial_data['profit_margin']}%"
        )

        advice = self.advice_chain.invoke({
            "financial_data": json.dumps({
                "total_revenue": financial_data["total_revenue"],
                "total_expenses": financial_data["total_expenses"],
                "net_profit": financial_data["net_profit"],
                "profit_margin": financial_data["profit_margin"]
            }),
            "question": question
        })

        return (
            financial_summary
            + "\n\nRecommendations:\n"
            + advice
        )
