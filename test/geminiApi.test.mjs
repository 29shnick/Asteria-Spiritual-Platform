import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../server.mjs";

let server;
let baseUrl;
let lastClientKey;
let capturedHistory;

before(async () => {
  const app = createApp({
    apiKey: "server-only-test-key",
    createGeminiClient: (key) => {
      lastClientKey = key;
      return {
        chats: {
          create: ({ history }) => {
            capturedHistory = history;
            return { sendMessage: async () => ({ text: "A grounded response." }) };
          },
        },
        models: {
          generateContent: async () => ({ text: "A daily insight." }),
        },
      };
    },
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("guidance endpoint uses the server credential and returns model text", async () => {
  const response = await fetch(`${baseUrl}/api/gemini/guidance`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [
        { role: "user", text: "Help me feel grounded." },
        { role: "model", text: "Take a slow breath." },
        { role: "user", text: "What next?" },
      ],
    }),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { text: "A grounded response." });
  assert.equal(lastClientKey, "server-only-test-key");
  assert.deepEqual(capturedHistory, [
    { role: "user", parts: [{ text: "Help me feel grounded." }] },
    { role: "model", parts: [{ text: "Take a slow breath." }] },
  ]);
});

test("guidance endpoint rejects invalid conversation input", async () => {
  const response = await fetch(`${baseUrl}/api/gemini/guidance`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "model", text: "Not a user turn." }] }),
  });

  assert.equal(response.status, 400);
});

test("daily insight endpoint returns model text", async () => {
  const response = await fetch(`${baseUrl}/api/gemini/daily-insight`, { method: "POST" });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { text: "A daily insight." });
});

test("missing server credential fails explicitly", async () => {
  const app = createApp({ apiKey: "", createGeminiClient: () => assert.fail("client must not be created") });
  const missingKeyServer = app.listen(0);
  await new Promise((resolve) => missingKeyServer.once("listening", resolve));

  try {
    const response = await fetch(`http://127.0.0.1:${missingKeyServer.address().port}/api/gemini/daily-insight`, {
      method: "POST",
    });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "Gemini is not configured on the server." });
  } finally {
    await new Promise((resolve, reject) =>
      missingKeyServer.close((error) => error ? reject(error) : resolve()));
  }
});
