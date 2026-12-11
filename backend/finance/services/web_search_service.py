
from ddgs import DDGS


class WebSearchService:

    BACKEND = "bing"

    @staticmethod
    def search_web(query, max_results=5):
        try:
            if not query or not query.strip():
                return {
                    "success": False,
                    "results": [],
                    "message": "Search query is required."
                }

            with DDGS() as ddgs:
                search_results = list(
                    ddgs.text(
                        query.strip(),
                        max_results=max_results,
                        backend=WebSearchService.BACKEND
                    )
                )

            results = []

            for item in search_results:
                url = item.get("href", "")

                # Ignore Bing advertisement links
                if "bing.com/aclick" in url:
                    continue

                results.append({
                    "title": item.get("title", ""),
                    "url": url,
                    "snippet": item.get("body", "")
                })

            return {
                "success": True,
                "query": query,
                "total_results": len(results),
                "results": results,
                "message": "Web search completed successfully."
            }

        except Exception as error:
            return {
                "success": False,
                "results": [],
                "message": str(error)
            }
