# Competitor gap analysis — m-arabi.com vs. Alyafie / NorthStar Travel

Date: 2026-12-26
Scope: full crawl of https://www.m-arabi.com/ (Almohit Travel & Tours, Malaysia) vs.
our Travel site (`apps/web`, alyafie.my) and the Worker/admin platform.

---

## Implementation status (2026-12-26)

All P0/P1 gaps below are implemented in the codebase:

| Gap | Implemented as |
|---|---|
| Destination hubs (12 countries) | `/destinations/` + `/destinations/<country>/` (AR/EN/MS) from `apps/web/src/content/travel/destinations.ts` |
| City SEO pages (33) | `/destinations/<country>/<city>/` with attractions, hotels, restaurants, malls, weather, FAQ, reviews, offers |
| Attractions directory | 38 POI pages at `/places/<slug>/` (TouristAttraction / Restaurant / ShoppingCenter JSON-LD) |
| Hotel directory | 10 hotel pages at `/hotels/<slug>/` (rooms, nearby places, stars, Hotel JSON-LD) |
| Restaurants & malls | included in `/places/<slug>/` and city pages |
| Blog / travel tips | `/blog/` + 6 article pages (`/blog/<slug>/`, Article JSON-LD) |
| Offers pages | `/offers/` + `/offers/<country>/` (per destination, linked to wizard) |
| Practical info | `/travel-info/` (transport, airlines, embassies, numbers, events) |
| Booking terms | `/booking-terms/` (deposit 20 %, cancellation, Maybank transfer details) |
| Credentials & branches | `/credentials/` (MOTAC/MATTA placeholders stay blank until owner supplies numbers, HQ map link) |
| Weather + local time | `WeatherWidget` on destination + city pages (Open-Meteo, CSP updated in `_headers`) |
| Reviews & ratings | `travel_reviews` D1 table (`011_travel_reviews.sql`), `GET/POST /api/reviews`, admin moderation API + `/admin/reviews/` |
| FAQPage / BreadcrumbList schema | on every hub page; plus FAQPage added to the Travel homepage JSON-LD |
| Site search | `/search/` (client-side over all content; header search icon) |
| More destinations in catalogue | 7 new packages: Maldives, Sri Lanka, Vietnam, Egypt, China, UK, Russia (`catalogue/index.ts`, `data/packages.ts`, `price_map.json`) |
| Sitemap | `scripts/sync-travel-sitemap.mjs` added 342 travel content URLs (114 paths × 3 locales) |
| Header/footer nav | links to destinations, offers, blog, traveller info, booking terms, credentials, search |

Still owner-dependent (unchanged): real MOTAC/MATTA licence numbers, real video
testimonials (section hidden while `VIDEO_TESTIMONIALS` is empty), extra branch
details, non-Malaysian bank accounts. Deployment checklist is at the bottom of
this file.

---

## Original analysis

---

## 1. What m-arabi.com is (crawl summary)

Crawled: homepage, 264 pages in the first pass plus the XML sitemap
(498 URLs) and 4,099 further internal links discovered from the nav/footer.
Arabic-only, classic PHP site (`*.php` + Arabic slug `.html`), one locale.

### Site tree (observed)

| Section | URL pattern | Count seen |
|---|---|---|
| Home | `/` | 1 |
| Country tourism hub | `/السياحة-{country}.html` | 12 countries |
| Country landing | `/country-{country}.html` | 12 |
| About a country | `/aboutmalaysia.php` | 1 (Malaysia) |
| City page (SEO article) | `/cities.php?itemid=`, `/مدينة-*-{country}.html` | 70+ (21 in sitemap; 12 in Malaysia alone) |
| Attractions list | `/places.php?itemid=`, `/الاماكن-السياحية-*` | 32 list pages |
| Attraction detail | `/placesdetails.php?itemid=` | 78 in sitemap |
| Hotels list by city | `/hotels.php?itemid=`, `/فنادق-*` | 55+ list pages |
| Hotel detail | `/hoteldetails.php?itemid=`, `/hotel-*.html` | 148 in sitemap (site claims ~2,051 hotels) |
| Restaurants list by city | `/restaurants.php?itemid=`, `/المطاعم-*` | 36 list pages |
| Restaurant detail | `/rdetails.php?itemid=` | 10 in sitemap |
| Malls list by city | `/malls.php?itemid=`, `/مولات-*` | 43 list pages |
| Mall detail | `/mallsdetails.php?itemid=` | 54 in sitemap |
| Holiday offers | `/عروض-سياحية-{country}.html`, `/packages.php` | 10 offer pages, 48 package pages |
| Travel tips / blog | `/نصائح_سياحية` | index (+ article pages) |
| "Arab travellers" guides | `/المسافرون-العرب-{country}.html` | 11 |
| Weather + local time | `/weather.php?itemid=` | 6 countries |
| Video testimonials | `/testimonial.php` (paged) | 15 pages × ~20 YouTube embeds |
| Company + documents | `/aboutus.php` | IATA no. 20313952, MOTAC licence (since 2009), MATTA membership + verify links |
| How to book + terms | `/booking.php` | deposit 20 %, flight paid in full, cancellation 5 % fee, 4-country bank accounts (SA/MY/OM/AE) |
| Services | `/services.php` | flights, hotels, transport fleet (buses 44/40/20/14/10 seats; cars 4/6/10; Mercedes) |
| Contact | `/contactus.php` | Google Maps embed, phones, WhatsApp, email |
| Practical info | `/transport.php` (KTM/MRT/monorail/airport train/buses/ferries), `/airlines.php` (airlines + cargo), `/embassy.php` (Arab embassies in Malaysia), `/numbers.php` (emergency + useful numbers), `/events.php` | 5+ pages |

### Notable on-page features (m-arabi)

- **Hotels**: room types with descriptions, 90+ image galleries, hotel notes,
  "nearby places" tabs (restaurants, malls, supermarket, ATM, parks, mosques),
  rating + "share your opinion" form, similar hotels, related articles, videos, map.
- **City pages**: overview, distance from KL, weather, attractions, hotels,
  restaurants, FAQ (FAQ schema), "share your opinion" form, related articles, video.
- **Attraction / restaurant / mall detail**: description, gallery, location,
  nearby hotels, related articles, review form.
- **Search boxes** on hotel / attraction lists.
- **Home**: destination grid with live counts ("(346) فندق · (116) مكان سياحي"),
  video testimonials carousel, services, offers, blog teasers, full sitemap footer.
- **Trust**: licence + IATA + MATTA evidence with verification links and scans.
- **4 office addresses with Google Maps** (HQ Seri Kembangan, Bukit Bintang,
  Jakarta, Bangkok) + social channels (FB, X, Instagram, WhatsApp, YouTube).
- GTM (`GTM-TZ3NSP4`) on every page, JSON-LD on home + city + places (FAQ schema).

---

## 2. Feature comparison

| Capability | m-arabi.com | Our site (today) | Gap? |
|---|---|---|---|
| Languages | Arabic only | AR / EN / MS with hreflang + static locale pages | We are ahead |
| Online payment | none (bank transfer / WhatsApp) | Stripe FPX + cards, payment links, dynamic checkout, webhook, receipts, refunds | We are ahead |
| Booking wizard | none ("how to book" static page) | 4-step wizard, seasonal pricing, deposits, installments, add-ons, currency switcher | We are ahead |
| Pricing engine | none | `@northstars/travel-core` | We are ahead |
| Admin platform | none public | full RBAC admin, CRM, orders, analytics, content editor | We are ahead |
| AI assistant | none | Khadem Zurbian (RAG + FAQ intents) | We are ahead |
| Other verticals | oud/trading (minor) | eCommerce store + heritage, medical tourism, restaurant, ventures/MM2H, group | We are ahead |
| Destinations in catalogue | 12 countries | 5 countries (Malaysia, Thailand, Indonesia, Singapore, Turkey) | **Yes** |
| Country / city content hub | 12 country hubs, 70+ city pages | 4 destination cards (no pages) + 1 travel-guide page | **Yes — biggest gap** |
| Attractions directory | 78+ detail pages, list per city | none | **Yes** |
| Hotel directory | 148+ detail pages, lists per city, rooms, nearby POIs | none (hotels only inside package notes) | **Yes** |
| Restaurants (halal) directory | 26 lists + 10 detail pages | none | **Yes** |
| Malls / shopping directory | 54 detail pages + 21 lists | none | **Yes** |
| Dedicated offers pages per country | 10 pages, 48 packages | Packages live on homepage only (5 country tabs) | **Partial** |
| Blog / travel-tips articles | index + many articles, related articles | 1 static `travel-guide` page | **Yes** |
| Video testimonials | 15 pages of YouTube videos | 3 text testimonials (initials avatars), GOOGLE_BUSINESS_URL empty | **Yes** |
| Weather + local time | 6 country pages (live widget) | none | **Yes** |
| Practical travel info | transport, airlines, embassies, phone numbers, events, cargo | none (some in guide) | **Yes** |
| Company credentials page | IATA / MOTAC / MATTA with verification | not present (PENDING #3 waits on MOTAC) | **Yes (blocked on owner)** |
| Multiple branches + maps | 4 offices with Maps links | 1 location, no map list | **Partial** |
| Booking terms / cancellation / deposit policy page | dedicated page | generic in Terms §3–4 | **Partial** |
| Bank transfer accounts by country | 4 countries (SA, MY, OM, AE) | Maybank only (in wizard) | **Partial** |
| "Arab travellers" guide pages | 11 country guides | none | **Yes** |
| On-page reviews / rating submission | review forms on city/hotel/place | none | **Yes** |
| Search on directory pages | search box on hotels/places | package search widget (dest/date/guests) only | **Partial** |
| FAQ rich schema | FAQ schema present | FAQ section exists but no FAQPage JSON-LD | **Yes** |
| Directory schema | JSON-LD on city/place pages | WebPage/TravelAgency/Organization only | **Partial** |
| Google Tag Manager | yes | GA4 + first-party analytics + Meta pixel (no GTM container) | optional |

### Where we are already ahead (do not lose these)

- Multilingual static SEO pages + hreflang (`ar`, `en`, `ms`).
- Real online payments (Stripe: FPX/cards, deposits, installments, refunds, reconciliation).
- Booking wizard + seasonal pricing + add-ons + multi-currency display.
- Full admin/CRM/analytics/audit/RBAC, content overrides editor, staff chat.
- AI assistant with FAQ RAG + WhatsApp/email automation.
- Full eCommerce, medical tourism, restaurant, ventures/MM2H verticals.
- Legal pages, privacy, consent, D1-backed product/stock management.

---

## 3. Prioritised backlog — what we need to implement

Legend: **Effort** S ≤ 1 day, M 2–4 days, L 1–2 weeks (incl. content/CMS).
**Dep.** = owner input needed.

### P0 — SEO content moat (the main competitive gap)

1. **Destination hub pages** (`/{locale}/destinations/{country}/`):
   12 country hubs (start with Malaysia, Indonesia, Thailand, Singapore, Turkey
   where we sell; add Maldives, Sri Lanka, Vietnam, Egypt, China, UK, Russia as content-only).
   Each hub: overview, best time, cities, top attractions, hotels, restaurants, malls,
   offers, FAQ (with `FAQPage` JSON-LD), related articles, CTA to packages.
   Effort L. Dep. copy/photos (AI-generated drafts OK).
2. **City pages** (`/destinations/{country}/{city}/`): Kuala Lumpur, Langkawi, Penang,
   Johor, Malacca, Kota Kinabalu, Kuching, Genting, Cameron, Bali, Jakarta, Bandung,
   Bangkok, Phuket, Chiang Mai, Krabi, Singapore, Istanbul, Cappadocia, Trabzon …
   Each: intro, distance/transport, weather, attractions, hotels, restaurants, FAQ,
   related offers, "book this trip" CTA. Effort L (templated).
3. **Attraction detail pages** (Pexels/own images): name, description, location, map,
   opening hours, ticket info, nearby hotels/restaurants, related articles.
   Start with the ~40–60 POIs we already reference in packages; grow to 100+.
   Effort L. Dep. content.
4. **Hotel directory** (list by city + detail): room types, gallery, notes,
   nearby POIs (restaurants/malls/supermarket/ATM/park/mosque), rating + review form,
   similar hotels, "request this hotel" → WhatsApp/lead. Effort L.
   Data model: `hotels`, `hotel_images`, `hotel_rooms`, `hotel_pois` (D1), public API.
5. **Restaurants (halal) and malls directories** by city + detail. Effort M each.
6. **Travel tips / blog**: replace the single `travel-guide` with an article index +
   article pages (slug, locale, cover, body, related links, FAQ, schema).
   Move to D1 + admin CRUD (or MDX in repo if low volume). Effort M–L.
7. **Dedicated offers pages** per country (`/offers/{country}/`) with offer cards
   (program, nights, price, inclusions) linking to the wizard. Effort M.
8. **"Arab travellers" guide pages** per country (can be merged into destination hubs
   as a section to avoid duplicate content). Effort S–M.

### P1 — Practical tools & content depth

9. **Weather + local time widget** per country/city page (Open-Meteo free API; no key).
   Effort S.
10. **Practical info pages**: transport (KTM/MRT/monorail/airport train/buses/ferries),
    domestic airlines & offices, Arab embassies in Malaysia (addresses/phones),
    useful phone numbers, events calendar. Effort M (static content).
11. **Video testimonials**: embed YouTube videos (lazy iframe), name + origin;
    admin-managed list. Effort S–M. Dep. owner videos (we have text placeholders).
12. **Company credentials / documents page**: IATA, MOTAC licence, MATTA, SSM —
    with verification links; add to footer + wizard step 4 + terms.
    Effort S. **Dep. MOTAC licence number (PENDING #3)** — do not use a placeholder.
13. **Booking terms page**: how to book, deposit 20 %, flight full payment,
    cancellation policy (5 % + hotel policy), bank accounts by country
    (Maybank now; add owner-provided SA/OM/AE accounts). Effort S–M.
14. **Multi-branch office section** with Google Maps links + local phones; add
    branches to Organization JSON-LD (`location` array). Effort S. Dep. branch details.
15. **FAQPage JSON-LD** for the existing travel FAQ and every hub/city/offer page. Effort S.
16. **BreadcrumbList + TouristAttraction / Hotel / Restaurant JSON-LD** on new pages. Effort S.
17. **Reviews/rating capture** (stars + comment) on city/hotel/attraction pages,
    moderated in admin, `AggregateRating` only where legitimate. Effort M.
18. **Site search** across destinations, attractions, hotels, restaurants, offers. Effort M.

### P2 — completeness and polish

19. **Offers calendar / seasonal deals** (e.g. Saudi National Day, New Year 2027). Effort M.
20. **More destinations in the bookable catalogue** (Maldives, Sri Lanka, Vietnam,
    Egypt, China, UK, Russia) — packages + price map + payment links. Effort M per country.
21. **GTM container** (optional, we already have GA4 + first-party analytics + pixel). Effort S.
22. **Cargo/shipping info and airline offices** pages — only if business needs them. Effort S.

---

## 4. Suggested delivery order (what to build first)

| Order | Item | Why | Effort |
|---|---|---|---|
| 1 | Destination hub + city page templates + content model (D1 `destinations`, `cities`, `pois`, `articles`) | Unlocks all SEO pages; m-arabi's main moat | L |
| 2 | Attraction detail + list + sitemap entries (AR/EN/MS) | Targets "أماكن سياحية في ..." queries | L |
| 3 | Hotel directory + rooms + nearby POIs + "request hotel" lead | Targets "فنادق ..." queries; direct lead capture | L |
| 4 | Blog/articles + admin CRUD | Long-tail keywords + freshness (m-arabi publishes 2026/2027 content) | M–L |
| 5 | Offers pages per country | Conversion landing pages tied to wizard | M |
| 6 | Restaurants + malls directories | Completes the city-hub cluster | M |
| 7 | Weather/time widget + practical info pages | Utility + trust + return visits | M |
| 8 | Video testimonials + credentials page + booking terms | Trust/conversion (needs owner inputs) | S–M |
| 9 | Schema upgrades (FAQPage, BreadcrumbList, POI schema) + site search + reviews | SEO rich results & engagement | M |
| 10 | More bookable destinations | Catalogue parity | M each |

---

## 5. Owner inputs required

- **MOTAC licence number** (also SSM company number) — PENDING #3.
- **Real customer photos/videos/testimonials** — PENDING #7 (video testimonials need source files/links).
- **Other branch addresses/phones** (if any beyond KLCC).
- **Bank accounts for SA / OM / AE** (if we want the same multi-country transfer table).
- **Content approval** for the destination/city/hotel/attraction dataset (AI-drafted text can be generated, but verify facts).

---

## 6. Where we should not copy m-arabi

- Arabic-only interface (we have EN/MS — keep).
- No online payments (we have Stripe — keep).
- 2018-era design, nested dropdown nav, mixed-language machine translations
  found on some city pages (e.g. Portuguese paragraphs) — avoid.
- No structured booking flow (we have the wizard — keep).
- Duplicate content between country hub / city / "Arab travellers" pages — ours must be canonicalised.

---

## 7. Data-model sketch for the new content entities (D1)

```sql
destinations (slug, country_code, name_ar, name_en, name_ms, intro_*, hero_image, sort, status)
cities       (slug, destination_id, name_*, intro_*, best_time, distance_note, image, sort, status)
pois         (slug, city_id, type ENUM('attraction','restaurant','mall'),
              name_*, description_*, address, lat, lng, hours, ticket_price, image, sort, status)
hotels       (slug, city_id, name_*, description_*, stars, address, lat, lng,
              notes_*, rating_avg, rating_count, status)
hotel_rooms  (hotel_id, name_*, description_*, image)
hotel_pois   (hotel_id, poi_id, distance_m)  -- nearby restaurants/malls/ATM/park/mosque
articles     (slug, locale, title, excerpt, body, cover_image, published_at, status)
offers       (slug, destination_id, title_*, nights, price_myr, inclusions, cover_image, status)
reviews      (entity_type, entity_id, name, rating, comment, locale, status, created_at)
```

Public API: `GET /api/content/{type}/{slug}` + list endpoints (cacheable, ETag);
admin CRUD pages under `/admin/content/…` with the existing RBAC pattern.
All new routes must be generated for `ar`, `en`, `ms` and added to `sitemap.xml`
with hreflang alternates.

---

## Deployment checklist for the implemented gaps

1. Apply the D1 migration:
   `wrangler d1 execute <db> --file=workers/api/migrations/011_travel_reviews.sql --remote`
   (or let `ensureSchemaOnce` create `travel_reviews` automatically on the next Worker request).
2. Deploy the Worker (`cd workers/api; pnpm deploy`) so `/api/reviews` and
   `/api/admin/travel-reviews` are live.
3. Sync the edge CSP Transform Rule with `apps/web/public/_headers`
   (`connect-src` now includes `https://api.open-meteo.com`).
4. Rebuild + deploy Pages (`pnpm build` then `wrangler pages deploy apps/web/out/ --project-name=northstars-my --branch=main`).
5. Update the KV price map with `price_map.json` (`config:price_map`) so the 7 new
   packages can be paid via dynamic checkout. Fixed Stripe Payment Links are not
   created for them yet — the wizard falls back to WhatsApp until created.
6. Optional: run `node scripts/sync-travel-sitemap.mjs` after editing content.
