from finance.services.langchain_service import LangChainService

ai = LangChainService()

questions = [
    "What is profit margin?",
    "What is revenue?",
    "What is the difference between revenue and profit?",
]

for question in questions:

    print("\nQuestion:", question)

    answer = ai.generate_response(question)

    print("\nAI Response:", answer)
    print("-" * 50)