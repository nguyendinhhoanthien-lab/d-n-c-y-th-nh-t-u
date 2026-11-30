// --- NHÁNH ĐỒ HỌA 3: ĐẠI THỤ TỬ ĐẰNG 34M (TÁN 68M), ĐỊNH DANH RAYCASTING & PHÁT SÁNG ĐÚNG MÀU ---

import { getBarkTextures } from './noise.js';
import { computeGrowthMetrics } from '../core/state.js';

const LIFE_GOAL_STORAGE_KEY = 'wisteria_life_goal_v1';

export const flowerClusters = [];
export const leafClusters = [];
export const interactiveNodes = []; // Danh sách Rễ / Tầng / Cành Lớn / Nhánh Vừa có thể click trực tiếp trên 3D

let sharedMaterials = null;
let currentIsNight = false;

export function getLifeGoalText() {
  return localStorage.getItem(LIFE_GOAL_STORAGE_KEY) || 'Mục tiêu tối thượng cả cuộc đời';
}

export function setLifeGoalText(newText) {
  const clean = (newText || '').trim();
  if (clean) localStorage.setItem(LIFE_GOAL_STORAGE_KEY, clean);
  return getLifeGoalText();
}

function getSharedMaterials() {
  if (sharedMaterials) return sharedMaterials;
  const barkTex = getBarkTextures();

  sharedMaterials = {
    bark: new THREE.MeshStandardMaterial({
      color: 0x8c5a3c,
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.16,
      emissive: 0x92400e,
      emissiveIntensity: 0.08,
      roughness: 0.85,
      metalness: 0.05
    }),
    vineBark: new THREE.MeshStandardMaterial({
      color: 0x9c6644,
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.12,
      emissive: 0xb45309,
      emissiveIntensity: 0.1,
      roughness: 0.82
    }),
    rootMain: new THREE.MeshStandardMaterial({
      color: 0x7c4d2b,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      roughness: 0.82
    }),
    rootHair: new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.65
    }),
    leaf: new THREE.MeshStandardMaterial({
      color: 0x65a30d,
      emissive: 0x16a34a,
      emissiveIntensity: 0.14,
      roughness: 0.52,
      side: THREE.DoubleSide
    }),
    flowerDeep: new THREE.MeshStandardMaterial({
      color: 0x7e22ce,
      emissive: 0x9333ea,
      emissiveIntensity: 0.28,
      roughness: 0.42
    }),
    flowerMid: new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xc084fc,
      emissiveIntensity: 0.34,
      roughness: 0.4
    }),
    flowerTip: new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xf0abfc,
      emissiveIntensity: 0.45,
      roughness: 0.35
    }),
    stem: new THREE.MeshBasicMaterial({ color: 0x84cc16 })
  };

  return sharedMaterials;
}

export function setTreeDayNightLighting(isNight) {
  currentIsNight = !!isNight;
  const mats = getSharedMaterials();

  if (currentIsNight) {
    mats.bark.emissive.setHex(0xb45309);
    mats.bark.emissiveIntensity = 0.48;

    mats.vineBark.emissive.setHex(0xd97706);
    mats.vineBark.emissiveIntensity = 0.55;

    mats.rootMain.emissive.setHex(0xf59e0b);
    mats.rootMain.emissiveIntensity = 0.62;

    mats.leaf.emissive.setHex(0x22c55e);
    mats.leaf.emissiveIntensity = 0.46;

    mats.flowerDeep.emissive.setHex(0x9333ea);
    mats.flowerDeep.emissiveIntensity = 0.85;

    mats.flowerMid.emissive.setHex(0xc084fc);
    mats.flowerMid.emissiveIntensity = 0.98;

    mats.flowerTip.emissive.setHex(0xf5d0fe);
    mats.flowerTip.emissiveIntensity = 1.15;
  } else {
    mats.bark.color.setHex(0x8c5a3c);
    mats.bark.emissive.setHex(0x78350f);
    mats.bark.emissiveIntensity = 0.12;

    mats.vineBark.color.setHex(0x9c6644);
    mats.vineBark.emissive.setHex(0x92400e);
    mats.vineBark.emissiveIntensity = 0.14;

    mats.rootMain.emissive.setHex(0xb45309);
    mats.rootMain.emissiveIntensity = 0.22;

    mats.leaf.emissive.setHex(0x365314);
    mats.leaf.emissiveIntensity = 0.16;

    mats.flowerDeep.emissive.setHex(0x6b21a8);
    mats.flowerDeep.emissiveIntensity = 0.22;

    mats.flowerMid.emissive.setHex(0x9333ea);
    mats.flowerMid.emissiveIntensity = 0.28;

    mats.flowerTip.emissive.setHex(0xd946ef);
    mats.flowerTip.emissiveIntensity = 0.35;
  }
}

function disposeTreeGeometries(root) {
  root.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.isSprite && obj.material) {
      if (obj.material.map) obj.material.map.dispose();
      obj.material.dispose();
    }
  });
}

function registerInteractive(mesh, meta, focusPoint) {
  mesh.userData.nodeMeta = {
    ...meta,
    focusPoint: focusPoint.clone()
  };
  interactiveNodes.push(mesh);
}

function createTaperedTubeMesh(curve, radiusStart, radiusEnd, tubularSegments, radialSegments, material, power = 0.72) {
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();

  const ringCount = tubularSegments + 1;
  const vertsPerRing = radialSegments + 1;

  for (let i = 0; i < ringCount; i++) {
    const t = i / tubularSegments;
    const radiusAtT = radiusStart * Math.pow(1 - t, power) + radiusEnd * t;
    curve.getPointAt(t, center);

    for (let j = 0; j < vertsPerRing; j++) {
      const idx = i * vertsPerRing + j;
      v.fromBufferAttribute(pos, idx);
      v.sub(center).multiplyScalar(radiusAtT).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }

  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function createLifeGoalPlaque(text) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 640;
  canvas.height = 132;

  const x = 16, y = 14, w = 608, h = 104, r = 22;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = 'bold 21px Segoe UI, sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = 'center';
  ctx.fillText('💎 RỄ CỌC — MỤC TIÊU LỚN NHẤT CUỘC ĐỜI', 320, 48);

  ctx.font = 'bold 28px Segoe UI, sans-serif';
  ctx.fillStyle = '#fefce8';
  const display = text.length > 34 ? text.slice(0, 34) + '...' : text;
  ctx.fillText(display, 320, 88);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true })
  );
  sprite.scale.set(16.0, 3.3, 1);
  return sprite;
}

// =========================================================================
// 1. HỆ RỄ THÀNH TỰU 3 CẤP SÂU 48M DƯỚI ĐÁY HỒ
// =========================================================================
function buildAchievementRootSystem(treeGroup, roots, mats) {
  const rootGroup = new THREE.Group();
  const rootCount = roots.length;

  const tapDepth = Math.min(48.0, 24.0 + Math.min(20, rootCount) * 1.2);
  const tapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(-0.9, -tapDepth * 0.28, 0.7),
    new THREE.Vector3(0.8, -tapDepth * 0.65, -0.5),
    new THREE.Vector3(0, -tapDepth, 0)
  ]);

  const tapMesh = createTaperedTubeMesh(tapCurve, 3.1, 0.15, 32, 14, mats.rootMain, 0.72);
  registerInteractive(tapMesh, { type: 'taproot', title: getLifeGoalText() }, new THREE.Vector3(0, -tapDepth * 0.4, 0));
  rootGroup.add(tapMesh);

  const coreGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.04, tapDepth * 0.88, 10),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.34 })
  );
  coreGlow.position.set(0, -tapDepth * 0.45, 0);
  rootGroup.add(coreGlow);

  const lifePlaque = createLifeGoalPlaque(getLifeGoalText());
  lifePlaque.position.set(0, -tapDepth * 0.42, 5.5);
  registerInteractive(lifePlaque, { type: 'taproot', title: getLifeGoalText() }, lifePlaque.position);
  rootGroup.add(lifePlaque);

  const lateralCount = Math.min(24, Math.max(8, 6 + Math.floor(Math.sqrt(rootCount) * 2)));

  for (let i = 0; i < lateralCount; i++) {
    const startT = 0.06 + (i / lateralCount) * 0.65;
    const origin = tapCurve.getPointAt(startT);

    const angle = i * 2.39996;
    const reach = (11.5 + (1 - startT) * 17.0) * (0.85 + (i % 3) * 0.16);
    const drop = 7.5 + (i % 4) * 4.0 + Math.min(8, rootCount * 0.15);

    const latCurve = new THREE.CatmullRomCurve3([
      origin.clone(),
      new THREE.Vector3(
        origin.x + Math.cos(angle) * (reach * 0.55),
        origin.y - drop * 0.38,
        origin.z + Math.sin(angle) * (reach * 0.55)
      ),
      new THREE.Vector3(
        origin.x + Math.cos(angle + 0.24) * reach,
        origin.y - drop,
        origin.z + Math.sin(angle + 0.24) * reach
      )
    ]);

    const startRad = 1.05 * (1 - startT * 0.45);
    const latMesh = createTaperedTubeMesh(latCurve, startRad, 0.08, 18, 8, mats.rootMain);
    const midFocus = latCurve.getPointAt(0.65);

    if (i < roots.length) {
      registerInteractive(latMesh, {
        type: 'root',
        rootId: roots[i].id,
        title: roots[i].text,
        date: roots[i].date
      }, midFocus);
    }
    rootGroup.add(latMesh);

    if (i < Math.min(12, roots.length)) {
      const tag = createFloatingLabel(`🏆 ${roots[i].text}`, 'root');
      const tagPos = latCurve.getPointAt(0.75);
      tag.position.set(tagPos.x, tagPos.y + 1.0, tagPos.z);
      registerInteractive(tag, {
        type: 'root',
        rootId: roots[i].id,
        title: roots[i].text,
        date: roots[i].date
      }, tagPos);
      rootGroup.add(tag);
    }

    const subCount = rootCount >= 4 ? 3 : 2;
    for (let s = 0; s < subCount; s++) {
      const subT = 0.32 + s * 0.25;
      const subOrigin = latCurve.getPointAt(subT);
      const subAngle = angle + (s % 2 === 0 ? 0.65 : -0.65);
      const subReach = reach * 0.52;
      const subDrop = drop * 0.48;

      const subCurve = new THREE.CatmullRomCurve3([
        subOrigin.clone(),
        new THREE.Vector3(
          subOrigin.x + Math.cos(subAngle) * (subReach * 0.55),
          subOrigin.y - subDrop * 0.45,
          subOrigin.z + Math.sin(subAngle) * (subReach * 0.55)
        ),
        new THREE.Vector3(
          subOrigin.x + Math.cos(subAngle) * subReach,
          subOrigin.y - subDrop,
          subOrigin.z + Math.sin(subAngle) * subReach
        )
      ]);

      rootGroup.add(createTaperedTubeMesh(subCurve, startRad * 0.46, 0.03, 12, 6, mats.vineBark));

      if (rootCount >= 2) {
        const hairOrigin = subCurve.getPointAt(0.6);
        const hairEnd = new THREE.Vector3(
          hairOrigin.x + Math.cos(subAngle - 0.5) * (subReach * 0.45),
          hairOrigin.y - subDrop * 0.4,
          hairOrigin.z + Math.sin(subAngle - 0.5) * (subReach * 0.45)
        );
        const hairCurve = new THREE.LineCurve3(hairOrigin, hairEnd);
        rootGroup.add(createTaperedTubeMesh(hairCurve, 0.038, 0.01, 4, 4, mats.rootHair));
      }
    }
  }

  treeGroup.add(rootGroup);
}

// =========================================================================
// 2. THÂN ĐẠI THỤ TỬ ĐẰNG XOẮN BỆN CAO 34M — GIỮ TRỌN CÁC TẦNG DƯỚI KHI LÊN NGỌN
// =========================================================================
function buildTieredAncientTrunk(treeGroup, tree, metrics, mats) {
  const MAX_CROWN_HEIGHT = 34.0;
  const MIN_SPROUT_HEIGHT = 15.0;
  const growthRatio = Math.min(1, Math.max(0, metrics.totalProgress / 100));
  const trunkH = MIN_SPROUT_HEIGHT + growthRatio * (MAX_CROWN_HEIGHT - MIN_SPROUT_HEIGHT);

  const mainTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.9, -0.3, 0.6),
    new THREE.Vector3(-2.3, trunkH * 0.30, 1.2),
    new THREE.Vector3(-0.7, trunkH * 0.66, -0.4),
    new THREE.Vector3(0.6, trunkH, -0.3)
  ]);

  const mainTrunk = createTaperedTubeMesh(mainTrunkCurve, 3.1, 0.95, 42, 20, mats.bark, 0.64);
  mainTrunk.castShadow = true;
  mainTrunk.receiveShadow = true;
  treeGroup.add(mainTrunk);

  const buttressCount = 9;
  for (let b = 0; b < buttressCount; b++) {
    const angle = (b / buttressCount) * Math.PI * 2 + 0.3;
    const spread = 6.8 + (b % 3) * 1.1;
    const startH = 5.2 + (b % 3) * 1.2;

    const buttressCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 1.8, startH, Math.sin(angle) * 1.8),
      new THREE.Vector3(Math.cos(angle + 0.14) * (spread * 0.68), startH * 0.3, Math.sin(angle + 0.14) * (spread * 0.68)),
      new THREE.Vector3(Math.cos(angle + 0.22) * spread, -0.4, Math.sin(angle + 0.22) * spread)
    ]);

    const buttressMesh = createTaperedTubeMesh(buttressCurve, 1.25, 0.24, 18, 10, mats.bark, 0.75);
    buttressMesh.castShadow = true;
    buttressMesh.receiveShadow = true;
    treeGroup.add(buttressMesh);
  }

  const vineCount = 8;
  for (let v = 0; v < vineCount; v++) {
    const vinePts = [];
    const baseOffset = (v / vineCount) * Math.PI * 2;
    const radiusFoot = 3.25 + (v % 2) * 0.55;

    for (let s = 0; s <= 34; s++) {
      const t = s / 34;
      const corePt = mainTrunkCurve.getPointAt(t);
      const twistAngle = baseOffset + t * Math.PI * 3.2;
      const r = radiusFoot * Math.pow(1 - t, 0.66);
      vinePts.push(new THREE.Vector3(
        corePt.x + Math.cos(twistAngle) * r,
        corePt.y,
        corePt.z + Math.sin(twistAngle) * r
      ));
    }

    const vineCurve = new THREE.CatmullRomCurve3(vinePts);
    const vineMesh = createTaperedTubeMesh(
      vineCurve,
      0.78 - (v % 3) * 0.08,
      0.22,
      34,
      10,
      v % 2 === 0 ? mats.bark : mats.vineBark,
      0.7
    );
    vineMesh.castShadow = true;
    treeGroup.add(vineMesh);
  }

  const tiers = tree.tiers || [];
  tiers.forEach((tier, tIdx) => {
    const tPosRatio = 0.28 + (tIdx / Math.max(1, tiers.length - 1)) * 0.68;
    const isUnlocked = tIdx <= metrics.currentTierIndex || metrics.isCrownReached;

    if (isUnlocked || tPosRatio <= growthRatio + 0.15) {
      const pt = mainTrunkCurve.getPointAt(Math.min(0.98, tPosRatio));

      const ringGeo = new THREE.TorusGeometry(2.85 * (1 - tPosRatio * 0.52), 0.11, 8, 36);
      ringGeo.rotateX(Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isUnlocked ? 0xfbbf24 : 0x94a3b8,
        transparent: true,
        opacity: isUnlocked ? 0.85 : 0.4
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pt);
      registerInteractive(ring, {
        type: 'tier',
        tierIndex: tIdx,
        title: tier.name,
        threshold: tier.threshold,
        isUnlocked
      }, pt);
      treeGroup.add(ring);

      const badgeAngle = tIdx * 1.45;
      const tierBadge = createFloatingLabel(
        `${isUnlocked ? '🏛️' : '🔒'} ${tier.name}`,
        isUnlocked ? 'tier_active' : 'tier_locked'
      );
      tierBadge.position.set(
        pt.x + Math.cos(badgeAngle) * 5.2,
        pt.y + 0.5,
        pt.z + Math.sin(badgeAngle) * 5.2
      );
      registerInteractive(tierBadge, {
        type: 'tier',
        tierIndex: tIdx,
        title: tier.name,
        threshold: tier.threshold,
        isUnlocked
      }, pt);
      treeGroup.add(tierBadge);
    }
  });

  if (metrics.isCrownReached) {
    const topPt = mainTrunkCurve.getPointAt(1);
    const crownHalo = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 0.2, 12, 56),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 })
    );
    crownHalo.rotation.x = Math.PI / 2;
    crownHalo.position.set(topPt.x, topPt.y + 4.2, topPt.z);
    treeGroup.add(crownHalo);
  }

  return { trunkH, mainTrunkCurve, growthRatio };
}

// =========================================================================
// 3. HỆ TÁN Ô TỬ ĐẰNG KHỔNG LỒ RỘNG 68M — ĐA TẦNG RỦ HOA SUỐI ÁNH SÁNG
// =========================================================================
function createHabitTwigHead(habit, isStageDone, mats) {
  const twigHead = new THREE.Group();
  const ratio = Math.min(1.5, habit.freqCount / Math.max(1, habit.targetFreq));

  const leafPairs = Math.max(3, Math.min(7, 3 + Math.floor(habit.freqCount * 0.7)));
  const bladeGeo = new THREE.SphereGeometry(0.38, 6, 4);
  bladeGeo.scale(2.1, 0.14, 0.68);

  for (let p = 0; p < leafPairs; p++) {
    const zOff = (p - (leafPairs - 1) / 2) * 0.38;
    [-1, 1].forEach(side => {
      const leaf = new THREE.Mesh(bladeGeo, mats.leaf);
      leaf.position.set(side * 0.48, 0.08, zOff);
      leaf.rotation.y = side * 0.42;
      leaf.rotation.z = side * 0.15;
      twigHead.add(leaf);
    });
  }

  const racemeLen = isStageDone ? 3.8 : (1.5 + Math.min(2.2, ratio * 1.5));
  const budGeo = new THREE.ConeGeometry(isStageDone ? 0.35 : 0.24, racemeLen, 8);
  budGeo.rotateX(Math.PI);
  const budMesh = new THREE.Mesh(budGeo, isStageDone ? mats.flowerTip : mats.flowerMid);
  budMesh.position.y = -racemeLen / 2;
  twigHead.add(budMesh);

  flowerClusters.push({
    mesh: twigHead,
    phase: Math.random() * Math.PI * 2,
    swayWeight: 0.95
  });

  return twigHead;
}

function buildHierarchicalCanopy(treeGroup, tree, metrics, trunkH, mainTrunkCurve, mats) {
  const paths = tree.paths || [];
  const totalLimbs = Math.max(12, paths.length + 6);
  const canopyRadius = 22.0 + (metrics.totalProgress / 100) * 12.0;

  const limbAnchors = [];

  for (let i = 0; i < totalLimbs; i++) {
    const pathObj = paths[i];
    const tierIdx = pathObj ? pathObj.tierIndex : (i % 4);
    const tierRatio = Math.min(1, tierIdx / 3);

    const attachT = Math.min(0.97, 0.34 + tierRatio * 0.61);
    const origin = mainTrunkCurve.getPointAt(attachT);

    const angle = (i / totalLimbs) * Math.PI * 2 + tierIdx * 0.55;
    const reach = canopyRadius * (0.78 + (1 - tierRatio) * 0.26);
    const archRise = 2.6 + tierRatio * 3.8;

    const midPt = new THREE.Vector3(
      origin.x + Math.cos(angle - 0.08) * (reach * 0.52),
      origin.y + archRise,
      origin.z + Math.sin(angle - 0.08) * (reach * 0.52)
    );
    const tipPt = new THREE.Vector3(
      origin.x + Math.cos(angle + 0.12) * reach,
      origin.y + archRise * 0.55,
      origin.z + Math.sin(angle + 0.12) * reach
    );

    const limbCurve = new THREE.CatmullRomCurve3([origin.clone(), midPt, tipPt]);
    const isRealPath = i < paths.length;
    const limbMesh = createTaperedTubeMesh(
      limbCurve,
      isRealPath ? 0.92 : 0.72,
      0.16,
      26,
      10,
      mats.bark,
      0.7
    );
    limbMesh.castShadow = true;
    if (isRealPath) {
      registerInteractive(limbMesh, {
        type: 'path',
        pathId: pathObj.id,
        title: pathObj.name
      }, midPt);
    }
    treeGroup.add(limbMesh);

    const baseRacemes = 4;
    for (let br = 1; br <= baseRacemes; br++) {
      const bt = 0.38 + (br / baseRacemes) * 0.58;
      const bPt = limbCurve.getPointAt(bt);
      const rLen = 4.2 + (1 - tierRatio) * 2.5 + Math.random() * 2.0;
      const rMesh = createLushWisteriaRaceme(rLen, metrics.isCrownReached, mats);
      rMesh.position.copy(bPt);
      treeGroup.add(rMesh);

      const leafSprig = createWisteriaLeafSprig(2.2, mats);
      leafSprig.position.set(bPt.x, bPt.y + 0.5, bPt.z);
      leafSprig.rotation.y = angle + br;
      treeGroup.add(leafSprig);
    }

    limbAnchors.push({ limbCurve, angle, reach, tipPt });
  }

  paths.forEach((path, pIdx) => {
    const anchor = limbAnchors[pIdx];
    if (!anchor) return;
    const { limbCurve, angle, reach, tipPt } = anchor;

    const pathTag = createFloatingLabel(`🌳 ${path.name}`, 'path');
    pathTag.position.set(tipPt.x * 1.05, tipPt.y + 1.8, tipPt.z * 1.05);
    registerInteractive(pathTag, {
      type: 'path',
      pathId: path.id,
      title: path.name
    }, tipPt);
    treeGroup.add(pathTag);

    const stages = path.stages || [];
    stages.forEach((stage, sIdx) => {
      const attachT = Math.min(0.88, 0.28 + (sIdx / Math.max(1, stages.length)) * 0.58);
      const stageOrigin = limbCurve.getPointAt(attachT);

      const sideSign = sIdx % 2 === 0 ? 1 : -1;
      const stageAngle = angle + sideSign * (0.55 + (sIdx % 3) * 0.14);
      const stageLen = 6.2 + Math.min(3.5, reach * 0.18);

      const stageMid = new THREE.Vector3(
        stageOrigin.x + Math.cos(stageAngle) * (stageLen * 0.55),
        stageOrigin.y + 1.4,
        stageOrigin.z + Math.sin(stageAngle) * (stageLen * 0.55)
      );
      const stageTip = new THREE.Vector3(
        stageOrigin.x + Math.cos(stageAngle + sideSign * 0.14) * stageLen,
        stageOrigin.y + 1.2,
        stageOrigin.z + Math.sin(stageAngle + sideSign * 0.14) * stageLen
      );

      const stageCurve = new THREE.CatmullRomCurve3([stageOrigin.clone(), stageMid, stageTip]);
      const stageMesh = createTaperedTubeMesh(stageCurve, 0.34, 0.07, 14, 8, mats.vineBark, 0.72);
      stageMesh.castShadow = true;
      registerInteractive(stageMesh, {
        type: 'stage',
        pathId: path.id,
        stageId: stage.id,
        title: stage.name
      }, stageTip);
      treeGroup.add(stageMesh);

      const stageFlower = createLushWisteriaRaceme(stage.done ? 6.8 : 4.0, stage.done, mats);
      stageFlower.position.copy(stageTip);
      treeGroup.add(stageFlower);

      const stageTag = createFloatingLabel(
        `${stage.done ? '🪻' : '🌿'} ${stage.name}`,
        stage.done ? 'stage_done' : 'stage_active'
      );
      stageTag.position.set(stageTip.x, stageTip.y + 1.35, stageTip.z);
      registerInteractive(stageTag, {
        type: 'stage',
        pathId: path.id,
        stageId: stage.id,
        title: stage.name
      }, stageTip);
      treeGroup.add(stageTag);

      const habits = stage.habits || [];
      habits.forEach((habit, hIdx) => {
        const hT = Math.min(0.9, 0.28 + (hIdx / Math.max(1, habits.length)) * 0.6);
        const habitOrigin = stageCurve.getPointAt(hT);

        const hSide = hIdx % 2 === 0 ? 1 : -1;
        const hAngle = stageAngle + hSide * 0.68;
        const freqBoost = Math.min(1.8, 0.85 + habit.freqCount * 0.15);
        const twigLen = 2.4 * freqBoost;

        const twigTip = new THREE.Vector3(
          habitOrigin.x + Math.cos(hAngle) * twigLen,
          habitOrigin.y + 0.65 * freqBoost,
          habitOrigin.z + Math.sin(hAngle) * twigLen
        );

        const twigCurve = new THREE.LineCurve3(habitOrigin, twigTip);
        const twigRadius = Math.min(0.14, 0.055 + habit.freqCount * 0.01);
        const twigMesh = createTaperedTubeMesh(twigCurve, twigRadius, 0.018, 6, 5, mats.vineBark);
        treeGroup.add(twigMesh);

        const twigHead = createHabitTwigHead(habit, stage.done, mats);
        twigHead.position.copy(twigTip);
        twigHead.rotation.y = hAngle;
        treeGroup.add(twigHead);
      });
    });
  });

  const curtainCount = Math.floor(160 + (metrics.totalProgress / 100) * 180);
  for (let c = 0; c < curtainCount; c++) {
    const rNorm = 0.18 + Math.sqrt(Math.random()) * 0.82;
    const radius = rNorm * canopyRadius;
    const theta = Math.random() * Math.PI * 2;

    const cx = Math.cos(theta) * radius;
    const cz = Math.sin(theta) * radius;
    const tierLayerOffset = (c % 3) * 3.8;
    const cy = trunkH + 3.8 - rNorm * 4.2 - tierLayerOffset + (Math.random() - 0.5) * 1.8;

    const chainLen = 4.6 + Math.random() * 4.2 * (0.55 + (metrics.totalProgress / 100) * 0.6);
    const cluster = createLushWisteriaRaceme(chainLen, metrics.isCrownReached || c % 4 === 0, mats);
    cluster.position.set(cx, cy, cz);
    treeGroup.add(cluster);

    if (c % 2 === 0) {
      const leafGroup = createWisteriaLeafSprig(2.25, mats);
      leafGroup.position.set(cx, cy + 0.6, cz);
      leafGroup.rotation.y = Math.random() * Math.PI * 2;
      treeGroup.add(leafGroup);
    }
  }
}

export function buildWisteriaTree(treeGroup, tree, isNight = currentIsNight) {
  disposeTreeGeometries(treeGroup);
  while (treeGroup.children.length > 0) treeGroup.remove(treeGroup.children[0]);
  flowerClusters.length = 0;
  leafClusters.length = 0;
  interactiveNodes.length = 0;
  if (!tree) return;

  const mats = getSharedMaterials();
  setTreeDayNightLighting(isNight);
  const metrics = computeGrowthMetrics(tree);

  buildAchievementRootSystem(treeGroup, tree.roots || [], mats);
  const { trunkH, mainTrunkCurve } = buildTieredAncientTrunk(treeGroup, tree, metrics, mats);
  buildHierarchicalCanopy(treeGroup, tree, metrics, trunkH, mainTrunkCurve, mats);
}

function createLushWisteriaRaceme(length, isHighlight = false, mats = getSharedMaterials()) {
  const cluster = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.01, length, 4), mats.stem);
  stem.position.y = -length / 2;
  cluster.add(stem);

  const floretGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const steps = Math.floor(length * 5.2);

  for (let s = 0; s < steps; s++) {
    const progress = s / steps;
    const py = -progress * length;
    const maxRadius = (1 - progress * 0.72) * 0.56;

    const mat = progress > 0.65
      ? mats.flowerTip
      : (isHighlight || progress > 0.3 ? mats.flowerMid : mats.flowerDeep);

    const floret = new THREE.Mesh(floretGeo, mat);
    const spiralAngle = s * 2.35;
    floret.position.set(Math.cos(spiralAngle) * maxRadius, py, Math.sin(spiralAngle) * maxRadius);
    floret.scale.setScalar(1 - progress * 0.42);
    cluster.add(floret);
  }

  flowerClusters.push({
    mesh: cluster,
    phase: Math.random() * Math.PI * 2,
    swayWeight: 0.75 + Math.random() * 0.5
  });
  return cluster;
}

function createWisteriaLeafSprig(scale = 2.2, mats = getSharedMaterials()) {
  const leafGroup = new THREE.Group();
  const bladeGeo = new THREE.SphereGeometry(0.16, 5, 4);
  bladeGeo.scale(1.85, 0.12, 0.65);

  for (let p = 0; p < 5; p++) {
    const pairZ = (p - 2) * 0.18;
    [-1, 1].forEach(side => {
      const leaflet = new THREE.Mesh(bladeGeo, mats.leaf);
      leaflet.position.set(side * 0.2, 0, pairZ);
      leaflet.rotation.y = side * 0.35;
      leafGroup.add(leaflet);
    });
  }

  leafGroup.scale.setScalar(scale);
  leafClusters.push({ mesh: leafGroup, phase: Math.random() * Math.PI * 2 });
  return leafGroup;
}

function createFloatingLabel(text, variant = 'path') {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 460;
  canvas.height = 76;

  const styles = {
    path: { bg: 'rgba(88, 28, 135, 0.85)', border: 'rgba(232, 121, 249, 0.9)', fg: '#fdf4ff', scale: [8.6, 1.42] },
    stage_done: { bg: 'rgba(6, 78, 59, 0.85)', border: 'rgba(52, 211, 153, 0.9)', fg: '#ecfdf5', scale: [7.2, 1.2] },
    stage_active: { bg: 'rgba(15, 23, 42, 0.78)', border: 'rgba(56, 189, 248, 0.8)', fg: '#e0f2fe', scale: [7.2, 1.2] },
    tier_active: { bg: 'rgba(120, 53, 15, 0.88)', border: 'rgba(251, 191, 36, 0.95)', fg: '#fef3c7', scale: [8.4, 1.4] },
    tier_locked: { bg: 'rgba(30, 41, 59, 0.65)', border: 'rgba(148, 163, 184, 0.5)', fg: '#94a3b8', scale: [7.5, 1.25] },
    root: { bg: 'rgba(12, 74, 110, 0.82)', border: 'rgba(251, 191, 36, 0.75)', fg: '#fef9c3', scale: [6.8, 1.15] }
  };

  const st = styles[variant] || styles.path;

  const x = 14, y = 12, w = 432, h = 52, r = 16;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = st.bg;
  ctx.fill();
  ctx.strokeStyle = st.border;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = 'bold 21px Segoe UI, sans-serif';
  ctx.fillStyle = st.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = text.length > 28 ? text.slice(0, 28) + '...' : text;
  ctx.fillText(label, 230, 38);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true })
  );
  sprite.scale.set(st.scale[0], st.scale[1], 1);
  return sprite;
}
