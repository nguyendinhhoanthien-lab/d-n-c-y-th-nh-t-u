// --- NHÁNH ĐỒ HỌA 4: ĐIỀU PHỐI CAMERA, GIÓ DỊU DÀNG PHI TUẦN HOÀN, CÁ KOI, MÂY & THẢO NGUYÊN ---

import {
  buildSkyDome,
  setupCelestialBodies,
  buildNaturalEnvironment,
  updateDayNightCycle,
  toggleDayNightPreview as toggleEnvCycle,
  animateEnvironment
} from './environment.js?v=6';
import {
  buildWisteriaTree,
  flowerClusters,
  leafClusters
} from './tree-builder.js?v=6';
import { initKoiSchool, animateKoiSchool } from './koi-fish.js?v=6';
import { initLayeredClouds, animateClouds } from './weather-clouds.js?v=6';
import { initMeadowLife, animateMeadowLife } from './meadow-life.js?v=6';
import { playWaterSplash, updateWindAudio } from '../audio/sound-engine.js';

let scene, camera, renderer, controls, treeGroup;
let fireflies, fallingPetals;
let is3DInitialized = false;
let lastFrameTime = performance.now();

// Tạo làn gió tự nhiên hữu cơ (kết hợp nhiều tần số vô tỷ để không bao giờ lặp lại y hệt)
function sampleOrganicBreeze(t) {
  const wave1 = Math.sin(t * 0.23);
  const wave2 = Math.sin(t * 0.57 + 1.3);
  const wave3 = Math.sin(t * 1.13 + 2.7);
  const gustEnvelope = Math.max(0, Math.sin(t * 0.11 + 0.5)); // Khoảng lặng êm ả xen kẽ đợt gió nhẹ
  const raw = (wave1 * 0.45 + wave2 * 0.35 + wave3 * 0.2 + 1) * 0.5;
  return Math.min(1, Math.max(0, raw * (0.35 + gustEnvelope * 0.65)));
}

export function init3DScene() {
  if (is3DInitialized) return;
  const container = document.getElementById('tree3dContainer');
  if (!container) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbae6fd, 0.0075);

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
  camera.position.set(0, 6.2, 28);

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
  controls.minDistance = 6;
  controls.maxDistance = 56;
  controls.target.set(0, 1.8, 0);

  buildSkyDome(scene);
  setupCelestialBodies(scene);
  buildNaturalEnvironment(scene);

  initLayeredClouds(scene);
  initMeadowLife(scene);
  initKoiSchool(scene, (intensity) => playWaterSplash(intensity));

  treeGroup = new THREE.Group();
  treeGroup.position.y = 0.22;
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
  const ffCount = 120;
  const fPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount * 3; i += 3) {
    fPos[i] = (Math.random() - 0.5) * 24;
    fPos[i + 1] = 0.35 + Math.random() * 10;
    fPos[i + 2] = (Math.random() - 0.5) * 24;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fireflies = new THREE.Points(
    fGeo,
    new THREE.PointsMaterial({ color: 0xfef08a, size: 0.22, transparent: true, opacity: 0.92 })
  );
  scene.add(fireflies);

  const petalCount = 120;
  const pPos = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount * 3; i += 3) {
    pPos[i] = (Math.random() - 0.5) * 10;
    pPos[i + 1] = 0.4 + Math.random() * 8;
    pPos[i + 2] = (Math.random() - 0.5) * 10;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  fallingPetals = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xf0abfc, size: 0.14, transparent: true, opacity: 0.85 })
  );
  scene.add(fallingPetals);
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

  // Gió dịu dàng lúc mạnh lúc yếu tự nhiên (biên độ nhẹ nhàng 0.015 -> 0.065)
  const breezeFactor = sampleOrganicBreeze(time);
  const baseWind = isNight ? 0.012 : 0.022;
  const windStrength = baseWind + breezeFactor * (isNight ? 0.02 : 0.045);

  updateWindAudio(breezeFactor * 0.7);

  animateEnvironment(time * (1 + breezeFactor * 0.25), windStrength);
  animateClouds(dt, time, windStrength * 0.6);
  animateMeadowLife(scene, dt, time, isNight);
  animateKoiSchool(scene, dt, time);

  // Rèm hoa tử đằng đung đưa mềm mại, lệch nhịp tự nhiên theo từng dải hoa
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
      fPos[i] += Math.sin(time * 2 + i) * 0.006;
    }
    fireflies.geometry.attributes.position.needsUpdate = true;
  }

  if (fallingPetals) {
    const pos = fallingPetals.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= 0.014;
      pos[i] += Math.sin(time * 0.9 + i) * (0.004 + breezeFactor * 0.008);
      if (pos[i + 1] < 0.26) pos[i + 1] = 5.2 + Math.random() * 2.5;
    }
    fallingPetals.geometry.attributes.position.needsUpdate = true;
  }

  if (controls) controls.update();
  if (renderer && scene && camera) renderer.render(scene, camera);
}
