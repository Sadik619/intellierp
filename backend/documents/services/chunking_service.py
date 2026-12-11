
from langchain_text_splitters import RecursiveCharacterTextSplitter


class DocumentChunkingService:

    CHUNK_SIZE = 1000
    CHUNK_OVERLAP = 200

    @classmethod
    def split_text(cls, text):

        if not text or not text.strip():
            return []

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=cls.CHUNK_SIZE,
            chunk_overlap=cls.CHUNK_OVERLAP,
            separators=[
                "\n\n",
                "\n",
                ". ",
                " ",
                ""
            ]
        )

        chunks = splitter.split_text(text)

        return [
            {
                "chunk_index": index,
                "content": chunk
            }
            for index, chunk in enumerate(chunks)
        ]
