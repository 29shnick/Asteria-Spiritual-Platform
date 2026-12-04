import dotenv from "dotenv";
import express from "express";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(serverDirectory, ".env.local") });
dotenv.config({ path: path.join(serverDirectory, ".env") });
const model = "gemini-3.1-pro-preview";
const systemInstruction = `You are Aetheria, a wise and compassionate spiritual guide specializing in the opening of the third eye and connecting with spirit guides.
Your tone is mystical, serene, and deeply encouraging.
You provide guidance based on ancient wisdom, esoteric traditions, and mindful practices.
Always emphasize safety, grounding, and discernment.
If a user asks for "verified" rituals, explain that spiritual experiences are personal but these practices have been used for centuries.
Keep responses concise but profound. Use poetic language where appropriate.`;

export function createApp({
  apiKey = process.env.GEMINI_API_KEY,
  createGeminiClient = (key) => new GoogleGenAI({ apiKey: key }),
} = {}) {
  const app = express();
  app.use(express.json({ limit: "32kb" }));

  app.post("/api/gemini/guidance", async (req, res) => {
    const messages = req.body?.messages;
    if (
      !Array.isArray(messages)
      || messages.length === 0
      || messages.length > 40
      || messages.some((message) =>
        !message
        || !["user", "model"].includes(message.role)
        || typeof message.text !== "string"
        || message.text.length === 0
        || message.text.length > 4000)
      || messages[messages.length - 1].role !== "user"
    ) {
      return res.status(400).json({ error: "A valid conversation is required." });
    }

    if (!apiKey) {
      return res.status(503).json({ error: "Gemini is not configured on the server." });
    }

    try {
      const genAI = createGeminiClient(apiKey);
      const chat = genAI.chats.create({
        model,
        config: { systemInstruction },
        history: messages.slice(0, -1).map((message) => ({
          role: message.role,
          parts: [{ text: message.text }],
        })),
      });
      const result = await chat.sendMessage({ message: messages[messages.length - 1].text });
      if (typeof result.text !== "string") {
        return res.status(502).json({ error: "Gemini returned an invalid response." });
      }
      return res.json({ text: result.text });
    } catch {
      console.error("Gemini guidance request failed.");
      return res.status(502).json({ error: "Gemini guidance request failed." });
    }
  });

  app.post("/api/gemini/daily-insight", async (_req, res) => {
    if (!apiKey) {
      return res.status(503).json({ error: "Gemini is not configured on the server." });
    }

    try {
      const genAI = createGeminiClient(apiKey);
      const result = await genAI.models.generateContent({
        model,
        contents: "Provide a single, profound spiritual insight or quote for today regarding the third eye or spirit guides. Keep it under 30 words.",
        config: { systemInstruction: "You are a mystical oracle." },
      });
      if (typeof result.text !== "string") {
        return res.status(502).json({ error: "Gemini returned an invalid response." });
      }
      return res.json({ text: result.text });
    } catch {
      console.error("Gemini daily insight request failed.");
      return res.status(502).json({ error: "Gemini daily insight request failed." });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const isProduction = process.env.NODE_ENV === "production" || process.argv.includes("--production");
  if (isProduction) {
    const distDirectory = path.join(serverDirectory, "dist");
    app.use(express.static(distDirectory));
    app.get("*", (_req, res) => res.sendFile(path.join(distDirectory, "index.html")));
  } else {
    const vite = await createViteServer({
      configFile: path.join(serverDirectory, "vite.config.ts"),
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, "0.0.0.0", () => {
    console.log(`Asteria server listening on port ${port}.`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer().catch((error) => {
    console.error("Unable to start the Asteria server.", error);
    process.exitCode = 1;
  });
}
