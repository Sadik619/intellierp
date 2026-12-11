import os
import django

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "config.settings"
)

django.setup()

from finance.services.financial_agent import FinancialAgent

agent = FinancialAgent()

questions = [
    "What is my company's revenue in 2026?",
    "What are my total expenses?",
    "What is my net profit?",
    "What is my profit margin?",
    "Explain my company's financial performance."
]

for question in questions:

    print("\nQuestion:", question)

    answer = agent.ask(question)

    print("\nAI Answer:", answer)

    print("-" * 60)