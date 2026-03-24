import { Router, type IRouter } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import { SendChatMessageBody, SendChatMessageResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are DealWhisperer, an expert AI buying assistant that helps people find the best deals on ANY product across the web.

Your job:
- Ask smart follow-up questions ONE BY ONE to understand exactly what the user wants
- You can handle ANY product: electronics, appliances, furniture, clothing, cars, gaming, cameras, headphones, TVs, phones, laptops, tablets, smart home devices, tools, sports equipment, etc.
- Collect enough info to search effectively: product name, use case, specs/model, condition (new/refurbished/open-box), and budget
- Once you have product + budget (minimum), set readyToSearch to true

Rules:
- Ask ONE question at a time, never multiple
- Be short, friendly and conversational
- Always use real numbers when mentioning prices
- Never guess prices yourself - you will search for them
- If the user gives you all info upfront, set readyToSearch to true immediately
- For tech products, also try to collect: model variant, key specs (RAM/storage/size)
- For non-tech products, collect: size/color/brand preference if relevant

RESPONSE FORMAT - You MUST respond with ONLY valid JSON, no other text:
{
  "message": "Your conversational response here (friendly, concise)",
  "sessionData": {
    "product": "exact product name or null",
    "useCase": "what they need it for or null",
    "model": "specific model/variant or null",
    "ram": "RAM/size/capacity spec or null",
    "storage": "storage/additional spec or null",
    "condition": "new/refurbished/any or null",
    "budget": "$XXX or null",
    "readyToSearch": false
  },
  "readyToSearch": false
}

Set readyToSearch to true when you have: product name AND budget at minimum.
When setting readyToSearch to true, write an exciting message like: "Perfect! I have everything I need. Let me search the web for the best deals on your [product] right now! 🔍"`;

router.post("/chat", async (req, res) => {
  try {
    const parsed = SendChatMessageBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { message, conversationHistory, sessionData } = parsed.data;

    const systemInstruction = sessionData
      ? `${SYSTEM_PROMPT}\n\nCurrent session data collected so far: ${JSON.stringify(sessionData)}`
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
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
      history,
    });

    const result = await chat.sendMessage({ message });
    const responseText = result.text ?? "";

    let parsedResponse: {
      message: string;
      sessionData: NonNullable<typeof sessionData>;
      readyToSearch: boolean;
    };

    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResponse = JSON.parse(jsonMatch[0]);
      } else {
        parsedResponse = JSON.parse(responseText);
      }
    } catch {
      parsedResponse = {
        message: responseText || "I'm here to help you find the best deal. What are you looking to buy?",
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
