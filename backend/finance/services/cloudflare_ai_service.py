
import os
import re
import requests


class CloudflareAIService:

    MODEL_NAME = os.getenv(
        "CLOUDFLARE_MODEL",
        "@cf/meta/llama-3.1-8b-instruct"
    )

    TIMEOUT = 120

    @classmethod
    def generate_response(cls, prompt):

        account_id = os.getenv("CLOUDFLARE_ACCOUNT_ID")
        api_token = os.getenv("CLOUDFLARE_API_TOKEN")

        if not account_id or not api_token:
            raise ValueError(
                "Cloudflare Account ID or API token is missing."
            )

        url = (
            f"https://api.cloudflare.com/client/v4/accounts/"
            f"{account_id}/ai/run/{cls.MODEL_NAME}"
        )

        headers = {
            "Authorization": f"Bearer {api_token}",
            "Content-Type": "application/json",
        }

        payload = {
            "prompt": prompt,
            "max_tokens": 1024,
            "temperature": 0.2,
        }

        try:
            response = requests.post(
                url,
                headers=headers,
                json=payload,
                timeout=cls.TIMEOUT,
            )

            response.raise_for_status()

            data = response.json()

            if not data.get("success"):
                raise RuntimeError(
                    f"Cloudflare AI error: {data.get('errors')}"
                )

            result = data.get("result", {})
            answer = result.get("response", "")

            if not answer:
                raise RuntimeError(
                    "Cloudflare returned an empty AI response."
                )

            answer = answer.strip()

            # Remove unwanted LaTeX document markers.
            answer = re.sub(
                r"\\(?:begin|end)\{document\}",
                "",
                answer
            )

            return answer.strip()

        except requests.RequestException as error:
            raise RuntimeError(
                f"Cloudflare API request failed: {error}"
            ) from error
