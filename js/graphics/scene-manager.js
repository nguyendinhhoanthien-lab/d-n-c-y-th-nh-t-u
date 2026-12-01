// --- NHÁNH ĐỒ HỌA 4: CAMERA ĐẠI THỤ 34M, RAYCASTING CHẠM NHÁNH & RỪNG ĐẢO VỆ TINH ---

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
  setTreeDayNightLighting,
  interactiveNodes,
  flowerClusters,
  leafClusters
} from './tree-builder.js';
import {
  rebuildSatelliteForest,
  animateSatelliteForest,
  satelliteClickTargets
} from './satellite-forest.js';
import { initKoiSchool, animateKoiSchool } from './koi-fish.js';
import { initLayeredClouds, animateClouds } from './weather-clouds.js';
import { initMeadowLife, animateMeadowLife } from './meadow-life.js';
import { playWaterSplash, playBellChime, updateWindAudio } from '../audio/sound-engine.js'?v=16';
import { getTimeScaleMultiplier } from '../core/admin-mode.js';
import { getActiveTree, switchTree } from '../core/state.js';
import { showNodeInspector, hideNodeInspector } from '../ui/inspector-card.js';

let scene, camera, renderer, controls, treeGroup;
let fireflies, fireflyReflections, fallingPetals, underwaterMotes;
let treeCanopyLight, treeTrunkLight, waterReflectionLight;
let is3DInitialized = false;
let lastFrameTime = performance.now();
let simClock = 0;

let cameraTransition = null;
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

const CAMERA_PRESETS = {
  overview: {
    pos: new THREE.Vector3(0, 30, 108),
    target: new THREE.Vector3(0, 15, 0)
  },
  canopy: {
    pos: new THREE.Vector3(24, 28, 46),
    target: new THREE.Vector3(0, 22, 0)
  },
  roots: {
    pos: new THREE.Vector3(10, -16, 42),
    target: new THREE.Vector3(0, -18, 0)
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

function focusOnWorldPoint(worldTarget) {
  if (!camera || !controls || !worldTarget) return;
  const offset = camera.position.clone().sub(controls.target);
  const clampedDist = Math.min(46, Math.max(18, offset.length()));
  offset.normalize().multiplyScalar(clampedDist);

  cameraTransition = {
    startPos: camera.position.clone(),
    endPos: worldTarget.clone().add(offset),
    startTarget: controls.target.clone(),
    endTarget: worldTarget.clone(),
    progress: 0,
    duration: 0.85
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

function createSoftGlowSpriteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 224, 1)');
  grad.addColorStop(0.35, 'rgba(253, 224, 71, 0.85)');
  grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function bindTreeRaycasting(domElement) {
  let downX = 0;
  let downY = 0;

  domElement.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });

  domElement.addEventListener('pointermove', (e) => {
    if (!camera) return;
    const rect = domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const allTargets = [...interactiveNodes, ...satelliteClickTargets];
    const hits = raycaster.intersectObjects(allTargets, false);
    domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  });

  domElement.addEventListener('pointerup', (e) => {
    const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moveDist > 6 || !camera) return;

    const rect = domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNDC, camera);

    // 1. Ưu tiên kiểm tra click vào đảo vệ tinh để chuyển cây mục tiêu
    const satHits = raycaster.intersectObjects(satelliteClickTargets, false);
    if (satHits.length > 0) {
      const satId = satHits[0].object.userData?.satelliteTreeId;
      if (satId) {
        playBellChime(540);
        hideNodeInspector();
        switchTree(satId);
        focusCameraView('overview');
        return;
      }
    }

    // 2. Kiểm tra click vào các bộ phận trên Đại Thụ chính
    const hits = raycaster.intersectObjects(interactiveNodes, false);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const meta = hitObj.userData?.nodeMeta;
      if (meta) {
        playBellChime(680);
        const worldFocus = meta.focusPoint.clone().add(treeGroup.position);
        focusOnWorldPoint(worldFocus);
        showNodeInspector(meta, () => {
          const activeTree = getActiveTree();
          if (activeTree) update3DTree(activeTree);
          window.dispatchEvent(new CustomEvent('wisteria:tree-updated'));
        });
      }
    } else {
      hideNodeInspector();
    }
  });
}

export function init3DScene() {
  if (is3DInitialized) return;
  const container = document.getElementById('tree3dContainer');
  if (!container) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbae6fd, 0.0020);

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
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 3.0;
  controls.maxDistance = 260;
  controls.target.copy(CAMERA_PRESETS.overview.target);

  controls.addEventListener('start', () => {
    cameraTransition = null;
  });

  bindTreeRaycasting(renderer.domElement);

  buildSkyDome(scene);
  setupCelestialBodies(scene);
  buildNaturalEnvironment(scene);

  treeCanopyLight = new THREE.PointLight(0xd946ef, 0.6, 95, 1.5);
  treeCanopyLight.position.set(0, 24, 0);
  scene.add(treeCanopyLight);

  treeTrunkLight = new THREE.PointLight(0xfbbf24, 0.5, 65, 1.6);
  treeTrunkLight.position.set(0, 6.5, 0);
  scene.add(treeTrunkLight);

  waterReflectionLight = new THREE.PointLight(0x38bdf8, 0.45, 90, 1.5);
  waterReflectionLight.position.set(0, 0.8, 22);
  scene.add(waterReflectionLight);

  initLayeredClouds(scene);
  initMeadowLife(scene);
  initKoiSchool(scene, (intensity) => playWaterSplash(intensity));

  treeGroup = new THREE.Group();
  treeGroup.position.y = 1.05;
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
  const glowTex = createSoftGlowSpriteTexture();

  const ffCount = 1800;
  const fPos = new Float32Array(ffCount * 3);
  const rPos = new Float32Array(ffCount * 3);

  for (let i = 0; i < ffCount; i++) {
    const idx = i * 3;
    const angle = Math.random() * Math.PI * 2;
    const dist = 2.0 + Math.pow(Math.random(), 0.72) * 86.0;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = (i % 3 === 0)
      ? (0.25 + Math.random() * 4.5)
      : (1.5 + Math.random() * 34.0);

    fPos[idx] = x;
    fPos[idx + 1] = y;
    fPos[idx + 2] = z;

    const isOverWater = dist > 25.5 && y < 6.0;
    rPos[idx] = x;
    rPos[idx + 1] = isOverWater ? -y * 0.45 : -9999;
    rPos[idx + 2] = z;
  }

  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fireflies = new THREE.Points(
    fGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xfef08a,
      size: 0.72,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  scene.add(fireflies);

  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  fireflyReflections = new THREE.Points(
    rGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xfde047,
      size: 0.85,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  scene.add(fireflyReflections);

  const petalCount = 360;
  const pPos = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount * 3; i += 3) {
    pPos[i] = (Math.random() - 0.5) * 64;
    pPos[i + 1] = 1.4 + Math.random() * 30;
    pPos[i + 2] = (Math.random() - 0.5) * 64;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  fallingPetals = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xf0abfc, size: 0.34, transparent: true, opacity: 0.88 })
  );
  scene.add(fallingPetals);

  const moteCount = 220;
  const mPos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount * 3; i += 3) {
    mPos[i] = (Math.random() - 0.5) * 56;
    mPos[i + 1] = -2 - Math.random() * 44;
    mPos[i + 2] = (Math.random() - 0.5) * 56;
  }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  underwaterMotes = new THREE.Points(
    mGeo,
    new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.36, transparent: true, opacity: 0.58 })
  );
  scene.add(underwaterMotes);
}

export function update3DTree(tree) {
  if (!is3DInitialized) init3DScene();
  const isNight = fireflies ? fireflies.visible : false;
  buildWisteriaTree(treeGroup, tree, isNight);
  rebuildSatelliteForest(scene, isNight);
}

export function toggleDayNightPreview() {
  toggleEnvCycle(fireflies);
  const isNight = fireflies ? fireflies.visible : false;
  if (fireflyReflections) fireflyReflections.visible = isNight;
  setTreeDayNightLighting(isNight);
  rebuildSatelliteForest(scene, isNight);
}

function animate3D() {
  requestAnimationFrame(animate3D);
  const now = performance.now();
  const rawDt = Math.min(0.05, (now - lastFrameTime) * 0.001);
  lastFrameTime = now;

  const speedMult = getTimeScaleMultiplier();
  const dt = rawDt * speedMult;
  simClock += dt * 1.2;
  const time = simClock;

  const isNight = fireflies ? fireflies.visible : false;
  if (fireflyReflections) fireflyReflections.visible = isNight;
  setTreeDayNightLighting(isNight);

  if (treeCanopyLight && treeTrunkLight && waterReflectionLight) {
    if (isNight) {
      treeCanopyLight.intensity = 2.6 + Math.sin(time * 2.2) * 0.35;
      treeTrunkLight.intensity = 2.1 + Math.cos(time * 1.8) * 0.25;
      waterReflectionLight.intensity = 1.85 + Math.sin(time * 3.0) * 0.3;
      waterReflectionLight.color.setHex(0xc084fc);
    } else {
      treeCanopyLight.intensity = 0.65;
      treeTrunkLight.intensity = 0.55;
      waterReflectionLight.intensity = 0.85;
      waterReflectionLight.color.setHex(0x7dd3fc);
    }
  }

  if (cameraTransition && camera && controls) {
    cameraTransition.progress += rawDt / cameraTransition.duration;
    const t = Math.min(1, cameraTransition.progress);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(cameraTransition.startPos, cameraTransition.endPos, ease);
    controls.target.lerpVectors(cameraTransition.startTarget, cameraTransition.endTarget, ease);
    if (t >= 1) cameraTransition = null;
  }

  if (scene && camera) {
    if (camera.position.y < -0.2) {
      scene.fog.color.setHex(0x082f49);
      scene.fog.density = 0.0082;
    } else {
      scene.fog.color.setHex(isNight ? 0x090d16 : 0xbae6fd);
      scene.fog.density = 0.0020;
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
  animateSatelliteForest(time);

  flowerClusters.forEach(item => {
    const w = (item.swayWeight || 1.0) * windStrength;
    item.mesh.rotation.z = Math.sin(time * 1.15 + item.phase) * w;
    item.mesh.rotation.x = Math.cos(time * 0.85 + item.phase * 1.3) * (w * 0.65);
  });

  leafClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.8 + item.phase) * (windStrength * 1.1);
    item.mesh.rotation.y = Math.cos(time * 1.4 + item.phase) * (windStrength * 0.8);
  });

  if (fireflies && fireflies.visible && fireflyReflections) {
    fireflies.rotation.y = time * 0.045;
    fireflyReflections.rotation.y = fireflies.rotation.y;

    const fPos = fireflies.geometry.attributes.position.array;
    const rPos = fireflyReflections.geometry.attributes.position.array;
    for (let i = 0; i < fPos.length; i += 3) {
      fPos[i + 1] += Math.sin(time * 2.2 + i) * 0.012;
      const distSq = fPos[i] * fPos[i] + fPos[i + 2] * fPos[i + 2];
      if (distSq > 650 && fPos[i + 1] > 0.05 && fPos[i + 1] < 6.5) {
        rPos[i] = fPos[i];
        rPos[i + 1] = -fPos[i + 1] * 0.42;
        rPos[i + 2] = fPos[i + 2];
      } else {
        rPos[i + 1] = -9999;
      }
    }
    fireflies.geometry.attributes.position.needsUpdate = true;
    fireflyReflections.geometry.attributes.position.needsUpdate = true;
  }

  if (fallingPetals) {
    const pos = fallingPetals.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= 0.036 * speedMult;
      pos[i] += Math.sin(time * 0.9 + i) * (0.014 + breezeFactor * 0.022);
      if (pos[i + 1] < 1.15) pos[i + 1] = 24.0 + Math.random() * 10.0;
    }
    fallingPetals.geometry.attributes.position.needsUpdate = true;
  }

  if (underwaterMotes) {
    underwaterMotes.rotation.y = -time * 0.04;
  }

  if (controls) controls.update();
  if (renderer && scene && camera) renderer.render(scene, camera);
}
