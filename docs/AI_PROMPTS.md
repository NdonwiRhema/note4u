# AI Prompts & Model Configuration

## 1. Centralized Configuration

- **Client message generation** (`firebase/ai`): `src/features/message-generation/config/modelConfig.ts`
- **Prompt builder**: `src/features/message-generation/prompts/messageGenerationPrompt.ts`
- **Zod output schema**: `src/features/message-generation/schemas/messageOptionsSchema.ts`
- **Server background image generation**: `functions/src/config/models.ts`

Never embed prompts, temperature values, or model IDs directly inside React components.

---

## 2. Core Writing Philosophy

1. The sender's raw intention is the **only** source of personal truth.
2. AI helps articulate emotion with precision, warmth, and restraint.
3. AI must **never** invent:
   - personal history or shared memories
   - struggles, trauma, or hardships the sender didn't mention
   - achievements or personality traits not supplied
   - relationship intimacy that wasn't implied
4. Every option must be short enough to look balanced on a square handwritten note (typically 25–75 words total).
5. Return **3 distinct tones** by default (configurable up to 4):
   - *Gentle and heartfelt*
   - *Deep and reflective*
   - *Short and powerful*
   - *Warm and hopeful* (when requesting 4 options)

---

## 3. Structured Output Contract

Model responses use JSON mode (`responseMimeType: 'application/json'`) and are validated strictly with Zod:

```json
{
  "options": [
    {
      "id": "opt-1",
      "toneLabel": "Gentle and heartfelt",
      "salutation": "Dear Maya,",
      "body": "Short, sincere message text...",
      "closing": "Wishing you a steady year ahead.",
      "signOff": null
    }
  ]
}
```

Invalid or empty responses fail safely and trigger a retryable UI state without losing the user's original input.

---

## 4. Background Image Prompt (Server-Side Only)

The server-side Gemini image generator **never** renders the message text. It only requests a clean blank sheet of warm ivory cotton paper resting centered on a polished dark walnut surface, with visible wood margin on all four edges, sharp paper edges, natural contact shadow, warm soft lighting, and **zero props** (no pen, candle, hand, envelope, flowers, wax seal, or accessories).

If the server-side image model is unavailable or unconfigured (e.g. missing `GEMINI_API_KEY` in local dev), `noteBackgroundService` transparently falls back to the bundled approved blank template (`functions/assets/blank-note-paper.png`).
