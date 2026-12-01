import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";

const token = "test-founder-token";
const authEnv = {
  PROVIDERS_ENABLED: "true",
  GATEWAY_BEARER_TOKEN: token,
  GEMINI_API_KEY: "test-gemini-key",
  GEMINI_MODEL: "test-model",
  GROQ_API_KEY: "test-groq-key",
  GROQ_MODEL: "test-model"
};

afterEach(() => vi.unstubAllGlobals());

describe("ASTERON gateway safety controls", () => {
  it("reports health without enabling providers", async () => {
    const response = await worker.fetch(new Request("https://gateway.test/health"), {});
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      service: "ASTERON AI Gateway",
      status: "development",
      providers_enabled: false
    });
  });

  it("blocks provider calls when providers are disabled", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await worker.fetch(new Request("https://gateway.test/v1/chat", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ provider: "gemini", prompt: "test" })
    }), { ...authEnv, PROVIDERS_ENABLED: "false" });
    expect(response.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects missing authentication", async () => {
    const response = await worker.fetch(new Request("https://gateway.test/v1/chat", {
      method: "POST",
      body: JSON.stringify({ provider: "gemini", prompt: "test" })
    }), authEnv);
    expect(response.status).toBe(401);
  });

  it("rejects providers outside the allowlist", async () => {
    const response = await worker.fetch(new Request("https://gateway.test/v1/chat", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({ provider: "other", prompt: "test" })
    }), authEnv);
    expect(response.status).toBe(400);
  });

  it("rejects output limits above the hard maximum", async () => {
    const response = await worker.fetch(new Request("https://gateway.test/v1/chat", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({ provider: "gemini", prompt: "test", max_tokens: 513 })
    }), authEnv);
    expect(response.status).toBe(400);
  });

  it("stops on provider quota responses without fallback", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("quota", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await worker.fetch(new Request("https://gateway.test/v1/chat", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({ provider: "gemini", prompt: "test" })
    }), authEnv);
    expect(response.status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends the Gemini key in a header, not the URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await worker.fetch(new Request("https://gateway.test/v1/chat", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({ provider: "gemini", prompt: "test" })
    }), authEnv);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).not.toContain("test-gemini-key");
    expect(new Headers(init.headers).get("x-goog-api-key")).toBe("test-gemini-key");
  });
});
