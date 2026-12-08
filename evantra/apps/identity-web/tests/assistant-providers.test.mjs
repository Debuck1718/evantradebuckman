import assert from "node:assert/strict";
import { mock, test } from "node:test";

const { resolveInsightWithProviders } = await import("../app/api/workspace/_ai-providers.ts");
const input = { intent: "weekly-priorities", question: "Test", workspaceContext: {} };
const fallback = { summary: "Fallback", actionItems: [], evidence: [] };
const insight = { summary: "Gemini", actionItems: [], evidence: [] };

test("tries Gemini after OpenAI fails without sending real data", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async (url) => {
    if (String(url).includes("openai.com")) return new Response(null, { status: 503 });
    assert.match(String(url), /models\/gemini-3\.8-flash:generateContent/);
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(insight) }] } }] });
  });
  try {
    const result = await resolveInsightWithProviders(input, fallback, {
      EVANTRA_AI_ENABLED: "true", OPENAI_API_KEY: "test", GEMINI_API_KEY: "test",
    });
    assert.equal(result.provider, "gemini");
    assert.deepEqual(result.attempted, ["openai", "gemini"]);
    assert.deepEqual(result.insight, insight);
    assert.equal(fetchMock.mock.callCount(), 2);
  } finally { mock.restoreAll(); }
});

test("provider failures use the deterministic fallback", async () => {
  mock.method(globalThis, "fetch", async () => new Response(null, { status: 401 }));
  try {
    const result = await resolveInsightWithProviders(input, fallback, {
      EVANTRA_AI_ENABLED: "true", EVANTRA_AI_PROVIDER_ORDER: "gemini", GEMINI_API_KEY: "test",
    });
    assert.equal(result.provider, "fallback");
    assert.deepEqual(result.insight, fallback);
  } finally { mock.restoreAll(); }
});

test("AI remains disabled without explicit enablement", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => { throw new Error("unexpected request"); });
  try {
    assert.equal((await resolveInsightWithProviders(input, fallback, { GEMINI_API_KEY: "test" })).provider, "fallback");
    assert.equal(fetchMock.mock.callCount(), 0);
  } finally { mock.restoreAll(); }
});
