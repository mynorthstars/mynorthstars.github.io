# Security policy

Alyafie Group runs the website and API behind `https://alyafie.my` and
`https://northstars.my`. We welcome responsible disclosure of security issues.

## Reporting a vulnerability

Please **do not** open a public GitHub issue for security problems.

- Email **group@northstars.my** with a description of the issue, the affected
  URL or endpoint, and steps to reproduce.
- Do not include real customer data, payment details or access tokens.
- We aim to acknowledge reports within 2 business days and to provide a fix
  timeline after triage.

## Scope

In scope: the Next.js site (`apps/web/`), the Cloudflare Worker API
(`workers/api/`), and the shared packages (`packages/`).

Out of scope: testing against third-party services (Stripe, Cloudflare, Zoho,
Resend/Brevo), denial-of-service or volumetric attacks, and social engineering
of staff.

## Current security controls (summary)

- Admin and customer sessions use hashed bearer/session tokens; admin routes
  enforce RBAC in the Worker.
- State-changing requests are checked against an origin allowlist plus per-IP
  rate limits backed by D1.
- Stripe webhooks verify the HMAC signature, are idempotent, and cross-check
  the charged amount against the catalogue price.
- All outbound calls (Stripe, Resend, Turnstile, Cloudflare API) have hard
  timeouts; unexpected Worker errors trigger an operations alert.
- The public site sets CSP, HSTS, COOP, X-Frame-Options and Permissions-Policy
  headers.
- Secrets live only in Cloudflare Worker secrets or the local credential store;
  see `agent.md` for locations and `docs/security-audit.md` for the historical
  audit record.
