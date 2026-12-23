// Minimal QR Code encoder – byte mode, error-correction level M, versions 1-10,
// mask 0. Self-contained (no dependency, no network): data encoding,
// Reed-Solomon ECC, block interleaving, module placement, format/version bits
// per ISO/IEC 18004. Verified against a reference implementation in tests.
//
// Capacity at level M: version 1 ≈ 14 bytes … version 10 ≈ 213 bytes – plenty
// for URLs. Longer input returns null (callers hide the QR).

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let value = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = value;
    LOG[value] = i;
    value <<= 1;
    if (value & 0x100) value ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255] ?? 0;
}

/** Typed access for numeric arrays (every index used is in range). */
const num = (values: ArrayLike<number>, index: number): number => values[index] ?? 0;

function gfMultiply(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return num(EXP, num(LOG, a) + num(LOG, b));
}

function rsGenerator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] = num(next, j) ^ num(poly, j);
      next[j + 1] = num(next, j + 1) ^ gfMultiply(num(poly, j), num(EXP, i));
    }
    poly = next;
  }
  return poly;
}

/** Reed-Solomon remainder (the ECC codewords) of one block. */
export function rsRemainder(data: number[], degree: number): number[] {
  const generator = rsGenerator(degree);
  const remainder = new Array<number>(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ num(remainder, 0);
    remainder.shift();
    remainder.push(0);
    for (let i = 0; i < degree; i++) {
      remainder[i] = num(remainder, i) ^ gfMultiply(num(generator, i + 1), factor);
    }
  }
  return remainder;
}

interface VersionSpec {
  version: number;
  ecPerBlock: number;
  blocks: Array<{ dataCodewords: number; count: number }>;
}

// Level M block structure per version (ISO 18004 table 9).
const VERSIONS: VersionSpec[] = [
  { version: 1, ecPerBlock: 10, blocks: [{ dataCodewords: 16, count: 1 }] },
  { version: 2, ecPerBlock: 16, blocks: [{ dataCodewords: 28, count: 1 }] },
  { version: 3, ecPerBlock: 26, blocks: [{ dataCodewords: 44, count: 1 }] },
  { version: 4, ecPerBlock: 18, blocks: [{ dataCodewords: 32, count: 2 }] },
  { version: 5, ecPerBlock: 24, blocks: [{ dataCodewords: 43, count: 2 }] },
  { version: 6, ecPerBlock: 16, blocks: [{ dataCodewords: 27, count: 4 }] },
  { version: 7, ecPerBlock: 18, blocks: [{ dataCodewords: 31, count: 4 }] },
  {
    version: 8,
    ecPerBlock: 22,
    blocks: [
      { dataCodewords: 38, count: 2 },
      { dataCodewords: 39, count: 2 }
    ]
  },
  {
    version: 9,
    ecPerBlock: 22,
    blocks: [
      { dataCodewords: 36, count: 3 },
      { dataCodewords: 37, count: 2 }
    ]
  },
  {
    version: 10,
    ecPerBlock: 26,
    blocks: [
      { dataCodewords: 43, count: 4 },
      { dataCodewords: 44, count: 1 }
    ]
  }
];

// Alignment-pattern centre coordinates per version.
const ALIGNMENT: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50]
};

function totalDataCodewords(spec: VersionSpec): number {
  return spec.blocks.reduce((sum, block) => sum + block.count * block.dataCodewords, 0);
}

/** Bit stream (mode + length + bytes), terminated and padded – or null if it doesn't fit. */
function encodeData(text: string, spec: VersionSpec): number[] | null {
  const bytes = new TextEncoder().encode(text);
  const lengthBits = spec.version >= 10 ? 16 : 8;
  const capacityBits = totalDataCodewords(spec) * 8;
  if (4 + lengthBits + bytes.length * 8 > capacityBits) return null;
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1);
  };
  push(0b0100, 4); // byte mode
  push(bytes.length, lengthBits);
  for (const byte of bytes) push(byte, 8);
  push(0, Math.min(4, capacityBits - bits.length)); // terminator
  while (bits.length % 8 !== 0) bits.push(0);
  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | num(bits, i + j);
    codewords.push(byte);
  }
  const pads = [0xec, 0x11];
  for (let i = 0; codewords.length < totalDataCodewords(spec); i++) {
    codewords.push(num(pads, i % 2));
  }
  return codewords;
}

/** Data blocks + their ECC, interleaved as the standard requires. */
function interleave(dataCodewords: number[], spec: VersionSpec): number[] {
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (const group of spec.blocks) {
    for (let i = 0; i < group.count; i++) {
      const data = dataCodewords.slice(offset, offset + group.dataCodewords);
      offset += group.dataCodewords;
      dataBlocks.push(data);
      ecBlocks.push(rsRemainder(data, spec.ecPerBlock));
    }
  }
  const out: number[] = [];
  const maxData = Math.max(...dataBlocks.map((block) => block.length));
  for (let i = 0; i < maxData; i++) {
    for (const block of dataBlocks) if (i < block.length) out.push(block[i] as number);
  }
  const maxEc = Math.max(...ecBlocks.map((block) => block.length));
  for (let i = 0; i < maxEc; i++) {
    for (const block of ecBlocks) if (i < block.length) out.push(block[i] as number);
  }
  return out;
}

/** BCH remainder of value modulo a generator polynomial (e.g. 0x537, 0x1f25). */
function bchRemainder(value: number, poly: number): number {
  const polyDegree = 31 - Math.clz32(poly); // 10 for format info, 12 for version info
  let remainder = value;
  for (let bit = 31 - Math.clz32(remainder); bit >= polyDegree; bit--) {
    if ((remainder >> bit) & 1) remainder ^= poly << (bit - polyDegree);
  }
  return remainder;
}

function buildMatrix(version: number, codewords: number[]): boolean[][] {
  const size = 17 + 4 * version;
  const modules: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );
  const setDark = (x: number, y: number, value: boolean) => {
    const row = modules[y];
    if (row) row[x] = value;
  };
  const isDark = (x: number, y: number): boolean => modules[y]?.[x] ?? false;
  const isReserved = (x: number, y: number): boolean => reserved[y]?.[x] ?? false;
  const set = (x: number, y: number, dark: boolean) => {
    setDark(x, y, dark);
    const row = reserved[y];
    if (row) row[x] = true;
  };

  // Finder patterns + separators.
  const finder = (x0: number, y0: number) => {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const x = x0 + dx;
        const y = y0 + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const inside = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
        const dark =
          inside &&
          (dx === 0 ||
            dx === 6 ||
            dy === 0 ||
            dy === 6 ||
            (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
        set(x, y, dark);
      }
    }
  };
  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);

  // Timing patterns.
  for (let i = 8; i < size - 8; i++) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }

  // Alignment patterns (not at the three finder corners).
  const positions = ALIGNMENT[version] || [];
  const last = positions[positions.length - 1];
  for (const cy of positions) {
    for (const cx of positions) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === last) || (cx === last && cy === 6))
        continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }

  // Reserve the format/version areas (dark module included).
  for (let i = 0; i <= 5; i++) set(8, i, false);
  set(8, 7, false);
  set(8, 8, false);
  set(7, 8, false);
  for (let i = 9; i < 15; i++) set(14 - i, 8, false);
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, false);
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, false);
  set(8, size - 8, true);
  if (version >= 7) {
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, false);
      set(b, a, false);
    }
  }

  // Data placement: two-column zigzag from the bottom right, skipping column 6.
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (isReserved(x, y) || bitIndex >= totalBits) continue;
        const byte = codewords[bitIndex >> 3] ?? 0;
        setDark(x, y, ((byte >> (7 - (bitIndex & 7))) & 1) === 1);
        bitIndex++;
      }
    }
  }

  // Mask 0: flip every non-function module where (x + y) is even.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!isReserved(x, y) && (x + y) % 2 === 0) setDark(x, y, !isDark(x, y));
    }
  }

  // Format information: level M (00) + mask 0, BCH(15,5), XOR 0x5412.
  const formatData = 0b00000;
  const formatBits = ((formatData << 10) | bchRemainder(formatData << 10, 0x537)) ^ 0x5412;
  const formatBit = (i: number) => ((formatBits >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) setDark(8, i, formatBit(i));
  setDark(8, 7, formatBit(6));
  setDark(8, 8, formatBit(7));
  setDark(7, 8, formatBit(8));
  for (let i = 9; i < 15; i++) setDark(14 - i, 8, formatBit(i));
  for (let i = 0; i < 8; i++) setDark(size - 1 - i, 8, formatBit(i));
  for (let i = 8; i < 15; i++) setDark(8, size - 15 + i, formatBit(i));

  // Version information (v7+): 6 data bits + BCH(18,6).
  if (version >= 7) {
    const versionBits = (version << 12) | bchRemainder(version << 12, 0x1f25);
    for (let i = 0; i < 18; i++) {
      const bit = ((versionBits >> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setDark(a, b, bit);
      setDark(b, a, bit);
    }
  }

  return modules;
}

export interface QrCode {
  version: number;
  size: number;
  modules: boolean[][];
}

/** Encodes text as a QR code, or null when it is too long for version 10. */
export function encodeQr(text: string): QrCode | null {
  const spec = VERSIONS.find((candidate) => encodeData(text, candidate) !== null);
  if (!spec) return null;
  const data = encodeData(text, spec);
  if (!data) return null;
  return {
    version: spec.version,
    size: 17 + 4 * spec.version,
    modules: buildMatrix(spec.version, interleave(data, spec))
  };
}

/** The QR as a standalone SVG string (for downloads and print documents). */
export function qrSvg(
  text: string,
  options: { margin?: number; dark?: string; light?: string } = {}
): string | null {
  const qr = encodeQr(text);
  if (!qr) return null;
  const margin = options.margin ?? 4;
  const dimension = qr.size + margin * 2;
  let path = '';
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.modules[y]?.[x]) path += 'M' + (x + margin) + ',' + (y + margin) + 'h1v1h-1z';
    }
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    dimension +
    ' ' +
    dimension +
    '" width="' +
    dimension * 8 +
    '" height="' +
    dimension * 8 +
    '"><rect width="100%" height="100%" fill="' +
    (options.light ?? '#ffffff') +
    '"/><path d="' +
    path +
    '" fill="' +
    (options.dark ?? '#0b2b26') +
    '"/></svg>'
  );
}
