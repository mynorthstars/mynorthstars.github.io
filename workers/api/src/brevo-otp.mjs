// Customer password-reset OTP delivery via Brevo's HTTP API.
//
// Web Crypto API only – no Node-only packages. Raw OTP codes and the Brevo
// API key are never logged. This module is independent of the existing
// Resend setup, which stays reserved for admin/staff emails.

/** 6-digit numeric OTP, uniform via rejection sampling (< 4294000000). */
export function generateOtp() {
  const buf = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= 4294000000);
  return String(value % 1000000).padStart(6, '0');
}

/** SHA-256 hex digest. */
export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(String(text))
  );
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Hash an OTP bound to email + secret: SHA-256(`${email}:${otp}:${otpSecret}`). */
export async function hashOtp(email, otp, otpSecret) {
  return sha256Hex(String(email) + ':' + String(otp) + ':' + String(otpSecret));
}

/** Constant-time comparison for hex digests. */
export function timingSafeEqualHex(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

/**
 * Send the OTP by email via Brevo's SMTP API.
 * Returns { ok: boolean, status: number, reason?: string }.
 */
export async function sendOtpEmail(env, email, otp) {
  const apiKey = env.BREVO_API_KEY || '';
  const senderEmail = env.BREVO_SENDER_EMAIL || 'no-reply@auth.yourdomain.com';
  const senderName = 'NorthStars by Alyafie Group';
  const subject = 'رمز إعادة تعيين كلمة المرور – نورث ستار';
  const textContent =
    'رمز إعادة تعيين كلمة المرور الخاص بك هو: ' +
    otp +
    '\nينتهي الصلاحية خلال 15 دقيقة.\n' +
    'إذا لم تطلب هذا الرمز، يُرجى تجاهل هذه الرسالة.\n\n' +
    'NorthStars by Alyafie Group';
  if (!apiKey) {
    return { ok: false, status: 0, reason: 'email_not_configured' };
  }
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email }],
        subject,
        textContent
      })
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, status: 0, reason: String(err).slice(0, 200) };
  }
}
