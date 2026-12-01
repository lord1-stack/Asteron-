# Security and Operations

- Keep GATEWAY_BEARER_TOKEN, GEMINI_API_KEY, and GROQ_API_KEY out of source control.
- Use encrypted Worker secrets only after separate Founder approval.
- Keep PROVIDERS_ENABLED unset or false by default.
- Use a high-entropy gateway bearer token and rotate it if exposed.
- Do not send confidential company, financial, personal, or credential data to unreviewed free-tier AI services.
- Do not log API keys, bearer tokens, or full prompt bodies.
- Configure account-level Cloudflare usage alerts and hard limits where available before any deployment.
- The Worker provides bearer authentication, a streaming request-body size bound, and output-token bounds.
- No durable global request quota is implemented. Per-isolate counters are not a reliable substitute for a global quota; a durable quota service could introduce cost and is excluded under the strict ₹0 policy.
- Provider account billing state and free-tier eligibility must be checked independently. Gateway code cannot prevent charges caused by an externally upgraded account or billing configuration.
- No production deployment is authorised.
