
from pypdf import PdfReader
from django.db import transaction

from documents.models import Document, DocumentChunk
from documents.services.chunking_service import DocumentChunkingService
from documents.services.embedding_service import EmbeddingService


class DocumentProcessingService:

    @staticmethod
    def extract_pdf_text(document):

        with document.file.open("rb") as pdf_file:
            reader = PdfReader(pdf_file)

            pages = []

            for page_number, page in enumerate(reader.pages, start=1):
                text = page.extract_text() or ""

                if text.strip():
                    pages.append(text)

        return "\n\n".join(pages)

    @classmethod
    def process_document(cls, document_id):

        document = Document.objects.get(id=document_id)

        # 1. Extract PDF text
        extracted_text = cls.extract_pdf_text(document)

        if not extracted_text.strip():
            raise ValueError(
                "No extractable text found in this PDF."
            )

        # 2. Split text into chunks
        chunks = DocumentChunkingService.split_text(
            extracted_text
        )

        if not chunks:
            raise ValueError("No text chunks generated.")

        # 3. Generate embeddings
        chunk_objects = []

        for chunk in chunks:

            vector = EmbeddingService.generate_embedding(
                chunk["content"]
            )

            chunk_objects.append(
                DocumentChunk(
                    document=document,
                    chunk_index=chunk["chunk_index"],
                    content=chunk["content"],
                    embedding=vector
                )
            )

        # 4. Save chunks and vectors in PostgreSQL
        with transaction.atomic():

            DocumentChunk.objects.filter(
                document=document
            ).delete()

            DocumentChunk.objects.bulk_create(
                chunk_objects
            )

        return {
            "document_id": document.id,
            "document_name": document.name,
            "total_chunks": len(chunk_objects),
            "embedding_dimensions": 768,
            "status": "processed"
        }
