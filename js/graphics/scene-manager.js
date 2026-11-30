// --- NHÁNH ĐỒ HỌA 4: ĐIỀU PHỐI CAMERA, GIÓ, CÁ KOI, MÂY & THẢO NGUYÊN ---

import {
  buildSkyDome,
  setupCelestialBodies,
  buildNaturalEnvironment,
  updateDayNightCycle,
  toggleDayNightPreview as toggleEnvCycle,
  animateEnvironment
} from './environment.js?v=5';
import {
  buildWisteriaTree,
  flowerClusters,
  leafClusters
} from './tree-builder.js';
import { initKoiSchool, animateKoiSchool } from './koi-fish.js?v=4';
import { initLayeredClouds, animateClouds } from './weather-clouds.js';
import { initMeadowLife, animateMeadowLife } from './meadow-life.js';
import { playWaterSplash, updateWindAudio } from '../audio/sound-engine.js';

let scene, camera, renderer, controls, treeGroup;
let fireflies, fallingPetals;
let is3DInitialized = false;
let lastFrameTime = performance.now();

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
  controls.target.set(0, 1.5, 0);

  buildSkyDome(scene);
  setupCelestialBodies(scene);
  buildNaturalEnvironment(scene);

  // Kích hoạt các nhánh sinh thái & thời tiết độc lập
  initLayeredClouds(scene);
  initMeadowLife(scene);
  initKoiSchool(scene, (intensity) => playWaterSplash(intensity));

  treeGroup = new THREE.Group();
  treeGroup.position.y = 0.22; // Đặt gốc cây đứng vững trên mặt cỏ thảo nguyên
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

  const petalCount = 110;
  const pPos = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount * 3; i += 3) {
    pPos[i] = (Math.random() - 0.5) * 9;
    pPos[i + 1] = 0.4 + Math.random() * 9;
    pPos[i + 2] = (Math.random() - 0.5) * 9;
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
  const time = now * 0.0015;

  const isNight = fireflies ? fireflies.visible : false;

  const gustFactor = (Math.sin(time * 0.45) + 1) * 0.5;
  const baseWind = isNight ? 0.03 : 0.075;
  const windStrength = baseWind + gustFactor * (isNight ? 0.025 : 0.075);

  updateWindAudio(gustFactor);

  // Đồng bộ nhịp động của toàn bộ các nhánh
  animateEnvironment(time * (1 + gustFactor * 0.45), windStrength);
  animateClouds(dt, time, windStrength);
  animateMeadowLife(scene, dt, time, isNight);
  animateKoiSchool(scene, dt, time);

  flowerClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.4 + item.phase) * windStrength;
    item.mesh.rotation.x = Math.cos(time * 1.0 + item.phase) * (windStrength * 0.6);
  });

  leafClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 2.5 + item.phase) * (windStrength * 1.25);
    item.mesh.rotation.y = Math.cos(time * 1.9 + item.phase) * (windStrength * 0.9);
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
      pos[i + 1] -= 0.018;
      pos[i] += Math.sin(time + i) * (0.008 + gustFactor * 0.012);
      // Khi chạm tới mặt cỏ thảo nguyên (y ~ 0.26) thì quay vòng lại từ tán cây
      if (pos[i + 1] < 0.26) pos[i + 1] = 7.5 + Math.random() * 3.5;
    }
    fallingPetals.geometry.attributes.position.needsUpdate = true;
  }

  if (controls) controls.update();
  if (renderer && scene && camera) renderer.render(scene, camera);
}
