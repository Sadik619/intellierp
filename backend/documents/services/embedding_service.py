
import requests
from django.conf import settings

class EmbeddingService:

    MODEL_NAME = "nomic-embed-text"
    OLLAMA_URL = "http://host.docker.internal:11434/api/embed"

    @classmethod
    def generate_embedding(cls, text):

        if not text or not text.strip():
            raise ValueError("Text cannot be empty")

        response = requests.post(
            cls.OLLAMA_URL,
            json={
                "model": cls.MODEL_NAME,
                "input": text
            },
            timeout=120
        )

        response.raise_for_status()

        data = response.json()
        embedding = data["embeddings"][0]

        if len(embedding) != 768:
            raise ValueError(
                f"Expected 768 dimensions, got {len(embedding)}"
            )

        return embedding