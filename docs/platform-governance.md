# NorthStars Platform Governance & Ownership

**Date:** 2026-12-22  
**Platform:** Next.js 16 + Cloudflare Workers + Cloudflare Pages + D1  
**Production Domain:** northstars.my  
**Admin Panel:** northstars.my/admin/

---

## 👑 Supreme Leaders (Super Admins)

Two supreme leaders own the platform with ultimate authority. **Neither can remove the other** — that requires GitHub token access which neither possesses.

| # | Name | Primary Email | Alias Email | Role | Authority |
|---|------|--------------|-------------|------|-----------|
| 1 | Maryam Nasir | maryam@northstars.my | maryam.alyafie01@gmail.com | **Super Admin / Supreme Leader** | Ultimate power (except removing the other leader) |
| 2 | Yusof Nasir | yusof@northstars.my | *Ask at first login* | **Super Admin / Supreme Leader** | Ultimate power (except removing the other leader) |

### Supreme Leader Powers

Both leaders can:
- ✅ Create, edit, and delete any admin user (except the other leader)
- ✅ Assign any role to any user (staff, admin, super_admin)
- ✅ Manage stock inventory (add, adjust, restock, refund)
- ✅ View all orders, leads, and audit logs
- ✅ Generate and export reports (CSV)
- ✅ Upload and manage their own profile photo
- ✅ Access all business experiences (Travel, eCommerce, Ventures)
- ✅ Configure Stripe Payment Links via Worker API

### Limitation (Mutual Protection)

❌ **Neither leader can delete or demote the other.** Removing a supreme leader requires:
- GitHub token access to the `mynorthstars/mynorthstars.github.io` repository
- Direct database manipulation in Cloudflare D1 (`admin_users` table)
- This is intentionally outside the platform UI to prevent accidental or unilateral removal

---

## 🔐 Authentication System

### Admin Login (Native Cloudflare OTP – primary)

**Cloudflare Zero Trust Access** (edge-level, 100% native, no Resend):
- Access application `northstars-admin` protects `northstars.my/admin`
- One-time PIN IdP enabled (`28da46e9-baca-4195-898d-c59f0250f445`)
- Login form: enter email → 6-digit code from `noreply@notify.cloudflare.com`
- Policy allows: maryam@northstars.my, yusof@northstars.my
- Team domain: `autumn-moon-7948.cloudflareaccess.com`

**Custom branded login** (`/admin/login`, fallback when Access is not active):
- 6-digit OTP sent by email via Resend (3,000 free emails/month)
- 10-minute expiry, rate limited (5 requests per 5 minutes per IP)
- Session token (24h) stored in localStorage; Bearer auth for API calls

### Turnstile CAPTCHA

Cloudflare Turnstile protects:
- `/admin/login` (OTP request + verify) – custom login fallback
- `/api/checkout` (Stripe checkout creation)
- Widget `northstars-admin`, site key `0x4AAAAAAG7THiOqhcrktS76` (public)

---

## 🏗️ System Architecture

### Configured Values (public, safe to commit)

| Setting | Value | Where |
|---------|-------|-------|
| Zero Trust team domain | `autumn-moon-7948.cloudflareaccess.com` | Access login URL base |
| Access application | `northstars-admin` (covers `northstars.my/admin`) | Zero Trust → Access → Applications |
| Access group `super_admin` | Maryam + Yusof emails | Zero Trust → Access → Groups |
| Turnstile site key (public) | `0x4AAAAAAG7THiOqhcrktS76` | Widget `northstars-admin`, domain `northstars.my` |
| Web Analytics token (public) | `d54ec6736714411b9373ca7acb947823` | RUM site `northstars.my` |
| Pages project | `northstars-my` (`northstars-my.pages.dev`) | Custom domain `northstars.my` |
| D1 database | `northstar-admin` (`84cba5ae-b107-43fa-96fb-13e6416e86d6`) | Worker binding `ADMIN_DB` |
| Worker | `northstar-api` | Route `northstars.my/api/*` |

### Worker Secrets (set, values never committed)

| Secret | Purpose |
|--------|---------|
| `STRIPE_KEY` | Live Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signature verification |
| `RESEND_KEY` | OTP + report email delivery |
| `TURNSTILE_SECRET_KEY` | Turnstile CAPTCHA server verification |
| `ADMIN_SEED_EMAIL` | `maryam@northstars.my` (first super admin bootstrap) |
| `EMAIL_FROM` | Default group/system sender (see `docs/email-architecture.md`) |
| `EMAIL_FROM_TRAVEL` | Optional: overrides the Travel sender |
| `EMAIL_FROM_ECOMMERCE` | Optional: overrides the eCommerce sender |
| `EMAIL_FROM_VENTURES` | Optional: overrides the Ventures sender |

### Rebuild Command (production)

```powershell
$env:NEXT_PUBLIC_TURNSTILE_SITE_KEY = '0x4AAAAAAG7THiOqhcrktS76'
$env:NEXT_PUBLIC_CF_ACCESS_LOGIN_URL = 'https://autumn-moon-7948.cloudflareaccess.com/cdn-cgi/access/login'
$env:NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN = 'd54ec6736714411b9373ca7acb947823'
pnpm build
wrangler pages deploy apps/web/out/ --project-name=northstars-my --branch=main
```

### Infrastructure (All $0 on Cloudflare Free)

| Layer | Service | Free Tier | Usage |
|-------|---------|-----------|-------|
| Hosting | Cloudflare Pages | Unlimited static, 500 builds/mo | Next.js static export |
| Compute | Cloudflare Workers | 100K requests/day, 10ms CPU | API, Stripe webhook, AI |
| Database | Cloudflare D1 | 5GB storage, 5M reads/day, 100K writes/day | Admin users, sessions, stock, audit |
| Cache | Workers KV | 1GB storage, 100K reads/day | Orders, leads, counters, rate limits |
| AI | Workers AI | 10K requests/day | Itinerary planner (Llama-3.2-3b-Instruct) |
| Auth | Cloudflare Zero Trust | 50 seats free | Edge OTP for admin |
| Email | Resend | 3K emails/month | OTP delivery, reports, leads |
| Analytics | Cloudflare Web Analytics | Unlimited | Cookie-free traffic tracking |
| Security | Cloudflare WAF/Transform Rules | Unlimited | CSP, rate limiting, CORS |
| DNS | Cloudflare DNS | Unlimited | northstars.my zone management |

### Route Structure

```
GET  /                        → Travel home page (AR default)
GET  /en/*, /ms/*             → Localized pages
GET  /admin/login             → Admin login (OTP or Zero Trust redirect)
GET  /admin/dashboard         → Admin dashboard (RBAC protected)
GET  /admin/orders            → Order management (RBAC protected)
GET  /admin/stock             → Stock management (admin+)
POST /admin/stock/adjust      → Stock adjustment (admin+)
GET  /admin/users             → User management (super_admin only)
POST /admin/users             → Create user (super_admin only)
DELETE /admin/users/:id       → Delete user (super_admin, not self)
GET  /admin/audit             → Audit logs (super_admin+admin)
GET  /admin/reports           → Daily reports (super_admin+admin)
POST /admin/reports/run       → Generate report (super_admin+admin)
GET  /api/ai/itinerary        → AI travel planner (Workers AI)
POST /api/checkout            → Dynamic Stripe Checkout (Turnstile protected)
POST /api/stripe-webhook      → Stripe payment webhook (signature verified)
```

---

## 💾 Database Schema (Cloudflare D1)

| Table | Purpose |
|-------|---------|
| `admin_users` | User accounts with roles (super_admin, admin, staff) |
| `admin_sessions` | OTP and session tokens with expiry |
| `stock_items` | Inventory for packages, services, products |
| `stock_adjustments` | Audit trail of stock changes |
| `audit_logs` | All admin actions with user, action, resource, IP |
| `rate_limits` | Per-IP endpoint rate limiting |

### Seed Data (Hardcoded Supreme Leaders)

The following two users are **hardcoded** and cannot be removed via the UI:

| id | email | alias_email | name | role | is_active | created_at |
|----|-------|-------------|------|------|-----------|------------|
| `admin_maryam_001` | maryam@northstars.my | maryam.alyafie01@gmail.com | Maryam Nasir | super_admin | 1 | 2026-12-22 |
| `admin_yusof_001` | yusof@northstars.my | (ask at login) | Yusof Nasir | super_admin | 1 | 2026-12-22 |

---

## 🔒 Security Model

### Authentication Layers (in priority order)

1. **Cloudflare Zero Trust Access** — Edge-level OTP, intercepts all `/admin/*` requests
2. **Bearer Token** — Session token in `Authorization: Bearer <token>` header
3. **Legacy URL Token** — `?token=` query parameter (deprecated, for backward compatibility)

### Authorization

- **super_admin**: Full access including user management, audit logs, reports
- **admin**: Orders, stock, reports (no user management, no audit logs)
- **staff**: Stock adjustments only (no order viewing, no user management)

### Protection Mechanisms

- Rate limiting on write endpoints (5-30 requests per minute per IP)
- CSRF origin check (only `https://northstars.my` allowed)
- Stripe webhook HMAC-SHA256 signature verification
- Webhook amount verification against catalogue prices
- Content-Security-Policy header
- Turnstile CAPTCHA on sensitive forms

---

## 📋 Pending Owner Actions

| Item | Action Required | Where |
|------|----------------|-------|
| Enable Zero Trust Access | Click "Enable Access" at dash.cloudflare.com → Zero Trust → Access | Cloudflare Dashboard |
| Create Access Application | For `northstars.my/admin/*` with email OTP policy | Cloudflare Dashboard → Access → Applications |
| Create Access Groups | `super_admin`, `admin`, `staff` groups with member emails | Cloudflare Dashboard → Access → Groups |
| Set Worker Secrets | `TURNSTILE_SECRET_KEY`, `ADMIN_SEED_EMAIL`, `RESEND_KEY` | Cloudflare Dashboard → Workers → Variables |
| Set Pages Env Vars | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_CF_ACCESS_LOGIN_URL`, `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` | Cloudflare Dashboard → Pages → Settings → Environment variables |
| Stripe TEST key | Provide `sk_test_...` for test-mode verification | Worker secret `STRIPE_KEY` |
| Stripe LIVE manual test | Buy RM 10 product to confirm funds reach bank | Manual test via Stripe dashboard |
| Profile photos | Yusof's alias email to be provided at first login | Admin UI → Profile |

---

## 🚨 Emergency Contacts

- **GitHub Repository:** mynorthstars/mynorthstars.github.io
- **GitHub Token Access:** Required for removing supreme leaders (not held by either leader)
- **Cloudflare Account:** cloudflare@northstars.my (Global API Key in Windows Credential Manager)
- **Stripe Account:** NORTH STAR SERVICES (Malaysia, MYR) — live key in temp file
