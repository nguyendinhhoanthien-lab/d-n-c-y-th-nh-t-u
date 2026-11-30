// --- NHÁNH ĐỒ HỌA 4: CAMERA TẦM XA (1 CÂY = 500 NGƯỜI), BAY GÓC NHÌN & LẶN LÒNG HỒ ---

import {
  buildSkyDome,
  setupCelestialBodies,
  buildNaturalEnvironment,
  updateDayNightCycle,
  toggleDayNightPreview as toggleEnvCycle,
  animateEnvironment
} from './environment.js';
import {
  buildWisteriaTree,
  flowerClusters,
  leafClusters
} from './tree-builder.js';
import { initKoiSchool, animateKoiSchool } from './koi-fish.js';
import { initLayeredClouds, animateClouds } from './weather-clouds.js';
import { initMeadowLife, animateMeadowLife } from './meadow-life.js';
import { playWaterSplash, updateWindAudio } from '../audio/sound-engine.js';

let scene, camera, renderer, controls, treeGroup;
let fireflies, fallingPetals, underwaterMotes;
let is3DInitialized = false;
let lastFrameTime = performance.now();

// Hiệu ứng bay camera mượt mà giữa 3 tầng quan sát (Toàn cảnh / Cành Nhánh / Rễ Thành Tựu)
let cameraTransition = null;

const CAMERA_PRESETS = {
  overview: {
    pos: new THREE.Vector3(0, 22, 82),
    target: new THREE.Vector3(0, 11, 0)
  },
  canopy: {
    pos: new THREE.Vector3(16, 20, 32),
    target: new THREE.Vector3(0, 16, 0)
  },
  roots: {
    pos: new THREE.Vector3(8, -14, 34),
    target: new THREE.Vector3(0, -16, 0)
  }
};

export function focusCameraView(presetName) {
  const preset = CAMERA_PRESETS[presetName];
  if (!preset || !camera || !controls) return;
  cameraTransition = {
    startPos: camera.position.clone(),
    endPos: preset.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: preset.target.clone(),
    progress: 0,
    duration: 1.15
  };
}

function sampleOrganicBreeze(t) {
  const wave1 = Math.sin(t * 0.23);
  const wave2 = Math.sin(t * 0.57 + 1.3);
  const wave3 = Math.sin(t * 1.13 + 2.7);
  const gustEnvelope = Math.max(0, Math.sin(t * 0.11 + 0.5));
  const raw = (wave1 * 0.45 + wave2 * 0.35 + wave3 * 0.2 + 1) * 0.5;
  return Math.min(1, Math.max(0, raw * (0.35 + gustEnvelope * 0.65)));
}

export function init3DScene() {
  if (is3DInitialized) return;
  const container = document.getElementById('tree3dContainer');
  if (!container) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbae6fd, 0.0022);

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 1600);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 3.0;
  controls.maxDistance = 240;
  controls.target.copy(CAMERA_PRESETS.overview.target);

  // Hủy bay tự động ngay nếu người dùng chủ động xoay/zoom chuột
  controls.addEventListener('start', () => {
    cameraTransition = null;
  });

  buildSkyDome(scene);
  setupCelestialBodies(scene);
  buildNaturalEnvironment(scene);

  initLayeredClouds(scene);
  initMeadowLife(scene);
  initKoiSchool(scene, (intensity) => playWaterSplash(intensity));

  treeGroup = new THREE.Group();
  treeGroup.position.y = 1.05; // Đặt bệ rễ đại thụ ngay trên mặt đảo thảo nguyên 25.5m
  scene.add(treeGroup);

  createParticles();

  window.addEventListener('resize', () => {
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  is3DInitialized = true;
  updateDayNightCycle(fireflies);
  setInterval(() => updateDayNightCycle(fireflies), 15000);
  animate3D();
}

function createParticles() {
  // Đom đóm ban đêm bay quanh đảo 26m & tán đại thụ cao 25m
  const ffCount = 180;
  const fPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount * 3; i += 3) {
    fPos[i] = (Math.random() - 0.5) * 56;
    fPos[i + 1] = 1.5 + Math.random() * 26;
    fPos[i + 2] = (Math.random() - 0.5) * 56;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fireflies = new THREE.Points(
    fGeo,
    new THREE.PointsMaterial({ color: 0xfef08a, size: 0.42, transparent: true, opacity: 0.92 })
  );
  scene.add(fireflies);

  // Cánh hoa Tử Đằng rơi từ tán rộng 45m xuống mặt cỏ
  const petalCount = 240;
  const pPos = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount * 3; i += 3) {
    pPos[i] = (Math.random() - 0.5) * 42;
    pPos[i + 1] = 1.4 + Math.random() * 22;
    pPos[i + 2] = (Math.random() - 0.5) * 42;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  fallingPetals = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xf0abfc, size: 0.28, transparent: true, opacity: 0.85 })
  );
  scene.add(fallingPetals);

  // Bọt sáng linh khí dưới lòng hồ sâu (tạo chiều sâu khi lặn ngắm Rễ Thành Tựu)
  const moteCount = 160;
  const mPos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount * 3; i += 3) {
    mPos[i] = (Math.random() - 0.5) * 48;
    mPos[i + 1] = -2 - Math.random() * 36;
    mPos[i + 2] = (Math.random() - 0.5) * 48;
  }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  underwaterMotes = new THREE.Points(
    mGeo,
    new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.32, transparent: true, opacity: 0.55 })
  );
  scene.add(underwaterMotes);
}

export function update3DTree(tree) {
  if (!is3DInitialized) init3DScene();
  buildWisteriaTree(treeGroup, tree);
}

export function toggleDayNightPreview() {
  toggleEnvCycle(fireflies);
}

function animate3D() {
  requestAnimationFrame(animate3D);
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastFrameTime) * 0.001);
  lastFrameTime = now;
  const time = now * 0.0012;

  const isNight = fireflies ? fireflies.visible : false;

  // Nội suy chuyển động bay camera mượt mà khi bấm nút preset
  if (cameraTransition && camera && controls) {
    cameraTransition.progress += dt / cameraTransition.duration;
    const t = Math.min(1, cameraTransition.progress);
    const ease = 1 - Math.pow(1 - t, 3); // Cubic ease-out
    camera.position.lerpVectors(cameraTransition.startPos, cameraTransition.endPos, ease);
    controls.target.lerpVectors(cameraTransition.startTarget, cameraTransition.endTarget, ease);
    if (t >= 1) cameraTransition = null;
  }

  // Hiệu ứng ánh sáng & sương mù xanh thẳm tự động khi camera lặn xuống dưới mặt nước (y < 0)
  if (scene && camera) {
    if (camera.position.y < -0.2) {
      scene.fog.color.setHex(0x082f49);
      scene.fog.density = 0.0085;
    } else {
      scene.fog.color.setHex(isNight ? 0x090d16 : 0xbae6fd);
      scene.fog.density = 0.0022;
    }
  }

  const breezeFactor = sampleOrganicBreeze(time);
  const baseWind = isNight ? 0.012 : 0.022;
  const windStrength = baseWind + breezeFactor * (isNight ? 0.02 : 0.045);

  updateWindAudio(breezeFactor * 0.7);

  animateEnvironment(time * (1 + breezeFactor * 0.25), windStrength);
  animateClouds(dt, time, windStrength * 0.6);
  animateMeadowLife(scene, dt, time, isNight);
  animateKoiSchool(scene, dt, time);

  flowerClusters.forEach(item => {
    const w = (item.swayWeight || 1.0) * windStrength;
    item.mesh.rotation.z = Math.sin(time * 1.15 + item.phase) * w;
    item.mesh.rotation.x = Math.cos(time * 0.85 + item.phase * 1.3) * (w * 0.65);
  });

  leafClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.8 + item.phase) * (windStrength * 1.1);
    item.mesh.rotation.y = Math.cos(time * 1.4 + item.phase) * (windStrength * 0.8);
  });

  if (fireflies && fireflies.visible) {
    fireflies.rotation.y = time * 0.08;
    const fPos = fireflies.geometry.attributes.position.array;
    for (let i = 1; i < fPos.length; i += 3) {
      fPos[i] += Math.sin(time * 2 + i) * 0.012;
    }
    fireflies.geometry.attributes.position.needsUpdate = true;
  }

  if (fallingPetals) {
    const pos = fallingPetals.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= 0.032;
      pos[i] += Math.sin(time * 0.9 + i) * (0.012 + breezeFactor * 0.02);
      if (pos[i + 1] < 1.15) pos[i + 1] = 18.0 + Math.random() * 8.0;
    }
    fallingPetals.geometry.attributes.position.needsUpdate = true;
  }

  if (underwaterMotes) {
    underwaterMotes.rotation.y = -time * 0.04;
  }

  if (controls) controls.update();
  if (renderer && scene && camera) renderer.render(scene, camera);
}
