import * as THREE from 'three';

function hash2D(x, y, seed = 1337) {
  let n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y, seed = 1337) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2D(xi, yi, seed);
  const b = hash2D(xi + 1, yi, seed);
  const c = hash2D(xi, yi + 1, seed);
  const d = hash2D(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y, octaves = 4, seed = 1337) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function createCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function buildNormalFromHeight(heightBuffer, size, strength = 2.4) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightBuffer[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz) || 1;

      const idx = (y * size + x) * 4;
      d[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function toTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function generatePBRSet(size, pixelGenerator, { normalStrength = 2.2, repeatX = 1, repeatY = 1 } = {}) {
  const albedoCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);
  const aCtx = albedoCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const { r, g, b, rough, height } = pixelGenerator(u, v, x, y, size);
      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[idx + 3] = 255;

      const rv = Math.max(0, Math.min(255, Math.round(rough * 255)));
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;

      heights[y * size + x] = height;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalCanvas = buildNormalFromHeight(heights, size, normalStrength);

  return {
    map: toTexture(albedoCanvas, { repeatX, repeatY, srgb: true }),
    roughnessMap: toTexture(roughCanvas, { repeatX, repeatY, srgb: false }),
    normalMap: toTexture(normalCanvas, { repeatX, repeatY, srgb: false }),
  };
}

export function createTextureLibrary(onProgress = () => {}) {
  const lib = {};
  const steps = [
    ['grass', () => generatePBRSet(256, (u, v) => {
      const n1 = fbm(u * 10, v * 10, 4, 11);
      const n2 = fbm(u * 32, v * 32, 3, 29);
      const h = n1 * 0.6 + n2 * 0.4;
      return {
        r: 58 + h * 42,
        g: 102 + h * 55,
        b: 40 + n1 * 24,
        rough: 0.85 + n2 * 0.12,
        height: h,
      };
    }, { normalStrength: 2.5, repeatX: 18, repeatY: 18 })],

    ['plaster', () => generatePBRSet(256, (u, v) => {
      const n = fbm(u * 14, v * 14, 4, 41);
      const fine = fbm(u * 48, v * 48, 2, 53);
      const h = n * 0.65 + fine * 0.35;
      const base = 224 + (h - 0.5) * 26;
      return { r: base, g: base - 4, b: base - 10, rough: 0.8 + fine * 0.14, height: h };
    }, { normalStrength: 1.5, repeatX: 3, repeatY: 2 })],

    ['woodFloor', () => generatePBRSet(256, (u, v) => {
      const plankRow = Math.floor(v * 6);
      const localV = (v * 6) % 1;
      const offset = (plankRow % 2) * 0.5;
      const localU = (u * 2 + offset) % 1;
      const seam = localV < 0.04 || localV > 0.96 || localU < 0.015 || localU > 0.985;
      const grain = fbm(u * 6 + plankRow * 3.1, v * 48, 4, 71);
      const tone = 0.86 + hash2D(plankRow, Math.floor(u * 2 + offset), 77) * 0.24;
      if (seam) {
        return { r: 62, g: 40, b: 24, rough: 0.92, height: 0.1 };
      }
      return {
        r: (146 + grain * 44) * tone,
        g: (100 + grain * 32) * tone,
        b: (62 + grain * 20) * tone,
        rough: 0.42 + grain * 0.25,
        height: 0.6 + grain * 0.35,
      };
    }, { normalStrength: 2.3, repeatX: 3, repeatY: 3 })],

    ['woodDark', () => generatePBRSet(256, (u, v) => {
      const grain = fbm(u * 8, v * 36, 4, 91);
      return {
        r: 82 + grain * 36,
        g: 52 + grain * 24,
        b: 32 + grain * 15,
        rough: 0.48 + grain * 0.24,
        height: 0.4 + grain * 0.5,
      };
    }, { normalStrength: 2.0, repeatX: 2, repeatY: 2 })],

    ['tileBathroom', () => generatePBRSet(256, (u, v) => {
      const gx = (u * 8) % 1;
      const gy = (v * 8) % 1;
      const grout = gx < 0.05 || gy < 0.05;
      const n = fbm(u * 16, v * 16, 3, 103);
      if (grout) {
        return { r: 175, g: 180, b: 184, rough: 0.9, height: 0.15 };
      }
      return {
        r: 218 + n * 18,
        g: 229 + n * 16,
        b: 234 + n * 14,
        rough: 0.16 + n * 0.1,
        height: 0.85 + n * 0.12,
      };
    }, { normalStrength: 2.6, repeatX: 3, repeatY: 3 })],

    ['tileKitchen', () => generatePBRSet(256, (u, v) => {
      const gx = (u * 4) % 1;
      const gy = (v * 4) % 1;
      const grout = gx < 0.035 || gy < 0.035;
      const marble = fbm(u * 10 + fbm(u * 4, v * 4, 2, 121), v * 10, 4, 125);
      if (grout) {
        return { r: 145, g: 142, b: 136, rough: 0.88, height: 0.2 };
      }
      return {
        r: 205 + marble * 30,
        g: 201 + marble * 28,
        b: 194 + marble * 26,
        rough: 0.22 + marble * 0.12,
        height: 0.85 + marble * 0.1,
      };
    }, { normalStrength: 2.2, repeatX: 3, repeatY: 3 })],

    ['stone', () => generatePBRSet(256, (u, v) => {
      const row = Math.floor(v * 6);
      const su = (u * 4 + (row % 2) * 0.5) % 1;
      const sv = (v * 6) % 1;
      const mortar = su < 0.06 || sv < 0.08;
      const n = fbm(u * 20, v * 20, 4, 151);
      const stoneVar = hash2D(row, Math.floor(u * 4 + (row % 2) * 0.5), 163);
      if (mortar) {
        return { r: 112, g: 109, b: 103, rough: 0.94, height: 0.15 };
      }
      const shade = 115 + stoneVar * 42 + n * 34;
      return { r: shade, g: shade - 3, b: shade - 8, rough: 0.78 + n * 0.18, height: 0.65 + n * 0.35 };
    }, { normalStrength: 3.4, repeatX: 2, repeatY: 2 })],

    ['brick', () => generatePBRSet(256, (u, v) => {
      const row = Math.floor(v * 8);
      const su = (u * 4 + (row % 2) * 0.5) % 1;
      const sv = (v * 8) % 1;
      const mortar = su < 0.05 || sv < 0.1;
      const n = fbm(u * 24, v * 24, 3, 181);
      if (mortar) {
        return { r: 185, g: 180, b: 170, rough: 0.92, height: 0.15 };
      }
      const tint = hash2D(row, Math.floor(u * 4 + (row % 2) * 0.5), 191);
      return {
        r: 152 + tint * 34 + n * 22,
        g: 74 + tint * 20 + n * 14,
        b: 56 + tint * 15 + n * 10,
        rough: 0.8 + n * 0.14,
        height: 0.68 + n * 0.3,
      };
    }, { normalStrength: 3.0, repeatX: 2, repeatY: 2 })],

    ['soilDry', () => generatePBRSet(256, (u, v) => {
      const furrow = Math.sin(u * Math.PI * 12) * 0.5 + 0.5;
      const clod = fbm(u * 26, v * 26, 4, 211);
      const h = furrow * 0.45 + clod * 0.55;
      return {
        r: 96 + h * 44,
        g: 70 + h * 32,
        b: 46 + h * 22,
        rough: 0.92,
        height: h,
      };
    }, { normalStrength: 3.5, repeatX: 1, repeatY: 1 })],

    ['soilWet', () => generatePBRSet(256, (u, v) => {
      const furrow = Math.sin(u * Math.PI * 12) * 0.5 + 0.5;
      const clod = fbm(u * 26, v * 26, 4, 211);
      const h = furrow * 0.45 + clod * 0.55;
      return {
        r: 48 + h * 26,
        g: 34 + h * 18,
        b: 22 + h * 12,
        rough: 0.34 + clod * 0.25,
        height: h,
      };
    }, { normalStrength: 3.5, repeatX: 1, repeatY: 1 })],

    ['fabricSofa', () => generatePBRSet(256, (u, v) => {
      const weave = ((Math.floor(u * 64) + Math.floor(v * 64)) % 2) * 0.12;
      const n = fbm(u * 18, v * 18, 3, 241);
      const h = weave + n * 0.4;
      return {
        r: 84 + h * 34,
        g: 96 + h * 36,
        b: 108 + h * 38,
        rough: 0.88,
        height: h,
      };
    }, { normalStrength: 1.8, repeatX: 3, repeatY: 3 })],

    ['bark', () => generatePBRSet(256, (u, v) => {
      const ridge = fbm(u * 24, v * 6, 4, 263);
      return {
        r: 68 + ridge * 40,
        g: 50 + ridge * 28,
        b: 36 + ridge * 20,
        rough: 0.9,
        height: ridge,
      };
    }, { normalStrength: 3.2, repeatX: 1, repeatY: 2 })],

    ['roofTile', () => generatePBRSet(256, (u, v) => {
      const wave = Math.sin(u * Math.PI * 16) * 0.5 + 0.5;
      const step = (v * 8) % 1;
      const n = fbm(u * 20, v * 20, 3, 293);
      const h = wave * 0.55 + (1 - step * 0.4) * 0.3 + n * 0.15;
      return {
        r: 142 + h * 42,
        g: 68 + h * 24,
        b: 44 + h * 16,
        rough: 0.72 + n * 0.16,
        height: h,
      };
    }, { normalStrength: 3.0, repeatX: 4, repeatY: 4 })],
  ];

  steps.forEach(([name, builder], index) => {
    lib[name] = builder();
    onProgress((index + 1) / steps.length, `Textura PBR: ${name}`);
  });

  lib.dispose = () => {
    for (const key of Object.keys(lib)) {
      const entry = lib[key];
      if (entry && typeof entry === 'object' && entry.map) {
        entry.map.dispose();
        entry.normalMap.dispose();
        entry.roughnessMap.dispose();
      }
    }
  };

  return lib;
}
