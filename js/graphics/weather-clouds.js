// --- NHÁNH ĐỒ HỌA 6: MÂY ĐA TẦNG QUY MÔ LỚN (TỈ LỆ 1 CÂY = 500 NGƯỜI) ---

const cloudGroups = [];

function createFluffyCloud(scale = 1, puffCount = 7, opacity = 0.88) {
  const cloud = new THREE.Group();
  const puffGeo = new THREE.DodecahedronGeometry(3.8, 2);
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
    const spreadX = (i - (puffCount - 1) / 2) * 3.8 * scale;
    const spreadY = Math.sin((i / puffCount) * Math.PI) * 2.0 * scale + (Math.random() - 0.5) * 0.7;
    const spreadZ = (Math.random() - 0.5) * 3.5 * scale;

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

  const largeConfigs = [
    { x: -45, y: 68.0, z: -55, scale: 2.2, speed: 0.85 },
    { x: 52, y: 74.0, z: -65, scale: 2.4, speed: 0.70 }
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
      limitX: 175
    });
  });

  const smallConfigs = [
    { x: -75, y: 48.0, z: -38, scale: 1.05, speed: 1.25 },
    { x: -18, y: 52.0, z: -32, scale: 1.15, speed: 1.05 },
    { x: 26, y: 46.0, z: -42, scale: 1.0, speed: 1.35 },
    { x: 82, y: 54.0, z: -35, scale: 1.1, speed: 1.15 },
    { x: -4, y: 58.0, z: -58, scale: 1.05, speed: 0.95 }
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
      limitX: 165
    });
  });
}

export function animateClouds(dt, time, windStrength) {
  const windBoost = 1 + windStrength * 6;
  cloudGroups.forEach(c => {
    c.mesh.position.x += c.speed * windBoost * dt;
    c.mesh.position.y = c.baseY + Math.sin(time * 0.6 + c.phase) * 0.75;

    if (c.mesh.position.x > c.limitX) {
      c.mesh.position.x = -c.limitX;
    }
  });
}
