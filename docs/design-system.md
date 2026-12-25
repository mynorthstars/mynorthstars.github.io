# NorthStars by Alyafie Group Design System

Status: Phase 2 of the Next.js migration (`migration/nextjs`)
Owner: NorthStars by Alyafie Group · Applies to: `apps/web` and every `@northstars/*` package

The design system encodes the corporate hierarchy once and reuses it everywhere:

```
NorthStars by Alyafie Group            ← parent identity (never a tab)
├── NorthStar Travel              ← sibling business
├── Al-Gharamah Medical Tourism   ← sibling business
├── NorthStar eCommerce           ← sibling business
└── NorthStar Ventures            ← sibling business
```

## 1. Packages

| Package | Responsibility |
| --- | --- |
| `@northstars/branding` | Parent + four business brand definitions, sibling order, URL→business resolution |
| `@northstars/ui` | Reusable interface primitives (`Container`, `Button`, `ButtonLink`, `BrandMark`, `LanguageSwitcher`) |
| `@northstars/i18n` | Locale registry, dictionaries, `translate()`, `detectLocale()` and the React `LanguageProvider` / `useLanguage()` |
| `@northstars/travel-core` | Pure Travel domain logic (seasons, quotes, deposits, currency, references, package ids, payment-link resolution) |
| `@northstars/config` | Shared tsconfig, Prettier config and ESLint base |

## 2. Tokens

Tokens are the Tailwind v4 `@theme` block in `apps/web/src/app/globals.css`
(the only place Tailwind can see `@theme` together with `@import 'tailwindcss'`).
They carry the legacy palette unchanged:

| Token group | Meaning | Example |
| --- | --- | --- |
| `--color-emerald-*` | Sky blue from the logo's globe | `bg-emerald-600` `#146a8e` |
| `--color-ocean-*` | Deep navy from the logo's plane | `bg-ocean-900` `#0d1230` |
| `--color-gold-*` | Sunset orange from the island/sun | `bg-gold-400` `#f7941d` |
| `--color-sand-*` | Warm neutral backgrounds (`50`–`400`) | `bg-sand-50` `#fdfbf6` |
| `--color-line` / `--color-line-soft` | Visible UI boundaries: inputs & grids (3.5:1) / cards & dividers (2.8:1) | `border-line`, `border-line-soft` |
| `--color-ink` | Body text | `text-ink` `#132420` |
| `--font-display` / `--font-body` | Sora / Manrope via `next/font`, Cairo / Tajawal Arabic fallback | `font-display` |
| `--shadow-soft` / `--shadow-gold` | Elevation | `shadow-soft` |

### Colour system (2026-12-25 audit)

- **60 / 30 / 10 balance** – warm sand + white are the canvas (~60%),
  navy (`ocean-800`/`ocean-900`) is the only dark anchor family (~30%),
  sunset orange (`gold-400`) is the single primary-CTA accent (~10%); sky blue
  (`emerald-600/700`) is reserved for secondary actions, links and small
  informational tints. Large dark sections (hero, destinations, why-us, quote
  form, booking wizard, store bands, medical CTA) all use the navy family – no
  more teal blocks competing with navy.
- **Contrast** – `text-ocean-500` and darker is the minimum for meaningful
  copy (9.7:1 on white), `text-ocean-500` replaced the old pale
  `text-ocean-400` for body text, `emerald-500` was darkened to `#197ea8`
  (4.9:1), and gold text on light surfaces uses `gold-600` (≥ 4.9:1).
  On navy surfaces, low-opacity sand text is at least `/80`.
- **Neutral structure** – card and divider borders use warm `sand-200`
  instead of pale blue; sky-blue tints (`emerald-50/100/200`) are kept only
  for accents, icons and active states so accents stay meaningful.
- **No off-brand scales** – public pages use only the brand tokens
  (emerald/gold/ocean/sand); legacy `teal-*`, `slate-*` and `amber-*` classes
  were mapped onto the brand palette.
- **Missing token fix** – `emerald-300`, `ocean-200/300`, `gold-200/700/800`
  were referenced by existing classes but absent from `@theme`; they are now
  defined so those utilities render.
- **Borders & grids (2026-12-25 follow-up)** – pale borders were invisible
  (1.1–1.4:1). Added two boundary tokens: `line` (#7c88ad, 3.5:1 on white) for
  form fields and table grids, and `line-soft` (#9099bb, 2.8:1 + shadow) for
  cards and dividers. All `border-emerald-100/200`, `border-sand-100/200`,
  pale gold borders and blue focus outlines were remapped to these tokens;
  focus borders use `emerald-600` and focus rings `emerald-500`. Placeholders
  use `#5b6685` (5.7:1) globally. MM2H table headers now use a distinct
  `sand-200` fill. Admin dark mode remaps the new tokens to dark borders.
- **Interaction polish (2026-12-25)** – every suitable card/row/button has a
  hover state (lift + border + shadow + background): package cards, booking
  channels, MM2H tiers, medical packages/hospitals (image zoom), Heritage
  products, Group business cards, Ventures services/process items, restaurant
  info cards, FAQ summaries, table rows; form controls get a hover border and
  buttons/summaries a pointer cursor. The booking wizard's Back/Next bar is
  **sticky** at the bottom of the viewport while scrolling a long step.
- **Verification** – axe-core colour-contrast audit: 0 violations across
  home, ecommerce, heritage, ventures, medical, group, travel guide, privacy,
  restaurant, English and product pages; boundary contrast checked against
  WCAG 1.4.11 (≥ 3:1 for inputs and grids).

### Admin mode & visual editor (`components/site-admin/`)

- Public pages verify the admin session with `/api/admin/auth/me`; visitors
  never see any controls. The floating admin bar offers an **Edit page**
  toggle (`settings.manage`), contextual admin links (open in a new tab) and a
  share sheet.
- **Edit page** highlights text blocks and content photos in `<main>`; clicking
  edits text or replaces a photo (R2 upload). Overrides are stored per
  path + locale in D1 `content_overrides` and applied for every visitor.
- **Product editor** (`Modify product`) edits names/descriptions (AR/EN/MS),
  photos and variants inline on product pages; product cards get an admin-only
  pencil. Admin links deep-link to `/admin/products/?edit=<id>`.
- Border/hover tokens above apply to the editor UI too; admin dark mode remaps
  `line` / `line-soft` to dark borders.

Typography site-wide (public pages **and** admin): **Sora** for display/headings
and **Manrope** for body/UI text, loaded with `next/font/google` in
`apps/web/src/components/corporate/root-document.tsx` (self-hosted at build, no
runtime Google Fonts request). Both faces are Latin-only, so Arabic glyphs fall
back to **Cairo** (display) and **Tajawal** (body), which stay loaded in the
same font class. Stacks are declared in the `@theme` block of `globals.css`
(`--font-display: var(--font-sora), var(--font-cairo), 'Cairo', sans-serif`).

## 3. Brand definitions

`@northstars/branding` is the single source of the hierarchy:

```ts
import { GROUP, BUSINESSES, BUSINESS_ORDER, businessForPath } from '@northstars/branding';

GROUP.name                       // 'NorthStars by Alyafie Group'
BUSINESSES.travel.name           // 'NorthStar Travel'
BUSINESS_ORDER                  // ['travel', 'medical', 'ecommerce', 'ventures'] – Travel first
businessForPath('/ecommerce/')   // 'ecommerce'
businessForPath('/group/')       // null – the parent is not a business
```

Each `Brand` carries `key, name, descriptor (Arabic), tagline, href, icon, accent`.
`accent` is applied through inline custom properties, never as dynamic Tailwind
class names (the scanner cannot see those).

## 4. Components (`@northstars/ui`)

| Component | Notes |
| --- | --- |
| `Container` | Max-width + responsive horizontal padding |
| `Button` / `ButtonLink` | Variants `primary`, `secondary`, `ghost`; sizes `sm`, `md`; focus-visible ring |
| `BrandMark` | Logo + name + optional descriptor/tagline; `tone` `onDark`/`onLight`; presentational only (wrap it in a link) |
| `LanguageSwitcher` | AR/EN/MS `<select>` backed by `useLanguage()` |

Corporate composition lives in the app (`apps/web/src/components/corporate`):

- `ParentCompanyHeader` – Level 1, persistent, no subsidiary CTA.
- `BusinessTabs` – Level 2, three horizontal siblings; the active tab follows
  `usePathname()` via `businessForPath()` (URL is the source of truth).
- `BusinessPageHeader` – business brand, navigation and CTA inside the workspace.
  Nav items support an optional icon or photo, `featured` flag and `tone` (`rose` /
  `azure`). Featured destinations render as fully rounded translucent pink-glass
  capsules with a circular medallion, circular arrow button, sheen and hover lift;
  medallions use a photo when `image` is provided (abaya/jubbah for **Arabian Heritage
  Store**, a single-dish lamb mandi photo for **Arabian Restaurant**) and fall back to
  the tone-coloured icon.
  Regular links use lighter white/gold pills.

### Storefront pattern (`apps/web/src/experiences`)

The eCommerce shop (`/ecommerce/#products`) uses a modern storefront shell:

- `StoreShopBar` – a navy-to-teal gradient search band holds the white search field,
  saved-items toggle and sort control. Below it, categories sit in a horizontally
  scrollable sand tab rail with numeric count badges. A separate row pairs icon-led
  filter chips (Package, Truck, Star) with an aligned tag strip marked by a Tag icon;
  selected filters turn emerald with white icons and selected tags turn gold. A compact
  result counter and reset action close the bar. Checkbox inputs use invisible overlays
  on the full chip so both keyboard and pointer clicks work while preserving real
  checkbox semantics.
- `StoreProductGrid` – 4:3 image cards with overlay badges and heart buttons,
  line-clamped copy, labelled add-to-cart buttons, gradient placeholders when a
  product has no image, inline restock notification for sold-out items, an illustrated
  empty state and a payment/shipping footer.
- `EcommerceExperience` wraps the shop in a rounded white surface with a soft ring and
  shadow on the `bg-sand-50` section, with ambient emerald/gold glows and trust badges
  in the section header.
- Keep existing accessible names for controls and card headings: the store E2E suite
  (`e2e/store.spec.ts`) selects filters, sort and wishlist actions by role/name and
  asserts the product heading order.

## 5. Internationalisation

Same model as the legacy site: Arabic is the source, dictionary keys are the
Arabic strings, `en`/`ms` dictionaries keep 421 keys each, language choice is
stored in `localStorage['northstar-locale']`, direction flips RTL↔LTR. No new
i18n library. `LanguageProvider` restores the stored locale after hydration so
the static HTML stays Arabic-first.

## 6. Accessibility

- Semantics: one `header` banner, `nav` for the tabs, `main` per workspace.
- Tabs use `aria-current="page"` on real links (navigation, not fake tabs).
- Every interactive element has a `focus-visible` ring.
- axe-core audits: zero violations on `/`, `/ecommerce/`, `/ventures/`, `/group/`
  (colour-contrast excluded in jsdom/live runs where it cannot be measured) and
  in component tests.

## 7. Styling constraints (documented on purpose)

- Tailwind v4 with the Next app: `@theme` must be in the app's CSS entry
  (`apps/web/src/app/globals.css`) – Turbopack treats imported CSS as separate
  modules.
- Class detection is pointed at the workspace root with Tailwind's inline
  `source()` modifier (`@import 'tailwindcss' source('../../../../')`); the
  separate `@source` at-rule is rejected by Turbopack's CSS parser.
- Static export on Windows writes RSC segment files into nested folders
  (upstream Next.js bug #85374). `scripts/fix-rsc-segments.mjs` runs after every
  build to create the flat aliases the client requests; it is a no-op on
  Linux/macOS.

## 7a. Admin shell

`apps/web/src/components/admin/admin-shell.tsx` renders the shared admin
chrome for every `/admin/*` page:

- **Sidebar** (268px, collapsible to 76px, persisted in `ns_admin_sidebar`,
  groups: Overview, Sales & customers, Team & reports, Administration). Entries
  with a `permission` are hidden when the cached admin user lacks it.
- **Top bar** – breadcrumb + page title, command-palette trigger (`⌘K` /
  `Ctrl+K` / `/`), AR/EN segmented control, light/dark toggle and account menu.
- **Command palette** – filters every visible admin page in AR or EN, keyboard
  navigation (↑ ↓ ↵ Esc) and jump-to-page.
- **Mobile** – slide-over drawer under `lg` with a backdrop.
- **Theme** – `.admin-dark` on the shell root remaps the shared surface classes
  (plus `.admin-sidebar`, `.admin-topbar`, `.admin-menu`, `.admin-palette`).
- **Typography** – Sora (display) + Manrope (body), same site-wide font class
  as the public pages; Arabic glyphs fall back to Cairo / Tajawal.

## 8. Conventions

- Files `kebab-case.tsx`, exported symbols `PascalCase`, hooks `use*`.
- Components accept `className` and merge it last.
- Business-specific logic never enters `@northstars/ui`; shared logic never
  enters a business folder.
- New business = one `Brand` entry + one route folder + one card; the tabs and
  typechecking update automatically (`BusinessKey` is a union).
