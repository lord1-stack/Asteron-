# ASTERON AI Gateway — Strict ₹0 Policy

## Binding rule
No expenditure is authorised. This includes hosting upgrades, paid API tiers, paid model usage, domains, databases, storage, monitoring add-ons, and any other recurring or one-time charge.

## Stop conditions
- Do not add a payment method to enable this gateway.
- Do not upgrade a provider or hosting account.
- Do not enable paid fallbacks, automatic retries, or provider substitution.
- Stop provider requests on quota, rate-limit, billing, or access-limit responses.
- Keep provider access disabled until a free-tier account and its billing state have been independently checked.
- If a service requires payment to continue, leave it stopped.

## Important technical limitation
Gateway code cannot guarantee that an external provider account is on a free tier or prevent charges imposed by that provider's account configuration. The Founder must verify that no paid plan, billing agreement, or billable usage is enabled. The safest default is to leave provider secrets unset and PROVIDERS_ENABLED unset.

## Authority
Advisory and research output only. No autonomous expenditure, approval, contracting, hiring, publication, or external communication.

## Deployment
No deployment is authorised by this document. Deployment requires a separate explicit Founder approval after review of Cloudflare plan, provider billing settings, security controls, and tests.
