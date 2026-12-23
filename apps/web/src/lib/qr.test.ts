import { describe, expect, it } from 'vitest';

import { encodeQr, qrSvg, rsRemainder } from './qr';

describe('QR encoder', () => {
  it('picks the smallest version that fits', () => {
    // Version 1-M holds 14 bytes, version 2-M holds 26.
    expect(encodeQr('short')?.version).toBe(1);
    expect(encodeQr('https://northstars.my/')?.version).toBe(2);
    const long = 'https://northstars.my/products/soya-milk/?utm_source=qr';
    expect(encodeQr(long)?.version).toBeGreaterThan(2);
  });

  it('returns null when the text does not fit version 10', () => {
    expect(encodeQr('x'.repeat(300))).toBeNull();
  });

  it('encodes the largest version (v10) with version information', () => {
    const qr = encodeQr('c'.repeat(190));
    expect(qr?.version).toBe(10);
    expect(qr?.size).toBe(57);
    // The version-information blocks are set near the top-right finder.
    const size = qr?.size ?? 0;
    let versionBitsSet = 0;
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      if (qr?.modules[b]?.[a]) versionBitsSet++;
    }
    expect(versionBitsSet).toBeGreaterThan(0);
  });

  it('draws the finder patterns, timing pattern and dark module', () => {
    const qr = encodeQr('https://northstars.my/');
    expect(qr).not.toBeNull();
    if (!qr) return;
    const { modules, size } = qr;
    expect(size).toBe(17 + 4 * qr.version);
    // Finder pattern corners: 7x7 with a 3x3 core.
    expect(modules[0]?.[0]).toBe(true);
    expect(modules[0]?.[6]).toBe(true);
    expect(modules[6]?.[0]).toBe(true);
    expect(modules[3]?.[3]).toBe(true);
    expect(modules[1]?.[1]).toBe(false);
    expect(modules[size - 8]?.[8]).toBe(true); // dark module
    for (let x = 8; x < size - 8; x++) {
      expect(modules[6]?.[x]).toBe(x % 2 === 0); // horizontal timing
      expect(modules[x]?.[6]).toBe(x % 2 === 0); // vertical timing
    }
  });

  it('is deterministic and input-dependent', () => {
    const a = encodeQr('https://northstars.my/');
    const b = encodeQr('https://northstars.my/');
    const c = encodeQr('https://northstars.my/ventures/');
    expect(a?.modules).toEqual(b?.modules);
    expect(a?.modules).not.toEqual(c?.modules);
  });

  it('produces valid Reed-Solomon blocks (remainder of data + ECC is zero)', () => {
    const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236];
    const ec = rsRemainder(data, 10);
    expect(rsRemainder([...data, ...ec], 10)).toEqual(new Array(10).fill(0));
  });

  it('renders a standalone SVG', () => {
    const svg = qrSvg('https://northstars.my/');
    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
    expect(qrSvg('x'.repeat(300))).toBeNull();
  });
});
