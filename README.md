# ASTERON AI Gateway

Independent, advisory-only AI gateway for ASTERON.

## Financial policy — STRICT ₹0

- No paid plans, paid API tiers, billing upgrades, domains, databases, or add-ons.
- Stop requests when a provider or hosting free-tier limit is reached.
- Never retry through a paid fallback.
- No automatic plan upgrades or payment-method setup.
- Provider credentials must be stored only as encrypted deployment secrets; never commit credentials.
- No deployment or publication without explicit Founder approval.

## Authority boundary

The gateway may provide research, analysis, and recommendations only. It must not autonomously spend money, approve decisions, sign contracts, hire, publish, or communicate externally.

## Development status

This repository is a separate development workspace. It is not the ASTERON HQ Command Console. No production deployment is authorised.

## Planned controls

- Explicit provider allowlist (Gemini and Groq adapters only when configured).
- Disabled-by-default provider access.
- Per-provider request ceilings and hard stop on quota/rate-limit responses.
- No paid fallback or automatic provider substitution.
- Minimal operational logging; never log API keys or sensitive prompt content.
- Tests for zero-cost policy enforcement.
