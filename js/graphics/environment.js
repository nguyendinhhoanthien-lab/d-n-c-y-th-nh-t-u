// --- NHÁNH ĐỒ HỌA 2: BẦU TRỜI, MẶT TRỜI/TRĂNG, HỒ NƯỚC, NÚI TỰ NHIÊN & 2 THÁC NƯỚC ---

import { fbmNoise, createWaterNormalTexture } from './noise.js';

let sceneRef = null;
let waterMesh, waterNormalMap, skyUniforms, starField;
let sunMesh, moonMesh, sunLight, moonLight, hemiLight;
let manualNightOverride = null;
const reedClusters = [];
const waterfalls = [];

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

  // Cấu hình bóng đổ thực tế của Mặt Trời trên phạm vi rộng (cả mây, núi, cây và đàn cừu)
  sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 140;
  const d = 42;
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

// Dựng 1 ngọn thác lớn đổ từ sườn núi xuống hồ nước
function createWaterfall(scene, angleRad, height = 13.5, width = 2.6) {
  const wfGroup = new THREE.Group();
  const dist = 31.5;
  wfGroup.position.set(Math.cos(angleRad) * dist, 0, Math.sin(angleRad) * dist);
  wfGroup.rotation.y = -angleRad + Math.PI / 2;

  // Dải nước thác uốn cong đổ từ vách núi xuống hồ
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, height, -2.5),
    new THREE.Vector3(0, height * 0.65, -0.8),
    new THREE.Vector3(0, height * 0.25, 0.4),
    new THREE.Vector3(0, -0.1, 1.4)
  ]);

  const tubeGeo = new THREE.TubeGeometry(curve, 24, width * 0.5, 10, false);
  tubeGeo.scale(1.0, 1.0, 0.28);

  const wfTex = createWaterNormalTexture();
  wfTex.repeat.set(2, 8);
  const wfMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    map: wfTex,
    roughness: 0.2,
    transparent: true,
    opacity: 0.85
  });

  const streamMesh = new THREE.Mesh(tubeGeo, wfMat);
  wfGroup.add(streamMesh);

  // Bọt nước tung trắng xóa ở chân thác
  const foamGeo = new THREE.RingGeometry(0.4, 2.4, 24);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide
  });
  const foamMesh = new THREE.Mesh(foamGeo, foamMat);
  foamMesh.position.set(0, 0.04, 1.5);
  wfGroup.add(foamMesh);

  scene.add(wfGroup);
  waterfalls.push({ tex: wfTex, foam: foamMesh, phase: Math.random() * 6 });
}

export function buildNaturalEnvironment(scene) {
  // 1. Mặt hồ nước trong xanh phản chiếu & nhận bóng đổ
  waterNormalMap = createWaterNormalTexture();
  const waterGeo = new THREE.CircleGeometry(68, 96);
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

  // 2. Dãy núi tự nhiên với bờ hồ lồi lõm hữu cơ (không còn hình tròn cứng)
  const innerR = 29, outerR = 74;
  const mountainGeo = new THREE.RingGeometry(innerR, outerR, 180, 26);
  mountainGeo.rotateX(-Math.PI / 2);

  const posAttr = mountainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const v = new THREE.Vector3();
  const colorShore = new THREE.Color(0x3f6212);
  const colorForest = new THREE.Color(0x166534);
  const colorPine = new THREE.Color(0x14532d);
  const colorRock = new THREE.Color(0x475569);
  const tempColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const angle = Math.atan2(v.z, v.x);
    const dist = Math.sqrt(v.x * v.x + v.z * v.z);

    // Biến dạng bờ hồ uốn lượn tự nhiên bằng sóng hài & nhiễu FBM
    const organicCoastShift =
      Math.sin(angle * 3.0 + 0.5) * 3.2 +
      Math.cos(angle * 5.0 - 1.1) * 2.1 +
      (fbmNoise(Math.cos(angle) * 2.2, Math.sin(angle) * 2.2, 3) - 0.5) * 5.5;

    const effectiveInnerR = innerR + organicCoastShift;
    const radialRatio = Math.max(0, Math.min(1, (dist - effectiveInnerR) / (outerR - effectiveInnerR)));
    const envelope = Math.sin(radialRatio * Math.PI);

    const n1 = fbmNoise(v.x * 0.065 + 4.2, v.z * 0.065 + 1.7, 5);
    const n2 = fbmNoise(v.x * 0.18, v.z * 0.18, 3) * 0.25;
    const elevation = envelope * Math.pow(n1 + n2, 1.55) * 25 - 0.45;

    // Kéo nhẹ đỉnh chân núi theo độ uốn lượn bờ hồ
    const scaleRadius = (dist + organicCoastShift * (1 - radialRatio)) / dist;
    posAttr.setXYZ(i, v.x * scaleRadius, elevation, v.z * scaleRadius);

    if (elevation < 1.5) tempColor.lerpColors(colorShore, colorForest, Math.max(0, elevation / 1.5));
    else if (elevation < 8.5) tempColor.lerpColors(colorForest, colorPine, (elevation - 1.5) / 7.0);
    else tempColor.lerpColors(colorPine, colorRock, Math.min(1, (elevation - 8.5) / 6.0));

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

  // 3. Thêm 2 ngọn thác lớn đổ từ sườn núi phía sau xuống hồ
  waterfalls.length = 0;
  createWaterfall(scene, -Math.PI * 0.68, 14.5, 2.8); // Thác lớn bên trái
  createWaterfall(scene, -Math.PI * 0.32, 13.0, 2.4); // Thác lớn bên phải

  // 4. Mở rộng hòn đảo thảo nguyên xanh mướt dưới gốc cây Tử Đằng (bán kính ~5.2m)
  const islandGroup = new THREE.Group();
  const meadowGeo = new THREE.CylinderGeometry(4.8, 5.6, 0.48, 48, 4);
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

  const meadowMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f,
    roughness: 0.88
  });
  const meadowMesh = new THREE.Mesh(meadowGeo, meadowMat);
  meadowMesh.position.y = 0.02;
  meadowMesh.receiveShadow = true;
  islandGroup.add(meadowMesh);

  // Vài tảng đá rêu tự nhiên điểm xuyết quanh gốc cây
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  for (let r = 0; r < 5; r++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (r % 2) * 0.2, 1), stoneMat);
    const ang = (r / 5) * Math.PI * 2 + 0.4;
    rock.position.set(Math.cos(ang) * 1.15, 0.24, Math.sin(ang) * 1.15);
    rock.scale.set(1.2, 0.55, 1.0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    islandGroup.add(rock);
  }

  // Trồng thêm nhiều khóm cỏ non & hoa dại nhiều màu trên đảo
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.75, side: THREE.DoubleSide });
  const flowerColors = [0xfef08a, 0xfda4af, 0xffffff, 0x93c5fd, 0xfdba74];

  for (let g = 0; g < 65; g++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 1.1 + Math.random() * 3.5;
    const tuft = new THREE.Group();
    tuft.position.set(Math.cos(angle) * dist, 0.25, Math.sin(angle) * dist);

    for (let b = 0; b < 4; b++) {
      const h = 0.18 + Math.random() * 0.22;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.02, h, 3), grassMat);
      blade.position.y = h / 2;
      blade.rotation.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5);
      tuft.add(blade);
    }

    // 50% khóm cỏ có thêm bông hoa dại rực rỡ
    if (g % 2 === 0) {
      const fColor = flowerColors[g % flowerColors.length];
      const flower = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.055, 0),
        new THREE.MeshBasicMaterial({ color: fColor })
      );
      flower.position.set(0.03, 0.24, 0.03);
      tuft.add(flower);
    }

    reedClusters.push({ mesh: tuft, phase: Math.random() * Math.PI * 2 });
    islandGroup.add(tuft);
  }

  scene.add(islandGroup);

  // 5. Lá súng trôi quanh mép đảo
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

  // Hiệu ứng dòng thác cuồn cuộn & bọt nước phập phồng
  waterfalls.forEach(wf => {
    wf.tex.offset.y = -time * 0.85;
    const pulse = 1 + Math.sin(time * 5 + wf.phase) * 0.14;
    wf.foam.scale.set(pulse, pulse, 1);
  });

  reedClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.8 + item.phase) * (windStrength * 1.4);
  });

  if (starField && starField.visible) {
    starField.rotation.y = time * 0.005;
  }
}
