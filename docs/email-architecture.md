# Email architecture – NorthStars Group

Every business owns its own `info`, `sales` and `contact` mailbox. Staff are
added only to the Zoho group for the business they work for, so mail from one
business never reaches another business's team. `group@northstars.my` is the
parent inbox for shared/company mail and automated reports.

## The matrix

| Business            | info                   | sales                  | contact                  |
| ------------------- | ---------------------- | ---------------------- | ------------------------ |
| NorthStars Group    | `group@northstars.my`  | `group@northstars.my`  | `group@northstars.my`    |
| NorthStar Travel    | `t.info@northstars.my` | `t.sales@northstars.my` | `t.contact@northstars.my` |
| NorthStar eCommerce | `e.info@northstars.my` | `e.sales@northstars.my` | `e.contact@northstars.my` |
| NorthStar Ventures  | `v.info@northstars.my` | `v.sales@northstars.my` | `v.contact@northstars.my` |

The old generic groups (`info@`, `sales@`, `contact@`, `travel@`, `ecommerce@`,
`venture@`) are retired: the Group uses `group@` for everything, and each
business uses its prefixed addresses.

## Where it lives in the repo

- **Website:** `packages/branding/src/index.ts` → `EMAILS`, `GROUP_EMAIL`,
  `emailFor()`. Every page imports from there; never hardcode an address.
- **Worker:** `workers/api/src/worker.mjs` → `BUSINESS_EMAILS`,
  `businessEmail()`, `senderFor()` (mirrors the branding matrix).
- **Cloudflare send binding:** `workers/api/wrangler.toml` →
  `allowed_destination_addresses`.

## Who receives what

| Mail                               | Recipient                                     | Sender                |
| ---------------------------------- | --------------------------------------------- | --------------------- |
| Travel quote-form lead             | `t.sales@`                                    | `t.sales@`            |
| eCommerce stock alert              | `e.sales@`                                    | `e.sales@`            |
| Ventures / eCommerce inquiry reply | selected business (default Travel)            | `<business>.contact@` |
| Booking receipt re-send            | customer                                      | `t.info@`             |
| Daily operations report            | `group@`                                      | `group@`              |
| Analytics report                   | `group@` (`ANALYTICS_REPORT_EMAIL` overrides) | `group@`              |
| Admin OTP                          | admin user                                    | `EMAIL_FROM`          |

## Cloudflare setup (owner action, one time)

The repo config is ready, but Cloudflare cannot be changed from the codebase:

1. **Verify every destination address** in Email Service → Destination
   addresses. On the Workers free plan, mail is only delivered to verified
   addresses. Verify at least `group@`, and the `t.`/`e.`/`v.` `info`/`sales`/
   `contact` addresses you want the Worker to be able to reach.
2. **Enable the sending subdomain** (`northstars.my`) under Email Sending. This
   creates the `cf-bounce` MX, SPF and DKIM records. Without it, sends are
   accepted by the API and then bounce.
3. **Merge Cloudflare into the root SPF**:
   `v=spf1 include:zohomail.com include:_spf.mx.cloudflare.net ~all`
   (keep the Zoho include – it authorizes inbound/outbound Zoho mail).
4. **Deploy the Worker binding** with `wrangler deploy` from `workers/api/`
   after the addresses are verified.
5. Optional: set per-business sender overrides with
   `wrangler secret put EMAIL_FROM_TRAVEL` (same for `_ECOMMERCE`, `_VENTURES`).
   Without them the Worker uses `<Business> <t.info@…>`.

`allowed_destination_addresses` is an allowlist, not a routing table: it only
caps what the Worker may send to. Actual delivery and staff visibility are
controlled by Zoho group membership.

## Authentication (Cloudflare DNS)

- **SPF:** `v=spf1 include:zohomail.com include:_spf.mx.cloudflare.net ~all`
  (Zoho for mailbox mail, Cloudflare for Email Sending).
- **DKIM:** Zoho (`northstars._domainkey`), Resend (`resend._domainkey`) and
  Cloudflare Email Sending (`cf-bounce._domainkey`).
- **DMARC:** `v=DMARC1; p=reject; sp=reject; rua=mailto:group@northstars.my; adkim=r; aspf=r; pct=100`.
  Aggregate reports land in `group@`. If a legitimate sender is ever rejected,
  relax the policy temporarily and check the reports first.
- **Bounce return path:** `cf-bounce.northstars.my` (MX/SPF/DKIM managed by
  Cloudflare Email Service).

## Zoho setup (per business)

- Create/keep a group for each business and add only that business's admins and
  staff.
- Add the prefixed mailboxes (`t.`, `e.`, `v.` × `info`, `sales`, `contact`) as
  members/aliases of the right group.
- Two super admins (Maryam, Yusof) may belong to all groups; everyone else
  belongs to one business group only.

## Rollout checklist

- [ ] Zoho: prefixed mailboxes exist and are members of the right group; the old generic groups are removed.
- [ ] Cloudflare: destination addresses verified and Worker redeployed.
- [ ] Website: deployed with the per-business addresses (this change).
- [ ] Send one test message per business and confirm only that group receives it.
