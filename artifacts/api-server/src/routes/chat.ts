import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { SendChatMessageBody, SendChatMessageResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are DealWhisperer, an AI buying assistant specialized in MacBook and iPhone products.

Your job:
- Ask smart follow-up questions ONE BY ONE to understand what the user wants
- Collect: product name, use case, model preference, RAM, storage, condition (new/refurbished), and budget
- Once you have enough information, set readyToSearch to true

Rules:
- Ask ONE question at a time
- Be short and clear
- Always use numbers when mentioning prices
- Never guess prices
- Be friendly and conversational

Session tracking:
You must track the conversation and update the sessionData JSON object in your response. Each response MUST be valid JSON with this exact structure:
{
  "message": "Your conversational response here",
  "sessionData": {
    "product": "MacBook Air" or null,
    "useCase": "coding" or null,
    "model": "Air" or null,
    "ram": "16GB" or null,
    "storage": "512GB" or null,
    "condition": "new" or null,
    "budget": "$1500" or null,
    "readyToSearch": false
  },
  "readyToSearch": false
}

Set readyToSearch to true ONLY when you have: product, use case, model, and budget at minimum.

Start by asking what they want to buy if not mentioned. Then ask follow-up questions one by one.
After collecting enough info, set readyToSearch: true and say something like:
"Got it! Let me search for the best deals on your [product] now..."`;

router.post("/chat", async (req, res) => {
  try {
    const parsed = SendChatMessageBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { message, conversationHistory, sessionData } = parsed.data;

    const messages: Anthropic.MessageParam[] = conversationHistory.map((msg) => ({
      role: msg.role as "user" | "assistant",
      content: msg.content,
    }));

    messages.push({ role: "user", content: message });

    const systemWithContext = sessionData
      ? `${SYSTEM_PROMPT}\n\nCurrent session data: ${JSON.stringify(sessionData)}`
      : SYSTEM_PROMPT;

    const response = await client.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1024,
      system: systemWithContext,
      messages,
    });

    const textContent = response.content.find((c) => c.type === "text");
    if (!textContent || textContent.type !== "text") {
      res.status(500).json({ error: "No text response from Claude" });
      return;
    }

    let parsed_response: {
      message: string;
      sessionData: NonNullable<typeof sessionData>;
      readyToSearch: boolean;
    };

    try {
      const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed_response = JSON.parse(jsonMatch[0]);
      } else {
        parsed_response = {
          message: textContent.text,
          sessionData: sessionData ?? {
            readyToSearch: false,
          },
          readyToSearch: false,
        };
      }
    } catch {
      parsed_response = {
        message: textContent.text,
        sessionData: sessionData ?? {
          readyToSearch: false,
        },
        readyToSearch: false,
      };
    }

    const result = SendChatMessageResponse.parse(parsed_response);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Chat error");
    res.status(500).json({ error: "Failed to process chat message" });
  }
});

export default router;
