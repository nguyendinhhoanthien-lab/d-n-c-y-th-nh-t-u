// --- NHÁNH ĐỒ HỌA 8: RỄ CỌC CẢ ĐỜI (MỤC TIÊU TỐI THƯỢNG) & HỆ NHÁNH RỄ THUÔN NHỌN ---

const LIFE_GOAL_STORAGE_KEY = 'wisteria_life_goal_v1';

export function getLifeGoalText() {
  return localStorage.getItem(LIFE_GOAL_STORAGE_KEY) || 'Mục tiêu tối thượng cả cuộc đời';
}

export function setLifeGoalText(newText) {
  const clean = (newText || '').trim();
  if (clean) {
    localStorage.setItem(LIFE_GOAL_STORAGE_KEY, clean);
  }
  return getLifeGoalText();
}

// Hàm dựng ống rễ thuôn nhọn tự nhiên từ gốc to -> ngọn nhỏ nhọn (Tapered Tube Geometry)
function createTaperedRootMesh(curve, radiusStart, radiusEnd, tubularSegments, radialSegments, material) {
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();

  const ringCount = tubularSegments + 1;
  const vertsPerRing = radialSegments + 1;

  for (let i = 0; i < ringCount; i++) {
    const t = i / tubularSegments;
    // Đường cong thuôn mượt tự nhiên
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

// Tạo bảng khắc tên Mục tiêu cả đời đặt trang trọng dưới lòng hồ cạnh Rễ Cọc
function createLifeGoalPlaque(text) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 560;
  canvas.height = 116;

  // Khung viền ánh vàng hổ phách sang trọng dưới đáy hồ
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

export function buildRootSystem(treeGroup, rootCount) {
  const rootGroup = new THREE.Group();

  const taprootMat = new THREE.MeshStandardMaterial({
    color: 0x4a3222,
    emissive: 0x78350f,
    emissiveIntensity: 0.22,
    roughness: 0.85
  });

  const lateralRootMat = new THREE.MeshStandardMaterial({
    color: 0x5c4033,
    roughness: 0.9
  });

  const fineRootMat = new THREE.MeshStandardMaterial({
    color: 0x78553a,
    emissive: 0xd97706,
    emissiveIntensity: 0.14,
    roughness: 0.85
  });

  // 1. RỄ CỌC TRUNG TÂM (MỤC TIÊU CẢ ĐỜI) - Cắm sâu & uy nghi nhất
  const tapDepth = Math.min(11.5, 5.2 + rootCount * 0.28);
  const tapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(-0.18, -tapDepth * 0.3, 0.12),
    new THREE.Vector3(0.15, -tapDepth * 0.68, -0.1),
    new THREE.Vector3(0, -tapDepth, 0)
  ]);

  const taprootMesh = createTaperedRootMesh(tapCurve, 0.56, 0.03, 28, 12, taprootMat);
  rootGroup.add(taprootMesh);

  // Vòng sáng năng lượng nhẹ ôm quanh lõi rễ cọc
  const coreGlowGeo = new THREE.CylinderGeometry(0.06, 0.01, tapDepth * 0.85, 8);
  const coreGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.25
  });
  const coreGlow = new THREE.Mesh(coreGlowGeo, coreGlowMat);
  coreGlow.position.set(0, -tapDepth * 0.45, 0);
  rootGroup.add(coreGlow);

  // Biển khắc tên Mục tiêu cả đời đặt ngay cạnh rễ cọc dưới lòng hồ
  const lifePlaque = createLifeGoalPlaque(getLifeGoalText());
  lifePlaque.position.set(0, -tapDepth * 0.52, 1.35);
  rootGroup.add(lifePlaque);

  // 2. CÁC NHÁNH RỄ CẤP 1 (Tỏa ra từ thân Rễ Cọc đại diện cho các nền tảng cuộc đời)
  const lateralCount = Math.min(14, Math.max(5, 4 + Math.floor(rootCount * 0.65)));

  for (let i = 0; i < lateralCount; i++) {
    const startT = 0.08 + (i / lateralCount) * 0.58; // Mọc dọc từ trên xuống dưới thân rễ cọc
    const origin = tapCurve.getPointAt(startT);

    const angle = i * 2.39996; // Góc vàng (Golden Angle) giúp các nhánh rễ tỏa đều 360 độ không chồng chéo
    const reach = (1.6 + (1 - startT) * 2.4) * (0.85 + (i % 3) * 0.18);
    const drop = 1.8 + (i % 4) * 0.9 + rootCount * 0.08;

    const midPt = new THREE.Vector3(
      origin.x + Math.cos(angle) * (reach * 0.58),
      origin.y - drop * 0.42,
      origin.z + Math.sin(angle) * (reach * 0.58)
    );
    const endPt = new THREE.Vector3(
      origin.x + Math.cos(angle + 0.25) * reach,
      origin.y - drop,
      origin.z + Math.sin(angle + 0.25) * reach
    );

    const latCurve = new THREE.CatmullRomCurve3([origin.clone(), midPt, endPt]);
    const startRad = 0.22 * (1 - startT * 0.45);
    const latMesh = createTaperedRootMesh(latCurve, startRad, 0.015, 18, 8, lateralRootMat);
    rootGroup.add(latMesh);

    // 3. CÁC NHÁNH RỄ CON CẤP 2 & RỄ TƠ (Chẻ nhánh từ giữa nhánh rễ cấp 1)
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

      const subMesh = createTaperedRootMesh(subCurve, startRad * 0.48, 0.006, 12, 6, fineRootMat);
      rootGroup.add(subMesh);
    }
  }

  treeGroup.add(rootGroup);
}
