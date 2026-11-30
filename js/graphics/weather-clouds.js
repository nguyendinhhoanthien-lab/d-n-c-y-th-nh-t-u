// --- NHÁNH ĐỒ HỌA 6: HỆ THỐNG MÂY ĐA TẦNG & ĐỔ BÓNG THEO HƯỚNG MẶT TRỜI ---

const cloudGroups = [];

function createFluffyCloud(scale = 1, puffCount = 7, opacity = 0.88) {
  const cloud = new THREE.Group();
  const puffGeo = new THREE.DodecahedronGeometry(1.4, 2);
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
    const spreadX = (i - (puffCount - 1) / 2) * 1.35 * scale;
    const spreadY = Math.sin((i / puffCount) * Math.PI) * 0.75 * scale + (Math.random() - 0.5) * 0.3;
    const spreadZ = (Math.random() - 0.5) * 1.4 * scale;

    const pScale = scale * (0.75 + Math.sin((i / puffCount) * Math.PI) * 0.55);
    puff.position.set(spreadX, spreadY, spreadZ);
    puff.scale.set(pScale * 1.25, pScale * 0.78, pScale);

    // Bật đổ bóng thực tế từ mây xuống núi và hồ
    puff.castShadow = true;
    puff.receiveShadow = true;
    cloud.add(puff);
  }

  return cloud;
}

export function initLayeredClouds(scene) {
  cloudGroups.length = 0;

  // TẦNG 1: 2 Tảng mây lớn bồng bềnh tầng cao
  const largeConfigs = [
    { x: -16, y: 21, z: -12, scale: 2.3, speed: 0.28 },
    { x: 18, y: 23, z: -16, scale: 2.5, speed: 0.22 }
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
      limitX: 48
    });
  });

  // TẦNG 2: 5 Đám mây nhỏ lững lờ tầng thấp hơn (tạo chiều sâu không gian)
  const smallConfigs = [
    { x: -24, y: 14.5, z: 6, scale: 1.05, speed: 0.42 },
    { x: -6, y: 15.8, z: -8, scale: 1.15, speed: 0.36 },
    { x: 10, y: 13.8, z: 9, scale: 0.95, speed: 0.48 },
    { x: 25, y: 15.2, z: -3, scale: 1.1, speed: 0.38 },
    { x: 2, y: 16.5, z: 16, scale: 1.0, speed: 0.44 }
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
      limitX: 45
    });
  });
}

export function animateClouds(dt, time, windStrength) {
  const windBoost = 1 + windStrength * 6;
  cloudGroups.forEach(c => {
    c.mesh.position.x += c.speed * windBoost * dt;
    c.mesh.position.y = c.baseY + Math.sin(time * 0.6 + c.phase) * 0.25;

    // Trôi hết bên phải thì vòng lại mượt mà từ bên trái
    if (c.mesh.position.x > c.limitX) {
      c.mesh.position.x = -c.limitX;
    }
  });
}
