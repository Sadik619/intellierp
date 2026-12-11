from langchain_ollama import ChatOllama


class ChatOllamaService:

    def __init__(self):
        self.llm = ChatOllama(
            model="llama3.2:1b",
            temperature=0.2,
        )

    def ask(self, question):
        response = self.llm.invoke(question)

        return response.content