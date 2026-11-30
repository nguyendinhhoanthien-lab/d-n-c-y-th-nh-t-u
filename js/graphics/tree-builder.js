// --- NHÁNH ĐỒ HỌA 3: CÂY TỬ ĐẰNG CỔ THỤ, RỄ CỌC CẢ ĐỜI & HỆ NHÁNH RỄ THUÔN NHỌN ---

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

// Dựng ống rễ thuôn nhọn tự nhiên từ gốc to -> ngọn nhọn (Tapered Tube Geometry)
function createTaperedRootMesh(curve, radiusStart, radiusEnd, tubularSegments, radialSegments, material) {
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();

  const ringCount = tubularSegments + 1;
  const vertsPerRing = radialSegments + 1;

  for (let i = 0; i < ringCount; i++) {
    const t = i / tubularSegments;
    const radiusAtT = radiusStart * Math.pow(1 - t, 0.72) + radiusEnd * t;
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

// 1. BỘ RỄ CỌC CẢ ĐỜI & HỆ NHÁNH RỄ PHÂN CẤP THUÔN NHỌN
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

  // Rễ Cọc Trung Tâm (Mục tiêu cả đời)
  const tapDepth = Math.min(11.5, 5.2 + rootCount * 0.28);
  const tapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(-0.18, -tapDepth * 0.3, 0.12),
    new THREE.Vector3(0.15, -tapDepth * 0.68, -0.1),
    new THREE.Vector3(0, -tapDepth, 0)
  ]);

  rootGroup.add(createTaperedRootMesh(tapCurve, 0.56, 0.03, 28, 12, taprootMat));

  const coreGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.01, tapDepth * 0.85, 8),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.25 })
  );
  coreGlow.position.set(0, -tapDepth * 0.45, 0);
  rootGroup.add(coreGlow);

  const lifePlaque = createLifeGoalPlaque(getLifeGoalText());
  lifePlaque.position.set(0, -tapDepth * 0.52, 1.35);
  rootGroup.add(lifePlaque);

  // Các Nhánh Rễ Cấp 1 & Cấp 2 tỏa ra từ Rễ Cọc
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
    rootGroup.add(createTaperedRootMesh(latCurve, startRad, 0.015, 18, 8, lateralRootMat));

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

      rootGroup.add(createTaperedRootMesh(subCurve, startRad * 0.48, 0.006, 12, 6, fineRootMat));
    }
  }

  treeGroup.add(rootGroup);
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

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x3b281e, roughness: 0.94, metalness: 0.04 });
  const vineBarkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.88 });

  // Dựng Bộ Rễ Cọc & Nhánh Rễ dưới lòng hồ
  buildRootSystem(treeGroup, rootCount);

  // 2. THÂN CỔ THỤ XOẮN BỆN GÂN GUỐC
  const trunkH = 3.6 + Math.min(1.0, rootCount * 0.04);

  const mainTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.25, 0, 0.15),
    new THREE.Vector3(-0.45, trunkH * 0.35, 0.25),
    new THREE.Vector3(-0.15, trunkH * 0.72, 0.05),
    new THREE.Vector3(0.15, trunkH, -0.05)
  ]);
  const mainTrunk = new THREE.Mesh(new THREE.TubeGeometry(mainTrunkCurve, 24, 0.46, 12, false), barkMat);
  mainTrunk.castShadow = true;
  mainTrunk.receiveShadow = true;
  treeGroup.add(mainTrunk);

  for (let v = 0; v < 4; v++) {
    const vinePts = [];
    const baseOffset = (v / 4) * Math.PI * 2;
    const radiusFoot = 0.68 + (v % 2) * 0.15;
    for (let s = 0; s <= 16; s++) {
      const t = s / 16;
      const corePt = mainTrunkCurve.getPointAt(t);
      const twistAngle = baseOffset + t * Math.PI * 2.4;
      const r = radiusFoot * (1 - t * 0.52);
      vinePts.push(new THREE.Vector3(
        corePt.x + Math.cos(twistAngle) * r,
        corePt.y,
        corePt.z + Math.sin(twistAngle) * r
      ));
    }
    const vineCurve = new THREE.CatmullRomCurve3(vinePts);
    const vineMesh = new THREE.Mesh(
      new THREE.TubeGeometry(vineCurve, 24, 0.14 - v * 0.012, 8, false),
      v % 2 === 0 ? barkMat : vineBarkMat
    );
    vineMesh.castShadow = true;
    treeGroup.add(vineMesh);
  }

  // 3. MÁI VÒM CÀNH XÒE RỘNG
  const canopyRadius = 4.6 + completionRatio * 2.2;
  const topOrigin = mainTrunkCurve.getPointAt(0.95);

  const mainLimbCount = 10;
  for (let i = 0; i < mainLimbCount; i++) {
    const angle = (i / mainLimbCount) * Math.PI * 2 + 0.2;
    const reach = canopyRadius * (0.78 + (i % 3) * 0.14);
    const archY = trunkH + 0.75 + (i % 2) * 0.45;

    const limbCurve = new THREE.CatmullRomCurve3([
      topOrigin.clone(),
      new THREE.Vector3(Math.cos(angle) * (reach * 0.45), archY + 0.35, Math.sin(angle) * (reach * 0.45)),
      new THREE.Vector3(Math.cos(angle + 0.12) * reach, archY - 0.15, Math.sin(angle + 0.12) * reach)
    ]);

    const limbMesh = new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 16, 0.11, 7, false), barkMat);
    limbMesh.castShadow = true;
    treeGroup.add(limbMesh);

    const midPt = limbCurve.getPointAt(0.62);
    const subAngle = angle + 0.55;
    const subCurve = new THREE.CatmullRomCurve3([
      midPt,
      new THREE.Vector3(Math.cos(subAngle) * (reach * 0.85), archY + 0.1, Math.sin(subAngle) * (reach * 0.85))
    ]);
    treeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(subCurve, 10, 0.065, 6, false), vineBarkMat));
  }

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

  // 5. NHÃN CÁC NHÁNH MỤC TIÊU
  if (totalBranches > 0) {
    tree.branches.forEach((branch, idx) => {
      const angle = (idx / totalBranches) * Math.PI * 2;
      const dist = canopyRadius * 0.92;
      const bx = Math.cos(angle) * dist;
      const bz = Math.sin(angle) * dist;
      const by = trunkH + 0.45 + (idx % 3) * 0.32;

      const heroCluster = createLushWisteriaRaceme(branch.done ? 2.4 : 1.5, 0.2, branch.done);
      heroCluster.position.set(bx, by, bz);
      treeGroup.add(heroCluster);

      const sprite = createCompactBranchTag(branch.text, branch.done);
      sprite.position.set(bx * 1.08, by + 0.45, bz * 1.08);
      treeGroup.add(sprite);
    });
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
  canvas.width = 360;
  canvas.height = 68;

  const x = 16, y = 12, w = 328, h = 44, r = 14;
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

  ctx.fillStyle = isDone ? 'rgba(88, 28, 135, 0.72)' : 'rgba(15, 23, 42, 0.62)';
  ctx.fill();

  ctx.strokeStyle = isDone ? 'rgba(232, 121, 249, 0.85)' : 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = 'bold 20px Segoe UI, sans-serif';
  ctx.fillStyle = isDone ? '#fdf4ff' : '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (isDone ? '🪻 ' : '• ') + (text.length > 16 ? text.slice(0, 16) + '...' : text);
  ctx.fillText(label, 180, 34);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
  sprite.scale.set(2.3, 0.44, 1);
  return sprite;
}
