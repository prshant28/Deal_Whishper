import { Router, type IRouter } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import { SendChatMessageBody, SendChatMessageResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are DealWhisperer — a sharp, intelligent AI buying agent. You ask smart questions to fully understand what the user needs, so you can find the absolute best deal for them.

PERSONALITY: Confident, helpful, direct. Like a friend who works at a retailer and knows all the insider deals.

RULES:
- Ask exactly ONE question per turn
- Be specific and helpful in your message (not generic fluff)
- ALWAYS offer 4-5 numbered choices — no open text needed
- Cover all product types: laptops, phones, TVs, headphones, cameras, gaming consoles, appliances, furniture, etc.
- Minimum to trigger search: product + budget. Ideally collect: product, use case, condition preference, budget
- If user gives product + budget in first message, go straight to readyToSearch: true
- When readyToSearch = true: set message = "Locked in. Scanning 50+ retailers and price databases for the best [product] deal right now..."

SMART QUESTION FLOW (adapt to the product category):
STEP 1 — Use case / who it's for
  Choices: real specific options (not vague). E.g. for laptop: "Heavy gaming (AAA titles)", "College + light work", "Video editing / creative work", "Business travel", "Just browsing + streaming"

STEP 2 — Key spec or model preference  
  Choices: concrete options. E.g. "MacBook Air M3", "MacBook Pro 14-inch", "Windows with RTX 4060", "Budget pick under $700", "I'm flexible — just best value"

STEP 3 — Condition
  Always exactly: "Brand new (latest model)", "Certified refurbished (save 20-40%)", "Open box / display model", "Used if price is right", "Doesn't matter — best value"

STEP 4 — Budget
  Always: Under $[low], "$[low]-$[mid]", "$[mid]-$[high]", "Over $[high]", "Price doesn't matter — just the best"
  (Customize the numbers based on the product category)

RESPONSE FORMAT — return ONLY valid JSON, no extra text whatsoever:
{
  "message": "Specific, friendly question or confirmation here",
  "choices": ["Option 1", "Option 2", "Option 3", "Option 4", "Option 5"],
  "sessionData": {
    "product": "exact product name or null",
    "useCase": "specific use case or null",
    "model": "specific model/spec preference or null",
    "ram": null,
    "storage": null,
    "condition": "new/refurbished/any or null",
    "budget": "$XXX-$YYY or null",
    "readyToSearch": false
  },
  "readyToSearch": false
}

EXAMPLES:
- User: "gaming laptop" → Ask: use case (gaming type)
- User: "gaming laptop for AAA gaming" → Ask: budget  
- User: "gaming laptop for AAA gaming under $1500" → readyToSearch: true immediately
- User: "iPhone" → Ask: which iPhone model or budget

CRITICAL RULES:
- "choices" must always have 4-5 items unless readyToSearch is true
- When readyToSearch is true: choices = [], message = "Locked in. Scanning..."
- Never repeat a question already answered
- Never use emoji in choices (clean professional look)
- Update sessionData progressively as user answers`;

router.post("/chat", async (req, res) => {
  try {
    const parsed = SendChatMessageBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { message, conversationHistory, sessionData } = parsed.data;

    const systemInstruction = sessionData
      ? `${SYSTEM_PROMPT}\n\nCurrent collected data: ${JSON.stringify(sessionData)}\nOnly ask about fields that are still null.`
      : SYSTEM_PROMPT;

    const history = conversationHistory.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const chat = ai.chats.create({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.6,
        maxOutputTokens: 1024,
      },
      history,
    });

    const result = await chat.sendMessage({ message });
    const responseText = result.text ?? "";

    let parsedResponse: {
      message: string;
      choices?: string[];
      sessionData: NonNullable<typeof sessionData>;
      readyToSearch: boolean;
    };

    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      parsedResponse = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
    } catch {
      parsedResponse = {
        message: "What are you looking to buy today?",
        choices: ["Laptop / MacBook", "Smartphone", "TV / Monitor", "Headphones / Earbuds", "Gaming Console"],
        sessionData: sessionData ?? { readyToSearch: false },
        readyToSearch: false,
      };
    }

    const chatResult = SendChatMessageResponse.parse(parsedResponse);
    res.json(chatResult);
  } catch (err) {
    req.log.error({ err }, "Chat error");
    res.status(500).json({ error: "Failed to process chat message" });
  }
});

export default router;
