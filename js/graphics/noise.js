// --- NHÁNH ĐỒ HỌA 1: TOÁN HỌC NHIỄU FBM & VÂN BỀ MẶT ---

let barkTextureCache = null;

export function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbmNoise(x, y, octaves = 4) {
  let value = 0.0;
  let amplitude = 0.5;
  let frequency = 1.0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise(x * frequency, y * frequency);
    frequency *= 2.05;
    amplitude *= 0.5;
  }
  return value;
}

export function getBarkTextures() {
  if (barkTextureCache) return barkTextureCache;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3b251c';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 1 + Math.random() * 2.8;
    const h = 15 + Math.random() * 55;
    const shade = Math.random();

    if (shade > 0.6) ctx.fillStyle = 'rgba(109, 76, 65, 0.35)';
    else if (shade > 0.25) ctx.fillStyle = 'rgba(24, 14, 9, 0.48)';
    else ctx.fillStyle = 'rgba(141, 110, 99, 0.22)';
    ctx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);

  barkTextureCache = { map, bumpMap: map };
  return barkTextureCache;
}

export function createWaterNormalTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 10;
      const ny = (y / size) * 10;
      const waveX = Math.sin(nx * 2.0 + Math.cos(ny * 1.5)) * 0.5 + 0.5;
      const waveY = Math.cos(ny * 2.0 + Math.sin(nx * 1.5)) * 0.5 + 0.5;
      const idx = (y * size + x) * 4;
      data[idx] = Math.floor(waveX * 255);
      data[idx + 1] = Math.floor(waveY * 255);
      data[idx + 2] = 240;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}
