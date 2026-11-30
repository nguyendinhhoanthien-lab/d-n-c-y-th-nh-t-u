// --- NHÁNH ĐỒ HỌA 6: MÂY ĐA TẦNG & ĐỔ BÓNG THẲNG HÀNG TRỤC MẶT TRỜI ---

const cloudGroups = [];

function createFluffyCloud(scale = 1, puffCount = 7, opacity = 0.88) {
  const cloud = new THREE.Group();
  const puffGeo = new THREE.DodecahedronGeometry(1.35, 2);
  const puffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.12,
    roughness: 0.9,
    transparent: true,
    opacity
  });

  for (let i = 0; i < puffCount; i++) {
    const puff = new THREE.Mesh(puffGeo, puffMat);
    const spreadX = (i - (puffCount - 1) / 2) * 1.3 * scale;
    const spreadY = Math.sin((i / puffCount) * Math.PI) * 0.7 * scale + (Math.random() - 0.5) * 0.25;
    const spreadZ = (Math.random() - 0.5) * 1.2 * scale;

    const pScale = scale * (0.75 + Math.sin((i / puffCount) * Math.PI) * 0.5);
    puff.position.set(spreadX, spreadY, spreadZ);
    puff.scale.set(pScale * 1.25, pScale * 0.75, pScale);

    puff.castShadow = true;
    puff.receiveShadow = true;
    cloud.add(puff);
  }

  return cloud;
}

export function initLayeredClouds(scene) {
  cloudGroups.length = 0;

  // Mặt Trời nằm ở z = -24, y ~ 18..28, chiếu xuyên qua gốc cây (z = 0) về phía trước (z > 0).
  // Vì vậy các đám mây được đặt dọc theo hành lang z = -16 đến -6 để bóng mây đổ thẳng xuống đỉnh núi, mặt hồ và bãi cỏ!

  // TẦNG 1: 2 Tảng mây lớn tầng cao
  const largeConfigs = [
    { x: -12, y: 17.5, z: -14, scale: 2.1, speed: 0.25 },
    { x: 14, y: 19.0, z: -16, scale: 2.3, speed: 0.20 }
  ];

  largeConfigs.forEach(cfg => {
    const cloud = createFluffyCloud(cfg.scale, 9, 0.86);
    cloud.position.set(cfg.x, cfg.y, cfg.z);
    scene.add(cloud);
    cloudGroups.push({
      mesh: cloud,
      speed: cfg.speed,
      baseY: cfg.y,
      phase: Math.random() * Math.PI * 2,
      limitX: 46
    });
  });

  // TẦNG 2: 5 Đám mây nhỏ tầng thấp hơn
  const smallConfigs = [
    { x: -20, y: 12.5, z: -10, scale: 1.0, speed: 0.38 },
    { x: -5, y: 13.5, z: -8, scale: 1.1, speed: 0.32 },
    { x: 7, y: 12.0, z: -11, scale: 0.95, speed: 0.42 },
    { x: 22, y: 13.8, z: -9, scale: 1.05, speed: 0.35 },
    { x: -1, y: 14.5, z: -15, scale: 1.0, speed: 0.30 }
  ];

  smallConfigs.forEach(cfg => {
    const cloud = createFluffyCloud(cfg.scale, 6, 0.76);
    cloud.position.set(cfg.x, cfg.y, cfg.z);
    scene.add(cloud);
    cloudGroups.push({
      mesh: cloud,
      speed: cfg.speed,
      baseY: cfg.y,
      phase: Math.random() * Math.PI * 2,
      limitX: 44
    });
  });
}

export function animateClouds(dt, time, windStrength) {
  const windBoost = 1 + windStrength * 6;
  cloudGroups.forEach(c => {
    c.mesh.position.x += c.speed * windBoost * dt;
    c.mesh.position.y = c.baseY + Math.sin(time * 0.6 + c.phase) * 0.22;

    if (c.mesh.position.x > c.limitX) {
      c.mesh.position.x = -c.limitX;
    }
  });
}
