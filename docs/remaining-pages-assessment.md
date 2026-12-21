# Remaining Legacy Pages – Migration Assessment (Phase 4.6.5)

| Page | Decision | Dependencies / notes |
| --- | --- | --- |
| `booking-confirmed.html` | **Migrated** as `/booking-confirmed/` (+ `/en/`, `/ms/`), `noindex`. `/booking-confirmed.html` 301 → `/booking-confirmed/` keeps Stripe's existing return URL working. | Reads `?session_id=` and verifies via `GET /api/order/session/:id`. Stripe return URLs are production configuration – not changed. |
| `privacy.html`, `terms.html` | **To migrate next.** Content is legal text with existing AR/EN/MS translations. | Must be reviewed by the owner/lawyer before publishing under the shared platform. Wizard consent + footer links currently point at the legacy URLs (documented, not invented). |
| `travel-guide.html` | **Retain until Phase 4 completes.** | Travel-specific SEO content with affiliate slots; migrate with the Travel experience and keep the URL. |
| `admin.html` | **Retain temporarily; do not migrate blindly.** | Security review first: token-gated by the Worker (`/api/admin/orders`), public page, token never bundled. Recommendations: `noindex`, Cloudflare Access in front, client-side token entry kept out of storage, and typed API client before any port. |

## Security findings from the payment lifecycle review

- Payment status is only ever read from the Worker/KV (webhook-verified), never from URL or browser state. The confirmation page treats `?session_id=` strictly as a lookup key.
- `session_id` alone identifies an order; the endpoint exposes only `paid`, `ref`, `amount`, `currency` (no personal data) – acceptable, but anyone holding a session id sees the reference. Documented risk; no PII is returned.
- Stripe webhook signature verification uses HMAC-SHA256 with a timing-safe comparison (unchanged).
- Duplicate webhook delivery is idempotent by KV key (`order:<ref>`, `session:<id>`).
- Secrets stay server-side: the Stripe secret key lives in the Worker/KV, never in the frontend.
- Remaining gap: real Stripe test-mode verification (no credentials provided) and the payment-return URL is still production-configured.
