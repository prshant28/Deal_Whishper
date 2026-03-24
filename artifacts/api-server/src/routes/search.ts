import { Router, type IRouter } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import FirecrawlApp from "@mendable/firecrawl-js";
import { SearchDealsBody, SearchDealsResponse } from "@workspace/api-zod";

const router: IRouter = Router();
const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });

async function runSearch(query: string): Promise<string> {
  try {
    const result = await firecrawl.search(query, {
      limit: 6,
      scrapeOptions: { formats: ["markdown"] },
    });
    if (!result.success || !result.data || result.data.length === 0) {
      return `No results found for: ${query}`;
    }
    return result.data
      .map((r) => `URL: ${r.url}\nTitle: ${r.title ?? ""}\n${(r.markdown ?? r.description ?? "").slice(0, 2000)}`)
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
    const fullQuery = [product, specs].filter(Boolean).join(" ").trim();
    const encoded = encodeURIComponent(fullQuery);

    // 4 parallel high-quality searches — no year in queries to avoid "future date" errors
    const [amazonResults, retailerResults, priceCompareResults, reviewResults] = await Promise.all([
      // Direct Amazon search - often returns current listing prices
      runSearch(`${fullQuery} buy price -site:reddit.com`),
      // Best Buy + Walmart pricing
      runSearch(`"${fullQuery}" price "in stock" bestbuy OR walmart`),
      // Price comparison sites - very reliable for actual prices
      runSearch(`${fullQuery} price comparison cheapest -forum -reddit -quora`),
      // Expert reviews for red flags
      runSearch(`"${fullQuery}" review pros cons worth buying`),
    ]);

    const prompt = `You are DealWhisperer, a world-class product pricing and deal intelligence AI. 
Today's task: analyze these live web search results and return a structured buying report.

PRODUCT: ${fullQuery}
BUDGET: ${budget || "flexible"}

=== LIVE SEARCH DATA ===

[AMAZON & GENERAL PRICING]
${amazonResults}

[BEST BUY / WALMART PRICING]  
${retailerResults}

[PRICE COMPARISON SITES]
${priceCompareResults}

[REVIEWS & EXPERT OPINIONS]
${reviewResults}

=== YOUR TASK ===
Extract REAL data from the search results above. Rules:
- If you find a dollar amount in the results (like "$799", "starts at $1,299", "was $999 now $849"), USE IT as the price
- Extract real URLs from the result sources
- The searches above are real results — extract prices even if the date seems unusual
- Always provide 3 options: best deal, mid-range alternative, budget/refurbished option
- If you can't find a specific price, use "from $[estimate based on market]" or "Check retailer"
- Red flags should be specific issues found in reviews (battery life, build quality, etc.)

Return EXACTLY this JSON (no markdown, no extra text):
{
  "bestDeal": {
    "platform": "Best retailer name (Amazon/Best Buy/Walmart/B&H/Costco/etc)",
    "price": "Exact price string (e.g. '$1,099') or 'Check retailer for latest price'",
    "url": "Real clickable URL from search results, or https://www.amazon.com/s?k=${encoded}",
    "description": "What makes this the best value: included accessories, warranty, any active coupon, Prime shipping, etc."
  },
  "alternatives": [
    {
      "platform": "Second best retailer or slightly different model",
      "price": "Price from results",
      "url": "Real URL or https://www.bestbuy.com/site/searchpage.jsp?st=${encoded}",
      "description": "Why consider this: price difference, extra perks, different specs"
    },
    {
      "platform": "Budget/Refurbished option (eBay/Back Market/Amazon Renewed/Costco)",
      "price": "Lower price or 'Check for open-box deals'",
      "url": "https://www.ebay.com/sch/i.html?_nkw=${encoded}",
      "description": "Save money with certified refurbished or open-box — great for budget buyers"
    }
  ],
  "score": 8,
  "redFlags": [
    "Specific issue from reviews (e.g. 'Battery life reported at only 6 hours under load')",
    "Another specific concern (e.g. 'Throttling issues reported when gaming for extended periods')",
    "Pricing note (e.g. 'Price has increased 15% vs last quarter — consider waiting for a sale')"
  ],
  "negotiationLine": "I found the [product] at [Competitor] for $[X]. Can you match that price and throw in a [relevant accessory like case/warranty/cable]?",
  "summary": "Direct 2-3 sentence verdict: Is this a good price right now? Is it worth buying today vs waiting? What's the single best action the buyer should take?"
}

Scoring (1-10): 9-10=exceptional buy now, 7-8=good deal, 5-6=wait for sale, 3-4=poor value, 1-2=avoid.

Return ONLY valid JSON.`;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.15,
        maxOutputTokens: 2048,
      },
    });

    const responseText = result.text ?? "";
    let dealData;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      dealData = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
    } catch {
      dealData = buildFallback(fullQuery, budget || "", encoded);
    }

    if (typeof dealData.score !== "number" || dealData.score < 1 || dealData.score > 10) {
      dealData.score = 7;
    }
    if (!Array.isArray(dealData.redFlags)) dealData.redFlags = [];
    if (!Array.isArray(dealData.alternatives)) dealData.alternatives = [];

    const searchResult = SearchDealsResponse.parse(dealData);
    res.json(searchResult);
  } catch (err) {
    req.log.error({ err }, "Search error");
    res.status(500).json({ error: "Failed to search for deals" });
  }
});

function buildFallback(product: string, budget: string, encoded: string) {
  return {
    bestDeal: {
      platform: "Amazon",
      price: "Check current price",
      url: `https://www.amazon.com/s?k=${encoded}`,
      description: `Search for ${product} on Amazon — largest selection, fast Prime shipping, and reliable returns.`,
    },
    alternatives: [
      {
        platform: "Best Buy",
        price: "Check current price",
        url: `https://www.bestbuy.com/site/searchpage.jsp?st=${encoded}`,
        description: "Price match guarantee + in-store pickup. Excellent for Geek Squad support.",
      },
      {
        platform: "eBay / Back Market",
        price: "Up to 40% off — refurbished",
        url: `https://www.ebay.com/sch/i.html?_nkw=${encoded}`,
        description: "Certified refurbished options available. Great savings with manufacturer warranty.",
      },
    ],
    score: 7,
    redFlags: [
      "Always verify seller ratings before purchasing from third-party marketplace sellers.",
      "Check return window — some products have restocking fees or short return periods.",
      "Compare prices across retailers before purchasing — price fluctuates frequently.",
    ],
    negotiationLine: `"I've seen ${product} listed for less at a competitor. Can you match that price or include a free accessory?"`,
    summary: `${product} is available across multiple major retailers${budget ? ` within a ${budget} budget` : ""}. Compare prices across Amazon, Best Buy, and Walmart before purchasing. Check for active promo codes — they can save 5–15%.`,
  };
}

export default router;
