// --- NHÁNH ĐỒ HỌA 3: RỄ CỌC + THÂN CỔ THỤ + HỆ CÀNH PHÂN CẤP (CÀNH LỚN & NHÁNH CON LỘC NON) ---

import { getBarkTextures } from './noise.js';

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

// Dựng ống hữu cơ thuôn nhọn tự nhiên từ gốc to -> ngọn nhỏ (Tapered Tube Geometry)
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

// Biển khắc tên Mục tiêu lớn nhất cuộc đời đặt dưới lòng hồ cạnh Rễ Cọc
function createLifeGoalPlaque(text) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 560;
  canvas.height = 116;

  const x = 16, y = 14, w = 528, h = 88, r = 20;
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = 'bold 18px Segoe UI, sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = 'center';
  ctx.fillText('💎 MỤC TIÊU LỚN NHẤT CUỘC ĐỜI (RỄ CỌC)', 280, 42);

  ctx.font = 'bold 24px Segoe UI, sans-serif';
  ctx.fillStyle = '#fefce8';
  const display = text.length > 34 ? text.slice(0, 34) + '...' : text;
  ctx.fillText(display, 280, 76);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true })
  );
  sprite.scale.set(4.6, 0.95, 1);
  return sprite;
}

// =========================================================================
// PHẦN 1: BỘ RỄ CỌC CẢ ĐỜI & HỆ NHÁNH RỄ PHÂN CẤP THUÔN NHỌN DƯỚI LÒNG HỒ
// =========================================================================
function buildRootSystem(treeGroup, rootCount) {
  const rootGroup = new THREE.Group();

  const taprootMat = new THREE.MeshStandardMaterial({
    color: 0x4a3222,
    emissive: 0x78350f,
    emissiveIntensity: 0.22,
    roughness: 0.85
  });
  const lateralRootMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const fineRootMat = new THREE.MeshStandardMaterial({
    color: 0x78553a,
    emissive: 0xd97706,
    emissiveIntensity: 0.14,
    roughness: 0.85
  });

  const tapDepth = Math.min(11.5, 5.2 + rootCount * 0.28);
  const tapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(-0.18, -tapDepth * 0.3, 0.12),
    new THREE.Vector3(0.15, -tapDepth * 0.68, -0.1),
    new THREE.Vector3(0, -tapDepth, 0)
  ]);

  rootGroup.add(createTaperedTubeMesh(tapCurve, 0.62, 0.03, 28, 12, taprootMat));

  const coreGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.01, tapDepth * 0.85, 8),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.25 })
  );
  coreGlow.position.set(0, -tapDepth * 0.45, 0);
  rootGroup.add(coreGlow);

  const lifePlaque = createLifeGoalPlaque(getLifeGoalText());
  lifePlaque.position.set(0, -tapDepth * 0.52, 1.35);
  rootGroup.add(lifePlaque);

  const lateralCount = Math.min(14, Math.max(5, 4 + Math.floor(rootCount * 0.65)));

  for (let i = 0; i < lateralCount; i++) {
    const startT = 0.08 + (i / lateralCount) * 0.58;
    const origin = tapCurve.getPointAt(startT);

    const angle = i * 2.39996;
    const reach = (1.6 + (1 - startT) * 2.4) * (0.85 + (i % 3) * 0.18);
    const drop = 1.8 + (i % 4) * 0.9 + rootCount * 0.08;

    const latCurve = new THREE.CatmullRomCurve3([
      origin.clone(),
      new THREE.Vector3(
        origin.x + Math.cos(angle) * (reach * 0.58),
        origin.y - drop * 0.42,
        origin.z + Math.sin(angle) * (reach * 0.58)
      ),
      new THREE.Vector3(
        origin.x + Math.cos(angle + 0.25) * reach,
        origin.y - drop,
        origin.z + Math.sin(angle + 0.25) * reach
      )
    ]);

    const startRad = 0.22 * (1 - startT * 0.45);
    rootGroup.add(createTaperedTubeMesh(latCurve, startRad, 0.015, 18, 8, lateralRootMat));

    const subBranchCount = rootCount >= 6 ? 2 : 1;
    for (let s = 0; s < subBranchCount; s++) {
      const subT = 0.42 + s * 0.28;
      const subOrigin = latCurve.getPointAt(subT);
      const subAngle = angle + (s % 2 === 0 ? 0.65 : -0.65);
      const subReach = reach * 0.48;
      const subDrop = drop * 0.55;

      const subCurve = new THREE.CatmullRomCurve3([
        subOrigin.clone(),
        new THREE.Vector3(
          subOrigin.x + Math.cos(subAngle) * (subReach * 0.6),
          subOrigin.y - subDrop * 0.5,
          subOrigin.z + Math.sin(subAngle) * (subReach * 0.6)
        ),
        new THREE.Vector3(
          subOrigin.x + Math.cos(subAngle) * subReach,
          subOrigin.y - subDrop,
          subOrigin.z + Math.sin(subAngle) * subReach
        )
      ]);

      rootGroup.add(createTaperedTubeMesh(subCurve, startRad * 0.48, 0.006, 12, 6, fineRootMat));
    }
  }

  treeGroup.add(rootGroup);
}

// =========================================================================
// PHẦN 2: THÂN CÂY CỔ THỤ XOẮN BỆN THUÔN TỰ NHIÊN & VÂN VỎ GỖ SẦN SÙI
// =========================================================================
function buildAncientTrunk(treeGroup, rootCount, barkMat, vineBarkMat) {
  const trunkH = 3.7 + Math.min(1.0, rootCount * 0.04);

  const mainTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, -0.05, 0.12),
    new THREE.Vector3(-0.46, trunkH * 0.34, 0.24),
    new THREE.Vector3(-0.14, trunkH * 0.72, 0.04),
    new THREE.Vector3(0.14, trunkH, -0.05)
  ]);

  const mainTrunk = createTaperedTubeMesh(mainTrunkCurve, 0.72, 0.22, 32, 16, barkMat, 0.65);
  mainTrunk.castShadow = true;
  mainTrunk.receiveShadow = true;
  treeGroup.add(mainTrunk);

  const buttressCount = 5;
  for (let b = 0; b < buttressCount; b++) {
    const angle = (b / buttressCount) * Math.PI * 2 + 0.35;
    const spread = 1.15 + (b % 2) * 0.28;
    const startH = 0.85 + (b % 3) * 0.22;

    const buttressCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 0.32, startH, Math.sin(angle) * 0.32),
      new THREE.Vector3(Math.cos(angle + 0.12) * (spread * 0.68), startH * 0.32, Math.sin(angle + 0.12) * (spread * 0.68)),
      new THREE.Vector3(Math.cos(angle + 0.2) * spread, -0.18, Math.sin(angle + 0.2) * spread)
    ]);

    const buttressMesh = createTaperedTubeMesh(buttressCurve, 0.28, 0.06, 16, 10, barkMat, 0.75);
    buttressMesh.castShadow = true;
    buttressMesh.receiveShadow = true;
    treeGroup.add(buttressMesh);
  }

  const vineCount = 5;
  for (let v = 0; v < vineCount; v++) {
    const vinePts = [];
    const baseOffset = (v / vineCount) * Math.PI * 2;
    const radiusFoot = 0.76 + (v % 2) * 0.16;

    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const corePt = mainTrunkCurve.getPointAt(t);
      const twistAngle = baseOffset + t * Math.PI * 2.6;
      const r = radiusFoot * Math.pow(1 - t, 0.68);
      vinePts.push(new THREE.Vector3(
        corePt.x + Math.cos(twistAngle) * r,
        corePt.y,
        corePt.z + Math.sin(twistAngle) * r
      ));
    }

    const vineCurve = new THREE.CatmullRomCurve3(vinePts);
    const startRadius = 0.21 - (v % 3) * 0.02;
    const vineMesh = createTaperedTubeMesh(
      vineCurve,
      startRadius,
      0.055,
      28,
      10,
      v % 2 === 0 ? barkMat : vineBarkMat,
      0.7
    );
    vineMesh.castShadow = true;
    vineMesh.receiveShadow = true;
    treeGroup.add(vineMesh);
  }

  return { trunkH, mainTrunkCurve };
}

// =========================================================================
// PHẦN 3: HỆ CÀNH PHÂN CẤP (CÀNH LỚN = MỤC TIÊU, NHÁNH CON = THÀNH TỰU NHỎ)
// =========================================================================
function createSproutBudAndLeaf(isDone) {
  const sproutGroup = new THREE.Group();

  // Cặp lá kép lộc non xanh mướt
  const tenderLeafMat = new THREE.MeshStandardMaterial({
    color: isDone ? 0x65a30d : 0x84cc16,
    emissive: 0x3f6212,
    emissiveIntensity: 0.18,
    roughness: 0.55,
    side: THREE.DoubleSide
  });
  const bladeGeo = new THREE.SphereGeometry(0.11, 5, 4);
  bladeGeo.scale(1.9, 0.14, 0.65);

  for (let p = 0; p < 3; p++) {
    const zOff = (p - 1) * 0.11;
    [-1, 1].forEach(side => {
      const leaf = new THREE.Mesh(bladeGeo, tenderLeafMat);
      leaf.position.set(side * 0.14, 0.03, zOff);
      leaf.rotation.y = side * 0.42;
      leaf.rotation.z = side * 0.18;
      sproutGroup.add(leaf);
    });
  }

  // Nụ hoa hoặc chùm hoa mini buông rủ dưới nhánh con
  const budLen = isDone ? 0.85 : 0.42;
  const budGeo = new THREE.ConeGeometry(isDone ? 0.11 : 0.075, budLen, 7);
  budGeo.rotateX(Math.PI); // Chúc mũi nhọn xuống dưới
  const budMat = new THREE.MeshStandardMaterial({
    color: isDone ? 0xc084fc : 0xf472b6,
    emissive: isDone ? 0x9333ea : 0xdb2777,
    emissiveIntensity: isDone ? 0.38 : 0.25,
    roughness: 0.4
  });
  const budMesh = new THREE.Mesh(budGeo, budMat);
  budMesh.position.y = -budLen / 2;
  sproutGroup.add(budMesh);

  flowerClusters.push({
    mesh: sproutGroup,
    phase: Math.random() * Math.PI * 2,
    swayWeight: 0.9
  });

  return sproutGroup;
}

function buildHierarchicalBranches(treeGroup, tree, trunkH, mainTrunkCurve, canopyRadius, barkMat, vineBarkMat) {
  const branches = tree.branches || [];
  const totalBranches = branches.length;

  // Các cành khung nền để cây cổ thụ luôn có vòm tán cân đối ngay cả khi mới có 1-2 mục tiêu
  const structuralCount = Math.max(6, totalBranches);
  const limbAnchors = [];

  for (let i = 0; i < structuralCount; i++) {
    // Góc vàng kết hợp phân tầng độ cao (từ 0.78 đến 0.98 thân cây) để cành không xòe phẳng lì như nan quạt
    const tierRatio = (i % 3) / 2; // 3 tầng cao thấp đan xen: thấp (0), trung (0.5), đỉnh (1.0)
    const trunkAttachT = 0.78 + tierRatio * 0.20;
    const origin = mainTrunkCurve.getPointAt(trunkAttachT);

    const angle = totalBranches > 0
      ? (i / structuralCount) * Math.PI * 2 + (i % 2) * 0.18
      : i * 2.39996;

    const reach = canopyRadius * (0.76 + (1 - tierRatio) * 0.22 + (i % 2) * 0.08);
    const riseH = 0.45 + tierRatio * 0.85;
    const dipH = riseH - (0.35 - tierRatio * 0.25);

    const midPt = new THREE.Vector3(
      origin.x + Math.cos(angle - 0.08) * (reach * 0.46),
      origin.y + riseH,
      origin.z + Math.sin(angle - 0.08) * (reach * 0.46)
    );
    const tipPt = new THREE.Vector3(
      origin.x + Math.cos(angle + 0.14) * reach,
      origin.y + dipH,
      origin.z + Math.sin(angle + 0.14) * reach
    );

    const limbCurve = new THREE.CatmullRomCurve3([origin.clone(), midPt, tipPt]);
    const isGoalLimb = i < totalBranches;
    const startRad = isGoalLimb ? 0.19 : 0.14;
    const limbMesh = createTaperedTubeMesh(limbCurve, startRad, 0.032, 20, 9, barkMat, 0.7);
    limbMesh.castShadow = true;
    limbMesh.receiveShadow = true;
    treeGroup.add(limbMesh);

    limbAnchors.push({ limbCurve, angle, reach, tipPt });
  }

  // Gắn Mục tiêu (Cành Lớn) & Các Thành Tựu Trung Gian (Nhánh Con đâm chồi)
  branches.forEach((branch, idx) => {
    const anchor = limbAnchors[idx];
    if (!anchor) return;
    const { limbCurve, angle, reach, tipPt } = anchor;

    // 1. Dựng các Nhánh Con (Milestones) mọc đâm chồi dọc theo thân Cành Lớn
    const milestones = branch.milestones || [];
    milestones.forEach((m, mIdx) => {
      const attachT = Math.min(0.86, 0.34 + (mIdx / Math.max(1, milestones.length)) * 0.5);
      const sproutOrigin = limbCurve.getPointAt(attachT);

      // Nhánh con mọc so le sang hai bên cành lớn và hơi hướng lên đón nắng
      const sideSign = mIdx % 2 === 0 ? 1 : -1;
      const subAngle = angle + sideSign * (0.58 + (mIdx % 3) * 0.12);
      const subLen = 0.85 + Math.min(0.55, reach * 0.16);

      const subMid = new THREE.Vector3(
        sproutOrigin.x + Math.cos(subAngle) * (subLen * 0.55),
        sproutOrigin.y + 0.24,
        sproutOrigin.z + Math.sin(subAngle) * (subLen * 0.55)
      );
      const subTip = new THREE.Vector3(
        sproutOrigin.x + Math.cos(subAngle + sideSign * 0.15) * subLen,
        sproutOrigin.y + 0.36,
        sproutOrigin.z + Math.sin(subAngle + sideSign * 0.15) * subLen
      );

      const subCurve = new THREE.CatmullRomCurve3([sproutOrigin.clone(), subMid, subTip]);
      const subMesh = createTaperedTubeMesh(subCurve, 0.068, 0.014, 12, 6, vineBarkMat, 0.75);
      subMesh.castShadow = true;
      treeGroup.add(subMesh);

      // Gắn chồi lộc non & nụ hoa ở đầu nhánh con
      const sproutHead = createSproutBudAndLeaf(m.done);
      sproutHead.position.copy(subTip);
      sproutHead.rotation.y = subAngle;
      treeGroup.add(sproutHead);
    });

    // 2. Chùm hoa đại diện của Mục tiêu lớn ở đầu cành
    const heroCluster = createLushWisteriaRaceme(branch.done ? 2.45 : 1.45, 0.2, branch.done);
    heroCluster.position.copy(tipPt);
    treeGroup.add(heroCluster);

    // Thẻ nhãn hiển thị tên mục tiêu & tiến độ nhánh con (VD: "Tên mục tiêu [2/3]")
    const mDone = milestones.filter(m => m.done).length;
    const progressSuffix = milestones.length > 0 ? ` (${mDone}/${milestones.length})` : '';
    const sprite = createCompactBranchTag(branch.text + progressSuffix, branch.done);
    sprite.position.set(tipPt.x * 1.07, tipPt.y + 0.48, tipPt.z * 1.07);
    treeGroup.add(sprite);
  });
}

export function buildWisteriaTree(treeGroup, tree) {
  while (treeGroup.children.length > 0) treeGroup.remove(treeGroup.children[0]);
  flowerClusters.length = 0;
  leafClusters.length = 0;
  if (!tree) return;

  const rootCount = tree.roots.length;
  const totalBranches = tree.branches.length;
  const doneBranches = tree.branches.filter(b => b.done).length;
  const completionRatio = totalBranches === 0 ? 0.35 : Math.max(0.25, doneBranches / totalBranches);

  const barkTex = getBarkTextures();
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3d2e,
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.92,
    metalness: 0.04
  });
  const vineBarkMat = new THREE.MeshStandardMaterial({
    color: 0x6f4e37,
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.88
  });

  // PHẦN 1: Bộ Rễ Cọc & Nhánh Rễ dưới lòng hồ
  buildRootSystem(treeGroup, rootCount);

  // PHẦN 2: Thân cổ thụ xoắn bện thuôn tự nhiên & rễ bạnh
  const { trunkH, mainTrunkCurve } = buildAncientTrunk(treeGroup, rootCount, barkMat, vineBarkMat);

  // PHẦN 3: Hệ Cành Phân Cấp (Cành lớn = Mục tiêu, Nhánh con = Thành tựu trung gian)
  const canopyRadius = 4.6 + completionRatio * 2.2;
  buildHierarchicalBranches(treeGroup, tree, trunkH, mainTrunkCurve, canopyRadius, barkMat, vineBarkMat);

  // 4. BIỂN RÈM HOA TỬ ĐẰNG BUÔNG RỦ
  const totalCurtainClusters = Math.floor(55 + completionRatio * 95);

  for (let c = 0; c < totalCurtainClusters; c++) {
    const rNorm = Math.sqrt(Math.random());
    const radius = 0.7 + rNorm * (canopyRadius - 0.5);
    const theta = Math.random() * Math.PI * 2;

    const cx = Math.cos(theta) * radius;
    const cz = Math.sin(theta) * radius;
    const cy = trunkH + 0.95 - rNorm * 0.55 + (Math.random() - 0.5) * 0.35;

    const chainLen = 1.35 + Math.random() * 1.35 * (0.6 + completionRatio * 0.5);
    const cluster = createLushWisteriaRaceme(chainLen, rNorm);
    cluster.position.set(cx, cy, cz);
    treeGroup.add(cluster);

    if (c % 2 === 0) {
      const leafGroup = createWisteriaLeafSprig(0.65);
      leafGroup.position.set(cx, cy + 0.18, cz);
      leafGroup.rotation.y = Math.random() * Math.PI * 2;
      treeGroup.add(leafGroup);
    }
  }
}

function createLushWisteriaRaceme(length, edgeRatio = 0.5, isHighlight = false) {
  const cluster = new THREE.Group();
  const stemMat = new THREE.MeshBasicMaterial({ color: 0x65a30d });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.004, length, 4), stemMat);
  stem.position.y = -length / 2;
  cluster.add(stem);

  const palette = isHighlight
    ? [0x9333ea, 0xc084fc, 0xe879f9, 0xfdf4ff]
    : [0x6b21a8, 0x7e22ce, 0x9333ea, 0xa855f7, 0xc084fc, 0xe9d5ff, 0xfaf5ff];

  const floretGeo = new THREE.DodecahedronGeometry(0.068, 0);
  const steps = Math.floor(length * 14);

  for (let s = 0; s < steps; s++) {
    const progress = s / steps;
    const py = -progress * length;
    const maxRadius = (1 - progress * 0.72) * 0.17;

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

function createWisteriaLeafSprig(scale = 0.65) {
  const leafGroup = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3f6212,
    roughness: 0.65,
    side: THREE.DoubleSide
  });

  const bladeGeo = new THREE.SphereGeometry(0.11, 5, 4);
  bladeGeo.scale(1.8, 0.12, 0.65);

  for (let p = 0; p < 5; p++) {
    const pairZ = (p - 2) * 0.14;
    [-1, 1].forEach(side => {
      const leaflet = new THREE.Mesh(bladeGeo, leafMat);
      leaflet.position.set(side * 0.16, 0, pairZ);
      leaflet.rotation.y = side * 0.35;
      leafGroup.add(leaflet);
    });
  }

  leafGroup.scale.setScalar(scale);
  leafClusters.push({ mesh: leafGroup, phase: Math.random() * Math.PI * 2 });
  return leafGroup;
}

function createCompactBranchTag(text, isDone) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 400;
  canvas.height = 68;

  const x = 14, y = 12, w = 372, h = 44, r = 14;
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

  ctx.fillStyle = isDone ? 'rgba(88, 28, 135, 0.76)' : 'rgba(15, 23, 42, 0.66)';
  ctx.fill();

  ctx.strokeStyle = isDone ? 'rgba(232, 121, 249, 0.85)' : 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = 'bold 19px Segoe UI, sans-serif';
  ctx.fillStyle = isDone ? '#fdf4ff' : '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (isDone ? '🪻 ' : '• ') + (text.length > 22 ? text.slice(0, 22) + '...' : text);
  ctx.fillText(label, 200, 34);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
  sprite.scale.set(2.5, 0.44, 1);
  return sprite;
}
