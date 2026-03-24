import { Router, type IRouter } from "express";
import { SynthesizeVoiceBody, SynthesizeVoiceResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM";

router.post("/voice", async (req, res) => {
  try {
    const parsed = SynthesizeVoiceBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { text, voiceId } = parsed.data;

    if (!process.env.ELEVENLABS_API_KEY) {
      res.status(500).json({ error: "ElevenLabs API key not configured" });
      return;
    }

    const selectedVoiceId = voiceId ?? DEFAULT_VOICE_ID;

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_monolingual_v1",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      req.log.error({ status: response.status, errorText }, "ElevenLabs API error");
      res.status(500).json({ error: "Voice synthesis failed" });
      return;
    }

    const audioBuffer = await response.arrayBuffer();
    const audioBase64 = Buffer.from(audioBuffer).toString("base64");

    const result = SynthesizeVoiceResponse.parse({
      audioBase64,
      mimeType: "audio/mpeg",
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Voice synthesis error");
    res.status(500).json({ error: "Failed to synthesize voice" });
  }
});

export default router;
