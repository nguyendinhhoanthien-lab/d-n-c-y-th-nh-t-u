// --- NHÁNH ĐỒ HỌA 2: BẦU TRỜI, MẶT TRỜI/TRĂNG, NÚI KHOÉT HẺM & 2 THÁC (TỈ LỆ 1 CÂY = 500 NGƯỜI) ---

import { fbmNoise, createWaterNormalTexture } from './noise.js';

let sceneRef = null;
let waterMesh, waterNormalMap, skyUniforms, starField;
let sunMesh, moonMesh, sunLight, moonLight, hemiLight;
let manualNightOverride = null;
const reedClusters = [];
const waterfalls = [];

// 2 ngọn thác hùng vĩ đổ từ hồ trên đỉnh núi xuống đầm hồ lớn (quy mô 1 cây = 500 người)
const WATERFALL_SPECS = [
  { angle: -Math.PI * 0.68, lakeR: 175, lakeY: 44.0, width: 13.0 },
  { angle: -Math.PI * 0.32, lakeR: 175, lakeY: 40.0, width: 11.5 }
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
    offset: { value: 45 },
    exponent: { value: 0.65 }
  };

  const skyGeo = new THREE.SphereGeometry(620, 32, 24);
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

  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.85);
    const r = 560;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 15;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xf8fafc, size: 1.8, transparent: true, opacity: 0.85 })
  );
  scene.add(starField);
}

export function setupCelestialBodies(scene) {
  hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a8a, 0.78);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 520;
  const d = 140;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  moonLight = new THREE.DirectionalLight(0xc7d2fe, 0.85);
  scene.add(moonLight);

  sunMesh = new THREE.Mesh(new THREE.SphereGeometry(7.5, 32, 32), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  sunMesh.add(new THREE.Mesh(new THREE.SphereGeometry(12.0, 32, 32), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22 })));
  scene.add(sunMesh);

  moonMesh = new THREE.Mesh(new THREE.SphereGeometry(5.5, 32, 32), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  moonMesh.add(new THREE.Mesh(new THREE.SphereGeometry(9.2, 32, 32), new THREE.MeshBasicMaterial({ color: 0xc7d2fe, transparent: true, opacity: 0.18 })));
  scene.add(moonMesh);
}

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

  // 1. Hồ trên đỉnh núi cao
  const lakeGeo = new THREE.CircleGeometry(21.0, 32);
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

  // 2. Dải thác đổ từ r = 161 xuống chân núi r = 105
  const steps = 32;
  const startR = lakeR - 14.0;
  const endR = 105.0;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = startR + (endR - startR) * t;
    const baseSlope = lakeY * Math.pow(1 - t, 1.32) - 0.5 * t;
    const cascadeStep = Math.sin(t * Math.PI * 4) * 1.1 * (1 - t);
    const y = baseSlope + cascadeStep;
    const halfW = width * (0.45 + t * 0.55) * 0.5;

    const cx = dirX * r;
    const cz = dirZ * r;

    positions.push(cx - perpX * halfW, y + 0.6, cz - perpZ * halfW);
    positions.push(cx + perpX * halfW, y + 0.6, cz + perpZ * halfW);

    uvs.push(0, t * 4.0);
    uvs.push(1, t * 4.0);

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
  scene.add(new THREE.Mesh(ribbonGeo, streamMat));

  // 3. Mây sương mù trắng xóa ở chân thác (tại r ~ 108)
  const mistGroup = new THREE.Group();
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 });
  const mistPuffs = [];
  for (let m = 0; m < 8; m++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4 + (m % 3) * 1.3, 1), mistMat);
    const offsetSide = (m - 3.5) * 2.8;
    puff.position.set(
      dirX * 108 + perpX * offsetSide,
      1.3 + (m % 2) * 1.1,
      dirZ * 108 + perpZ * offsetSide
    );
    puff.scale.set(1.4, 0.65, 1.2);
    mistGroup.add(puff);
    mistPuffs.push({ mesh: puff, baseY: puff.position.y, phase: m * 1.1 });
  }
  scene.add(mistGroup);

  const foamGeo = new THREE.RingGeometry(3.0, 12.5, 32);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMesh = new THREE.Mesh(foamGeo, new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide
  }));
  foamMesh.position.set(dirX * 107, 0.12, dirZ * 107);
  scene.add(foamMesh);

  waterfalls.push({ tex: wfTex, foam: foamMesh, mistPuffs, phase: Math.random() * 6 });
}

export function buildNaturalEnvironment(scene) {
  // 1. Đầm hồ nước lớn bán kính 270m (trong suốt vừa đủ để lặn ngắm mạng lưới Rễ Thành Tựu sâu 45m)
  waterNormalMap = createWaterNormalTexture();
  waterNormalMap.repeat.set(36, 36);
  const waterGeo = new THREE.CircleGeometry(270, 96);
  waterGeo.rotateX(-Math.PI / 2);
  waterMesh = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.18,
    roughness: 0.15,
    metalness: 0.65,
    normalMap: waterNormalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    transparent: true,
    opacity: 0.34
  }));
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // 2. Dãy núi hùng vĩ bao quanh (từ 105m đến 310m)
  const innerR = 105, outerR = 310;
  const mountainGeo = new THREE.RingGeometry(innerR, outerR, 220, 36);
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

    let coastDamping = 1.0;
    WATERFALL_SPECS.forEach(wf => {
      const dAng = Math.abs(angularDiff(angle, wf.angle));
      if (dAng < 0.25) coastDamping = Math.min(coastDamping, dAng / 0.25);
    });

    const organicCoastShift = coastDamping * (
      Math.sin(angle * 3.0 + 0.5) * 10.5 +
      Math.cos(angle * 5.0 - 1.1) * 7.2 +
      (fbmNoise(Math.cos(angle) * 2.2, Math.sin(angle) * 2.2, 3) - 0.5) * 16.0
    );

    const radialRatio = Math.max(0, Math.min(1, (dist - innerR) / (outerR - innerR)));
    const n1 = fbmNoise(v.x * 0.018 + 4.2, v.z * 0.018 + 1.7, 5);
    const n2 = fbmNoise(v.x * 0.048, v.z * 0.048, 3) * 0.25;
    const ridge = Math.pow(Math.sin(radialRatio * Math.PI), 1.15);

    let elevation = -6.0 + ridge * (24.0 + Math.pow(n1 + n2, 1.45) * 82.0);

    WATERFALL_SPECS.forEach(wf => {
      const dAng = Math.abs(angularDiff(angle, wf.angle));
      if (dAng < 0.26) {
        const angFactor = Math.cos((dAng / 0.26) * (Math.PI / 2));
        const peakEnv = Math.exp(-Math.pow((dist - 178) / 52, 2));
        const targetPeak = (wf.lakeY + 20.0) * peakEnv;
        elevation = Math.max(elevation, elevation * (1 - angFactor) + targetPeak * angFactor);

        const distToLakeCenter = Math.sqrt(
          Math.pow(v.x - Math.cos(wf.angle) * wf.lakeR, 2) +
          Math.pow(v.z - Math.sin(wf.angle) * wf.lakeR, 2)
        );
        if (distToLakeCenter < 24.5) {
          const basinT = 1 - distToLakeCenter / 24.5;
          const basinFloor = wf.lakeY - 3.2;
          elevation = elevation * (1 - basinT) + basinFloor * basinT;
        }

        if (dist >= 105 && dist <= 165 && dAng < 0.11) {
          const gorgeT = 1 - dAng / 0.11;
          const slopeT = Math.max(0, Math.min(1, (dist - 105) / (161 - 105)));
          const gorgeBed = wf.lakeY * Math.pow(slopeT, 1.32) - 2.0;
          elevation = elevation * (1 - gorgeT * 0.92) + gorgeBed * (gorgeT * 0.92);
        }
      }
    });

    const scaleRadius = (dist + organicCoastShift * (1 - radialRatio * 0.7)) / dist;
    posAttr.setXYZ(i, v.x * scaleRadius, elevation, v.z * scaleRadius);

    if (elevation < 0.4) tempColor.lerpColors(colorBed, colorShore, Math.max(0, (elevation + 6.0) / 6.4));
    else if (elevation < 8.5) tempColor.lerpColors(colorShore, colorForest, elevation / 8.5);
    else if (elevation < 34.0) tempColor.lerpColors(colorForest, colorPine, (elevation - 8.5) / 25.5);
    else tempColor.lerpColors(colorPine, colorRock, Math.min(1, (elevation - 34.0) / 26.0));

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

  waterfalls.length = 0;
  WATERFALL_SPECS.forEach(spec => buildCarvedWaterfall(scene, spec));

  // 3. ĐẢO THẢO NGUYÊN RỘNG LỚN (Bán kính 26m — Tỉ lệ 1 Cây = 500 người)
  const islandGroup = new THREE.Group();
  const meadowGeo = new THREE.CylinderGeometry(25.5, 29.0, 2.2, 64, 6);
  const mPos = meadowGeo.attributes.position;
  const mv = new THREE.Vector3();
  for (let i = 0; i < mPos.count; i++) {
    mv.fromBufferAttribute(mPos, i);
    const a = Math.atan2(mv.z, mv.x);
    const r = Math.sqrt(mv.x * mv.x + mv.z * mv.z);
    if (r > 5.0) {
      const wobble = 1 + Math.sin(a * 4) * 0.08 + Math.cos(a * 7) * 0.05;
      mv.x *= wobble;
      mv.z *= wobble;
    }
    if (mv.y > 0) {
      mv.y += fbmNoise(mv.x * 0.14, mv.z * 0.14, 2) * 0.35;
    }
    mPos.setXYZ(i, mv.x, mv.y, mv.z);
  }
  meadowGeo.computeVertexNormals();

  const meadowMesh = new THREE.Mesh(meadowGeo, new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.88 }));
  meadowMesh.position.y = 0.0;
  meadowMesh.receiveShadow = true;
  islandGroup.add(meadowMesh);

  // Các tảng đá lớn quanh bệ rễ đại thụ (bán kính 5.5m)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  for (let r = 0; r < 7; r++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + (r % 2) * 0.7, 1), stoneMat);
    const ang = (r / 7) * Math.PI * 2 + 0.4;
    rock.position.set(Math.cos(ang) * 5.6, 0.95, Math.sin(ang) * 5.6);
    rock.scale.set(1.2, 0.55, 0.95);
    rock.castShadow = true;
    rock.receiveShadow = true;
    islandGroup.add(rock);
  }

  // Thảm cỏ dại & hoa đồng nội rải khắp đảo 25m
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.75, side: THREE.DoubleSide });
  const flowerColors = [0xfef08a, 0xfda4af, 0xffffff, 0x93c5fd, 0xfdba74];

  for (let g = 0; g < 160; g++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 6.2 + Math.random() * 17.5;
    const tuft = new THREE.Group();
    tuft.position.set(Math.cos(angle) * dist, 1.08, Math.sin(angle) * dist);

    for (let b = 0; b < 4; b++) {
      const h = 0.32 + Math.random() * 0.38;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.04, h, 3), grassMat);
      blade.position.y = h / 2;
      blade.rotation.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5);
      tuft.add(blade);
    }

    if (g % 2 === 0) {
      const fColor = flowerColors[g % flowerColors.length];
      const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: fColor }));
      flower.position.set(0.05, 0.42, 0.05);
      tuft.add(flower);
    }

    reedClusters.push({ mesh: tuft, phase: Math.random() * Math.PI * 2 });
    islandGroup.add(tuft);
  }

  scene.add(islandGroup);

  // 4. Lá súng quanh bờ đảo (bán kính 30m - 52m)
  const padGeo = new THREE.CircleGeometry(1.1, 16, 0.2, Math.PI * 1.85);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  for (let p = 0; p < 24; p++) {
    const a = Math.random() * Math.PI * 2;
    const d = 30.0 + Math.random() * 22.0;
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(Math.cos(a) * d, 0.04, Math.sin(a) * d);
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
  const orbX = -Math.cos(skyAngle) * 145;
  const orbY = Math.sin(skyAngle) * 95 + 16;
  const orbZ = -95;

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
      p.mesh.position.y = p.baseY + Math.sin(time * 2.5 + p.phase) * 0.55;
    });
  });

  reedClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.8 + item.phase) * (windStrength * 1.4);
  });

  if (starField && starField.visible) {
    starField.rotation.y = time * 0.005;
  }
}
