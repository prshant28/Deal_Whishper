import { Router, type IRouter } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import FirecrawlApp from "@mendable/firecrawl-js";
import { SearchDealsBody, SearchDealsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });

async function runSearch(query: string): Promise<string> {
  try {
    const result = await firecrawl.search(query, {
      limit: 4,
      scrapeOptions: { formats: ["markdown"] },
    });
    if (!result.success || !result.data || result.data.length === 0) {
      return `No results found for: ${query}`;
    }
    return result.data
      .map((r) => `Source: ${r.url}\nTitle: ${r.title ?? ""}\n${(r.markdown ?? r.description ?? "").slice(0, 1200)}`)
      .join("\n\n---\n\n");
  } catch {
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

    // Run 4 parallel Firecrawl searches
    const [bestPriceResults, comparisonResults, sellerResults, issuesResults] = await Promise.all([
      runSearch(`best price ${fullQuery} buy online 2024 2025 USD`),
      runSearch(`${fullQuery} review comparison is it worth buying`),
      runSearch(`${fullQuery} discount deal coupon Amazon eBay Walmart BestBuy`),
      runSearch(`${fullQuery} problems issues complaints known defects avoid`),
    ]);

    const prompt = `You are DealWhisperer, a world-class buying intelligence agent. Analyze these real web search results and extract actionable buying intelligence.

PRODUCT BEING SEARCHED: ${fullQuery}
BUYER BUDGET: ${budget || "flexible"}

=== SEARCH RESULTS ===

## 1. BEST PRICE SEARCH:
${bestPriceResults}

## 2. REVIEW & COMPARISON SEARCH:
${comparisonResults}

## 3. SELLER & DISCOUNT SEARCH:
${sellerResults}

## 4. ISSUES & RED FLAGS SEARCH:
${issuesResults}

=== TASK ===
Based ONLY on the above search results, return a single JSON object. Extract real prices, real URLs, and real facts from the results. Do NOT make up information.

Return ONLY valid JSON with this exact structure:
{
  "bestDeal": {
    "platform": "Amazon / Best Buy / Walmart / eBay / etc (real retailer from results)",
    "price": "$X,XXX (real price from results, or 'Check current price' if not found)",
    "url": "https://real-url-from-search-results (or empty string if not found)",
    "description": "What exactly is included, any active deal or discount mentioned"
  },
  "alternatives": [
    {
      "platform": "Second best retailer",
      "price": "$X,XXX or 'Check price'",
      "url": "https://url or empty string",
      "description": "Why this is a good alternative option"
    },
    {
      "platform": "Third option or different model/variant",
      "price": "$X,XXX or 'Check price'",
      "url": "https://url or empty string",
      "description": "Why this is a good alternative option"
    }
  ],
  "score": 8,
  "redFlags": [
    "Specific issue #1 found in search results (real, actionable)",
    "Specific issue #2 found in search results (real, actionable)"
  ],
  "negotiationLine": "Exact ready-to-use phrase the buyer can say to a salesperson or seller to get a better price — make it specific, confident, and persuasive",
  "summary": "2-3 sentences analyzing the current market for this product, whether the price is fair, and the overall buying recommendation"
}

Rules:
- score: 1-10 based on value-for-money relative to budget
- Score 9-10: Exceptional deal, buy immediately
- Score 7-8: Good deal, worth buying
- Score 5-6: Average, wait for better deal
- Score 1-4: Poor value, avoid or wait
- negotiationLine: Must be specific and usable in a real conversation, e.g. "I saw this exact model for $X at [Competitor]. Can you match that price or throw in [accessory]?"
- redFlags: Must be specific issues from the search results, not generic advice
- Return exactly 2 alternatives and exactly 2 red flags`;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.3,
        maxOutputTokens: 2048,
      },
    });

    const responseText = result.text ?? "";

    let dealData;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      dealData = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
    } catch {
      dealData = {
        bestDeal: {
          platform: "Multiple Retailers",
          price: "Check current prices",
          url: "",
          description: `Best deal for ${fullQuery} within ${budget} budget. Search results were processed.`,
        },
        alternatives: [
          {
            platform: "Amazon",
            price: "Check current prices",
            url: `https://amazon.com/s?k=${encodeURIComponent(fullQuery)}`,
            description: "Competitive pricing, fast shipping, easy returns",
          },
          {
            platform: "Best Buy / Walmart",
            price: "Check current prices",
            url: `https://bestbuy.com/site/searchpage.jsp?st=${encodeURIComponent(fullQuery)}`,
            description: "In-store pickup available, price match guarantee",
          },
        ],
        score: 7,
        redFlags: [
          "Verify the seller reputation before purchasing from third-party sellers",
          "Check return policy and warranty terms before completing purchase",
        ],
        negotiationLine: `I've been comparing prices online and found ${fullQuery} for less elsewhere. Can you offer me a better price or add an accessory to sweeten the deal?`,
        summary: `${fullQuery} is currently available within your ${budget} budget. Check multiple retailers and compare warranties before purchasing.`,
      };
    }

    const searchResult = SearchDealsResponse.parse(dealData);
    res.json(searchResult);
  } catch (err) {
    req.log.error({ err }, "Search error");
    res.status(500).json({ error: "Failed to search for deals" });
  }
});

export default router;
