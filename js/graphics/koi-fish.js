// --- NHÁNH ĐỒ HỌA 5: ĐÀN 16 CÁ KOI 3D ĐIÊU KHẮC & XÁC SUẤT NHẢY MẶT HỒ ---

const kois = [];
const ripples = [];
let jumpTimer = 2.5;
let onSplashCallback = null;

// Tạo hoa văn loang nghệ thuật sắc nét trên da cá Koi
function createKoiSkinTexture(baseHex, spotHex1, spotHex2 = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);

  // Các mảng màu loang lớn chạy dọc sống lưng
  ctx.fillStyle = spotHex1;
  for (let i = 0; i < 4; i++) {
    const cx = 40 + i * 52 + (Math.random() - 0.5) * 18;
    const cy = 64 + (Math.random() - 0.5) * 24;
    const rx = 24 + Math.random() * 14;
    const ry = 20 + Math.random() * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (Math.random() - 0.5) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Các đốm mực đen (Sumi)
  if (spotHex2) {
    ctx.fillStyle = spotHex2;
    for (let j = 0; j < 4; j++) {
      const cx = 48 + j * 50 + (Math.random() - 0.5) * 22;
      const cy = 64 + (Math.random() - 0.5) * 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 10 + Math.random() * 7, 8 + Math.random() * 6, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

// Dựng khối 3D chi tiết của 1 chú cá Koi
function createDetailedKoiMesh(skinTex, finColorHex) {
  const fishGroup = new THREE.Group();

  // 1. Thân cá thuôn chuẩn dáng cá chép Nhật
  const profile = [
    new THREE.Vector2(0.001, 0.62),  // Chóp mũi
    new THREE.Vector2(0.11, 0.54),   // Đầu
    new THREE.Vector2(0.185, 0.36),  // Mang cá
    new THREE.Vector2(0.21, 0.14),   // Bụng nở
    new THREE.Vector2(0.17, -0.12),  // Thân giữa
    new THREE.Vector2(0.105, -0.35), // Thân sau
    new THREE.Vector2(0.052, -0.55), // Cuống đuôi
    new THREE.Vector2(0.001, -0.58)
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 22);
  bodyGeo.rotateZ(-Math.PI / 2);
  bodyGeo.scale(1.0, 0.9, 0.78);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    roughness: 0.25,
    metalness: 0.15
  });
  fishGroup.add(new THREE.Mesh(bodyGeo, bodyMat));

  // 2. Đôi mắt & râu mép
  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  const rimGeo = new THREE.SphereGeometry(0.04, 8, 8);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  [-1, 1].forEach(side => {
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(0.45, 0.045, side * 0.088);
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.46, 0.048, side * 0.094);
    fishGroup.add(rim, eye);

    const whiskerGeo = new THREE.CylinderGeometry(0.006, 0.001, 0.12, 4);
    whiskerGeo.rotateZ(Math.PI / 3);
    const whisker = new THREE.Mesh(whiskerGeo, new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    whisker.position.set(0.56, -0.035, side * 0.055);
    whisker.rotation.y = side * 0.45;
    fishGroup.add(whisker);
  });

  // Chất liệu vây lụa rực rỡ, phát sáng nhẹ dưới nước để dễ ngắm từ trên cao
  const finMat = new THREE.MeshStandardMaterial({
    color: finColorHex,
    emissive: finColorHex,
    emissiveIntensity: 0.15,
    roughness: 0.35,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide
  });

  // 3. Cặp vây ngực to bản xòe rộng hai bên
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(-0.10, 0.28, -0.32, 0.22);
  pecShape.quadraticCurveTo(-0.28, 0.06, -0.08, -0.02);
  const pecGeo = new THREE.ShapeGeometry(pecShape);
  pecGeo.rotateX(Math.PI / 2);

  const leftFin = new THREE.Mesh(pecGeo, finMat);
  leftFin.position.set(0.26, -0.04, 0.12);
  leftFin.rotation.y = -0.22;

  const rightFin = new THREE.Mesh(pecGeo, finMat);
  rightFin.scale.z = -1;
  rightFin.position.set(0.26, -0.04, -0.12);
  rightFin.rotation.y = 0.22;
  fishGroup.add(leftFin, rightFin);

  // 4. Vây lưng
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.15, 0);
  dorsalShape.quadraticCurveTo(-0.04, 0.18, -0.30, 0.12);
  dorsalShape.lineTo(-0.26, 0);
  const dorsalFin = new THREE.Mesh(new THREE.ShapeGeometry(dorsalShape), finMat);
  dorsalFin.position.set(0, 0.15, 0);
  fishGroup.add(dorsalFin);

  // 5. Đuôi lụa 2 tầng xòe rộng mềm mại
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.53, 0, 0);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.02);
  tailShape.quadraticCurveTo(-0.22, 0.32, -0.48, 0.24);
  tailShape.quadraticCurveTo(-0.36, 0.0, -0.46, -0.22);
  tailShape.quadraticCurveTo(-0.20, -0.24, 0, -0.02);
  const tailGeo = new THREE.ShapeGeometry(tailShape);

  const tailMain = new THREE.Mesh(tailGeo, finMat);
  const tailSpread = new THREE.Mesh(tailGeo, finMat);
  tailSpread.rotation.x = 0.38; // Tạo độ phồng 3D cho đuôi khi nhìn từ trên xuống
  tailPivot.add(tailMain, tailSpread);
  fishGroup.add(tailPivot);

  return { fishGroup, tailPivot, leftFin, rightFin };
}

export function initKoiSchool(scene, onSplash) {
  onSplashCallback = onSplash;
  const count = 16; // ĐÀN 16 CON CÁ KOI

  const varieties = [
    { tex: createKoiSkinTexture('#ffffff', '#ef4444'), fin: 0xffffff },            // Kohaku (Trắng tuyết - Đỏ cam)
    { tex: createKoiSkinTexture('#ffffff', '#dc2626', '#0f172a'), fin: 0xf8fafc }, // Taisho Sanke (Trắng - Đỏ - Đen)
    { tex: createKoiSkinTexture('#f59e0b', '#fef08a'), fin: 0xfde047 },            // Yamabuki Ogon (Vàng kim)
    { tex: createKoiSkinTexture('#1e293b', '#f97316', '#ffffff'), fin: 0xfdba74 }, // Showa Sanshoku (Đen - Cam - Trắng)
    { tex: createKoiSkinTexture('#93c5fd', '#ef4444', '#1e3a8a'), fin: 0xe0f2fe }  // Asagi (Xanh bạc - Đỏ)
  ];

  for (let i = 0; i < count; i++) {
    const v = varieties[i % varieties.length];
    const { fishGroup, tailPivot, leftFin, rightFin } = createDetailedKoiMesh(v.tex, v.fin);

    // Kích thước đa dạng từ cá con (0.68) đến cá chép chúa (1.22)
    const scale = 0.68 + (i % 5) * 0.135;
    fishGroup.scale.setScalar(scale);

    // Phân bố trên 5 vòng quỹ đạo quanh hồ để 16 con bơi thoáng, không đè lên nhau
    const ring = i % 5;
    const radius = 2.9 + ring * 1.45 + (Math.random() * 0.35);
    const angle = (i / count) * Math.PI * 2 + ring * 0.4;
    const baseDepth = -0.22 - (i % 3) * 0.16;

    scene.add(fishGroup);
    kois.push({
      mesh: fishGroup,
      tail: tailPivot,
      leftFin,
      rightFin,
      angle,
      radius,
      baseDepth,
      speed: (0.22 + Math.random() * 0.18) * (ring % 2 === 0 ? 1 : -1),
      phase: Math.random() * Math.PI * 2,
      isJumping: false,
      jumpTime: 0,
      jumpDuration: 1.2,
      jumpHeight: 1.8
    });
  }
}

function spawnWaterRipple(scene, x, z, isBig = false) {
  const geo = new THREE.RingGeometry(0.16, 0.30, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: isBig ? 0.85 : 0.65,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 0.03, z);
  scene.add(mesh);
  ripples.push({ mesh, age: 0, maxAge: isBig ? 2.2 : 1.5 });
}

function rollJumpProbability() {
  const idleKois = kois.filter(k => !k.isJumping);
  if (idleKois.length === 0) return;

  const roll = Math.random();

  if (roll < 0.07) {
    // [XÁC SUẤT HIẾM 7%]: TOÀN BỘ 16 CON CÁ CÙNG NHẢY VỌT LÊN KHÔNG TRUNG!
    kois.forEach((fish, idx) => {
      fish.isJumping = true;
      fish.jumpTime = -(idx * 0.035);
      fish.jumpDuration = 1.5;
      fish.jumpHeight = 2.5 + Math.random() * 0.8;
    });
  } else if (roll < 0.32) {
    // [XÁC SUẤT 25%]: Bầy 4-6 con cùng nhảy nối đuôi nhau
    const groupSize = Math.min(idleKois.length, 4 + Math.floor(Math.random() * 3));
    for (let i = 0; i < groupSize; i++) {
      const fish = idleKois[i];
      fish.isJumping = true;
      fish.jumpTime = -(i * 0.1);
      fish.jumpDuration = 1.3;
      fish.jumpHeight = 1.8 + Math.random() * 0.6;
    }
  } else {
    // [XÁC SUẤT 68%]: 1-3 con cá lẻ nhảy đớp bóng nước
    const singleCount = Math.min(idleKois.length, 1 + Math.floor(Math.random() * 3));
    for (let i = 0; i < singleCount; i++) {
      const randIdx = Math.floor(Math.random() * idleKois.length);
      const fish = idleKois[randIdx];
      if (!fish.isJumping) {
        fish.isJumping = true;
        fish.jumpTime = 0;
        fish.jumpDuration = 1.15;
        fish.jumpHeight = 1.4 + Math.random() * 0.55;
      }
    }
  }
}

export function animateKoiSchool(scene, dt, time) {
  if (kois.length === 0) return;

  jumpTimer -= dt;
  if (jumpTimer <= 0) {
    rollJumpProbability();
    jumpTimer = 3.0 + Math.random() * 3.8;
  }

  kois.forEach(fish => {
    fish.angle += fish.speed * dt;
    const x = Math.cos(fish.angle) * fish.radius;
    const z = Math.sin(fish.angle) * fish.radius;

    const swimWave = Math.sin(time * 8 + fish.phase);
    const heading = fish.speed > 0 ? -fish.angle - Math.PI / 2 : -fish.angle + Math.PI / 2;
    fish.mesh.rotation.y = heading + swimWave * 0.09;

    const tailSpeed = fish.isJumping ? 25 : 9.5;
    fish.tail.rotation.y = Math.sin(time * tailSpeed + fish.phase) * 0.48;
    fish.leftFin.rotation.z = Math.sin(time * 6 + fish.phase) * 0.25;
    fish.rightFin.rotation.z = -Math.sin(time * 6 + fish.phase) * 0.25;

    if (fish.isJumping) {
      const prevTime = fish.jumpTime;
      fish.jumpTime += dt;

      if (fish.jumpTime < 0) {
        fish.mesh.position.set(x, fish.baseDepth, z);
        return;
      }

      const progress = fish.jumpTime / fish.jumpDuration;

      if (progress >= 1.0) {
        fish.isJumping = false;
        fish.mesh.rotation.z = 0;
        fish.mesh.position.set(x, fish.baseDepth, z);
        spawnWaterRipple(scene, x, z, true);
        if (onSplashCallback) onSplashCallback(0.7);
      } else {
        const arc = Math.sin(progress * Math.PI);
        const y = fish.baseDepth + arc * (fish.jumpHeight - fish.baseDepth);
        fish.mesh.position.set(x, y, z);

        const pitch = Math.cos(progress * Math.PI) * 0.85;
        fish.mesh.rotation.z = pitch;

        if (prevTime < fish.jumpDuration * 0.15 && fish.jumpTime >= fish.jumpDuration * 0.15) {
          spawnWaterRipple(scene, x, z, false);
          if (onSplashCallback) onSplashCallback(0.45);
        }
      }
    } else {
      const bobY = fish.baseDepth + Math.sin(time * 2.2 + fish.phase) * 0.05;
      fish.mesh.position.set(x, bobY, z);
      fish.mesh.rotation.z = 0;
    }
  });

  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.age += dt;
    if (r.age >= r.maxAge) {
      scene.remove(r.mesh);
      r.mesh.geometry.dispose();
      r.mesh.material.dispose();
      ripples.splice(i, 1);
    } else {
      const p = r.age / r.maxAge;
      const scale = 1 + p * 6.5;
      r.mesh.scale.set(scale, scale, 1);
      r.mesh.material.opacity = (1 - p) * 0.65;
    }
  }
}
