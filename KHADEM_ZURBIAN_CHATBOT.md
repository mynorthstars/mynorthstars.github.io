# «خادم زربيان» (Khadem Zurbian) – behaviour and architecture

Last updated: 2026-12-23. This is the authoritative record for the in-house
assistant: what it does, which model it uses, how the pieces fit together and
how to maintain it.

## 1. What it is

- **Name:** خادم زربيان (Khadem Zurbian)
- **Role:** travel package assistant and direct-payment facilitator for
  NorthStar Travel, Kuala Lumpur, Malaysia.
- **Where:** floating chat panel on the public website
  (`apps/web/src/components/chin-chao/chin-chao-chat.tsx`).
- **Server:** `POST /api/chin-chao` on the Cloudflare Worker
  (`workers/api/src/worker.mjs`), using the Workers AI binding.

It is a package and store assistant, not a general chatbot: it may only
recommend packages and services from the catalogue in
`apps/web/src/data/packages.ts`, and products from the store catalogue in
`apps/web/src/data/storeProducts.ts`.

## 2. Architecture

```
Browser (Next.js static site)
  chin-chao-chat.tsx
    ├─ builds the system prompt        data/chinChaoPrompt.ts
    │    ├─ travel catalogue           data/packages.ts
    │    ├─ store catalogue            data/storeProducts.ts
    │    └─ navigation whitelist       data/navigationTargets.ts
    ├─ retrieves website knowledge     data/knowledgeVault.ts
    │    └─ company facts             data/company.ts
    ├─ local greeting fast-path        data/chatIntents.ts
    ├─ fuzzy package matching          data/packages.ts
    ├─ renders chips / payment links    data/packages.ts
    └─ post-processes the reply        data/chatIntents.ts (+ packages.ts)
              │
              ▼  POST /api/chin-chao  { messages: [{role, content}] }
Cloudflare Worker (workers/api/src/worker.mjs)
    ├─ keeps the system message, trims turns to the last 10
    ├─ Workers AI  @cf/meta/llama-3.3-70b-instruct-fp8-fast
    └─ returns { ok: true, reply }
```

Nothing is stored: the Worker counts one `stat:ai_chin_chao` counter (best
effort) and returns the reply. There is no message history on the server and no
cookie or tracking in the widget.

## 3. Model

| Setting | Value |
| --- | --- |
| Active model | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| Max output tokens | 300 |
| Temperature | 0.2 |
| System prompt | always kept; only conversation turns are trimmed (last 10) |
| Input cap | 4000 characters per message (Worker) |
| Rate limit | 20 requests / 60 s per IP |

### Models evaluated (2026-12-23)

| Model | Speed | Verdict |
| --- | --- | --- |
| `llama-3.3-70b-instruct-fp8-fast` | 3–6 s | ✅ Chosen – accurate package/price answers with the catalogue cross-check rule |
| `llama-4-scout-17b-16e-instruct` | ~60 s | Accurate but far too slow for chat |
| `mistral-small-3.1-24b-instruct` | 5.8 s | ❌ Mixed countries and invented package details |
| `qwen2.5-coder-32b-instruct` | 7 s | ❌ Invented packages and USD prices |
| `qwen3.8-27b` | 7.6 s+ | ⚠️ Exists, but reasoning is on by default (xhigh) and returns an OpenAI-style response the Worker cannot parse |
| `qwen3.5` | – | Not available on Workers AI (it is only the browser ONNX model in the unused local worker) |
| `llama-3.2-11b-vision-instruct` | – | Not available on this account (403) |

## 4. Knowledge vault (hybrid RAG)

The assistant does not rely on the prompt alone. `apps/web/src/data/knowledgeVault.ts`
builds a set of knowledge sections from the same data the website uses:

- company facts (CEO, Supreme Leaders, HQ) from `company.ts`
- contact addresses, WhatsApp and office address (from `@northstars/branding`)
- one section per business (Travel, eCommerce, Ventures)
- one section per travel package/service (`packages.ts`)
- one section per store product (`storeProducts.ts`)
- the online store overview, payment rules, privacy/terms and the site navigation
- conversation and business-inquiry sections (human handoff, contact, deals,
  partnerships) so the assistant stays useful outside pure package questions
- the common visitor FAQ intents from `chatFaq.ts` (identity, booking, payment,
  contact, delivery, hours, visa, halal, heritage, romance/honeymoon, ...)

The vault is deliberately compact. Dumping hundreds of kilobytes of generic
small talk would cost latency and dilute retrieval for a small model; the few
high-signal sections plus deterministic fast-paths (greetings, leader facts,
FAQ intents) give better answers with less context.

For each user message the client scores those sections lexically (tag hits weigh
most, then title, then content; Arabic is normalized for diacritics and
alef/ya/ta-marbuta variants) and appends the best 6 to the system prompt under
"Current website information". This keeps a small model focused and lets it
answer company, team, contact and page questions it would otherwise refuse.

### FAQ quick answers (no model call)

`apps/web/src/data/chatFaq.ts` also powers an instant, client-side matcher
(`matchFaq`) for the predictable things visitors ask. Each intent has
Arabic/English keywords and a bilingual answer; matching is word-exact plus
fuzzy (edit distance 1–2 for typos, Arabic normalization) and a match replies
immediately without hitting Workers AI – saving latency and server cost.

Sensitive or romantic messages are handled politely and deterministically:
marriage/romance talk → "settle your relationship first, then book a honeymoon
or romantic trip with us"; requests for personal/intimate items → "please
request these items from our staff in advance"; explicit/crude messages → a
calm redirect to the same honeymoon/trip suggestion. The system prompt carries
the same rules for phrasings the FAQ matcher does not catch.

`docs/knowledge/website.md` is the generated snapshot of the whole vault
(Arabic + English). It is **not edited by hand**:

- add or change a package/product/page in the source data → the vault changes
  automatically;
- the test suite fails when the snapshot is stale or a catalogue item is
  missing from the vault;
- refresh it with `UPDATE_KNOWLEDGE=1 vitest run knowledgeVault`.

Upgrade path: the retrieval function is the only RAG-specific piece, so it can
be swapped for Workers AI embeddings + Vectorize without touching the vault or
the prompt.

## 5. Language behaviour

The prompt is built for one language at a time:

- **Arabic UI (`/`):** Arabic-only prompt, Arabic catalogue, Arabic navigation
  labels. The bot replies in Arabic.
- **English UI (`/en/`):** English-only prompt with English package names and
  English navigation labels. The bot replies in English.
- **Malay UI (`/ms/`):** uses the English prompt (no Malay model support yet).

Short or ambiguous messages (a greeting, a single word) use the interface
language. On non-Arabic pages the reply is post-processed: Arabic package names
are rewritten to English (quoted bilingual pairs collapse to one English name)
and any remaining Arabic-script run is removed, so the English UI never shows
Arabic text. Package chips and matching capsules are localized too.

## 6. Conversation behaviour

### Greetings and name questions

| User says | Bot responds |
| --- | --- |
| "Hi", "hello", "مرحبا", "السلام عليكم" | Instant local reply (no model call, no navigation tag) |
| "What is your name?" / "اسمك؟" | "أنا خادم زربيان، مساعدك المخصص." / "I am Khadem Zurbian, your dedicated assistant." |
| "Will you marry me?" / "تزوجني" | Romantic redirect: settle your relationship, then book a honeymoon/romantic trip with us |
| "Do you have condoms?" / "واقي ذكري" | "Please request any personal or intimate items from our staff in advance." |
| Explicit/crude message | "I can see your passion! Settle your relationship first and book a trip with us..." |

### Package requests

1. Ask one short clarifying question if destination, days, travellers or
   budget are unclear.
2. Recommend **one** package from the catalogue with its MYR price and a short
   reason.
3. Quote prices only from the matching country + days row.
4. Offer "Pay now" (full price) and "Pay deposit (20%)" when a Stripe link
   exists.
5. Keep it to 2–4 lines / at most 60 words.

### eCommerce / store requests

The store catalogue (`storeProducts.ts`) is part of the prompt: soy milk
250 ml (3 RM), 500 ml (6 RM) and 1 litre (12 RM), each with its Stripe link.
The bot may show a product, its price and its payment link, and tags
`[GO:ecommerce]` when discussing the store. When the reply mentions a product,
the UI also renders direct **Buy** chips, so the payment link stays clickable
even if the model writes it as plain text.

### Fuzzy matching (client-side)

Package mentions are matched by:
- exact substring of the full Arabic or English package name, or
- Levenshtein distance for a single significant word, with threshold
  `max(1, floor(wordLength / 4))`.

The bare country word is excluded (it would match every package of that
country). Up to 4 matches become clickable capsules; clicking one sends
"I want: <package>" to the assistant.

### Out-of-topic

Unrelated questions get a boundary reply: "أساعدك فقط في الباقات والسفر
والحجوزات والمتجر الإلكتروني." (Arabic) or "I can only help with travel,
packages, bookings and our store." (English). Store requests never get this –
an unavailable product is answered with what is available and the store team's
contact (see the eCommerce section).

### Navigation tags

The model may end a reply with exactly one `[GO:<id>]` tag. The UI only accepts
ids from `navigationTargets.ts` (never raw URLs or selectors), strips every tag
from the text and auto-jumps only when the user explicitly asked to go/open/show
something. Greetings must never carry a tag.

## 7. API contract

`POST /api/chin-chao`

```json
{ "messages": [{ "role": "system", "content": "…" }, { "role": "user", "content": "hi" }] }
```

Success: `{ "ok": true, "reply": "…" }`

Errors: `400 missing_messages` · `503 ai_not_configured` · `502 ai_error` ·
`429` from the rate limiter.

## 8. Limits and known constraints

- No streaming – the reply appears at once (typically 2–10 s).
- No persistence – closing the page loses the conversation.
- The local WebGPU worker (`apps/web/src/workers/chinChao.worker.ts`) exists but
  is not used by the UI.
- `chinChaoFallbackConfig.ts` is a static backup (prompt, model list, links); it
  is not used at runtime.
- Client guardrails: 60-second request timeout, 1000-character input,
  `maxLength` on the field, error message on failure/empty reply.
- Prompt-injection resistance is best effort: the prompt tells the model not to
  repeat instructions, and the reply is rendered as text (never HTML).

## 9. Files

| File | Purpose |
| --- | --- |
| `apps/web/src/components/chin-chao/chin-chao-chat.tsx` | Chat UI, API call, chips, capsules, payment buttons, post-processing |
| `apps/web/src/data/chinChaoPrompt.ts` | Live system prompt, built per language |
| `apps/web/src/data/packages.ts` | Travel catalogue (22 packages + 15 services), fuzzy matching, payment links, prompt lines |
| `apps/web/src/data/storeProducts.ts` | eCommerce product catalogue, prompt lines, product matching |
| `apps/web/src/data/navigationTargets.ts` | `[GO:<id>]` whitelist and localized labels |
| `apps/web/src/data/company.ts` | Company facts (CEO, leaders, HQ, contact) |
| `apps/web/src/data/knowledgeVault.ts` | Knowledge vault builder, lexical retrieval and markdown snapshot |
| `docs/knowledge/website.md` | Generated vault snapshot (never edited by hand) |
| `apps/web/src/data/chatIntents.ts` | Greeting detection, Arabic stripping, email segments, off-topic lead cleanup |
| `apps/web/src/data/chatFaq.ts` | Bilingual FAQ intents + fuzzy matcher for instant, no-model replies (incl. romance/sensitive-topic handling); also feeds the vault |
| `apps/web/src/data/chinChaoFallbackConfig.ts` | Static backup configuration (not used at runtime) |
| `apps/web/src/workers/chinChao.worker.ts` | Unused local WebGPU worker |
| `apps/web/src/workers/chinChao.protocol.ts` | Message types for the local worker |
| `workers/api/src/worker.mjs` | `/api/chin-chao` server endpoint |

## 10. Maintenance

- **Add/change a package:** edit `apps/web/src/data/packages.ts` (it also feeds
  the booking catalogue via `apps/web/src/catalogue/index.ts`).
- **Add/change a store product:** edit `apps/web/src/data/storeProducts.ts`
  (it also feeds the eCommerce page).
- **Knowledge vault:** it is derived from the data above, so it updates itself.
  After changing catalogue data or prose facts, refresh the snapshot with
  `UPDATE_KNOWLEDGE=1 vitest run knowledgeVault` and commit
  `docs/knowledge/website.md`.
- **Change behaviour:** edit `apps/web/src/data/chinChaoPrompt.ts` (live
  prompt). Keep the Arabic and English variants aligned.
- **Change the model:** edit the `env.AI.run(...)` call in
  `workers/api/src/worker.mjs` and update `FALLBACK_MODELS` in
  `chinChaoFallbackConfig.ts` + this document.
- **Deploy:** `pnpm build` + Pages deploy for the UI, `wrangler deploy` in
  `workers/api/` for the endpoint.
