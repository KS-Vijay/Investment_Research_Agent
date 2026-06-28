import { tavily } from "@tavily/core";

/**
 * Searches the web using the Tavily Search API.
 * Reads the TAVILY_API_KEY from environment variables.
 * Gracefully returns an empty list in case of errors.
 */
export async function tavilySearch(query: string): Promise<{ title: string; snippet: string; url: string }[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    console.warn("TAVILY_API_KEY is not set. Returning empty search results.");
    return [];
  }

  try {
    const client = tavily({ apiKey });
    const response = await client.search(query, {
      maxResults: 5
    });

    if (!response || !response.results) {
      return [];
    }

    return response.results.map((result: any) => ({
      title: result.title || "Untitled Search Result",
      snippet: result.content || result.snippet || "",
      url: result.url || ""
    }));
  } catch (error) {
    console.error(`Tavily search failed for query "${query}":`, error);
    return [];
  }
}
