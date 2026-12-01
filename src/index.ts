export interface Env {
  GATEWAY_BEARER_TOKEN?: string;
  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
  GEMINI_MODEL?: string;
  GROQ_MODEL?: string;
  PROVIDERS_ENABLED?: string;
}

const MAX_BODY_BYTES = 16 * 1024;
const MAX_OUTPUT_TOKENS = 512;
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

async function readBodyLimited(request: Request): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}

async function handleChat(request: Request, env: Env): Promise<Response> {
  if (env.PROVIDERS_ENABLED !== "true") {
    return json({ error: "Provider access is disabled by default." }, 503);
  }

  const configuredToken = env.GATEWAY_BEARER_TOKEN;
  const suppliedToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!configuredToken || !suppliedToken || !constantTimeEqual(configuredToken, suppliedToken)) {
    return json({ error: "Unauthorized" }, 401);
  }

  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (declaredLength > MAX_BODY_BYTES) return json({ error: "Request too large" }, 413);

  const raw = await readBodyLimited(request);
  if (raw === null) return json({ error: "Request too large" }, 413);

  let body: { provider?: string; prompt?: string; max_tokens?: number };
  try {
    body = JSON.parse(raw) as typeof body;
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const provider = body.provider;
  const prompt = body.prompt;
  const maxTokens = body.max_tokens ?? 256;

  if (provider !== "gemini" && provider !== "groq") {
    return json({ error: "Provider not allowlisted" }, 400);
  }
  if (typeof prompt !== "string" || prompt.trim().length === 0 || prompt.length > 8000) {
    return json({ error: "Prompt must be a non-empty string of at most 8000 characters" }, 400);
  }
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > MAX_OUTPUT_TOKENS) {
    return json({ error: "max_tokens must be between 1 and 512" }, 400);
  }

  // No fallback, retry, or alternate provider routing. Quota and billing
  // responses stop the request rather than switching to another provider.
  if (provider === "gemini") {
    if (!env.GEMINI_API_KEY || !env.GEMINI_MODEL) {
      return json({ error: "Gemini is not configured" }, 503);
    }
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`;
    const upstream = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens }
      })
    });
    if (upstream.status === 429 || upstream.status === 402 || upstream.status === 403) {
      return json({ error: "Provider quota, billing, or access limit reached. Request stopped; no fallback attempted." }, 429);
    }
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: JSON_HEADERS
    });
  }

  if (!env.GROQ_API_KEY || !env.GROQ_MODEL) {
    return json({ error: "Groq is not configured" }, 503);
  }
  const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "authorization": `Bearer ${env.GROQ_API_KEY}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: env.GROQ_MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: maxTokens
    })
  });
  if (upstream.status === 429 || upstream.status === 402 || upstream.status === 403) {
    return json({ error: "Provider quota, billing, or access limit reached. Request stopped; no fallback attempted." }, 429);
  }
  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: JSON_HEADERS
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ service: "ASTERON AI Gateway", status: "development", providers_enabled: env.PROVIDERS_ENABLED === "true" });
    }
    if (request.method === "POST" && url.pathname === "/v1/chat") {
      return handleChat(request, env);
    }
    return json({ error: "Not found" }, 404);
  }
};
