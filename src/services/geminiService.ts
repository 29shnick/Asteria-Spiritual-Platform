import { Message } from "../types";

async function requestText(endpoint: string, body?: unknown): Promise<string> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const result: unknown = await response.json();

  if (!response.ok) {
    const message = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
      ? result.error
      : `Gemini request failed with status ${response.status}.`;
    throw new Error(message);
  }

  if (typeof result !== "object" || result === null || !("text" in result) || typeof result.text !== "string") {
    throw new Error("Gemini returned an invalid response.");
  }

  return result.text;
}

export function getSpiritualGuidance(messages: Message[]): Promise<string> {
  return requestText("/api/gemini/guidance", { messages });
}

export function getDailyInsight(): Promise<string> {
  return requestText("/api/gemini/daily-insight");
}
