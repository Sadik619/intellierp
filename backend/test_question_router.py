import os
import django

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "config.settings"
)

django.setup()

from finance.services.question_router import ERPQuestionRouter

router = ERPQuestionRouter()

questions = [
    "What is my revenue?",
    "What are my total expenses?",
    "What is my net profit?",
    "How can I improve my company's financial performance?",
    "Explain what profit margin means.",
    "How can I reduce expenses?"
]

for question in questions:

    print("\nQuestion:", question)

    result = router.route_question(
        question,
        company_id=1,
        year=2026
    )

    print("Selected route:", result["route"])
    print("Answer:", result["answer"])

    print("-" * 60)
    