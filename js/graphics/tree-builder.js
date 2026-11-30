// --- NHÁNH ĐỒ HỌA 2: BẦU TRỜI, MẶT TRỜI/TRĂNG, NÚI KHOÉT HẺM & 2 THÁC TỪ HỒ TRÊN NÚI ---

import { fbmNoise, createWaterNormalTexture } from './noise.js';

let sceneRef = null;
let waterMesh, waterNormalMap, skyUniforms, starField;
let sunMesh, moonMesh, sunLight, moonLight, hemiLight;
let manualNightOverride = null;
const reedClusters = [];
const waterfalls = [];

// 2 góc tọa độ cố định của 2 ngọn thác để đồng bộ giữa lưới địa hình núi & dòng nước
const WATERFALL_SPECS = [
  { angle: -Math.PI * 0.68, lakeR: 46, lakeY: 11.2, width: 3.4 },
  { angle: -Math.PI * 0.32, lakeR: 46, lakeY: 10.4, width: 3.0 }
];

function angularDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function buildSkyDome(scene) {
  sceneRef = scene;
  skyUniforms = {
    topColor: { value: new THREE.Color(0x0284c7) },
    bottomColor: { value: new THREE.Color(0xe0f2fe) },
    offset: { value: 12 },
    exponent: { value: 0.65 }
  };

  const skyGeo = new THREE.SphereGeometry(140, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + offset).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  const starCount = 600;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.85);
    const r = 125;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 5;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.55, transparent: true, opacity: 0.85 }));
  scene.add(starField);
}

export function setupCelestialBodies(scene) {
  hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a8a, 0.75);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 160;
  const d = 56;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  moonLight = new THREE.DirectionalLight(0xc7d2fe, 0.85);
  scene.add(moonLight);

  sunMesh = new THREE.Mesh(new THREE.SphereGeometry(2.0, 32, 32), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  sunMesh.add(new THREE.Mesh(new THREE.SphereGeometry(3.2, 32, 32), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22 })));
  scene.add(sunMesh);

  moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 32), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  moonMesh.add(new THREE.Mesh(new THREE.SphereGeometry(2.5, 32, 32), new THREE.MeshBasicMaterial({ color: 0xc7d2fe, transparent: true, opacity: 0.18 })));
  scene.add(moonMesh);
}

// Tạo vân bọt nước thác chảy tự nhiên (không bị kẻ sọc dọc)
function createWaterfallFoamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(186, 230, 253, 0.45)');
  grad.addColorStop(0.25, 'rgba(240, 249, 255, 0.88)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.75, 'rgba(240, 249, 255, 0.88)');
  grad.addColorStop(1, 'rgba(186, 230, 253, 0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Vẽ các dải bọt trắng & tia nước đan xen ngẫu nhiên
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 2 + Math.random() * 6;
    const h = 8 + Math.random() * 26;
    ctx.fillStyle = Math.random() > 0.35 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Dựng Hồ trên đỉnh núi + Dải thác chảy bám sát sườn hẻm núi + Sương mù chân thác
function buildCarvedWaterfall(scene, spec) {
  const { angle, lakeR, lakeY, width } = spec;
  const dirX = Math.cos(angle);
  const dirZ = Math.sin(angle);
  const perpX = -dirZ;
  const perpZ = dirX;

  const wfTex = createWaterfallFoamTexture();
  const streamMat = new THREE.MeshStandardMaterial({
    map: wfTex,
    color: 0xf0f9ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.28,
    roughness: 0.25,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide
  });

  // 1. Mặt hồ nước nằm gọn trong lòng chảo trên núi cao (tại r = lakeR)
  const lakeGeo = new THREE.CircleGeometry(5.6, 32);
  lakeGeo.rotateX(-Math.PI / 2);
  const upperLake = new THREE.Mesh(lakeGeo, new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.3,
    roughness: 0.15,
    metalness: 0.5,
    transparent: true,
    opacity: 0.9
  }));
  upperLake.position.set(dirX * lakeR, lakeY, dirZ * lakeR);
  scene.add(upperLake);

  // 2. Dải thác dạng lụa trải bám sát mặt dốc khe núi từ r = 42 (miệng hồ) xuống r = 27.5 (chân núi)
  const steps = 28;
  const startR = lakeR - 3.6; // Miệng tràn của hồ trên núi (r ~ 42.4)
  const endR = 27.5;          // Chân núi dưới mặt hồ lớn
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = startR + (endR - startR) * t;

    // Độ cao dốc bậc thang tự nhiên khớp với khe núi đã khoét
    const baseSlope = lakeY * Math.pow(1 - t, 1.32) - 0.15 * t;
    const cascadeStep = Math.sin(t * Math.PI * 4) * 0.28 * (1 - t);
    const y = baseSlope + cascadeStep;

    // Dòng thác mở rộng tự nhiên từ trên xuống dưới (như dải lụa xòe)
    const halfW = width * (0.45 + t * 0.55) * 0.5;

    const cx = dirX * r;
    const cz = dirZ * r;

    // Mép trái & mép phải của dải nước (hơi võng ở giữa)
    positions.push(cx - perpX * halfW, y + 0.18, cz - perpZ * halfW);
    positions.push(cx + perpX * halfW, y + 0.18, cz + perpZ * halfW);

    uvs.push(0, t * 3.5);
    uvs.push(1, t * 3.5);

    if (i < steps) {
      const row1 = i * 2;
      const row2 = (i + 1) * 2;
      indices.push(row1, row2, row1 + 1);
      indices.push(row1 + 1, row2, row2 + 1);
    }
  }

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  ribbonGeo.setIndex(indices);
  ribbonGeo.computeVertexNormals();

  const streamMesh = new THREE.Mesh(ribbonGeo, streamMat);
  scene.add(streamMesh);

  // 3. Đám mây sương bọt nước trắng xóa bốc lên ở chân thác (tại r ~ 28.2)
  const mistGroup = new THREE.Group();
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42
  });
  const mistPuffs = [];
  for (let m = 0; m < 7; m++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (m % 3) * 0.35, 1), mistMat);
    const offsetSide = (m - 3) * 0.75;
    puff.position.set(
      dirX * 28.2 + perpX * offsetSide,
      0.35 + (m % 2) * 0.3,
      dirZ * 28.2 + perpZ * offsetSide
    );
    puff.scale.set(1.4, 0.65, 1.2);
    mistGroup.add(puff);
    mistPuffs.push({ mesh: puff, baseY: puff.position.y, phase: m * 1.1 });
  }
  scene.add(mistGroup);

  // Vòng sóng bọt lan tỏa trên mặt hồ lớn
  const foamGeo = new THREE.RingGeometry(0.8, 3.4, 28);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMesh = new THREE.Mesh(foamGeo, new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide
  }));
  foamMesh.position.set(dirX * 28.0, 0.04, dirZ * 28.0);
  scene.add(foamMesh);

  waterfalls.push({ tex: wfTex, foam: foamMesh, mistPuffs, phase: Math.random() * 6 });
}

export function buildNaturalEnvironment(scene) {
  // 1. Mặt hồ nước lớn
  waterNormalMap = createWaterNormalTexture();
  const waterGeo = new THREE.CircleGeometry(72, 96);
  waterGeo.rotateX(-Math.PI / 2);
  waterMesh = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.18,
    roughness: 0.15,
    metalness: 0.68,
    normalMap: waterNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    transparent: true,
    opacity: 0.38
  }));
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // 2. Dãy núi tự nhiên với CHÂN NÚI CẮM ĐÁY HỒ + KHOÉT HẺM NÚI & LÒNG CHẢO CHO 2 THÁC
  const innerR = 27.5, outerR = 76;
  const mountainGeo = new THREE.RingGeometry(innerR, outerR, 220, 34);
  mountainGeo.rotateX(-Math.PI / 2);

  const posAttr = mountainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const v = new THREE.Vector3();
  const colorBed = new THREE.Color(0x1e293b);
  const colorShore = new THREE.Color(0x3f6212);
  const colorForest = new THREE.Color(0x166534);
  const colorPine = new THREE.Color(0x14532d);
  const colorRock = new THREE.Color(0x475569);
  const tempColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const angle = Math.atan2(v.z, v.x);
    const dist = Math.sqrt(v.x * v.x + v.z * v.z);

    // Uốn lượn bờ hồ tự nhiên (giảm biên độ uốn tại cửa thác để thác bám sát chân núi)
    let coastDamping = 1.0;
    WATERFALL_SPECS.forEach(wf => {
      const dAng = Math.abs(angularDiff(angle, wf.angle));
      if (dAng < 0.25) coastDamping = Math.min(coastDamping, dAng / 0.25);
    });

    const organicCoastShift = coastDamping * (
      Math.sin(angle * 3.0 + 0.5) * 2.8 +
      Math.cos(angle * 5.0 - 1.1) * 1.9 +
      (fbmNoise(Math.cos(angle) * 2.2, Math.sin(angle) * 2.2, 3) - 0.5) * 4.2
    );

    const radialRatio = Math.max(0, Math.min(1, (dist - innerR) / (outerR - innerR)));
    const n1 = fbmNoise(v.x * 0.065 + 4.2, v.z * 0.065 + 1.7, 5);
    const n2 = fbmNoise(v.x * 0.18, v.z * 0.18, 3) * 0.25;
    const ridge = Math.pow(Math.sin(radialRatio * Math.PI), 1.15);

    let elevation = -1.6 + ridge * (6.2 + Math.pow(n1 + n2, 1.45) * 21.5);

    // ĐẮP ĐỈNH NÚI & KHOÉT LÒNG CHẢO + KHE SUỐI TẠI 2 VỊ TRÍ THÁC NƯỚC
    WATERFALL_SPECS.forEach(wf => {
      const dAng = Math.abs(angularDiff(angle, wf.angle));
      if (dAng < 0.26) {
        const angFactor = Math.cos((dAng / 0.26) * (Math.PI / 2)); // 1 ở tâm thác -> 0 ở rìa núi

        // Đắp khối núi bao quanh hồ trên cao (tại r = 34..62)
        const peakEnv = Math.exp(-Math.pow((dist - 47) / 14, 2));
        const targetPeak = (wf.lakeY + 5.2) * peakEnv;
        elevation = Math.max(elevation, elevation * (1 - angFactor) + targetPeak * angFactor);

        // Khoét lòng chảo tròn chứa hồ trên núi (tâm tại r = wf.lakeR, bán kính 6.2m)
        const distToLakeCenter = Math.sqrt(
          Math.pow(v.x - Math.cos(wf.angle) * wf.lakeR, 2) +
          Math.pow(v.z - Math.sin(wf.angle) * wf.lakeR, 2)
        );
        if (distToLakeCenter < 6.5) {
          const basinT = 1 - distToLakeCenter / 6.5;
          const basinFloor = wf.lakeY - 0.85;
          elevation = elevation * (1 - basinT) + basinFloor * basinT;
        }

        // Xẻ khe hẻm núi hình chữ V dọc từ hồ trên cao (r = 43) xuống chân núi (r = 27.5)
        if (dist >= 27.5 && dist <= 43.5 && dAng < 0.11) {
          const gorgeT = 1 - dAng / 0.11;
          const slopeT = Math.max(0, Math.min(1, (dist - 27.5) / (42.4 - 27.5)));
          const gorgeBed = wf.lakeY * Math.pow(slopeT, 1.32) - 0.55;
          elevation = elevation * (1 - gorgeT * 0.92) + gorgeBed * (gorgeT * 0.92);
        }
      }
    });

    const scaleRadius = (dist + organicCoastShift * (1 - radialRatio * 0.7)) / dist;
    posAttr.setXYZ(i, v.x * scaleRadius, elevation, v.z * scaleRadius);

    if (elevation < 0.1) tempColor.lerpColors(colorBed, colorShore, Math.max(0, (elevation + 1.6) / 1.7));
    else if (elevation < 2.2) tempColor.lerpColors(colorShore, colorForest, elevation / 2.2);
    else if (elevation < 9.0) tempColor.lerpColors(colorForest, colorPine, (elevation - 2.2) / 6.8);
    else tempColor.lerpColors(colorPine, colorRock, Math.min(1, (elevation - 9.0) / 6.5));

    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  mountainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  mountainGeo.computeVertexNormals();
  const mountainRange = new THREE.Mesh(mountainGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  mountainRange.castShadow = true;
  mountainRange.receiveShadow = true;
  scene.add(mountainRange);

  // 3. Dựng dòng nước & hồ trên núi khớp khít 100% vào 2 hẻm núi vừa khoét
  waterfalls.length = 0;
  WATERFALL_SPECS.forEach(spec => buildCarvedWaterfall(scene, spec));

  // 4. Hòn đảo thảo nguyên xanh mướt dưới gốc cây Tử Đằng
  const islandGroup = new THREE.Group();
  const meadowGeo = new THREE.CylinderGeometry(4.8, 5.6, 0.55, 48, 4);
  const mPos = meadowGeo.attributes.position;
  const mv = new THREE.Vector3();
  for (let i = 0; i < mPos.count; i++) {
    mv.fromBufferAttribute(mPos, i);
    const a = Math.atan2(mv.z, mv.x);
    const r = Math.sqrt(mv.x * mv.x + mv.z * mv.z);
    if (r > 1.0) {
      const wobble = 1 + Math.sin(a * 4) * 0.08 + Math.cos(a * 7) * 0.05;
      mv.x *= wobble;
      mv.z *= wobble;
    }
    if (mv.y > 0) {
      mv.y += fbmNoise(mv.x * 0.5, mv.z * 0.5, 2) * 0.06;
    }
    mPos.setXYZ(i, mv.x, mv.y, mv.z);
  }
  meadowGeo.computeVertexNormals();

  const meadowMesh = new THREE.Mesh(meadowGeo, new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.88 }));
  meadowMesh.position.y = 0.0;
  meadowMesh.receiveShadow = true;
  islandGroup.add(meadowMesh);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  for (let r = 0; r < 5; r++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 + (r % 2) * 0.18, 1), stoneMat);
    const ang = (r / 5) * Math.PI * 2 + 0.4;
    rock.position.set(Math.cos(ang) * 1.1, 0.24, Math.sin(ang) * 1.1);
    rock.scale.set(1.15, 0.55, 0.95);
    rock.castShadow = true;
    rock.receiveShadow = true;
    islandGroup.add(rock);
  }

  const grassMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.75, side: THREE.DoubleSide });
  const flowerColors = [0xfef08a, 0xfda4af, 0xffffff, 0x93c5fd, 0xfdba74];

  for (let g = 0; g < 65; g++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 1.2 + Math.random() * 3.4;
    const tuft = new THREE.Group();
    tuft.position.set(Math.cos(angle) * dist, 0.25, Math.sin(angle) * dist);

    for (let b = 0; b < 4; b++) {
      const h = 0.18 + Math.random() * 0.22;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.02, h, 3), grassMat);
      blade.position.y = h / 2;
      blade.rotation.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5);
      tuft.add(blade);
    }

    if (g % 2 === 0) {
      const fColor = flowerColors[g % flowerColors.length];
      const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color: fColor }));
      flower.position.set(0.03, 0.24, 0.03);
      tuft.add(flower);
    }

    reedClusters.push({ mesh: tuft, phase: Math.random() * Math.PI * 2 });
    islandGroup.add(tuft);
  }

  scene.add(islandGroup);

  // 5. Lá súng quanh đảo
  const padGeo = new THREE.CircleGeometry(0.35, 16, 0.2, Math.PI * 1.85);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  for (let p = 0; p < 14; p++) {
    const a = Math.random() * Math.PI * 2;
    const d = 5.6 + Math.random() * 4.5;
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(Math.cos(a) * d, 0.015, Math.sin(a) * d);
    pad.rotation.y = Math.random() * Math.PI * 2;
    scene.add(pad);
  }
}

export function toggleDayNightPreview(fireflies) {
  if (manualNightOverride === null) {
    const hour = new Date().getHours();
    manualNightOverride = !(hour < 6 || hour >= 18);
  } else {
    manualNightOverride = !manualNightOverride;
  }
  updateDayNightCycle(fireflies);
}

export function updateDayNightCycle(fireflies) {
  if (!sceneRef) return;
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const timeDecimal = hours + minutes / 60;

  const clockEl = document.getElementById('realTimeClock');
  const iconEl = document.getElementById('cycleIcon');
  if (clockEl) clockEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

  const isNight = manualNightOverride !== null ? manualNightOverride : (hours < 6 || hours >= 18);
  const containerEl = document.querySelector('.canvas-container');

  const progress = !isNight
    ? (manualNightOverride === false ? 0.45 : Math.max(0.05, Math.min(0.95, (timeDecimal - 6) / 12)))
    : (manualNightOverride === true ? 0.55 : Math.max(0.05, Math.min(0.95, ((hours >= 18 ? timeDecimal - 18 : timeDecimal + 6) / 12))));

  const skyAngle = progress * Math.PI;
  const orbX = -Math.cos(skyAngle) * 38;
  const orbY = Math.sin(skyAngle) * 24 + 4;
  const orbZ = -24;

  if (!isNight) {
    if (containerEl) containerEl.classList.remove('night-mode');
    if (iconEl) iconEl.textContent = '☀️';
    skyUniforms.topColor.value.setHex(0x0284c7);
    skyUniforms.bottomColor.value.setHex(0xe0f2fe);
    if (starField) starField.visible = false;

    sunMesh.visible = true;
    sunMesh.position.set(orbX, orbY, orbZ);
    sunLight.position.copy(sunMesh.position);
    sunLight.intensity = 1.45;
    moonMesh.visible = false;
    moonLight.intensity = 0;

    hemiLight.color.setHex(0xe0f2fe);
    hemiLight.groundColor.setHex(0x0284c7);
    hemiLight.intensity = 0.8;
    sceneRef.fog.color.setHex(0xbae6fd);
    waterMesh.material.color.setHex(0x0369a1);
    waterMesh.material.emissive.setHex(0x0c4a6e);
    if (fireflies) fireflies.visible = false;
  } else {
    if (containerEl) containerEl.classList.add('night-mode');
    if (iconEl) iconEl.textContent = '🌙';
    skyUniforms.topColor.value.setHex(0x040711);
    skyUniforms.bottomColor.value.setHex(0x1e1b4b);
    if (starField) starField.visible = true;

    sunMesh.visible = false;
    sunLight.intensity = 0;
    moonMesh.visible = true;
    moonMesh.position.set(orbX, orbY, orbZ);
    moonLight.position.copy(moonMesh.position);
    moonLight.intensity = 0.95;

    hemiLight.color.setHex(0x818cf8);
    hemiLight.groundColor.setHex(0x0f172a);
    hemiLight.intensity = 0.5;
    sceneRef.fog.color.setHex(0x090d16);
    waterMesh.material.color.setHex(0x1e1b4b);
    waterMesh.material.emissive.setHex(0x1e1b4b);
    if (fireflies) fireflies.visible = true;
  }
}

export function animateEnvironment(time, windStrength) {
  if (waterNormalMap) {
    waterNormalMap.offset.x = time * 0.03;
    waterNormalMap.offset.y = time * 0.02;
  }

  waterfalls.forEach(wf => {
    wf.tex.offset.y = -time * 1.1;
    const pulse = 1 + Math.sin(time * 5 + wf.phase) * 0.14;
    wf.foam.scale.set(pulse, pulse, 1);

    wf.mistPuffs.forEach(p => {
      p.mesh.position.y = p.baseY + Math.sin(time * 2.5 + p.phase) * 0.16;
    });
  });

  reedClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.8 + item.phase) * (windStrength * 1.4);
  });

  if (starField && starField.visible) {
    starField.rotation.y = time * 0.005;
  }
}
