# NorthStars by Alyafie Group – Company Structure (as stated by the owner)

Recorded: 2026-12-21 · Source: the owner's instructions in this project chat.
This is the authoritative description of the group hierarchy.

## Apex

**NorthStars by Alyafie Group** is the mother company and sits at the top (apex).
- **Owner & CEO: Yusof Nasir Al-Gharamah, BBA** – Founder and Chief Executive Officer (CEO).
- There is no ambiguity about who is in charge: Yusof is the boss of the group.
- The group has no "Book now" button – that is a Travel property, not a group property.

## Four sub-groups (threads)

Under NorthStars by Alyafie Group, four companies, each on its own path:

| Sub-group | Path | What it does |
| --- | --- | --- |
| **NorthStar Travel** (default) | `northstars.my/` | Tourism: packages, guides, bookings, travel services |
| **Al-Gharamah Medical Tourism** | `northstars.my/medical/` | Medical tourism: Malaysian hospitals, health screening and treatment packages, visa, stay, Arabic companion |
| **NorthStar eCommerce** | `northstars.my/ecommerce/` | Product store (soya milk etc.), shipping via PosLaju/DHL/FedEx/UPS/EMS |
| **NorthStar Ventures** | `northstars.my/ventures/` | Business partnerships, company establishment, consulting, restaurants, and second-home scouting / MM2H (Venture & Second Home) |

Related brand names:
- The store operates as **Yusof Product**.
- The partnership/consulting arm operates as **Yusof Business Partnership**.

## Revenue independence

- Each company has its own revenue and budget. Staff of NorthStar Travel should
  **not** expect revenue from eCommerce or Ventures, and vice versa.
- eCommerce has its **own bank account**; Ventures may get one later.
- Today all online payments go to one Stripe account (NORTH STAR SERVICES);
  the platform is already flexible enough to split Stripe accounts per thread
  later (see `agent.md` → "Multi-account Stripe").

## Where this is reflected

- `/group/` – public page with the hierarchy and the CEO's note ("كلمة الرئيس التنفيذي").
- Header of the site: "NorthStars by Alyafie Group" apex brand with the four threads beneath it.
- `docs/access-control.md` – staff units, roles and permissions.
- `agent.md`, `PENDING.md`, `USED_SERVICES.md` – internal records for future work.
