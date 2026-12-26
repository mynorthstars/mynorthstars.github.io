# API map – Northstar Worker

Every route served by `workers/api/src/worker.mjs` (audited from the source,
2026-12-23). Base URL: `https://northstars.my/api`. Admin routes use an
HttpOnly `ns_admin_session` cookie set by OTP login (a Bearer session token is
still accepted for API clients/tests) and an RBAC permission; `super_admin`
bypasses all permission checks. Permissions are documented in
`docs/access-control.md`.

## Public – store

| Method | Path | Purpose |
|---|---|---|
| GET | `/products` | Catalogue with `?q&category&tag&freeShipping&sort&minPrice&maxPrice&inStock&minRating&limit&offset`; returns `total`, `facets`, `shipping`; ETag + `Cache-Control` |
| GET | `/products/:slug` | One product with variants, images, reviews |
| POST | `/products/:id/reviews` | Review (needs a paid order ref + email) – rate limited |
| POST | `/store/checkout` | Cart checkout: server pricing, stock reservation, Stripe session – rate limited |
| GET | `/store/order/session/:id` | Buyer order by Stripe session (post-payment redirect) |
| GET | `/store/order/:ref` | Buyer order by reference (+ `?email=`) |
| POST | `/store/order/:ref/return` | Return request (verified by order email) |
| POST | `/store/account/magic-link` | Emails a single-use sign-in link |
| GET | `/store/account/orders` | Order list for a magic-link token (`?token=`) |
| POST | `/store/notify-me` | Back-in-stock notice for a variant |
| POST | `/store/newsletter` | Newsletter opt-in |
| GET | `/media/*` | Product photos from R2 (long cache, ETag) |
| GET | `/site-config` | Public runtime config: GA4 / Meta pixel ids, Ventures videos |
| GET | `/content` | Inline page content overrides for one page scope (`?scope=/path`); returns `{ scope, overrides }` – used by the public visual editor |

## Public – customer accounts

Cookie-based customer accounts (email + password, optional – guests always stay
open). Sessions are HttpOnly, Secure, SameSite=Lax cookies; customer accounts
are separate from admin RBAC.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register` | Create a customer account; returns a one-time recovery code |
| POST | `/auth/login` | Sign in; sets the session cookie (rate limited / lockout) |
| POST | `/auth/recover` | Reset the password with the recovery code; rotates the code and revokes sessions |
| POST | `/auth/logout` | Clear the session cookie |
| GET / PATCH | `/profile` | Read / update the customer profile (session) |
| POST | `/profile/password` | Change the password (max 5 changes/day) |

## Public – travel & shared

| Method | Path | Purpose |
|---|---|---|
| POST | `/stripe-webhook` | Stripe events, signature verified, idempotent |
| GET | `/order/session/:id` | Payment status by Checkout Session |
| GET | `/order/:ref` | Payment status by booking reference |
| POST | `/event/:name` | Funnel counter |
| POST | `/lead` | Quote/contact form (`business`: travel, ecommerce, ventures, group) |
| GET | `/stats` | Funnel counters |
| POST | `/api/collect` | First-party analytics events (single or batch of 20) → D1 `analytics_events` + `analytics_sessions`; rate-limited, bots ignored |
| POST | `/visit` | Visit counter |
| GET | `/visitors` | Visitor totals by country |
| POST | `/track` | Daily funnel event |
| POST | `/checkout` | Travel Checkout Session (server-priced from `price_map`) |
| POST | `/ai/itinerary` | Itinerary planner (Workers AI) |
| POST | `/chin-chao` | «خادم زربيان» assistant (Workers AI) |

## Admin – authentication, own profile & security

| Method | Path | Permission |
|---|---|---|
| POST | `/admin/auth/request-otp` | – (rate limited, Turnstile when configured) |
| POST | `/admin/auth/verify-otp` | – (rate limited, lockout) |
| POST | `/admin/auth/logout` | session |
| GET / PUT | `/admin/auth/me` | session (`profile.edit` for changes) |
| POST | `/admin/auth/refresh` | session |
| GET / POST | `/admin/auth/backup-codes` | session |
| GET / PUT | `/admin/security/ip-allowlist` | `security.ip_allowlist` |

## Admin – store catalogue, media & settings

| Method | Path | Permission |
|---|---|---|
| GET / POST | `/admin/products` | `products.view` / `products.create` |
| PUT / DELETE | `/admin/products/:id` | `products.update` / `products.delete` |
| POST | `/admin/products/:id/variants` | `products.update` |
| PUT / DELETE | `/admin/products/:id/variants/:variantId` | `products.update` / `products.delete` |
| GET | `/admin/products/export` | `products.view` (CSV) |
| POST | `/admin/products/import` | `products.update` (CSV; stocktake writes adjustments) |
| GET | `/admin/media/usage` | `products.view` |
| POST | `/admin/media/cleanup` | `products.update` (orphan sweep) |
| POST | `/admin/products/:id/images` | `products.update` (multipart photo) |
| DELETE | `/admin/products/:id/images/:imageId` | `products.update` |
| POST | `/admin/share` | `products.view` (intent links; publishes when configured) |
| GET / POST | `/admin/discounts` | `discounts.view` / `discounts.manage` |
| PUT / DELETE | `/admin/discounts/:id` | `discounts.manage` (delete = deactivate) |
| GET / POST | `/admin/social/posts` | `products.view` (queue) / `settings.manage` (compose) |
| POST / DELETE | `/admin/social/posts/:id(/publish)` | `settings.manage` (publish now / cancel) |
| GET / PUT | `/admin/settings` | `settings.manage` |
| POST | `/admin/settings/test-deploy` | `settings.manage` |
| GET | `/admin/content` | `settings.manage` — list stored inline page-content overrides (optional `?scope=`) |
| PUT | `/admin/content` | `settings.manage` — save/reset one override (`scope`, `selector` t:n / i:n, `kind`, `value`; empty value deletes) |
| POST | `/admin/content/image` | `settings.manage` — multipart photo upload for inline page editing (R2 `content/`, 2 MB cap) |

## Admin – orders, fulfillment, returns & reviews

| Method | Path | Permission |
|---|---|---|
| GET | `/admin/orders` | `orders.view` – merged D1 + KV list with `?q&type&status&from&to&sort&dir&limit&offset` |
| GET | `/admin/orders/:ref` | `orders.view` |
| PUT | `/admin/orders/:ref/status` | `orders.update_status` |
| GET | `/admin/orders/:ref/risk` | `orders.view` (Stripe Radar) |
| POST | `/admin/orders/:ref/fulfill` | `fulfillment.manage` |
| POST | `/admin/orders/:ref/deliver` | `fulfillment.manage` |
| POST | `/admin/orders/backfill` | `super_admin` (KV → D1) |
| POST | `/admin/orders/:ref/receipt` | `orders.resend_receipt` |
| POST | `/admin/orders/:ref/refund` | `orders.refund` (optional `amount`, `returnId`) |
| GET | `/admin/returns` | `returns.view` |
| PUT | `/admin/returns/:id` | `returns.manage` (approve / reject / receive) |
| GET | `/admin/reviews` | `reviews.moderate` |
| PUT | `/admin/reviews/:id` | `reviews.moderate` |

## Admin – stock

| Method | Path | Permission |
|---|---|---|
| GET / POST | `/admin/stock` | `stock.view` / `stock.create` |
| PUT / DELETE | `/admin/stock/:id` | `stock.update` / `stock.delete` |
| POST | `/admin/stock/adjust` | `stock.adjust` |
| GET | `/admin/stock/history` | `stock.history` |
| GET / PUT | `/admin/alerts/low-stock` | `stock.view` / `stock.alerts_manage` |

## Admin – customers & privacy

| Method | Path | Permission |
|---|---|---|
| GET | `/admin/customer-flags` | `orders.view` |
| PUT | `/admin/customer-flags/:email` | `settings.manage` (notes / block) |
| GET | `/admin/customers/export` | `super_admin` (PDPA JSON export) |
| POST | `/admin/customers/anonymize` | `super_admin` (PDPA deletion) |

## Admin – analytics, reports & health

| Method | Path | Permission |
|---|---|---|
| GET | `/admin/analytics/overview` | `reports.view` — first-party site analytics (`?days=7..365`): KPIs, daily series, top pages, sources, referrers, devices, countries, events, products, funnel, hourly, realtime |
| GET | `/admin/analytics/ecommerce` | `reports.view` |
| GET | `/admin/analytics/reconciliation` | `reports.view` |
| GET | `/admin/analytics/payouts` | `reports.view` |
| POST | `/admin/analytics/report` | `analytics.report` |
| GET | `/admin/stats` | `reports.view` (business-unit scoped) |
| GET | `/admin/stats/revenue` | `reports.view` |
| GET | `/admin/reports` | `reports.view` |
| POST | `/admin/reports/run` | `reports.run` |
| GET / PUT | `/admin/reports/settings` | `reports.view` / `reports.settings` |
| DELETE | `/admin/reports/:date` | `reports.delete` |
| GET | `/admin/health` | `settings.manage` |

## Admin – users, permissions, sessions & audit

| Method | Path | Permission |
|---|---|---|
| GET / POST | `/admin/users` | `users.view` / `users.create` |
| PUT | `/admin/users/:id` | `users.update` |
| PUT | `/admin/users/:id/role` | `users.role` |
| PUT | `/admin/users/:id/permissions` | `users.permissions` |
| PUT | `/admin/users/:id/profile/photo` | `profile.photo_others` |
| POST | `/admin/users/:id/send-otp` | `users.resend_otp` |
| GET | `/admin/permissions` | session |
| GET | `/admin/sessions` | `sessions.view` |
| GET / DELETE | `/admin/sessions/:id` | `sessions.view` / `sessions.revoke` |
| GET | `/admin/audit` | `audit.view` |

## Admin – staff chat, calls & inquiries

All require `chat.use`; creating threads needs the matching `chat.*`
permission, call management `chat.calls_manage`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/staff/colleagues` | Colleagues of the caller's unit |
| GET / POST | `/admin/staff/threads` | List / create threads |
| GET / POST | `/admin/staff/threads/:id/messages` | History (newest 300) / send |
| PUT | `/admin/staff/threads/:id/archive` | Archive for the caller |
| POST | `/admin/staff/inquiries/reply` | Email reply to an inquiry (`chat.reply_inquiry`) |
| POST | `/admin/staff/calls` | Start a 1:1 call |
| GET | `/admin/staff/calls/incoming` | Ringing calls |
| GET | `/admin/staff/calls/:id` | Call state |
| GET | `/admin/staff/calls/:id/ice` | ICE servers |
| POST / PUT | `/admin/staff/calls/:id/(offer\|answer\|status\|ice)` | Signaling |
| POST | `/admin/staff/call-rooms` | Start a group call |
| GET | `/admin/staff/call-rooms/:id` | Room state |
| PUT | `/admin/staff/call-rooms/:id/(leave\|end)` | Leave / end |
| POST | `/admin/staff/call-rooms/:id/peers` | Join the mesh |
| PUT | `/admin/staff/call-rooms/:id/peers/:peerId` | Answer a peer offer |
| POST | `/admin/staff/call-rooms/:id/peers/:peerId/ice` | Peer ICE candidates |
| GET | `/admin/rtc/ice` | `chat.use` (STUN + short-lived TURN credentials) |

> Every `/admin/staff/*` route requires `chat.use` on top of the permission
> listed above; creating a thread additionally needs `chat.create_direct`,
> `chat.create_department`, `chat.create_guidance` or `chat.reply_inquiry`
> depending on its type.

## Auth levels

- **Public** – no session; CORS + CSRF origin checks and per-IP rate limits
  apply to writes.
- **Session** – any logged-in admin (OTP or a verified Cloudflare Access JWT).
- **Permission** – checked with `can(user, '<permission>')`; `super_admin`
  always passes.
