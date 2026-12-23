# Architecture Article Gap Analysis

**Reference:** "Assemble a full-stack, zero-cost architecture on Next.js, Cloudflare Free, and GitHub"
**Date:** 2026-12-22 · updated 2026-12-23
**Status:** Living document

## Gap Analysis

| # | Facility | Article Recommendation | Our Status | Priority | Action |
|---|----------|----------------------|------------|----------|--------|
| 1 | Next.js on Cloudflare Pages | SSR/Static export via OpenNext/vinext | ✅ Deployed (static export) | - | Done |
| 2 | GitHub CI/CD | Workers Builds / Pages (3,000-500 builds/mo) | ✅ CI configured | - | Done |
| 3 | Cron Triggers | Scheduled background jobs (100K/day) | ✅ 21:00 MYT daily report | - | Done |
| 4 | Cloudflare Workflows | Multi-step booking confirmations (3,000 steps/day) | ❌ Not implemented | Medium | Add Workflows binding |
| 5 | Durable Objects | Real-time seat/inventory locking, live chat | ❌ Not implemented | Medium | Add DO namespace |
| 6 | Cloudflare D1 | Primary SQL DB (5GB, 5M reads/day, 100K writes/day) | ✅ Deployed (admin system) | - | Done |
| 7 | Workers KV | Edge key-value cache (1GB, 100K reads/day) | ✅ Deployed (orders/leads/counters) | - | Done |
| 8 | Cloudflare R2 | Object/media storage (10GB/mo) | ❌ Requires card on file | Low | Document blocker |
| 9 | Drizzle/Prisma ORM | Type-safe schemas with Git-tracked migrations | ❌ Raw SQL | Low | Optional upgrade |
| 10 | Self-hosted Auth (Better Auth/Auth.js) | Unlimited users, email/password, OAuth, 2FA | ⚠️ Custom OTP (functional) | Medium | Upgrade to Better Auth |
| 11 | RBAC | Distinct permissions per role | ✅ Permission-based RBAC (role templates + per-user overrides) | - | Done – see `access-control.md` |
| 12 | Admin Panel (shadcn/ui + TanStack Table) | Unified /admin route group | ✅ Custom Tailwind admin | Medium | Upgrade UI later |
| 13 | Cloudflare Zero Trust Access | Free up to 50 seats, edge OTP/SSO before /admin | ⏸ Declined by owner | - | OTP-only admin; Worker ignores `Cf-Access-*` headers unless a signed JWT validates |
| 14 | Cloudflare Turnstile | Unlimited free CAPTCHA for login/checkout/forms | ✅ IMPLEMENTED | - | Done - on /admin/login and /api/checkout |
| 15 | Stripe Payments | $0 monthly, per-transaction only | ✅ Integrated | - | Done |
| 16 | Resend Email | 3,000 free transactional emails/month | ✅ Configured (+ Cloudflare Email Sending) | - | Done – see `email-architecture.md` |
| 17 | Cloudflare Email Routing | Unlimited custom domain aliases | ✅ Destination addresses / sending subdomain | - | Inbound stays with Zoho (MX); Cloudflare handles outbound |
| 18 | Workers AI | 10,000 free Neurons/day (AI planner/recommender) | ✅ IMPLEMENTED | - | Done - /api/ai/itinerary with Llama-3.2-3b-Instruct |
| 19 | Cloudflare Web Analytics | Cookie-free traffic tracking | ✅ IMPLEMENTED | - | Done - beacon script added to root layout (token configurable) |
| 20 | Cloudflare Cache Rules | Aggressive caching to save Worker quota | ✅ IMPLEMENTED | - | Done - via _headers file (static assets 1yr, public pages 1hr) |

## Critical Fixes (Zero Cost, High Impact)

1. ~~**Zero Trust Access** - Edge-level OTP/SSO for /admin/\* before Next.js~~ – declined by the owner; OTP-only admin.
2. **Cloudflare Turnstile** - CAPTCHA protection on login/checkout forms
3. **Workers AI** - AI travel itinerary planner endpoint
4. **Cache Rules** - CDN caching for public pages (saves 100K/day Worker quota)
5. **Web Analytics** - Cookie-free observability
