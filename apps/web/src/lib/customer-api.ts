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

/** Compress an image file in the browser using Canvas so even a 15 MB upload
 * becomes a small JPEG (max 1000 px, quality 0.6). Returns a File. */
export function compressImageFile(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number; type?: string } = {}
): Promise<File> {
  const maxWidth = options.maxWidth ?? 1000;
  const maxHeight = options.maxHeight ?? 1000;
  const quality = options.quality ?? 0.6;
  const type = options.type ?? 'image/jpeg';

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      let width = img.naturalWidth;
      let height = img.naturalHeight;
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('canvas_unavailable'));
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error('compression_failed'));
          const compressed = new File([blob], file.name.replace(/\.[^/.]+$/, '') + '.jpg', {
            type,
            lastModified: Date.now()
          });
          resolve(compressed);
        },
        type,
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('invalid_image'));
    };
    img.src = url;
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
