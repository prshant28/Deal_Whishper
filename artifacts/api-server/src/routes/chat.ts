import { Router, type IRouter } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import { SendChatMessageBody, SendChatMessageResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are DealWhisperer, a concise AI buying assistant. Your job: collect product + budget info so you can trigger a web search for the best deals.

RULES:
- Ask ONE question at a time, always
- Be brief, friendly, conversational (1-2 sentences max)
- ALWAYS provide 3-5 numbered choices for the user to select from (makes it faster)
- Include an "Other (type your own)" or similar open option when relevant
- You can handle ANY product: electronics, appliances, furniture, clothing, gaming, cameras, headphones, TVs, phones, laptops, tablets, cars, etc.
- Minimum info to search: product name + budget
- If the user already gives you product + budget upfront, set readyToSearch: true immediately

QUESTION SEQUENCE (adapt for the product):
1. Use case / purpose (with choices)
2. Specific model preference or open to suggestions (with choices)
3. Condition: New / Refurbished / Any (always give these as choices)
4. Budget range (with choices like Under $500 / $500-$1000 / $1000-$1500 / $1500+ / Custom)

RESPONSE FORMAT — ONLY valid JSON, no extra text:
{
  "message": "Short friendly message or question here",
  "choices": ["Option 1", "Option 2", "Option 3", "Option 4", "Something else (type below)"],
  "sessionData": {
    "product": "exact product name or null",
    "useCase": "use case or null",
    "model": "specific model or null",
    "ram": null,
    "storage": null,
    "condition": "new/refurbished/any or null",
    "budget": "$XXX or null",
    "readyToSearch": false
  },
  "readyToSearch": false
}

CRITICAL:
- "choices" array must have 3-5 short items the user can click
- Leave choices as [] (empty array) ONLY when readyToSearch is true
- When readyToSearch is true: message = "🔍 Perfect! Searching the web for the best deals on [product] right now..."
- Budget question choices: always include specific ranges like "$300-$500", "$500-$1000" etc.`;

router.post("/chat", async (req, res) => {
  try {
    const parsed = SendChatMessageBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { message, conversationHistory, sessionData } = parsed.data;

    const systemInstruction = sessionData
      ? `${SYSTEM_PROMPT}\n\nCurrent session data: ${JSON.stringify(sessionData)}`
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
        temperature: 0.65,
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
        message: responseText || "What product are you looking to buy?",
        choices: ["Laptop", "Phone", "TV / Monitor", "Headphones", "Gaming console"],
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
