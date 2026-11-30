// --- NHÁNH ĐỒ HỌA 5: ĐÀN 16 CÁ KOI 3D ĐIÊU KHẮC (TỈ LỆ 1 CÂY = 500 NGƯỜI) ---

const kois = [];
const ripples = [];
let jumpTimer = 2.5;
let onSplashCallback = null;

function createKoiSkinTexture(baseHex, spotHex1, spotHex2 = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);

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

  return new THREE.CanvasTexture(canvas);
}

function createDetailedKoiMesh(skinTex, finColorHex) {
  const fishGroup = new THREE.Group();

  const profile = [
    new THREE.Vector2(0.001, 0.62),
    new THREE.Vector2(0.11, 0.54),
    new THREE.Vector2(0.185, 0.36),
    new THREE.Vector2(0.21, 0.14),
    new THREE.Vector2(0.17, -0.12),
    new THREE.Vector2(0.105, -0.35),
    new THREE.Vector2(0.052, -0.55),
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

  const finMat = new THREE.MeshStandardMaterial({
    color: finColorHex,
    emissive: finColorHex,
    emissiveIntensity: 0.15,
    roughness: 0.35,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide
  });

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

  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.15, 0);
  dorsalShape.quadraticCurveTo(-0.04, 0.18, -0.30, 0.12);
  dorsalShape.lineTo(-0.26, 0);
  const dorsalFin = new THREE.Mesh(new THREE.ShapeGeometry(dorsalShape), finMat);
  dorsalFin.position.set(0, 0.15, 0);
  fishGroup.add(dorsalFin);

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
  tailSpread.rotation.x = 0.38;
  tailPivot.add(tailMain, tailSpread);
  fishGroup.add(tailPivot);

  return { fishGroup, tailPivot, leftFin, rightFin };
}

export function initKoiSchool(scene, onSplash) {
  onSplashCallback = onSplash;
  kois.length = 0;
  const count = 16;

  const varieties = [
    { tex: createKoiSkinTexture('#ffffff', '#ef4444'), fin: 0xffffff },
    { tex: createKoiSkinTexture('#ffffff', '#dc2626', '#0f172a'), fin: 0xf8fafc },
    { tex: createKoiSkinTexture('#f59e0b', '#fef08a'), fin: 0xfde047 },
    { tex: createKoiSkinTexture('#1e293b', '#f97316', '#ffffff'), fin: 0xfdba74 },
    { tex: createKoiSkinTexture('#93c5fd', '#ef4444', '#1e3a8a'), fin: 0xe0f2fe }
  ];

  for (let i = 0; i < count; i++) {
    const v = varieties[i % varieties.length];
    const { fishGroup, tailPivot, leftFin, rightFin } = createDetailedKoiMesh(v.tex, v.fin);

    // Cá chép Koi khổng lồ hồ thiêng (1.65m -> 2.8m) nổi bật trên đầm hồ 270m
    const scale = 1.65 + (i % 5) * 0.28;
    fishGroup.scale.setScalar(scale);

    // Quỹ đạo bơi cách đảo 26m ra ngoài hồ (từ 31m đến 62m)
    const ring = i % 5;
    const radius = 31.5 + ring * 7.2 + (Math.random() * 2.5);
    const angle = (i / count) * Math.PI * 2 + ring * 0.4;
    const baseDepth = -0.55 - (i % 3) * 0.45;

    scene.add(fishGroup);
    kois.push({
      mesh: fishGroup,
      tail: tailPivot,
      leftFin,
      rightFin,
      angle,
      radius,
      baseDepth,
      speed: (0.09 + Math.random() * 0.08) * (ring % 2 === 0 ? 1 : -1),
      phase: Math.random() * Math.PI * 2,
      isJumping: false,
      jumpTime: 0,
      jumpDuration: 1.35,
      jumpHeight: 4.2
    });
  }
}

function spawnWaterRipple(scene, x, z, isBig = false) {
  const geo = new THREE.RingGeometry(0.45, 0.85, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: isBig ? 0.85 : 0.65,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 0.08, z);
  scene.add(mesh);
  ripples.push({ mesh, age: 0, maxAge: isBig ? 2.4 : 1.7 });
}

function rollJumpProbability() {
  const idleKois = kois.filter(k => !k.isJumping);
  if (idleKois.length === 0) return;

  const roll = Math.random();

  if (roll < 0.07) {
    kois.forEach((fish, idx) => {
      fish.isJumping = true;
      fish.jumpTime = -(idx * 0.035);
      fish.jumpDuration = 1.65;
      fish.jumpHeight = 5.5 + Math.random() * 1.8;
    });
  } else if (roll < 0.32) {
    const groupSize = Math.min(idleKois.length, 4 + Math.floor(Math.random() * 3));
    for (let i = 0; i < groupSize; i++) {
      const fish = idleKois[i];
      fish.isJumping = true;
      fish.jumpTime = -(i * 0.1);
      fish.jumpDuration = 1.45;
      fish.jumpHeight = 4.2 + Math.random() * 1.4;
    }
  } else {
    const singleCount = Math.min(idleKois.length, 1 + Math.floor(Math.random() * 3));
    for (let i = 0; i < singleCount; i++) {
      const randIdx = Math.floor(Math.random() * idleKois.length);
      const fish = idleKois[randIdx];
      if (!fish.isJumping) {
        fish.isJumping = true;
        fish.jumpTime = 0;
        fish.jumpDuration = 1.3;
        fish.jumpHeight = 3.2 + Math.random() * 1.2;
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
      const bobY = fish.baseDepth + Math.sin(time * 2.2 + fish.phase) * 0.12;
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
      const scale = 1 + p * 7.5;
      r.mesh.scale.set(scale, scale, 1);
      r.mesh.material.opacity = (1 - p) * 0.65;
    }
  }
}
