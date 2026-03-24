import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";
import FirecrawlApp from "@mendable/firecrawl-js";
import { SearchDealsBody, SearchDealsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });

async function runFirecrawlSearch(query: string): Promise<string> {
  try {
    const result = await firecrawl.search(query, {
      limit: 3,
      scrapeOptions: { formats: ["markdown"] },
    });
    if (!result.success || !result.data || result.data.length === 0) {
      return `No results found for: ${query}`;
    }
    return result.data
      .map((r) => `Source: ${r.url}\n${r.markdown?.slice(0, 1000) ?? r.description ?? ""}`)
      .join("\n\n---\n\n");
  } catch (err) {
    return `Search failed for: ${query}`;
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

    const searchQuery = `${product} ${specs} ${budget}`;

    const [bestPriceResults, comparisonResults, sellerResults, issuesResults] = await Promise.all([
      runFirecrawlSearch(`best price ${searchQuery} buy online 2024 2025`),
      runFirecrawlSearch(`${searchQuery} review comparison worth buying`),
      runFirecrawlSearch(`${searchQuery} discount deal Amazon Best Buy Apple Store`),
      runFirecrawlSearch(`${searchQuery} known issues problems red flags should avoid`),
    ]);

    const prompt = `You are DealWhisperer, an expert buying assistant. Analyze these search results and return a structured JSON response.

Product: ${product}
Specs: ${specs}
Budget: ${budget}

Search Results:

## Best Price Results:
${bestPriceResults}

## Comparison/Review Results:
${comparisonResults}

## Seller/Discount Results:
${sellerResults}

## Known Issues/Red Flags:
${issuesResults}

Based on these results, return ONLY valid JSON with this exact structure (no markdown, no explanation):
{
  "bestDeal": {
    "platform": "Amazon/Best Buy/Apple Store/etc",
    "price": "$X,XXX",
    "url": "https://...",
    "description": "Brief description of what's included"
  },
  "alternatives": [
    {
      "platform": "Platform name",
      "price": "$X,XXX",
      "url": "https://...",
      "description": "Why this is a good alternative"
    },
    {
      "platform": "Platform name",
      "price": "$X,XXX",
      "url": "https://...",
      "description": "Why this is a good alternative"
    }
  ],
  "score": 8,
  "redFlags": [
    "First specific red flag or concern",
    "Second specific red flag or concern"
  ],
  "negotiationLine": "Exact phrase the user can say to get a better deal",
  "summary": "2-3 sentence summary of the deal landscape"
}

Rules:
- score is 1-10 based on value for money
- negotiationLine should be a specific, ready-to-use phrase
- redFlags should be specific and actionable
- If you can't find real prices, say "Check current prices" for the price field
- Always return exactly 2 alternatives and exactly 2 red flags`;

    const response = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const textContent = response.content.find((c) => c.type === "text");
    if (!textContent || textContent.type !== "text") {
      res.status(500).json({ error: "No response from AI" });
      return;
    }

    let dealData;
    try {
      const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        dealData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found");
      }
    } catch {
      dealData = {
        bestDeal: {
          platform: "Check retailers",
          price: "Check current prices",
          url: "",
          description: `Best deal for ${product} ${specs}`,
        },
        alternatives: [
          {
            platform: "Amazon",
            price: "Check current prices",
            url: "https://amazon.com",
            description: "Often has competitive pricing and fast shipping",
          },
          {
            platform: "Best Buy",
            price: "Check current prices",
            url: "https://bestbuy.com",
            description: "Trade-in deals and student discounts available",
          },
        ],
        score: 7,
        redFlags: [
          "Prices fluctuate frequently — check multiple sources",
          "Verify warranty terms before purchasing",
        ],
        negotiationLine: `I found this ${product} for less at [competitor]. Can you match that price or offer a discount?`,
        summary: `${product} with ${specs} is a solid choice within your ${budget} budget. Compare prices across multiple retailers for the best deal.`,
      };
    }

    const result = SearchDealsResponse.parse(dealData);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Search error");
    res.status(500).json({ error: "Failed to search for deals" });
  }
});

export default router;
