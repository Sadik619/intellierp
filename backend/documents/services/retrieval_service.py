
from pgvector.django import CosineDistance

from documents.models import DocumentChunk
from documents.services.embedding_service import EmbeddingService


class DocumentRetrievalService:

    @staticmethod
    def search_similar_chunks(question, company_id, limit=5):

        query_embedding = EmbeddingService.generate_embedding(question)

                
        results = (
            DocumentChunk.objects
            .filter(document__company_id=company_id)
            .select_related("document")
            .annotate(
                distance=CosineDistance(
                    "embedding",
                    query_embedding
                )
            )
            .filter(distance__lte=0.45)  # Relevance filter
            .order_by("distance")[:limit]
        )

        return [
            {
                "document_id": chunk.document_id,
                "document_name": chunk.document.name,
                "chunk_index": chunk.chunk_index,
                "content": chunk.content,
                "distance": float(chunk.distance)
            }
            for chunk in results
        ]
