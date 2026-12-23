// Client-side image compression before upload: the raw camera file never
// leaves the browser. Canvas-based – no dependency to install.
//
// Output: WebP when the browser can encode it, JPEG otherwise, longest side
// ≤ 1600 px at quality 0.82. The Worker still validates type, magic bytes and
// the 2 MB cap, so nothing raw or oversized can ever be stored.

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // must match workers/api
export const MAX_DIMENSION = 1600;
export const COMPRESSION_QUALITY = 0.82;

/** Scale keeping the longest side within max – never upscales. */
export function fitScale(width: number, height: number, max = MAX_DIMENSION): number {
  const longest = Math.max(width, height);
  return longest > max ? max / longest : 1;
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, COMPRESSION_QUALITY));
}

/**
 * Resize + re-encode one image file. Throws for non-images, unsupported
 * browsers or a failed encode – the caller shows the error and stops.
 */
export async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('not_an_image');
  const bitmap = await createImageBitmap(file);
  const scale = fitScale(bitmap.width, bitmap.height);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('canvas_unavailable');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const webp = await toBlob(canvas, 'image/webp');
  if (webp && webp.type === 'image/webp') return webp;
  const jpeg = await toBlob(canvas, 'image/jpeg');
  if (jpeg) return jpeg;
  throw new Error('compression_failed');
}

/** File name with the extension of the compressed blob. */
export function compressedName(originalName: string, blob: Blob): string {
  const base = originalName.replace(/\.[^.]+$/, '') || 'photo';
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  return base + '.' + ext;
}
