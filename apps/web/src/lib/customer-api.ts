// Client for the optional customer account API on the Worker.
// Accounts are entirely optional: browsing, packages and contact/booking stay
// open to guests. The session lives in an HttpOnly cookie set by the Worker,
// so same-origin fetch sends/sets it automatically.
export const API = process.env.NEXT_PUBLIC_STORE_API || '';

/** Fired on window whenever the signed-in customer changes (login/logout). */
export const CUSTOMER_SESSION_EVENT = 'ns-customer-session';

export interface CustomerProfile {
  id: string;
  email: string;
  profile: {
    fullName?: string;
    name?: string;
    phone?: string;
    address?: string;
    notes?: string;
    countryOfOrigin?: string;
    familySize?: string;
    interestedInSecondHome?: 'yes' | 'no';
    interestedInVenture?: 'yes' | 'no';
    investmentAmountRange?: string;
    investmentDomain?: string;
    profilePhotoUrl?: string;
  };
  pwChangesRemainingToday: number;
}

export interface CustomerSession {
  ok: boolean;
  user: { id: string; email: string };
}

async function json(path: string, init?: RequestInit): Promise<Response> {
  return fetch(API + path, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init
  });
}

/** True if a session cookie is present and valid. */
export async function fetchProfile(): Promise<CustomerProfile | null> {
  try {
    const res = await json('/api/profile');
    if (!res.ok) return null;
    const data = await res.json();
    return {
      id: data.user?.id || '',
      email: data.email || '',
      profile: data.profile || {},
      pwChangesRemainingToday: Number(data.pwChangesRemainingToday || 0)
    };
  } catch {
    return null;
  }
}

export async function registerCustomer(
  email: string,
  password: string
): Promise<{
  ok: boolean;
  user?: { id: string; email: string };
  recoveryCode?: string;
  error?: string;
}> {
  try {
    const res = await json('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'register_failed' };
    return { ok: true, user: data.user, recoveryCode: data.recoveryCode };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export async function loginCustomer(
  email: string,
  password: string
): Promise<{
  ok: boolean;
  user?: { id: string; email: string };
  error?: string;
}> {
  try {
    const res = await json('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'login_failed' };
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Request a 6-digit password-reset OTP by email (always returns a generic 200). */
export async function requestPasswordResetOtp(
  email: string
): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const res = await json('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'forgot_failed' };
    return { ok: true, message: data.message };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Verify the 6-digit reset OTP and set a new password. */
export async function resetPasswordWithOtp(
  email: string,
  otp: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await json('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, newPassword })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'invalid_or_expired' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Reset the password with the one-time recovery code; returns a fresh code. */
export async function recoverCustomer(
  email: string,
  recoveryCode: string,
  newPassword: string
): Promise<{ ok: boolean; recoveryCode?: string; error?: string }> {
  try {
    const res = await json('/api/auth/recover', {
      method: 'POST',
      body: JSON.stringify({ email, recoveryCode, newPassword })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'recover_failed' };
    return { ok: true, recoveryCode: data.recoveryCode };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export async function logoutCustomer(): Promise<boolean> {
  try {
    const res = await json('/api/auth/logout', { method: 'POST' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function updateProfile(profile: {
  fullName?: string;
  name?: string;
  phone?: string;
  address?: string;
  notes?: string;
  countryOfOrigin?: string;
  familySize?: string;
  interestedInSecondHome?: 'yes' | 'no';
  interestedInVenture?: 'yes' | 'no';
  investmentAmountRange?: string;
  investmentDomain?: string;
  profilePhotoUrl?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await json('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(profile)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'profile_failed' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Compress an image file client-side: center-crop to a 1:1 square, resize to
 * 256x256 px, strip EXIF/metadata via canvas, then compress under a strict
 * 50 KB cap. Tries WebP first (quality 0.82 stepping down by 0.06 to 0.30),
 * falls back to JPEG, then downsizes to 192x192 / 128x128 if still too large.
 * Rejects input files larger than 20 MB before decoding. Never returns the
 * original File — only the compressed Blob as a File. */
export function compressImageFile(
  file: File,
  options: {
    maxBytes?: number;
    targetSize?: number;
    startQuality?: number;
    minQuality?: number;
    qualityStep?: number;
    maxInputBytes?: number;
  } = {}
): Promise<File> {
  const maxBytes = options.maxBytes ?? 51200;
  const targetSize = options.targetSize ?? 256;
  const startQuality = options.startQuality ?? 0.82;
  const minQuality = options.minQuality ?? 0.30;
  const qualityStep = options.qualityStep ?? 0.06;
  const maxInputBytes = options.maxInputBytes ?? 20 * 1024 * 1024; // 20 MB

  return new Promise(async (resolve, reject) => {
    // Guardrail: reject oversized input before decoding.
    if (file.size > maxInputBytes) {
      return reject(new Error('file_too_large'));
    }

    // Decode safely without triggering image-decode vulnerabilities.
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      return reject(new Error('invalid_image'));
    }

    // Center-crop to a square (1:1 aspect ratio).
    const cropSize = Math.min(bitmap.width, bitmap.height);
    const cropLeft = (bitmap.width - cropSize) / 2;
    const cropTop = (bitmap.height - cropSize) / 2;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return reject(new Error('canvas_unavailable'));
    }

    /** Draw the center-cropped bitmap onto the canvas at the given size. */
    const drawAt = (sz: number) => {
      canvas.width = sz;
      canvas.height = sz;
      ctx.drawImage(bitmap, cropLeft, cropTop, cropSize, cropSize, 0, 0, sz, sz);
    };

    /** Try exporting at descending quality for a given type/size. Returns the
     * first blob that fits under maxBytes, or null. */
    const tryQualities = async (
      type: string,
      sz: number
    ): Promise<File | null> => {
      drawAt(sz);
      for (let q = startQuality; q >= minQuality; q -= qualityStep) {
        const blob = await new Promise<Blob | null>((res) => {
          canvas.toBlob(res, type, q);
        });
        if (blob && blob.size <= maxBytes) {
          const ext = type === 'image/webp' ? 'webp' : 'jpg';
          return new File(
            [blob],
            file.name.replace(/\.[^/.]+$/, '') + '.' + ext,
            { type, lastModified: Date.now() }
          );
        }
      }
      return null;
    };

    let result: File | null = null;
    const sizes = [targetSize, 192, 128];

    for (const sz of sizes) {
      // WebP first.
      result = await tryQualities('image/webp', sz);
      if (result) break;
      // Fall back to JPEG.
      result = await tryQualities('image/jpeg', sz);
      if (result) break;
    }

    bitmap.close();

    if (!result) {
      return reject(new Error('compression_failed'));
    }
    resolve(result);
  });
}

/** Upload a (pre-compressed) profile photo. Returns the public photo URL. */
export async function uploadProfilePhoto(file: File): Promise<{
  ok: boolean;
  photoUrl?: string;
  error?: string;
}> {
  try {
    const compressed = await compressImageFile(file);
    const form = new FormData();
    form.append('file', compressed);
    const res = await fetch(API + '/api/profile/photo', {
      method: 'POST',
      body: form
      // Do not set Content-Type: the browser sets it with the boundary for FormData.
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'upload_failed' };
    return { ok: true, photoUrl: data.photoUrl };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{
  ok: boolean;
  pwChangesRemainingToday?: number;
  error?: string;
}> {
  try {
    const res = await json('/api/profile/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'password_failed' };
    return { ok: true, pwChangesRemainingToday: data.pwChangesRemainingToday };
  } catch {
    return { ok: false, error: 'network' };
  }
}

export async function submitCustomerInquiry(params: {
  contactEmail?: string;
  packageSlug?: string;
  message?: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    const res = await json('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify({
        contact_email: params.contactEmail || undefined,
        package_slug: params.packageSlug || undefined,
        message: params.message || undefined
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'inquiry_failed' };
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, error: 'network' };
  }
}
