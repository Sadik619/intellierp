
import re


class FinancialEvidenceService:

    METRIC_PATTERNS = {
        "net_profit": [
            r"\bnet profit after tax\b",
            r"\bnet profit\b",
            r"\bprofit after tax\b"
        ],
        "revenue": [
            r"\btotal revenue\b",
            r"\brevenue\b"
        ],
        "income": [
            r"\btotal income\b",
            r"\bincome\b"
        ],
        "expenses": [
            r"\btotal operating expenses\b",
            r"\btotal expenses\b",
            # r"\bexpenses\b"
        ],
        "salary": [
            r"\bemployee salaries\b",
            r"\bsalaries\b"
        ],
        "rent": [
            r"\boffice rent\b",
            r"\brent\b"
        ],
        "marketing": [
            r"\bmarketing and sales\b",
            r"\bmarketing\b"
        ],
        "electricity": [
            r"\belectricity expenses?\b",
            r"\bpower bill\b"
        ],
        "other_expenses": [
    r"\bother expenses\b"
],
    }

    @staticmethod
    def extract_year(text):

        patterns = [
            r"\bFY\s*(20\d{2})\s*[-–/]\s*(\d{2,4})\b",
            r"\bfinancial year\s*(20\d{2})\b",
            r"\bFY\s*(20\d{2})\b",
            r"\b(20\d{2})\b"
        ]

        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)

            if match:
                return f"FY{match.group(1)}"

        return None

    @staticmethod
    def extract_amount(text):

        # Supports INR 8,400,000, Rs. 8,400,000,
        # ₹8,400,000 and table values such as 1,875,000.
        patterns = [
            r"(?:INR|Rs\.?|₹)\s*([\d,]+(?:\.\d+)?)",
            r"([\d,]+(?:\.\d+)?)\s*(?:INR|Rs\.?|₹)",
        ]

        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)

            if match:
                return float(match.group(1).replace(",", ""))

        # Table rows may have no currency symbol.
        match = re.search(
            r"\b([\d]{1,3}(?:,[\d]{3})+)\b",
            text
        )

        if match:
            return float(match.group(1).replace(",", ""))

        return None

    @classmethod
    def identify_metric(cls, text):

        text = text.lower()

        # Specific metrics first to avoid confusing
        # net profit with general profit.
        priority = [
        "net_profit",
        "electricity",
        "salary",
        "rent",
        "marketing",
        "revenue",
        "expenses",
         "income",
        ]

        for metric in priority:
            for pattern in FinancialEvidenceService.METRIC_PATTERNS[metric]:
                if re.search(pattern, text, re.IGNORECASE):
                    return metric

        return None

    @classmethod
    def extract_from_documents(cls, documents):

        evidence_records = []

        for document in documents:

            document_id = document["document_id"]
            document_name = document["document_name"]
            chunks = document["chunks"]

            # Combine chunks belonging to the same document.
            full_text = "\n".join(
                chunk["content"] for chunk in chunks
            )

            financial_year = cls.extract_year(full_text)

            # Process individual lines and sentences.
            segments = re.split(
                r"\n+|(?<=[.!?])\s+|;\s*",
                full_text
            )

            for segment in segments:

                metric = cls.identify_metric(segment)
                print("\n--- SEGMENT DEBUG ---")
                print("TEXT:", segment)
                print("METRIC:", metric)


                if not metric:
                    continue

                amount = cls.extract_amount(segment)
                print("AMOUNT:", amount)

                if amount is None:
                    continue

                if not financial_year:
                    continue

                record = {
                    "document_id": document_id,
                    "document_name": document_name,
                    "financial_year": financial_year,
                    "metric": metric,
                    "amount": amount,
                    "currency": "INR",
                    "evidence_text": segment.strip()
                }

                evidence_records.append(record)

        # Remove duplicate records caused by overlapping chunks
        unique_records = []
        seen_records = set()

        for record in evidence_records:
            key = (
                record["document_id"],
                record["financial_year"],
                record["metric"],
                record["amount"]
            )

            if key not in seen_records:
                seen_records.add(key)
                unique_records.append(record)

        return unique_records
