// Self-contained QR Code (Version 1-6, Error Correction Level M) matrix & SVG generator.
// Zero third-party APIs or external dependencies.

export interface QrMatrixResult {
  size: number;
  modules: boolean[][];
}

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a] + GF_LOG[b]) % 255];
}

function rsGeneratorPoly(ecLen: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const ec = new Array(ecLen).fill(0);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ ec[0];
    ec.shift();
    ec.push(0);
    for (let j = 0; j < ecLen; j++) {
      ec[j] ^= gfMul(gen[j], factor);
    }
  }
  return ec;
}

// Level M capacities (total codewords, ec codewords per block, blocks group1, blocks group2)
const VERSION_M_SPECS: Record<
  number,
  { totalCw: number; ecPerBlock: number; g1Blocks: number; g1DataCw: number; g2Blocks: number; g2DataCw: number; maxBytes: number }
> = {
  1: { totalCw: 26, ecPerBlock: 10, g1Blocks: 1, g1DataCw: 16, g2Blocks: 0, g2DataCw: 0, maxBytes: 14 },
  2: { totalCw: 44, ecPerBlock: 16, g1Blocks: 1, g1DataCw: 28, g2Blocks: 0, g2DataCw: 0, maxBytes: 26 },
  3: { totalCw: 70, ecPerBlock: 26, g1Blocks: 1, g1DataCw: 44, g2Blocks: 0, g2DataCw: 0, maxBytes: 42 },
  4: { totalCw: 100, ecPerBlock: 18, g1Blocks: 2, g1DataCw: 32, g2Blocks: 0, g2DataCw: 0, maxBytes: 62 },
  5: { totalCw: 134, ecPerBlock: 24, g1Blocks: 2, g1DataCw: 43, g2Blocks: 0, g2DataCw: 0, maxBytes: 84 },
  6: { totalCw: 172, ecPerBlock: 16, g1Blocks: 4, g1DataCw: 27, g2Blocks: 0, g2DataCw: 0, maxBytes: 106 },
};

function selectVersion(byteLength: number): number {
  for (let v = 1; v <= 6; v++) {
    if (byteLength <= VERSION_M_SPECS[v].maxBytes) return v;
  }
  return 6;
}

function buildCodewords(bytes: Uint8Array, version: number): number[] {
  const spec = VERSION_M_SPECS[version];
  const dataCapacity = spec.g1Blocks * spec.g1DataCw + spec.g2Blocks * spec.g2DataCw;
  const usableBytes = bytes.slice(0, spec.maxBytes);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Byte mode indicator (0100)
  pushBits(0b0100, 4);
  // Character count indicator (8 bits for versions 1-9)
  pushBits(usableBytes.length, 8);
  for (const b of usableBytes) pushBits(b, 8);

  // Terminator (up to 4 bits)
  const capacityBits = dataCapacity * 8;
  const terminatorLen = Math.min(4, Math.max(0, capacityBits - bits.length));
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | (bits[i + j] || 0);
    dataCw.push(byte);
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCw.length < dataCapacity) {
    dataCw.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // Split into blocks & compute EC
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;

  for (let b = 0; b < spec.g1Blocks; b++) {
    const block = dataCw.slice(offset, offset + spec.g1DataCw);
    offset += spec.g1DataCw;
    dataBlocks.push(block);
    ecBlocks.push(rsComputeEc(block, spec.ecPerBlock));
  }
  for (let b = 0; b < spec.g2Blocks; b++) {
    const block = dataCw.slice(offset, offset + spec.g2DataCw);
    offset += spec.g2DataCw;
    dataBlocks.push(block);
    ecBlocks.push(rsComputeEc(block, spec.ecPerBlock));
  }

  const interleaved: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((d) => d.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) interleaved.push(block[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const block of ecBlocks) {
      if (i < block.length) interleaved.push(block[i]);
    }
  }

  return interleaved;
}

function getAlignmentCenters(version: number): number[] {
  if (version === 1) return [];
  const last = version * 4 + 17 - 7;
  return [6, last];
}

function createBaseMatrix(version: number): { matrix: (boolean | null)[][]; size: number } {
  const size = version * 4 + 17;
  const matrix: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null)
  );

  const placeFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inBorder = r === -1 || r === 7 || c === -1 || c === 7;
        const inOuter = r === 0 || r === 6 || c === 0 || c === 6;
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[rr][cc] = !inBorder && (inOuter || inCenter);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const val = i % 2 === 0;
    if (matrix[6][i] === null) matrix[6][i] = val;
    if (matrix[i][6] === null) matrix[i][6] = val;
  }

  // Alignment patterns
  const centers = getAlignmentCenters(version);
  for (const r of centers) {
    for (const c of centers) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          matrix[r + dr][c + dc] = dist === 0 || dist === 2;
        }
      }
    }
  }

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (i < size && matrix[8][i] === null) matrix[8][i] = false;
    if (i < size && matrix[i][8] === null) matrix[i][8] = false;
  }
  for (let i = 0; i < 8; i++) {
    if (matrix[8][size - 1 - i] === null) matrix[8][size - 1 - i] = false;
    if (matrix[size - 1 - i][8] === null) matrix[size - 1 - i][8] = false;
  }

  // Dark module
  matrix[size - 8][8] = true;

  return { matrix, size };
}

function isFunctionModule(version: number, r: number, c: number): boolean {
  const size = version * 4 + 17;
  if (r < 9 && c < 9) return true;
  if (r < 9 && c >= size - 8) return true;
  if (r >= size - 8 && c < 9) return true;
  if (r === 6 || c === 6) return true;

  const centers = getAlignmentCenters(version);
  for (const cr of centers) {
    for (const cc of centers) {
      if ((cr === 6 && cc === 6) || (cr === 6 && cc === size - 7) || (cr === size - 7 && cc === 6)) continue;
      if (Math.abs(r - cr) <= 2 && Math.abs(c - cc) <= 2) return true;
    }
  }
  return false;
}

const FORMAT_BITS_M: Record<number, number> = {
  0: 0x5412,
  1: 0x5125,
  2: 0x5e7c,
  3: 0x5b4b,
  4: 0x45f9,
  5: 0x40ce,
  6: 0x4f97,
  7: 0x4aa0,
};

function placeFormatBits(matrix: (boolean | null)[][], size: number, mask: number) {
  const bits = FORMAT_BITS_M[mask];
  const getBit = (idx: number) => ((bits >>> (14 - idx)) & 1) === 1;

  for (let i = 0; i <= 5; i++) matrix[8][i] = getBit(i);
  matrix[8][7] = getBit(6);
  matrix[8][8] = getBit(7);
  matrix[7][8] = getBit(8);
  for (let i = 9; i < 15; i++) matrix[14 - i][8] = getBit(i);

  for (let i = 0; i < 8; i++) matrix[size - 1 - i][8] = getBit(i);
  for (let i = 8; i < 15; i++) matrix[8][size - 15 + i] = getBit(i);
}

function applyMask(version: number, base: (boolean | null)[][], codewords: number[], mask: number): boolean[][] {
  const size = version * 4 + 17;
  const grid: (boolean | null)[][] = base.map((row) => [...row]);

  const bitStream: number[] = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) bitStream.push((cw >>> i) & 1);
  }

  let bitIdx = 0;
  let upward = true;

  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col = 5;
    for (let i = 0; i < size; i++) {
      const r = upward ? size - 1 - i : i;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (grid[r][c] !== null) continue;
        const bit = bitIdx < bitStream.length ? bitStream[bitIdx++] === 1 : false;
        let invert = false;
        switch (mask) {
          case 0: invert = (r + c) % 2 === 0; break;
          case 1: invert = r % 2 === 0; break;
          case 2: invert = c % 3 === 0; break;
          case 3: invert = (r + c) % 3 === 0; break;
          case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
          case 5: invert = ((r * c) % 2) + ((r * c) % 3) === 0; break;
          case 6: invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
          case 7: invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
        }
        grid[r][c] = invert ? !bit : bit;
      }
    }
    upward = !upward;
  }

  placeFormatBits(grid, size, mask);

  return grid.map((row, r) =>
    row.map((cell, c) => (isFunctionModule(version, r, c) ? Boolean(cell) : Boolean(cell)))
  );
}

function penaltyScore(grid: boolean[][]): number {
  const size = grid.length;
  let score = 0;

  // Rule 1: adjacent modules in row/col
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === grid[r][c - 1]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === grid[r - 1][c]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  return score;
}

export function generateQrMatrix(text: string): QrMatrixResult {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(text || ' ');
  const version = selectVersion(bytes.length);
  const codewords = buildCodewords(bytes, version);
  const { matrix: base, size } = createBaseMatrix(version);

  let bestGrid = applyMask(version, base, codewords, 0);
  let bestScore = penaltyScore(bestGrid);

  for (let mask = 1; mask < 8; mask++) {
    const candidate = applyMask(version, base, codewords, mask);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }

  return { size, modules: bestGrid };
}

export function qrMatrixToSvgString(
  text: string,
  options?: { size?: number; quietZone?: number; fg?: string; bg?: string }
): string {
  const sizePx = options?.size ?? 160;
  const quiet = options?.quietZone ?? 2;
  const fg = options?.fg ?? '#ffffff';
  const bg = options?.bg ?? '#080808';

  const { size, modules } = generateQrMatrix(text);
  const total = size + quiet * 2;

  const rects: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="${fg}"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/>${rects.join('')}</svg>`;
}
