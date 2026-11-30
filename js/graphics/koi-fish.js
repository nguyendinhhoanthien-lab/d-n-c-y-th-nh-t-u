// --- NHÁNH ĐỒ HỌA 5: ĐÀN CÁ KOI 3D & CƠ CHẾ XÁC SUẤT NHẢY MẶT HỒ ---

const kois = [];
const ripples = [];
let jumpTimer = 3.0; // Đếm ngược đến lần gieo xúc xắc nhảy tiếp theo
let onSplashCallback = null;

export function initKoiSchool(scene, onSplash) {
  onSplashCallback = onSplash;
  const count = 8;

  const patterns = [
    { body: 0xffffff, spot: 0xef4444 }, // Kohaku (Trắng đỏ)
    { body: 0xf97316, spot: 0xfef08a }, // Yamabuki (Cam vàng)
    { body: 0xffffff, spot: 0x1e293b }, // Shiro Utsuri (Trắng đen)
    { body: 0xdc2626, spot: 0xffffff }  // Tancho (Đỏ trắng)
  ];

  for (let i = 0; i < count; i++) {
    const scheme = patterns[i % patterns.length];
    const fishGroup = new THREE.Group();

    // Thân cá thuôn dài
    const bodyGeo = new THREE.SphereGeometry(0.22, 12, 10);
    bodyGeo.scale(2.3, 0.75, 0.85);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: scheme.body,
      roughness: 0.35,
      metalness: 0.1
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    fishGroup.add(bodyMesh);

    // Đốm màu trên lưng cá
    const spotGeo = new THREE.SphereGeometry(0.15, 8, 8);
    spotGeo.scale(1.6, 0.6, 0.88);
    const spotMat = new THREE.MeshStandardMaterial({ color: scheme.spot, roughness: 0.4 });
    const spotMesh = new THREE.Mesh(spotGeo, spotMat);
    spotMesh.position.set(0.08, 0.05, 0);
    fishGroup.add(spotMesh);

    // Đuôi cá xòe mềm mại để vẫy
    const tailGroup = new THREE.Group();
    tailGroup.position.set(-0.46, 0, 0);
    const tailGeo = new THREE.ConeGeometry(0.22, 0.45, 4);
    tailGeo.rotateZ(Math.PI / 2);
    tailGeo.scale(1, 1.3, 0.2);
    const tailMesh = new THREE.Mesh(tailGeo, spotMat);
    tailMesh.position.set(-0.18, 0, 0);
    tailGroup.add(tailMesh);
    fishGroup.add(tailGroup);

    const radius = 3.2 + (i % 4) * 1.45;
    const angle = (i / count) * Math.PI * 2;
    const baseDepth = -0.35 - (i % 3) * 0.22;

    scene.add(fishGroup);
    kois.push({
      mesh: fishGroup,
      tail: tailGroup,
      angle,
      radius,
      baseDepth,
      speed: (0.28 + Math.random() * 0.18) * (i % 2 === 0 ? 1 : -1),
      phase: Math.random() * Math.PI * 2,
      // Trạng thái nhảy parabol
      isJumping: false,
      jumpTime: 0,
      jumpDuration: 1.2,
      jumpHeight: 1.8
    });
  }
}

// Tạo vòng sóng lan tỏa khi cá phá mặt nước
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

// Gieo xúc xắc xác suất nhảy của đàn cá
function rollJumpProbability() {
  const idleKois = kois.filter(k => !k.isJumping);
  if (idleKois.length === 0) return;

  const roll = Math.random(); // 0.0 -> 1.0

  if (roll < 0.06) {
    // [XÁC SUẤT HIẾM 6%]: CẢ ĐÀN CÁ CÙNG NHẢY LÊN MỘT LÚC!
    kois.forEach((fish, idx) => {
      fish.isJumping = true;
      fish.jumpTime = -(idx * 0.04); // Lệch nhau 0.04s tạo hiệu ứng làn sóng đồng loạt cực đẹp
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
    // [XÁC SUẤT 72%]: 1-2 con cá lẻ nhảy lên đớp bóng trăng/nắng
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

  // Đếm ngược gieo xúc xắc
  jumpTimer -= dt;
  if (jumpTimer <= 0) {
    rollJumpProbability();
    jumpTimer = 3.5 + Math.random() * 4.0; // Cứ 3.5 - 7.5 giây lại gieo xác suất 1 lần
  }

  kois.forEach(fish => {
    // Bơi vòng quanh hồ
    fish.angle += fish.speed * dt;
    const x = Math.cos(fish.angle) * fish.radius;
    const z = Math.sin(fish.angle) * fish.radius;

    // Hướng đầu cá theo tiếp tuyến đường tròn
    const heading = fish.speed > 0 ? -fish.angle - Math.PI / 2 : -fish.angle + Math.PI / 2;
    fish.mesh.rotation.y = heading;

    // Vẫy đuôi nhịp nhàng
    const tailSpeed = fish.isJumping ? 24 : 9;
    fish.tail.rotation.y = Math.sin(time * tailSpeed + fish.phase) * 0.42;

    if (fish.isJumping) {
      const prevTime = fish.jumpTime;
      fish.jumpTime += dt;

      if (fish.jumpTime < 0) {
        fish.mesh.position.set(x, fish.baseDepth, z);
        return;
      }

      const progress = fish.jumpTime / fish.jumpDuration;

      if (progress >= 1.0) {
        // Kết thúc cú nhảy, lặn xuống hồ
        fish.isJumping = false;
        fish.mesh.rotation.z = 0;
        fish.mesh.position.set(x, fish.baseDepth, z);
        spawnWaterRipple(scene, x, z, true);
        if (onSplashCallback) onSplashCallback(0.7);
      } else {
        // Quỹ đạo Parabol: y = baseDepth -> +jumpHeight -> baseDepth
        const arc = Math.sin(progress * Math.PI);
        const y = fish.baseDepth + arc * (fish.jumpHeight - fish.baseDepth);
        fish.mesh.position.set(x, y, z);

        // Chúi mũi lên khi bay lên và chúc mũi xuống khi rơi xuống nước
        const pitch = Math.cos(progress * Math.PI) * 0.85;
        fish.mesh.rotation.z = fish.speed > 0 ? pitch : -pitch;

        // Tạo sóng & âm thanh ngay khoảnh khắc phá mặt nước (y ~ 0)
        if (prevTime < fish.jumpDuration * 0.15 && fish.jumpTime >= fish.jumpDuration * 0.15) {
          spawnWaterRipple(scene, x, z, false);
          if (onSplashCallback) onSplashCallback(0.45);
        }
      }
    } else {
      const bobY = fish.baseDepth + Math.sin(time * 2.2 + fish.phase) * 0.06;
      fish.mesh.position.set(x, bobY, z);
      fish.mesh.rotation.z = 0;
    }
  });

  // Cập nhật các vòng sóng lan tỏa trên mặt nước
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
