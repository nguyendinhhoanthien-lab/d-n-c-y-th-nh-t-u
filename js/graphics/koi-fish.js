// --- NHÁNH ĐỒ HỌA 5: ĐÀN CÁ KOI 3D ĐIÊU KHẮC & CƠ CHẾ XÁC SUẤT NHẢY MẶT HỒ ---

const kois = [];
const ripples = [];
let jumpTimer = 3.0;
let onSplashCallback = null;

// Tạo vân hoa văn loang nghệ thuật trên da cá Koi (Canvas Texture)
function createKoiSkinTexture(baseHex, spotHex1, spotHex2 = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Màu nền da cá
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);

  // Vẽ các mảng màu loang tự nhiên dọc sống lưng
  ctx.fillStyle = spotHex1;
  for (let i = 0; i < 5; i++) {
    const cx = 35 + i * 44 + (Math.random() - 0.5) * 16;
    const cy = 64 + (Math.random() - 0.5) * 28;
    const rx = 18 + Math.random() * 14;
    const ry = 14 + Math.random() * 12;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (Math.random() - 0.5) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thêm điểm mực đen (Sumi) nếu là dòng Sanke / Showa
  if (spotHex2) {
    ctx.fillStyle = spotHex2;
    for (let j = 0; j < 4; j++) {
      const cx = 50 + j * 48 + (Math.random() - 0.5) * 20;
      const cy = 64 + (Math.random() - 0.5) * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 8 + Math.random() * 6, 6 + Math.random() * 5, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hiệu ứng ánh vảy mịn
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let x = 0; x < 256; x += 8) {
    for (let y = 0; y < 128; y += 8) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

// Dựng hình khối 3D chi tiết của 1 chú cá Koi
function createDetailedKoiMesh(skinTex, finColorHex) {
  const fishGroup = new THREE.Group();

  // 1. Thân cá điêu khắc thuôn mượt (LatheGeometry từ đầu -> bụng -> cuống đuôi)
  const profile = [
    new THREE.Vector2(0.001, 0.52),  // Chóp mũi
    new THREE.Vector2(0.085, 0.46),  // Đầu
    new THREE.Vector2(0.145, 0.32),  // Mang cá
    new THREE.Vector2(0.165, 0.14),  // Phần bụng nở nhất
    new THREE.Vector2(0.135, -0.08), // Thân giữa
    new THREE.Vector2(0.085, -0.28), // Thân sau thuôn dần
    new THREE.Vector2(0.042, -0.45), // Cuống đuôi
    new THREE.Vector2(0.001, -0.48)
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 20);
  bodyGeo.rotateZ(-Math.PI / 2); // Xoay đầu hướng về trục +X
  bodyGeo.scale(1.0, 0.92, 0.72); // Hơi dẹt hai bên hông như cá thật

  const bodyMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    roughness: 0.28,
    metalness: 0.12
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  fishGroup.add(bodyMesh);

  // 2. Đôi mắt cá có con ngươi đen & viền vàng
  const eyeGeo = new THREE.SphereGeometry(0.026, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const rimGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  [-1, 1].forEach(side => {
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(0.38, 0.035, side * 0.068);
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.388, 0.038, side * 0.072);
    fishGroup.add(rim, eye);

    // Râu mép cá chép
    const whiskerGeo = new THREE.CylinderGeometry(0.004, 0.001, 0.09, 4);
    whiskerGeo.rotateZ(Math.PI / 3);
    const whisker = new THREE.Mesh(whiskerGeo, new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    whisker.position.set(0.47, -0.03, side * 0.045);
    whisker.rotation.y = side * 0.4;
    fishGroup.add(whisker);
  });

  // Chất liệu vây lụa bán trong suốt
  const finMat = new THREE.MeshStandardMaterial({
    color: finColorHex,
    roughness: 0.4,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide
  });

  // 3. Cặp vây ngực xòe hai bên
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(-0.08, 0.18, -0.24, 0.14);
  pecShape.quadraticCurveTo(-0.22, 0.04, -0.06, -0.02);
  const pecGeo = new THREE.ShapeGeometry(pecShape);
  pecGeo.rotateX(Math.PI / 2);

  const leftFin = new THREE.Mesh(pecGeo, finMat);
  leftFin.position.set(0.22, -0.04, 0.09);
  leftFin.rotation.y = -0.25;

  const rightFin = new THREE.Mesh(pecGeo, finMat);
  rightFin.scale.z = -1;
  rightFin.position.set(0.22, -0.04, -0.09);
  rightFin.rotation.y = 0.25;
  fishGroup.add(leftFin, rightFin);

  // 4. Vây lưng chạy dọc sống lưng
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.12, 0);
  dorsalShape.quadraticCurveTo(-0.02, 0.14, -0.24, 0.09);
  dorsalShape.lineTo(-0.22, 0);
  const dorsalGeo = new THREE.ShapeGeometry(dorsalShape);
  const dorsalFin = new THREE.Mesh(dorsalGeo, finMat);
  dorsalFin.position.set(0, 0.12, 0);
  fishGroup.add(dorsalFin);

  // 5. Đuôi lụa xòe mềm mại (gắn vào khớp xoay để vẫy)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.44, 0, 0);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.02);
  tailShape.quadraticCurveTo(-0.18, 0.24, -0.38, 0.18);
  tailShape.quadraticCurveTo(-0.30, 0.0, -0.36, -0.16);
  tailShape.quadraticCurveTo(-0.16, -0.18, 0, -0.02);
  const tailGeo = new THREE.ShapeGeometry(tailShape);
  const tailMesh = new THREE.Mesh(tailGeo, finMat);
  tailPivot.add(tailMesh);
  fishGroup.add(tailPivot);

  return { fishGroup, tailPivot, leftFin, rightFin };
}

export function initKoiSchool(scene, onSplash) {
  onSplashCallback = onSplash;
  const count = 8;

  const varieties = [
    { tex: createKoiSkinTexture('#ffffff', '#ef4444'), fin: 0xffffff },            // Kohaku (Trắng đỏ)
    { tex: createKoiSkinTexture('#ffffff', '#dc2626', '#1e293b'), fin: 0xf8fafc }, // Taisho Sanke (Trắng đỏ đen)
    { tex: createKoiSkinTexture('#f59e0b', '#fef08a'), fin: 0xfde68a },            // Yamabuki Ogon (Vàng kim)
    { tex: createKoiSkinTexture('#1e293b', '#ea580c', '#ffffff'), fin: 0xe2e8f0 }  // Showa Sanshoku (Đen đỏ trắng)
  ];

  for (let i = 0; i < count; i++) {
    const v = varieties[i % varieties.length];
    const { fishGroup, tailPivot, leftFin, rightFin } = createDetailedKoiMesh(v.tex, v.fin);

    // Kích thước cá lớn nhỏ tự nhiên
    const scale = 0.85 + (i % 3) * 0.18;
    fishGroup.scale.setScalar(scale);

    const radius = 3.2 + (i % 4) * 1.45;
    const angle = (i / count) * Math.PI * 2;
    const baseDepth = -0.32 - (i % 3) * 0.2;

    scene.add(fishGroup);
    kois.push({
      mesh: fishGroup,
      tail: tailPivot,
      leftFin,
      rightFin,
      angle,
      radius,
      baseDepth,
      speed: (0.26 + Math.random() * 0.16) * (i % 2 === 0 ? 1 : -1),
      phase: Math.random() * Math.PI * 2,
      isJumping: false,
      jumpTime: 0,
      jumpDuration: 1.2,
      jumpHeight: 1.8
    });
  }
}

function spawnWaterRipple(scene, x, z, isBig = false) {
  const geo = new THREE.RingGeometry(0.15, 0.28, 32);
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

  if (roll < 0.06) {
    // [XÁC SUẤT HIẾM 6%]: CẢ ĐÀN CÁ CÙNG NHẢY LÊN MỘT LÚC!
    kois.forEach((fish, idx) => {
      fish.isJumping = true;
      fish.jumpTime = -(idx * 0.04);
      fish.jumpDuration = 1.45;
      fish.jumpHeight = 2.4 + Math.random() * 0.7;
    });
  } else if (roll < 0.28) {
    // [XÁC SUẤT 22%]: Nhóm 3-4 con cùng nhảy
    const groupSize = Math.min(idleKois.length, 3 + Math.floor(Math.random() * 2));
    for (let i = 0; i < groupSize; i++) {
      const fish = idleKois[i];
      fish.isJumping = true;
      fish.jumpTime = -(i * 0.12);
      fish.jumpDuration = 1.25;
      fish.jumpHeight = 1.7 + Math.random() * 0.5;
    }
  } else {
    // [XÁC SUẤT 72%]: 1-2 con cá lẻ nhảy lên
    const singleCount = Math.min(idleKois.length, 1 + Math.floor(Math.random() * 2));
    for (let i = 0; i < singleCount; i++) {
      const randIdx = Math.floor(Math.random() * idleKois.length);
      const fish = idleKois[randIdx];
      if (!fish.isJumping) {
        fish.isJumping = true;
        fish.jumpTime = 0;
        fish.jumpDuration = 1.15;
        fish.jumpHeight = 1.4 + Math.random() * 0.5;
      }
    }
  }
}

export function animateKoiSchool(scene, dt, time) {
  if (kois.length === 0) return;

  jumpTimer -= dt;
  if (jumpTimer <= 0) {
    rollJumpProbability();
    jumpTimer = 3.5 + Math.random() * 4.0;
  }

  kois.forEach(fish => {
    fish.angle += fish.speed * dt;
    const x = Math.cos(fish.angle) * fish.radius;
    const z = Math.sin(fish.angle) * fish.radius;

    // Uốn lượn thân cá mềm mại theo nhịp bơi
    const swimWave = Math.sin(time * 8 + fish.phase);
    const heading = fish.speed > 0 ? -fish.angle - Math.PI / 2 : -fish.angle + Math.PI / 2;
    fish.mesh.rotation.y = heading + swimWave * 0.08;

    // Vẫy đuôi lụa và quạt vây ngực
    const tailSpeed = fish.isJumping ? 24 : 9;
    fish.tail.rotation.y = Math.sin(time * tailSpeed + fish.phase) * 0.45;
    fish.leftFin.rotation.z = Math.sin(time * 6 + fish.phase) * 0.22;
    fish.rightFin.rotation.z = -Math.sin(time * 6 + fish.phase) * 0.22;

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
