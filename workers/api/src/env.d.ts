// Ambient type declarations for the Alyafie Group API Worker bindings.
//
// The Worker entry point is plain ES modules (src/worker.mjs) and is not
// typechecked by the package tsconfig, so this file is for IDE intellisense
// and documentation only. It does not need @cloudflare/workers-types to be
// installed; unresolved binding types are deliberately declared as `any`.

export interface Env {
  /** D1 database: admin users, sessions, stock, audit, customer accounts. */
  ADMIN_DB: any;
  /** Workers KV namespace: orders, leads, counters, config overrides. */
  ORDERS: any;
  /** R2 bucket: product media. */
  STORE_MEDIA: any;
  /** Workers AI binding. */
  AI: any;
  /** Cloudflare Email Service binding (outbound mail). */
  EMAIL: any;

  // ---------- Customer password-reset OTP (Brevo) ----------
  // Secrets – set via `wrangler secret put`, never committed.
  /** Brevo SMTP API key. Separate from the Resend key used by admin/staff mail. */
  BREVO_API_KEY: string;
  /** Keyed hash secret for reset OTPs. */
  OTP_SECRET: string;
  /** Verified sender address for reset emails. Defaults to no-reply@auth.yourdomain.com. */
  BREVO_SENDER_EMAIL: string;

  // ---------- Existing mail (Resend) – admin/staff only, untouched ----------
  RESEND_KEY?: string;
  EMAIL_FROM?: string;
  EMAIL_FROM_TRAVEL?: string;
  EMAIL_FROM_ECOMMERCE?: string;
  EMAIL_FROM_VENTURES?: string;

  // ---------- Other secrets / config ----------
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_KEY?: string;
  TURN_KEY_ID?: string;
  TURN_KEY_API_TOKEN?: string;
  ADMIN_SEED_EMAIL?: string;
  AUTH_PEPPER?: string;
  ALLOWED_ORIGIN?: string;
  ADMIN_TOKEN?: string;
}
