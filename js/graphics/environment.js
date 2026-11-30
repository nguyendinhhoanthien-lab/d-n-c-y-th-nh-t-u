// --- NHÁNH ĐỒ HỌA 2: BẦU TRỜI, MẶT TRỜI/TRĂNG, HỒ NƯỚC & NÚI FRACTAL ---

import { fbmNoise, createWaterNormalTexture } from './noise.js';

let sceneRef = null;
let waterMesh, waterNormalMap, skyUniforms, starField;
let sunMesh, moonMesh, sunLight, moonLight, hemiLight;
let manualNightOverride = null;
const reedClusters = [];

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
  const starMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.55, transparent: true, opacity: 0.85 });
  starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);
}

export function setupCelestialBodies(scene) {
  hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a8a, 0.75);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  scene.add(sunLight);

  moonLight = new THREE.DirectionalLight(0xc7d2fe, 0.85);
  scene.add(moonLight);

  sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.0, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  sunMesh.add(new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22 })
  ));
  scene.add(sunMesh);

  moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  moonMesh.add(new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xc7d2fe, transparent: true, opacity: 0.18 })
  ));
  scene.add(moonMesh);
}

export function buildNaturalEnvironment(scene) {
  // 1. Mặt hồ nước có sóng phản chiếu
  waterNormalMap = createWaterNormalTexture();
  const waterGeo = new THREE.CircleGeometry(65, 96);
  waterGeo.rotateX(-Math.PI / 2);
  waterMesh = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.2,
    roughness: 0.14,
    metalness: 0.72,
    normalMap: waterNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    transparent: true,
    opacity: 0.62
  }));
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // 2. Dãy núi địa hình Fractal 360 độ
  const innerR = 32, outerR = 72;
  const mountainGeo = new THREE.RingGeometry(innerR, outerR, 160, 22);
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
    const dist = Math.sqrt(v.x * v.x + v.z * v.z);
    const radialRatio = Math.max(0, Math.min(1, (dist - innerR) / (outerR - innerR)));
    const envelope = Math.sin(radialRatio * Math.PI);
    const n1 = fbmNoise(v.x * 0.065 + 4.2, v.z * 0.065 + 1.7, 5);
    const n2 = fbmNoise(v.x * 0.18, v.z * 0.18, 3) * 0.25;
    const elevation = envelope * Math.pow(n1 + n2, 1.55) * 24 - 0.35;
    posAttr.setY(i, elevation);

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
  mountainRange.receiveShadow = true;
  scene.add(mountainRange);

  // 3. Mỏm đá rêu phong dưới gốc cây
  const rockCluster = new THREE.Group();
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.88 });

  for (let r = 0; r < 7; r++) {
    const rGeo = new THREE.DodecahedronGeometry(r === 0 ? 1.55 : 0.75 + (r % 3) * 0.28, 2);
    const rPos = rGeo.attributes.position;
    const rv = new THREE.Vector3();
    for (let k = 0; k < rPos.count; k++) {
      rv.fromBufferAttribute(rPos, k);
      rv.multiplyScalar(0.85 + fbmNoise(rv.x * 1.8 + r, rv.z * 1.8, 3) * 0.35);
      rPos.setXYZ(k, rv.x, rv.y * 0.45, rv.z);
    }
    rGeo.computeVertexNormals();
    const rock = new THREE.Mesh(rGeo, r % 2 === 0 ? mossMat : stoneMat);
    const angle = (r / 6) * Math.PI * 2;
    const offset = r === 0 ? 0 : 1.05 + (r % 2) * 0.35;
    rock.position.set(Math.cos(angle) * offset, r === 0 ? 0.12 : 0.04, Math.sin(angle) * offset);
    rock.rotation.y = r * 1.1;
    rockCluster.add(rock);
  }
  scene.add(rockCluster);

  // 4. Khóm cỏ lau & lá súng
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.7, side: THREE.DoubleSide });
  for (let c = 0; c < 10; c++) {
    const angle = (c / 10) * Math.PI * 2 + 0.3;
    const dist = 1.65 + (c % 3) * 0.35;
    const tuft = new THREE.Group();
    tuft.position.set(Math.cos(angle) * dist, 0.02, Math.sin(angle) * dist);
    for (let blade = 0; blade < 5; blade++) {
      const h = 0.65 + Math.random() * 0.55;
      const bGeo = new THREE.ConeGeometry(0.035, h, 4);
      bGeo.translate(0, h / 2, 0);
      const mesh = new THREE.Mesh(bGeo, reedMat);
      mesh.rotation.set((Math.random() - 0.5) * 0.45, 0, (Math.random() - 0.5) * 0.45);
      tuft.add(mesh);
    }
    reedClusters.push({ mesh: tuft, phase: Math.random() * Math.PI * 2 });
    scene.add(tuft);
  }

  const padGeo = new THREE.CircleGeometry(0.32, 16, 0.2, Math.PI * 1.85);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  for (let p = 0; p < 12; p++) {
    const a = Math.random() * Math.PI * 2;
    const d = 2.6 + Math.random() * 4.5;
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
  reedClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.8 + item.phase) * (windStrength * 1.4);
  });
  if (starField && starField.visible) {
    starField.rotation.y = time * 0.005;
  }
}
