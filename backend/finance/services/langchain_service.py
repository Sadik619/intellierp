
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser


class LangChainService:

    def __init__(self):

        self.llm = ChatOllama(
            model="llama3.2:1b",
            temperature=0.3,
        )

        self.prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                """
                You are an intelligent financial assistant
                for an ERP application.

                Explain financial concepts in simple language.
                Give practical business examples.
                Keep answers clear and structured.
                """
            ),
            ("human", "{question}"),
        ])

        self.parser = StrOutputParser()

        self.chain = self.prompt | self.llm | self.parser

    def generate_response(self, question):

        response = self.chain.invoke({
            "question": question
        })

        return response
