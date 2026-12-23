import { describe, expect, it } from 'vitest';

import { compressedName, fitScale, MAX_DIMENSION } from './compress-image';

describe('image compression helpers', () => {
  it('scales large images down to the max dimension', () => {
    expect(fitScale(3200, 1600)).toBe(0.5);
    expect(fitScale(1600, 3200)).toBe(0.5);
    expect(fitScale(4000, 4000)).toBeCloseTo(MAX_DIMENSION / 4000);
  });

  it('never upscales small images', () => {
    expect(fitScale(800, 600)).toBe(1);
    expect(fitScale(100, 100)).toBe(1);
  });

  it('names the compressed file after its real format', () => {
    const webp = new Blob([], { type: 'image/webp' });
    const jpeg = new Blob([], { type: 'image/jpeg' });
    expect(compressedName('camera shot.PNG', webp)).toBe('camera shot.webp');
    expect(compressedName('no-extension', jpeg)).toBe('no-extension.jpg');
    expect(compressedName('.hidden', jpeg)).toBe('photo.jpg');
  });
});
