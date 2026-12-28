export interface QrMatrixResult {
  version: number;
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
  return poly.slice(1);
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

const VERSION_M_SPECS: Record<
  number,
  { ecPerBlock: number; g1Blocks: number; g1DataCw: number; g2Blocks: number; g2DataCw: number; maxBytes: number }
> = {
  1: { ecPerBlock: 10, g1Blocks: 1, g1DataCw: 16, g2Blocks: 0, g2DataCw: 0, maxBytes: 14 },
  2: { ecPerBlock: 16, g1Blocks: 1, g1DataCw: 28, g2Blocks: 0, g2DataCw: 0, maxBytes: 26 },
  3: { ecPerBlock: 26, g1Blocks: 1, g1DataCw: 44, g2Blocks: 0, g2DataCw: 0, maxBytes: 42 },
  4: { ecPerBlock: 18, g1Blocks: 2, g1DataCw: 32, g2Blocks: 0, g2DataCw: 0, maxBytes: 62 },
  5: { ecPerBlock: 24, g1Blocks: 2, g1DataCw: 43, g2Blocks: 0, g2DataCw: 0, maxBytes: 84 },
  6: { ecPerBlock: 16, g1Blocks: 4, g1DataCw: 27, g2Blocks: 0, g2DataCw: 0, maxBytes: 106 },
  7: { ecPerBlock: 18, g1Blocks: 4, g1DataCw: 34, g2Blocks: 1, g2DataCw: 35, maxBytes: 122 },
  8: { ecPerBlock: 22, g1Blocks: 2, g1DataCw: 23, g2Blocks: 4, g2DataCw: 24, maxBytes: 152 },
  9: { ecPerBlock: 22, g1Blocks: 3, g1DataCw: 30, g2Blocks: 2, g2DataCw: 31, maxBytes: 180 },
  10: { ecPerBlock: 26, g1Blocks: 4, g1DataCw: 32, g2Blocks: 2, g2DataCw: 33, maxBytes: 213 },
};

const VERSION_INFO_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

function selectVersion(byteLength: number): number {
  for (let v = 1; v <= 10; v++) {
    if (byteLength <= VERSION_M_SPECS[v].maxBytes) return v;
  }
  throw new Error('QR payload exceeds supported Version 1-10 capacity');
}

function buildCodewords(bytes: Uint8Array, version: number): number[] {
  const spec = VERSION_M_SPECS[version];
  const dataCapacity = spec.g1Blocks * spec.g1DataCw + spec.g2Blocks * spec.g2DataCw;

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  const countBits = version <= 9 ? 8 : 16;
  pushBits(bytes.length, countBits);
  for (const b of bytes) pushBits(b, 8);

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
  if (version <= 6) return [6, last];
  const mid = Math.round((6 + last) / 2);
  return [6, mid, last];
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

  for (let i = 8; i < size - 8; i++) {
    const val = i % 2 === 0;
    if (matrix[6][i] === null) matrix[6][i] = val;
    if (matrix[i][6] === null) matrix[i][6] = val;
  }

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

  for (let i = 0; i < 9; i++) {
    if (i < size && matrix[8][i] === null) matrix[8][i] = false;
    if (i < size && matrix[i][8] === null) matrix[i][8] = false;
  }
  for (let i = 0; i < 8; i++) {
    if (matrix[8][size - 1 - i] === null) matrix[8][size - 1 - i] = false;
    if (matrix[size - 1 - i][8] === null) matrix[size - 1 - i][8] = false;
  }

  if (version >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        matrix[i][size - 11 + j] = false;
        matrix[size - 11 + j][i] = false;
      }
    }
  }

  matrix[size - 8][8] = true;

  return { matrix, size };
}

function isFunctionModule(version: number, r: number, c: number): boolean {
  const size = version * 4 + 17;
  if (r < 9 && c < 9) return true;
  if (r < 9 && c >= size - 8) return true;
  if (r >= size - 8 && c < 9) return true;
  if (r === 6 || c === 6) return true;

  if (version >= 7) {
    if (r < 6 && c >= size - 11 && c < size - 8) return true;
    if (c < 6 && r >= size - 11 && r < size - 8) return true;
  }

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

  for (let i = 0; i < 7; i++) matrix[size - 1 - i][8] = getBit(i);
  for (let i = 7; i < 15; i++) matrix[8][size - 15 + i] = getBit(i);
}

function placeVersionBits(matrix: (boolean | null)[][], size: number, version: number) {
  const bits = VERSION_INFO_BITS[version];
  if (!bits) return;

  for (let i = 0; i < 18; i++) {
    const bit = ((bits >>> i) & 1) === 1;
    const r = Math.floor(i / 3);
    const c = size - 11 + (i % 3);
    matrix[r][c] = bit;
    matrix[c][r] = bit;
  }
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
  placeVersionBits(grid, size, version);

  return grid.map((row, r) =>
    row.map((cell, c) => (isFunctionModule(version, r, c) ? Boolean(cell) : Boolean(cell)))
  );
}

function hasFinderLikePattern(line: boolean[], idx: number): boolean {
  const p1 = [true, false, true, true, true, false, true, false, false, false, false];
  const p2 = [false, false, false, false, true, false, true, true, true, false, true];
  if (idx + 11 > line.length) return false;
  let m1 = true;
  let m2 = true;
  for (let i = 0; i < 11; i++) {
    if (line[idx + i] !== p1[i]) m1 = false;
    if (line[idx + i] !== p2[i]) m2 = false;
  }
  return m1 || m2;
}

function penaltyScore(grid: boolean[][]): number {
  const size = grid.length;
  let score = 0;
  let darkCount = 0;

  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 0; c < size; c++) {
      if (grid[r][c]) darkCount++;
      if (c > 0) {
        if (grid[r][c] === grid[r][c - 1]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (c <= size - 11 && hasFinderLikePattern(grid[r], c)) score += 40;
    }
    if (run >= 5) score += 3 + (run - 5);
  }

  for (let c = 0; c < size; c++) {
    const colLine = grid.map((row) => row[c]);
    let run = 1;
    for (let r = 0; r < size; r++) {
      if (r > 0) {
        if (colLine[r] === colLine[r - 1]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (r <= size - 11 && hasFinderLikePattern(colLine, r)) score += 40;
    }
    if (run >= 5) score += 3 + (run - 5);
  }

  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  const total = size * size;
  const pct = (darkCount * 100) / total;
  const prev5 = Math.floor(pct / 5) * 5;
  const next5 = prev5 + 5;
  const dev = Math.min(Math.abs(prev5 - 50), Math.abs(next5 - 50));
  score += (dev / 5) * 10;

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

  return { version, size, modules: bestGrid };
}
