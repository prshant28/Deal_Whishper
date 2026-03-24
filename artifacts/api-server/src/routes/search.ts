import { Router, type IRouter } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import FirecrawlApp from "@mendable/firecrawl-js";
import { SearchDealsBody, SearchDealsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });

async function runSearch(query: string): Promise<string> {
  try {
    const result = await firecrawl.search(query, {
      limit: 5,
      scrapeOptions: { formats: ["markdown"] },
    });
    if (!result.success || !result.data || result.data.length === 0) {
      return `No results found for: ${query}`;
    }
    return result.data
      .map((r) => `Source: ${r.url}\nTitle: ${r.title ?? ""}\n${(r.markdown ?? r.description ?? "").slice(0, 1500)}`)
      .join("\n\n---\n\n");
  } catch (e) {
    return `Search unavailable for: ${query}`;
  }
}

router.post("/search", async (req, res) => {
  try {
    const parsed = SearchDealsBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { product, specs, budget } = parsed.data;
    const fullQuery = `${product} ${specs}`.trim();
    const year = new Date().getFullYear();

    // Run 4 highly targeted parallel Firecrawl searches
    const [priceResults, retailerResults, reviewResults, issuesResults] = await Promise.all([
      runSearch(`"${fullQuery}" price USD site:amazon.com OR site:bestbuy.com OR site:walmart.com ${year}`),
      runSearch(`buy "${fullQuery}" cheapest price discount sale ${year} USD`),
      runSearch(`"${fullQuery}" review pros cons should you buy ${year}`),
      runSearch(`"${fullQuery}" problems issues complaints reliability ${year}`),
    ]);

    const prompt = `You are DealWhisperer, a world-class deal analysis AI. Analyze these live web search results and produce a buying intelligence report.

PRODUCT: ${fullQuery}
BUDGET: ${budget || "flexible"}
DATE: ${new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}

=== LIVE SEARCH RESULTS ===

## PRICE SEARCH (Amazon/BestBuy/Walmart):
${priceResults}

## RETAILER & DISCOUNT SEARCH:
${retailerResults}

## REVIEW SEARCH:
${reviewResults}

## ISSUES SEARCH:
${issuesResults}

=== TASK ===
Based on the above search results, extract REAL prices, REAL URLs, and REAL facts.
IMPORTANT: If you can see actual prices in the results (e.g. "$999", "starting at $1,299"), use them.
If a real price isn't visible, use "Check current price" — never make up a number.

Return EXACTLY this JSON structure:
{
  "bestDeal": {
    "platform": "Name of the best retailer found (Amazon/Best Buy/Walmart/B&H/etc)",
    "price": "Exact price string from search results (e.g. '$1,099') or 'Check current price'",
    "url": "Real URL from search results, or empty string",
    "description": "What's included, any coupon/deal mentioned, why this is the best option"
  },
  "alternatives": [
    {
      "platform": "Second retailer or alternative model",
      "price": "Price from results or 'Check price'",
      "url": "Real URL or empty string",
      "description": "Why this is a good alternative (key difference)"
    },
    {
      "platform": "Third option",
      "price": "Price from results or 'Check price'",
      "url": "Real URL or empty string",
      "description": "Why this is a good alternative (refurbished/different spec/etc)"
    }
  ],
  "score": 7,
  "redFlags": [
    "Specific real issue from search results",
    "Another specific real issue"
  ],
  "negotiationLine": "Ready-to-say phrase: 'I found [product] at [Competitor] for $X less. Can you match that and include [relevant accessory]?'",
  "summary": "2-3 sentence market analysis: current price fairness, buying timing, and clear recommendation"
}

Scoring guide (1-10):
- 9-10: Exceptional value, buy now
- 7-8: Good deal, worth it
- 5-6: Average, consider waiting for a sale
- 3-4: Poor value, look for alternatives
- 1-2: Avoid, major issues found

Return ONLY valid JSON. No markdown, no extra text.`;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
        maxOutputTokens: 2048,
      },
    });

    const responseText = result.text ?? "";

    let dealData;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      dealData = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
    } catch {
      dealData = buildFallback(fullQuery, budget || "");
    }

    // Ensure score is within range
    if (typeof dealData.score !== "number" || dealData.score < 1 || dealData.score > 10) {
      dealData.score = 7;
    }

    const searchResult = SearchDealsResponse.parse(dealData);
    res.json(searchResult);
  } catch (err) {
    req.log.error({ err }, "Search error");
    res.status(500).json({ error: "Failed to search for deals" });
  }
});

function buildFallback(product: string, budget: string) {
  const encoded = encodeURIComponent(product);
  return {
    bestDeal: {
      platform: "Amazon",
      price: "Check current price",
      url: `https://www.amazon.com/s?k=${encoded}`,
      description: `Search for ${product} on Amazon — often has the best price with Prime shipping.`,
    },
    alternatives: [
      {
        platform: "Best Buy",
        price: "Check current price",
        url: `https://www.bestbuy.com/site/searchpage.jsp?st=${encoded}`,
        description: "Excellent for in-store pickup, price-match guarantee, and Geek Squad support.",
      },
      {
        platform: "Walmart / B&H Photo",
        price: "Check current price",
        url: `https://www.walmart.com/search?q=${encoded}`,
        description: "Good for budget options, bundles, and open-box / refurbished savings.",
      },
    ],
    score: 7,
    redFlags: [
      "Always verify seller ratings before purchasing from third-party marketplace sellers.",
      "Check the return window — some products have restocking fees or short return periods.",
    ],
    negotiationLine: `"I've seen ${product} listed for less at a competitor. Can you match that price or include a free accessory?"`,
    summary: `${product} is available across multiple major retailers${budget ? ` within a ${budget} budget` : ""}. Compare prices and check for active promotions before purchasing. Always verify warranty coverage.`,
  };
}

export default router;
