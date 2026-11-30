// --- NHÁNH ĐỒ HỌA 3: ĐẠI THỤ PHÂN TẦNG 24M (1 CÂY = 500 NGƯỜI) & TỐI ƯU BỘ NHỚ GPU ---

import { getBarkTextures } from './noise.js';
import { computeGrowthMetrics } from '../core/state.js';

const LIFE_GOAL_STORAGE_KEY = 'wisteria_life_goal_v1';

export const flowerClusters = [];
export const leafClusters = [];

export function getLifeGoalText() {
  return localStorage.getItem(LIFE_GOAL_STORAGE_KEY) || 'Mục tiêu tối thượng cả cuộc đời';
}

export function setLifeGoalText(newText) {
  const clean = (newText || '').trim();
  if (clean) localStorage.setItem(LIFE_GOAL_STORAGE_KEY, clean);
  return getLifeGoalText();
}

// Giải phóng triệt để RAM/VRAM của mô hình cũ trước khi cập nhật cây
function disposeObject3D(root) {
  root.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => {
        if (m.map) m.map.dispose();
        if (m.bumpMap) m.bumpMap.dispose();
        m.dispose();
      });
    }
  });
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
  sprite.scale.set(14.5, 3.0, 1);
  return sprite;
}

// =========================================================================
// 1. HỆ RỄ THÀNH TỰU 3 CẤP SÂU 45M DƯỚI ĐÁY HỒ (CÀNG RỘNG & CHI CHÍT CÀNG NHANH LÊN TẦNG)
// =========================================================================
function buildAchievementRootSystem(treeGroup, roots) {
  const rootGroup = new THREE.Group();
  const rootCount = roots.length;

  const taprootMat = new THREE.MeshStandardMaterial({
    color: 0x452715,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    roughness: 0.85
  });
  const primaryRootMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
  const secondaryRootMat = new THREE.MeshStandardMaterial({
    color: 0x784b2a,
    emissive: 0xd97706,
    emissiveIntensity: 0.16,
    roughness: 0.82
  });
  const hairRootMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.55
  });

  // Rễ Cọc trung tâm cắm sâu từ 22m đến tối đa 46m dưới lòng hồ
  const tapDepth = Math.min(46.0, 22.0 + rootCount * 1.4);
  const tapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(-0.7, -tapDepth * 0.28, 0.5),
    new THREE.Vector3(0.6, -tapDepth * 0.65, -0.4),
    new THREE.Vector3(0, -tapDepth, 0)
  ]);

  rootGroup.add(createTaperedTubeMesh(tapCurve, 2.35, 0.12, 32, 14, taprootMat, 0.72));

  // Lõi năng lượng vàng dọc theo Rễ Cọc
  const coreGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.03, tapDepth * 0.88, 10),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.28 })
  );
  coreGlow.position.set(0, -tapDepth * 0.45, 0);
  rootGroup.add(coreGlow);

  // Biển khắc Mục tiêu lớn nhất cuộc đời treo cạnh Rễ Cọc
  const lifePlaque = createLifeGoalPlaque(getLifeGoalText());
  lifePlaque.position.set(0, -tapDepth * 0.42, 4.8);
  rootGroup.add(lifePlaque);

  // Mỗi Thành Tựu (root) tạo ra 1 nhánh Rễ Cái vươn rộng + hệ Rễ Nhánh & Rễ Tơ chi chít
  const lateralCount = Math.min(22, Math.max(6, 5 + rootCount * 2));

  for (let i = 0; i < lateralCount; i++) {
    const startT = 0.06 + (i / lateralCount) * 0.65;
    const origin = tapCurve.getPointAt(startT);

    const angle = i * 2.39996;
    const reach = (8.5 + (1 - startT) * 14.0) * (0.85 + (i % 3) * 0.16);
    const drop = 6.5 + (i % 4) * 3.8 + rootCount * 0.35;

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

    const startRad = 0.82 * (1 - startT * 0.45);
    rootGroup.add(createTaperedTubeMesh(latCurve, startRad, 0.06, 18, 8, primaryRootMat));

    // Gắn nhãn tên Thành tựu lên các nhánh Rễ Cái tương ứng
    if (i < roots.length) {
      const tag = createFloatingLabel(`🏆 ${roots[i].text}`, 'root');
      const tagPos = latCurve.getPointAt(0.75);
      tag.position.set(tagPos.x, tagPos.y + 0.9, tagPos.z);
      rootGroup.add(tag);
    }

    // Rễ Nhánh (Cấp 2) & Rễ Tơ phát sáng (Cấp 3) — càng nhiều thành tựu càng chi chít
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

      rootGroup.add(createTaperedTubeMesh(subCurve, startRad * 0.46, 0.025, 12, 6, secondaryRootMat));

      // Rễ tơ linh khí li ti đan chéo
      if (rootCount >= 2) {
        const hairOrigin = subCurve.getPointAt(0.6);
        const hairEnd = new THREE.Vector3(
          hairOrigin.x + Math.cos(subAngle - 0.5) * (subReach * 0.45),
          hairOrigin.y - subDrop * 0.4,
          hairOrigin.z + Math.sin(subAngle - 0.5) * (subReach * 0.45)
        );
        const hairCurve = new THREE.LineCurve3(hairOrigin, hairEnd);
        rootGroup.add(createTaperedTubeMesh(hairCurve, 0.03, 0.008, 4, 4, hairRootMat));
      }
    }
  }

  treeGroup.add(rootGroup);
}

// =========================================================================
// 2. THÂN ĐẠI THỤ PHÂN 4 TẦNG CAO TỚI 22M (CHẠM NGỌN SẼ DỪNG CAO THÊM)
// =========================================================================
function buildTieredAncientTrunk(treeGroup, tree, metrics, barkMat, vineBarkMat) {
  // Chiều cao tối đa chạm ngọn = 22.5m (tỉ lệ 1 cây = 500 người). Khi đạt 100% sẽ dừng ở 22.5m!
  const MAX_CROWN_HEIGHT = 22.5;
  const MIN_SPROUT_HEIGHT = 9.5;
  const growthRatio = Math.min(1, Math.max(0, metrics.totalProgress / 100));
  const trunkH = MIN_SPROUT_HEIGHT + growthRatio * (MAX_CROWN_HEIGHT - MIN_SPROUT_HEIGHT);

  const mainTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.6, -0.2, 0.4),
    new THREE.Vector3(-1.45, trunkH * 0.32, 0.8),
    new THREE.Vector3(-0.45, trunkH * 0.68, 0.15),
    new THREE.Vector3(0.35, trunkH, -0.2)
  ]);

  // Thân chính khổng lồ: gốc bán kính 2.2m thuôn lên đỉnh 0.68m
  const mainTrunk = createTaperedTubeMesh(mainTrunkCurve, 2.2, 0.68, 36, 18, barkMat, 0.65);
  mainTrunk.castShadow = true;
  mainTrunk.receiveShadow = true;
  treeGroup.add(mainTrunk);

  // 7 Rễ Bạnh cổ thụ bám chắc vào đảo 25.5m
  const buttressCount = 7;
  for (let b = 0; b < buttressCount; b++) {
    const angle = (b / buttressCount) * Math.PI * 2 + 0.3;
    const spread = 5.4 + (b % 2) * 1.3;
    const startH = 3.8 + (b % 3) * 0.9;

    const buttressCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 1.25, startH, Math.sin(angle) * 1.25),
      new THREE.Vector3(Math.cos(angle + 0.12) * (spread * 0.68), startH * 0.3, Math.sin(angle + 0.12) * (spread * 0.68)),
      new THREE.Vector3(Math.cos(angle + 0.2) * spread, -0.35, Math.sin(angle + 0.2) * spread)
    ]);

    const buttressMesh = createTaperedTubeMesh(buttressCurve, 0.95, 0.18, 18, 10, barkMat, 0.75);
    buttressMesh.castShadow = true;
    buttressMesh.receiveShadow = true;
    treeGroup.add(buttressMesh);
  }

  // 6 Dây leo cổ thụ xoắn bện quanh thân chính
  const vineCount = 6;
  for (let v = 0; v < vineCount; v++) {
    const vinePts = [];
    const baseOffset = (v / vineCount) * Math.PI * 2;
    const radiusFoot = 2.35 + (v % 2) * 0.45;

    for (let s = 0; s <= 28; s++) {
      const t = s / 28;
      const corePt = mainTrunkCurve.getPointAt(t);
      const twistAngle = baseOffset + t * Math.PI * 2.8;
      const r = radiusFoot * Math.pow(1 - t, 0.68);
      vinePts.push(new THREE.Vector3(
        corePt.x + Math.cos(twistAngle) * r,
        corePt.y,
        corePt.z + Math.sin(twistAngle) * r
      ));
    }

    const vineCurve = new THREE.CatmullRomCurve3(vinePts);
    const vineMesh = createTaperedTubeMesh(
      vineCurve,
      0.62 - (v % 3) * 0.06,
      0.16,
      30,
      10,
      v % 2 === 0 ? barkMat : vineBarkMat,
      0.7
    );
    vineMesh.castShadow = true;
    treeGroup.add(vineMesh);
  }

  // Vòng đai & Biển tên đánh dấu các Tầng Phát Triển dọc thân cây
  const tiers = tree.tiers || [];
  tiers.forEach((tier, tIdx) => {
    const tPosRatio = 0.25 + (tIdx / Math.max(1, tiers.length - 1)) * 0.72;
    if (tPosRatio <= growthRatio + 0.18) {
      const pt = mainTrunkCurve.getPointAt(Math.min(0.98, tPosRatio));
      const isUnlocked = tIdx <= metrics.currentTierIndex;

      const ringGeo = new THREE.TorusGeometry(2.1 * (1 - tPosRatio * 0.55), 0.07, 8, 32);
      ringGeo.rotateX(Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isUnlocked ? 0xfbbf24 : 0x64748b,
        transparent: true,
        opacity: isUnlocked ? 0.75 : 0.35
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pt);
      treeGroup.add(ring);

      const tierBadge = createFloatingLabel(
        `${isUnlocked ? '🏛️' : '🔒'} ${tier.name}`,
        isUnlocked ? 'tier_active' : 'tier_locked'
      );
      tierBadge.position.set(pt.x - 3.6, pt.y + 0.4, pt.z + 2.2);
      treeGroup.add(tierBadge);
    }
  });

  // Vương miện hào quang trên đỉnh ngọn khi cây chạm 100% (Dừng cao thêm)
  if (metrics.isCrownReached) {
    const topPt = mainTrunkCurve.getPointAt(1);
    const crownHalo = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.14, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
    );
    crownHalo.rotation.x = Math.PI / 2;
    crownHalo.position.set(topPt.x, topPt.y + 2.8, topPt.z);
    treeGroup.add(crownHalo);
  }

  return { trunkH, mainTrunkCurve, growthRatio };
}

// =========================================================================
// 3. HỆ CÀNH PHÂN CẤP 3 LỚP: CÀNH LỚN (CON ĐƯỜNG) -> NHÁNH (GIAI ĐOẠN) -> NHÁNH NHỎ (THÓI QUEN)
// =========================================================================
function createHabitTwigHead(habit, isStageDone) {
  const twigHead = new THREE.Group();
  const ratio = Math.min(1.5, habit.freqCount / Math.max(1, habit.targetFreq));

  // Tần suất càng cao -> lá kép càng nhiều & xanh đậm mướt mắt
  const leafPairs = Math.max(2, Math.min(6, 2 + Math.floor(habit.freqCount * 0.7)));
  const leafMat = new THREE.MeshStandardMaterial({
    color: ratio >= 0.8 ? 0x4d7c0f : (ratio >= 0.4 ? 0x65a30d : 0xa3e635),
    emissive: 0x365314,
    emissiveIntensity: 0.18,
    roughness: 0.55,
    side: THREE.DoubleSide
  });

  const bladeGeo = new THREE.SphereGeometry(0.32, 6, 4);
  bladeGeo.scale(2.0, 0.14, 0.68);

  for (let p = 0; p < leafPairs; p++) {
    const zOff = (p - (leafPairs - 1) / 2) * 0.34;
    [-1, 1].forEach(side => {
      const leaf = new THREE.Mesh(bladeGeo, leafMat);
      leaf.position.set(side * 0.42, 0.08, zOff);
      leaf.rotation.y = side * 0.42;
      leaf.rotation.z = side * 0.15;
      twigHead.add(leaf);
    });
  }

  // Chùm hoa / nụ hoa rủ xuống từ Nhánh Nhỏ Thói Quen
  const racemeLen = isStageDone ? 2.4 : (0.9 + Math.min(1.4, ratio * 1.2));
  const budGeo = new THREE.ConeGeometry(isStageDone ? 0.28 : 0.18, racemeLen, 8);
  budGeo.rotateX(Math.PI);
  const budMat = new THREE.MeshStandardMaterial({
    color: isStageDone ? 0xc084fc : 0xf472b6,
    emissive: isStageDone ? 0x9333ea : 0xdb2777,
    emissiveIntensity: isStageDone ? 0.4 : 0.24,
    roughness: 0.4
  });
  const budMesh = new THREE.Mesh(budGeo, budMat);
  budMesh.position.y = -racemeLen / 2;
  twigHead.add(budMesh);

  flowerClusters.push({
    mesh: twigHead,
    phase: Math.random() * Math.PI * 2,
    swayWeight: 0.95
  });

  return twigHead;
}

function buildHierarchicalCanopy(treeGroup, tree, metrics, trunkH, mainTrunkCurve, barkMat, vineBarkMat) {
  const paths = tree.paths || [];
  const totalLimbs = Math.max(6, paths.length);
  const canopyRadius = 15.5 + (metrics.totalProgress / 100) * 6.5;

  const limbAnchors = [];

  // Dựng các Cành Lớn (Primary Limbs) vươn từ các tầng thân cây
  for (let i = 0; i < totalLimbs; i++) {
    const pathObj = paths[i];
    const tierIdx = pathObj ? pathObj.tierIndex : (i % 4);
    const tierRatio = Math.min(1, tierIdx / 3);

    // Gắn cành vào thân theo tầng tương ứng (từ 0.42 đến 0.96 chiều cao thân)
    const attachT = Math.min(0.97, 0.42 + tierRatio * 0.52);
    const origin = mainTrunkCurve.getPointAt(attachT);

    const angle = (i / totalLimbs) * Math.PI * 2 + tierIdx * 0.45;
    const reach = canopyRadius * (0.72 + (1 - tierRatio) * 0.28);
    const riseH = 2.2 + tierRatio * 3.2;

    const midPt = new THREE.Vector3(
      origin.x + Math.cos(angle - 0.08) * (reach * 0.48),
      origin.y + riseH,
      origin.z + Math.sin(angle - 0.08) * (reach * 0.48)
    );
    const tipPt = new THREE.Vector3(
      origin.x + Math.cos(angle + 0.12) * reach,
      origin.y + riseH * 0.72,
      origin.z + Math.sin(angle + 0.12) * reach
    );

    const limbCurve = new THREE.CatmullRomCurve3([origin.clone(), midPt, tipPt]);
    const isRealPath = i < paths.length;
    const limbMesh = createTaperedTubeMesh(
      limbCurve,
      isRealPath ? 0.65 : 0.45,
      0.11,
      24,
      10,
      barkMat,
      0.7
    );
    limbMesh.castShadow = true;
    treeGroup.add(limbMesh);

    limbAnchors.push({ limbCurve, angle, reach, tipPt });
  }

  // Gắn dữ liệu: CÀNH LỚN (Con đường) -> NHÁNH VỪA (Giai đoạn) -> NHÁNH NHỎ (Thói quen & Tần suất)
  paths.forEach((path, pIdx) => {
    const anchor = limbAnchors[pIdx];
    if (!anchor) return;
    const { limbCurve, angle, reach, tipPt } = anchor;

    // Nhãn Cành Lớn (Con đường công việc)
    const pathTag = createFloatingLabel(`🌳 ${path.name}`, 'path');
    pathTag.position.set(tipPt.x * 1.06, tipPt.y + 1.6, tipPt.z * 1.06);
    treeGroup.add(pathTag);

    const stages = path.stages || [];
    stages.forEach((stage, sIdx) => {
      // Nhánh Vừa (Giai đoạn) tách ra dọc theo Cành Lớn
      const attachT = Math.min(0.88, 0.30 + (sIdx / Math.max(1, stages.length)) * 0.56);
      const stageOrigin = limbCurve.getPointAt(attachT);

      const sideSign = sIdx % 2 === 0 ? 1 : -1;
      const stageAngle = angle + sideSign * (0.55 + (sIdx % 3) * 0.14);
      const stageLen = 4.6 + Math.min(2.6, reach * 0.18);

      const stageMid = new THREE.Vector3(
        stageOrigin.x + Math.cos(stageAngle) * (stageLen * 0.55),
        stageOrigin.y + 1.15,
        stageOrigin.z + Math.sin(stageAngle) * (stageLen * 0.55)
      );
      const stageTip = new THREE.Vector3(
        stageOrigin.x + Math.cos(stageAngle + sideSign * 0.14) * stageLen,
        stageOrigin.y + 1.65,
        stageOrigin.z + Math.sin(stageAngle + sideSign * 0.14) * stageLen
      );

      const stageCurve = new THREE.CatmullRomCurve3([stageOrigin.clone(), stageMid, stageTip]);
      const stageMesh = createTaperedTubeMesh(stageCurve, 0.26, 0.055, 14, 8, vineBarkMat, 0.72);
      stageMesh.castShadow = true;
      treeGroup.add(stageMesh);

      // Chùm hoa lớn ở đầu Nhánh Giai Đoạn
      const stageFlower = createLushWisteriaRaceme(stage.done ? 5.2 : 2.8, stage.done);
      stageFlower.position.copy(stageTip);
      treeGroup.add(stageFlower);

      const stageTag = createFloatingLabel(
        `${stage.done ? '🪻' : '🌿'} ${stage.name}`,
        stage.done ? 'stage_done' : 'stage_active'
      );
      stageTag.position.set(stageTip.x, stageTip.y + 1.15, stageTip.z);
      treeGroup.add(stageTag);

      // Nhánh Nhỏ (Thói quen & Tần suất) mọc chi chít dọc theo Nhánh Vừa
      const habits = stage.habits || [];
      habits.forEach((habit, hIdx) => {
        const hT = Math.min(0.9, 0.28 + (hIdx / Math.max(1, habits.length)) * 0.6);
        const habitOrigin = stageCurve.getPointAt(hT);

        const hSide = hIdx % 2 === 0 ? 1 : -1;
        const hAngle = stageAngle + hSide * 0.68;
        // Tần suất làm càng nhiều -> Nhánh nhỏ càng vươn dài & mập mạp
        const freqBoost = Math.min(1.8, 0.75 + habit.freqCount * 0.14);
        const twigLen = 1.85 * freqBoost;

        const twigTip = new THREE.Vector3(
          habitOrigin.x + Math.cos(hAngle) * twigLen,
          habitOrigin.y + 0.55 * freqBoost,
          habitOrigin.z + Math.sin(hAngle) * twigLen
        );

        const twigCurve = new THREE.LineCurve3(habitOrigin, twigTip);
        const twigRadius = Math.min(0.11, 0.045 + habit.freqCount * 0.008);
        const twigMesh = createTaperedTubeMesh(twigCurve, twigRadius, 0.015, 6, 5, vineBarkMat);
        treeGroup.add(twigMesh);

        const twigHead = createHabitTwigHead(habit, stage.done);
        twigHead.position.copy(twigTip);
        twigHead.rotation.y = hAngle;
        treeGroup.add(twigHead);
      });
    });
  });

  // Rèm hoa Tử Đằng tổng thể rủ quanh vòm tán rộng 45m
  const curtainCount = Math.floor(85 + (metrics.totalProgress / 100) * 110);
  for (let c = 0; c < curtainCount; c++) {
    const rNorm = 0.25 + Math.sqrt(Math.random()) * 0.75;
    const radius = rNorm * canopyRadius;
    const theta = Math.random() * Math.PI * 2;

    const cx = Math.cos(theta) * radius;
    const cz = Math.sin(theta) * radius;
    const cy = trunkH + 2.6 - rNorm * 2.2 + (Math.random() - 0.5) * 1.6;

    const chainLen = 3.2 + Math.random() * 3.4 * (0.5 + (metrics.totalProgress / 100) * 0.6);
    const cluster = createLushWisteriaRaceme(chainLen, metrics.isCrownReached);
    cluster.position.set(cx, cy, cz);
    treeGroup.add(cluster);

    if (c % 2 === 0) {
      const leafGroup = createWisteriaLeafSprig(1.65);
      leafGroup.position.set(cx, cy + 0.45, cz);
      leafGroup.rotation.y = Math.random() * Math.PI * 2;
      treeGroup.add(leafGroup);
    }
  }
}

export function buildWisteriaTree(treeGroup, tree) {
  disposeObject3D(treeGroup);
  while (treeGroup.children.length > 0) treeGroup.remove(treeGroup.children[0]);
  flowerClusters.length = 0;
  leafClusters.length = 0;
  if (!tree) return;

  const metrics = computeGrowthMetrics(tree);
  const barkTex = getBarkTextures();

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3d2e,
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.92,
    metalness: 0.04
  });
  const vineBarkMat = new THREE.MeshStandardMaterial({
    color: 0x6f4e37,
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.1,
    roughness: 0.88
  });

  // 1. Rễ Cọc & Hệ Rễ Thành Tựu 3 cấp sâu 45m dưới đáy hồ
  buildAchievementRootSystem(treeGroup, tree.roots || []);

  // 2. Thân Đại Thụ phân 4 tầng cao tối đa 22.5m (dừng lại khi chạm ngọn)
  const { trunkH, mainTrunkCurve } = buildTieredAncientTrunk(treeGroup, tree, metrics, barkMat, vineBarkMat);

  // 3. Hệ Cành Phân Cấp: Cành Lớn (Con đường) -> Nhánh Vừa (Giai đoạn) -> Nhánh Nhỏ (Thói quen/Tần suất)
  buildHierarchicalCanopy(treeGroup, tree, metrics, trunkH, mainTrunkCurve, barkMat, vineBarkMat);
}

function createLushWisteriaRaceme(length, isHighlight = false) {
  const cluster = new THREE.Group();
  const stemMat = new THREE.MeshBasicMaterial({ color: 0x65a30d });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.008, length, 4), stemMat);
  stem.position.y = -length / 2;
  cluster.add(stem);

  const palette = isHighlight
    ? [0x9333ea, 0xc084fc, 0xe879f9, 0xfdf4ff]
    : [0x6b21a8, 0x7e22ce, 0x9333ea, 0xa855f7, 0xc084fc, 0xe9d5ff];

  const floretGeo = new THREE.DodecahedronGeometry(0.16, 0);
  const steps = Math.floor(length * 6.5);

  for (let s = 0; s < steps; s++) {
    const progress = s / steps;
    const py = -progress * length;
    const maxRadius = (1 - progress * 0.72) * 0.42;

    const colorIdx = Math.min(palette.length - 1, Math.floor(progress * palette.length));
    const floretMat = new THREE.MeshStandardMaterial({
      color: palette[colorIdx],
      emissive: palette[colorIdx],
      emissiveIntensity: progress > 0.65 ? 0.35 : 0.18,
      roughness: 0.45
    });

    const floret = new THREE.Mesh(floretGeo, floretMat);
    const spiralAngle = s * 2.35;
    floret.position.set(Math.cos(spiralAngle) * maxRadius, py, Math.sin(spiralAngle) * maxRadius);
    floret.scale.setScalar(1 - progress * 0.45);
    cluster.add(floret);
  }

  flowerClusters.push({
    mesh: cluster,
    phase: Math.random() * Math.PI * 2,
    swayWeight: 0.75 + Math.random() * 0.5
  });
  return cluster;
}

function createWisteriaLeafSprig(scale = 1.65) {
  const leafGroup = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3f6212,
    roughness: 0.65,
    side: THREE.DoubleSide
  });

  const bladeGeo = new THREE.SphereGeometry(0.14, 5, 4);
  bladeGeo.scale(1.8, 0.12, 0.65);

  for (let p = 0; p < 5; p++) {
    const pairZ = (p - 2) * 0.16;
    [-1, 1].forEach(side => {
      const leaflet = new THREE.Mesh(bladeGeo, leafMat);
      leaflet.position.set(side * 0.18, 0, pairZ);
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
    path: { bg: 'rgba(88, 28, 135, 0.85)', border: 'rgba(232, 121, 249, 0.9)', fg: '#fdf4ff', scale: [7.8, 1.3] },
    stage_done: { bg: 'rgba(6, 78, 59, 0.85)', border: 'rgba(52, 211, 153, 0.9)', fg: '#ecfdf5', scale: [6.4, 1.08] },
    stage_active: { bg: 'rgba(15, 23, 42, 0.78)', border: 'rgba(56, 189, 248, 0.8)', fg: '#e0f2fe', scale: [6.4, 1.08] },
    tier_active: { bg: 'rgba(120, 53, 15, 0.85)', border: 'rgba(251, 191, 36, 0.9)', fg: '#fef3c7', scale: [7.5, 1.25] },
    tier_locked: { bg: 'rgba(30, 41, 59, 0.65)', border: 'rgba(148, 163, 184, 0.5)', fg: '#94a3b8', scale: [6.8, 1.15] },
    root: { bg: 'rgba(12, 74, 110, 0.82)', border: 'rgba(251, 191, 36, 0.75)', fg: '#fef9c3', scale: [6.2, 1.05] }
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
