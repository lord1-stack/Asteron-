# Security and Operations

- Keep GATEWAY_BEARER_TOKEN, GEMINI_API_KEY, and GROQ_API_KEY out of source control.
- Use encrypted Worker secrets only after separate Founder approval.
- Keep PROVIDERS_ENABLED unset or false by default.
- Use a high-entropy gateway bearer token and rotate it if exposed.
- Do not send confidential company, financial, personal, or credential data to unreviewed free-tier AI services.
- Do not log API keys, bearer tokens, or full prompt bodies.
- Configure account-level Cloudflare usage alerts and hard limits where available before any deployment.
- The Worker currently provides basic authentication and request-size/output-token bounds. It does not implement durable global request quotas, abuse detection, or a complete audit ledger.
- Never treat this scaffold as production-ready.
