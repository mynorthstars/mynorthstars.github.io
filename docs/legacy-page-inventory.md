# Legacy Page Migration Inventory

Status: Phase 3 record · Source of truth for what still lives on the legacy site
and where each page belongs. Nothing is removed from production until its
replacement is verified.

## Classification key

- **Corporate** – belongs to the shared NorthStars Group platform.
- **Travel** – belongs to the NorthStar Travel experience.
- **Operations** – internal tooling, never part of the public site.
- **Done** – already migrated to the Next.js app.

## Inventory

| Page | Legacy file / URL | Class | New location | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| Home / Travel workspace | `index.html` → `/` | Travel | `apps/web` `/` | Partially migrated (shell only) | Full experience is Phase 4. Production page untouched. |
| eCommerce store | `ecommerce/index.html` → `/ecommerce/` | Travel (business) | `/ecommerce/`, `/en/ecommerce/`, `/ms/ecommerce/` | Done | Stripe links, WhatsApp tiles, shipping info preserved. |
| Ventures | `ventures/index.html` → `/ventures/` | Ventures | `/ventures/`, `/en/ventures/`, `/ms/ventures/` | Done | Services, contact channels preserved. |
| Group page | `group.html` → `/group.html` | Corporate | `/group/`, `/en/group/`, `/ms/group/` | Done | `/group.html` 301 → `/group/` via `_redirects`. |
| Privacy policy | `privacy.html` → `/privacy.html` | Corporate (legal) | `/privacy/` + locales | Not migrated | Legal text must be reviewed per business before publishing under a shared route. Keep on legacy until then. |
| Terms & conditions | `terms.html` → `/terms.html` | Corporate (legal) | `/terms/` + locales | Not migrated | Same as privacy. |
| Travel guide | `travel-guide.html` → `/travel-guide.html` | Travel | Travel routes (Phase 4) | Not migrated | Contains affiliate slots and SEO content – migrate with Travel, keep URL. |
| Booking confirmation | `booking-confirmed.html` → `/booking-confirmed.html` | Travel | Travel routes (Phase 4) | Not migrated | Depends on `?session_id=` verification against the Worker – migrate together with the booking flow. `noindex`. |
| Administration | `admin.html` → `/admin.html` | Operations | Separate protected app | Not migrated | Token-gated by the Worker. Recommendations: `noindex`, Cloudflare Access, never bundle the token. |
| Custom 404 | `404.html` | Corporate | `app/global-not-found.tsx` | Done | Arabic RTL document with links to the group and home. |
| Legacy redirects | `products.html`, `partnership.html` | Corporate | `_redirects` (301) | Done | Both redirect to their business pages. |

## Cutover rules

1. Do not switch DNS until every row marked *Not migrated* has either a migrated
   page or a verified redirect on the new platform.
2. `admin.html` and `booking-confirmed.html` must keep working against the same
   Worker contract – no API changes without an approved contract change.
3. Keep `privacy` and `terms` reachable at their exact legacy URLs until the
   legal texts are approved for the shared platform.
4. The Worker and its KV data are independent of the hosting switch.
5. Rollback: GitHub Pages keeps serving the legacy site until the cutover is
   signed off.
