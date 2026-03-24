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

// Detect currency info from budget string
function parseCurrency(budget: string): { code: string; symbol: string; local: boolean } {
  if (budget.includes("GBP") || budget.includes("£")) return { code: "GBP", symbol: "£", local: true };
  if (budget.includes("EUR") || budget.includes("€")) return { code: "EUR", symbol: "€", local: true };
  if (budget.includes("INR") || budget.includes("₹")) return { code: "INR", symbol: "₹", local: true };
  if (budget.includes("CAD") || budget.includes("CA$")) return { code: "CAD", symbol: "CA$", local: true };
  if (budget.includes("AUD") || budget.includes("A$")) return { code: "AUD", symbol: "A$", local: true };
  if (budget.includes("JPY") || budget.includes("¥")) return { code: "JPY", symbol: "¥", local: true };
  if (budget.includes("SGD") || budget.includes("S$")) return { code: "SGD", symbol: "S$", local: true };
  if (budget.includes("AED")) return { code: "AED", symbol: "AED", local: true };
  if (budget.includes("SAR")) return { code: "SAR", symbol: "SAR", local: true };
  if (budget.includes("BRL") || budget.includes("R$")) return { code: "BRL", symbol: "R$", local: true };
  if (budget.includes("MXN") || budget.includes("MX$")) return { code: "MXN", symbol: "MX$", local: true };
  if (budget.includes("KRW") || budget.includes("₩")) return { code: "KRW", symbol: "₩", local: true };
  if (budget.includes("CNY")) return { code: "CNY", symbol: "¥", local: true };
  if (budget.includes("ZAR")) return { code: "ZAR", symbol: "R", local: true };
  if (budget.includes("TRY") || budget.includes("₺")) return { code: "TRY", symbol: "₺", local: true };
  return { code: "USD", symbol: "$", local: false };
}

// Get the right retailer search terms per currency/country
function getRetailers(currencyCode: string): { main: string; secondary: string; compare: string } {
  switch (currencyCode) {
    case "GBP": return { main: "currys.co.uk OR johnlewis.com OR amazon.co.uk", secondary: "argos.co.uk OR box.co.uk OR very.co.uk", compare: "pricespy.co.uk OR idealo.co.uk OR reevoo.com" };
    case "EUR": return { main: "amazon.de OR amazon.fr OR mediamarkt.de", secondary: "saturn.de OR fnac.com OR coolblue.nl", compare: "idealo.de OR geizhals.at OR pricerunner.de" };
    case "INR": return { main: "amazon.in OR flipkart.com", secondary: "croma.com OR reliance digital OR vijay sales", compare: "smartprix.com OR pricedekho.com OR91mobiles.com" };
    case "CAD": return { main: "amazon.ca OR bestbuy.ca", secondary: "canadacomputers.com OR memory express OR staples.ca", compare: "pricehub.ca OR redflagdeals.com OR rakuten.ca" };
    case "AUD": return { main: "amazon.com.au OR jbhifi.com.au", secondary: "harvey norman OR officeworks OR mwave.com.au", compare: "staticice.com.au OR getpricelist.com.au" };
    case "JPY": return { main: "amazon.co.jp OR yodobashi.com", secondary: "bic camera OR sofmap OR kakaku.com", compare: "kakaku.com OR coneco.net" };
    case "SGD": return { main: "amazon.sg OR lazada.sg", secondary: "courts.com.sg OR challenger.sg OR qoo10.sg", compare: "hardwarezone.com.sg OR reebelo.sg" };
    default: return { main: "amazon.com OR bestbuy.com OR walmart.com", secondary: "b&h photo OR costco OR newegg.com", compare: "rtings.com OR camelcamelcamel.com OR slickdeals.net" };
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

    // Detect currency and get local retailers
    const { code: currencyCode, symbol: currencySymbol } = parseCurrency(budget || "USD");
    const retailers = getRetailers(currencyCode);

    // 4 parallel searches — localized to user's region
    const [generalResults, retailerResults, priceCompareResults, reviewResults] = await Promise.all([
      runSearch(`${fullQuery} buy price site:${retailers.main.split(" ")[0].replace("OR", "").trim()} OR site:amazon.com -site:reddit.com -site:quora.com`),
      runSearch(`"${fullQuery}" price "in stock" ${retailers.secondary}`),
      runSearch(`${fullQuery} price comparison best deal ${retailers.compare}`),
      runSearch(`"${fullQuery}" review pros cons worth buying expert rating`),
    ]);

    // Build regional fallback URLs
    const fallbackUrls = {
      GBP: { main: `https://www.amazon.co.uk/s?k=${encoded}`, second: `https://www.currys.co.uk/search?q=${encoded}`, budget: `https://www.ebay.co.uk/sch/i.html?_nkw=${encoded}` },
      EUR: { main: `https://www.amazon.de/s?k=${encoded}`, second: `https://www.mediamarkt.de/de/search.html?query=${encoded}`, budget: `https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q=${encoded}` },
      INR: { main: `https://www.amazon.in/s?k=${encoded}`, second: `https://www.flipkart.com/search?q=${encoded}`, budget: `https://www.smartprix.com/goods/?q=${encoded}` },
      CAD: { main: `https://www.amazon.ca/s?k=${encoded}`, second: `https://www.bestbuy.ca/en-ca/search?query=${encoded}`, budget: `https://www.canadacomputers.com/search_result.php?keywords=${encoded}` },
      AUD: { main: `https://www.amazon.com.au/s?k=${encoded}`, second: `https://www.jbhifi.com.au/search?query=${encoded}`, budget: `https://www.staticice.com.au/cgi-bin/search.cgi?q=${encoded}` },
      default: { main: `https://www.amazon.com/s?k=${encoded}`, second: `https://www.bestbuy.com/site/searchpage.jsp?st=${encoded}`, budget: `https://www.ebay.com/sch/i.html?_nkw=${encoded}` },
    };
    const urls = fallbackUrls[currencyCode as keyof typeof fallbackUrls] || fallbackUrls.default;

    const prompt = `You are DealWhisperer, a world-class product pricing and deal intelligence AI with deep knowledge of global retail pricing.

PRODUCT: ${fullQuery}
BUDGET: ${budget || "flexible"}
USER CURRENCY: ${currencyCode} (symbol: ${currencySymbol})
LOCAL RETAILERS: ${retailers.main}, ${retailers.secondary}

=== LIVE SEARCH DATA ===

[GENERAL PRICING]
${generalResults}

[LOCAL RETAILER PRICING]  
${retailerResults}

[PRICE COMPARISON SITES]
${priceCompareResults}

[REVIEWS & EXPERT OPINIONS]
${reviewResults}

=== YOUR TASK ===
Analyze the live search data and build a smart buying report. Follow these rules:

PRICE RULES:
- Extract REAL prices from the data (look for patterns like "${currencySymbol}XXX", "costs X", "starts at X", "priced at X", "from X")
- Convert any USD prices to ${currencyCode} if user is in a non-USD country (use approximate current exchange rates)
- If you see a price like "$999" and user is in GBP, convert: $999 → approximately £785 (use reasonable rates)
- Always show prices in ${currencySymbol} (${currencyCode})
- If no price found, use "Check ${retailers.main.split(" ")[0]}" not fake prices

URL RULES:
- Use real URLs from the search results when available
- Fallback URLs: main=${urls.main}, secondary=${urls.second}, budget=${urls.budget}

DEAL INTELLIGENCE:
- Note if product has a newer version coming soon
- Flag if price is higher than usual (mention seasonal context)
- Identify the best timing advice
- Include any active discounts or promo codes found

Return EXACTLY this JSON (no markdown):
{
  "bestDeal": {
    "platform": "Best retailer name for this user's region",
    "price": "Price in ${currencySymbol} (e.g. '${currencySymbol}1,099') — MUST show currency symbol",
    "url": "Real URL from results or fallback: ${urls.main}",
    "description": "What makes this the best value: warranty, included accessories, shipping speed, price history, etc."
  },
  "alternatives": [
    {
      "platform": "Second best retailer or alternative model",
      "price": "Price in ${currencySymbol}",
      "url": "Real URL or: ${urls.second}",
      "description": "Why consider this: price difference, extra perks, different specs, or regional availability"
    },
    {
      "platform": "Budget / Refurbished option (eBay, Back Market, Amazon Renewed, or local equivalent)",
      "price": "Lower price in ${currencySymbol} or 'Save 20-40% — certified refurbished'",
      "url": "${urls.budget}",
      "description": "Save money with certified refurbished — great for budget buyers. Usually same performance, manufacturer warranty."
    }
  ],
  "score": 7,
  "redFlags": [
    "Specific issue from reviews (e.g. 'Battery life reported at only 6 hours under load')",
    "Market timing note (e.g. 'Price spiked 18% recently — consider waiting for next sale event')",
    "Regional note if relevant (e.g. 'Limited availability in this region — may need to import')"
  ],
  "negotiationLine": "I found the [product] at [Retailer] for ${currencySymbol}[X]. Can you match that and throw in [relevant accessory]?",
  "summary": "Direct 2-3 sentence verdict in ${currencyCode}: Is this a good price right now in this market? Worth buying today vs waiting? Single best action the buyer should take."
}

Scoring (1-10): 9-10=buy now exceptional, 7-8=good deal act fast, 5-6=decent but wait for sale, 3-4=overpriced, 1-2=avoid.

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
      dealData = buildFallback(fullQuery, budget || "", urls, currencySymbol);
    }

    if (typeof dealData.score !== "number" || dealData.score < 1 || dealData.score > 10) dealData.score = 7;
    if (!Array.isArray(dealData.redFlags)) dealData.redFlags = [];
    if (!Array.isArray(dealData.alternatives)) dealData.alternatives = [];

    const searchResult = SearchDealsResponse.parse(dealData);
    res.json(searchResult);
  } catch (err) {
    req.log.error({ err }, "Search error");
    res.status(500).json({ error: "Failed to search for deals" });
  }
});

function buildFallback(product: string, budget: string, urls: { main: string; second: string; budget: string }, symbol: string) {
  return {
    bestDeal: {
      platform: "Amazon",
      price: `Check current price`,
      url: urls.main,
      description: `Search for ${product} — largest selection, fast shipping, and reliable returns.`,
    },
    alternatives: [
      {
        platform: "Best Buy / Currys / JB HiFi",
        price: "Check current price",
        url: urls.second,
        description: "Price match guarantee + in-store pickup. Excellent for same-day availability and support.",
      },
      {
        platform: "eBay / Back Market (Refurbished)",
        price: `Save 20-40% — certified refurbished`,
        url: urls.budget,
        description: "Certified refurbished options. Great savings with manufacturer warranty in many cases.",
      },
    ],
    score: 7,
    redFlags: [
      "Always verify seller ratings before purchasing from third-party marketplace sellers.",
      "Check the return window — some products have restocking fees or short return periods.",
      `Compare prices across retailers — prices fluctuate frequently.`,
    ],
    negotiationLine: `"I've seen ${product} listed for less at a competitor. Can you match that price or include a free accessory?"`,
    summary: `${product} is available across multiple major retailers${budget ? ` within your ${budget} budget` : ""}. Compare prices before purchasing and check for active promo codes — they can save 5–15%.`,
  };
}

export default router;
