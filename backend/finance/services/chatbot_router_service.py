
class ChatbotRouterService:

    FINANCIAL_KEYWORDS = [
    "our income",
    "total income",
    "our expenses",
    "total expenses",
    "expenses",
    "reduce expenses",
    "expense reduction",
    "cost reduction",
    "our costs",
    "our profit",
    "net profit",
    "profit margin",
    "profitability",
    "expense category",
    "financial data",
    "company revenue",
    "our revenue",
    "purchase amount",
    "sales amount",
    "our financial"
]

    WEB_KEYWORDS = [
        "latest",
        "current",
        "today",
        "news",
        "trends",
        "market",
        "industry",
        "logistics",
        "supply chain",
        "government",
        "regulations",
        "technology",
        "2026"
    ]

    @classmethod
    def classify_question(cls, question):

        question = question.lower().strip()

        financial_match = any(
            keyword in question
            for keyword in cls.FINANCIAL_KEYWORDS
        )

        web_match = any(
            keyword in question
            for keyword in cls.WEB_KEYWORDS
        )

        if financial_match and web_match:
            return {
                "success": True,
                "question": question,
                "route": "both",
                "message": "Question requires financial data and internet information."
            }

        elif financial_match:
            return {
                "success": True,
                "question": question,
                "route": "finance",
                "message": "Question requires company financial information."
            }

        elif web_match:
            return {
                "success": True,
                "question": question,
                "route": "web",
                "message": "Question requires internet information."
            }

        else:
            return {
                "success": True,
                "question": question,
                "route": "general",
                "message": "Question requires general AI assistance."
            }