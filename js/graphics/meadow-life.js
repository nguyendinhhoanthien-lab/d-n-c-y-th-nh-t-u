// --- NHÁNH ĐỒ HỌA 7: ĐÀN BÒ, CỪU GẶM CỎ & CÁNH HOA RƠI ĐỌNG TRÊN ĐẤT ---

const animals = [];
const settledPetals = [];
let petalSpawnTimer = 0;

// Dựng mô hình Bò sữa 3D dễ thương
function createCowMesh(scale = 1) {
  const cow = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.6 });

  // Thân bò
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.34), whiteMat);
  body.position.y = 0.36;
  body.castShadow = true;
  body.receiveShadow = true;
  cow.add(body);

  // Đốm đen trên thân
  const spot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.35), spotMat);
  spot.position.set(0.05, 0.42, 0);
  cow.add(spot);

  // Đầu & mõm bò (gắn khớp cổ để cúi gặm cỏ)
  const headPivot = new THREE.Group();
  headPivot.position.set(0.32, 0.44, 0);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.22), whiteMat);
  head.position.set(0.1, 0, 0);
  head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.18), pinkMat);
  snout.position.set(0.22, -0.04, 0);

  // Cặp sừng nhỏ
  const hornGeo = new THREE.ConeGeometry(0.025, 0.09, 6);
  [-0.08, 0.08].forEach(z => {
    const horn = new THREE.Mesh(hornGeo, new THREE.MeshStandardMaterial({ color: 0xfef08a }));
    horn.position.set(0.08, 0.14, z);
    headPivot.add(horn);
  });

  headPivot.add(head, snout);
  cow.add(headPivot);

  // 4 chân bò
  const legGeo = new THREE.CylinderGeometry(0.04, 0.035, 0.24, 6);
  const legCoords = [[0.2, 0.12], [0.2, -0.12], [-0.2, 0.12], [-0.2, -0.12]];
  const legs = legCoords.map(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, whiteMat);
    leg.position.set(lx, 0.12, lz);
    leg.castShadow = true;
    cow.add(leg);
    return leg;
  });

  cow.scale.setScalar(scale);
  return { mesh: cow, headPivot, legs };
}

// Dựng mô hình Cừu bông 3D
function createSheepMesh(scale = 1) {
  const sheep = new THREE.Group();
  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.95 });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });

  // Thân len xù bồng bềnh từ nhiều khối cầu
  const woolGroup = new THREE.Group();
  woolGroup.position.y = 0.28;
  const offsets = [[0, 0, 0, 0.22], [0.12, 0.03, 0.06, 0.17], [-0.12, 0.02, -0.05, 0.18], [0.04, 0.06, -0.06, 0.16]];
  offsets.forEach(([ox, oy, oz, r]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), woolMat);
    puff.position.set(ox, oy, oz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    woolGroup.add(puff);
  });
  sheep.add(woolGroup);

  // Đầu cừu
  const headPivot = new THREE.Group();
  headPivot.position.set(0.22, 0.32, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), faceMat);
  head.scale.set(1.3, 1.0, 0.95);
  head.position.set(0.08, 0, 0);
  head.castShadow = true;
  headPivot.add(head);
  sheep.add(headPivot);

  // 4 chân cừu
  const legGeo = new THREE.CylinderGeometry(0.028, 0.024, 0.18, 6);
  const legCoords = [[0.12, 0.09], [0.12, -0.09], [-0.12, 0.09], [-0.12, -0.09]];
  const legs = legCoords.map(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, faceMat);
    leg.position.set(lx, 0.09, lz);
    leg.castShadow = true;
    sheep.add(leg);
    return leg;
  });

  sheep.scale.setScalar(scale);
  return { mesh: sheep, headPivot, legs };
}

export function initMeadowLife(scene) {
  animals.length = 0;

  // Thả 3 con Bò (2 bò lớn, 1 bê con) & 4 con Cừu lên bãi cỏ quanh gốc cây
  const herd = [
    { type: 'cow', scale: 0.95, x: 2.3, z: 1.8 },
    { type: 'cow', scale: 0.85, x: -2.6, z: 1.5 },
    { type: 'cow', scale: 0.62, x: 1.8, z: 2.4 }, // Bê con
    { type: 'sheep', scale: 0.95, x: -1.9, z: -2.1 },
    { type: 'sheep', scale: 0.9, x: 2.5, z: -1.6 },
    { type: 'sheep', scale: 0.72, x: -2.4, z: -1.5 }, // Cừu non
    { type: 'sheep', scale: 0.88, x: 0.6, z: 3.1 }
  ];

  herd.forEach(item => {
    const model = item.type === 'cow' ? createCowMesh(item.scale) : createSheepMesh(item.scale);
    model.mesh.position.set(item.x, 0.24, item.z);
    model.mesh.rotation.y = Math.random() * Math.PI * 2;
    scene.add(model.mesh);

    animals.push({
      ...model,
      targetX: item.x,
      targetZ: item.z,
      state: 'graze', // 'walk' hoặc 'graze'
      stateTimer: 1 + Math.random() * 3,
      speed: item.type === 'cow' ? 0.35 : 0.45,
      phase: Math.random() * Math.PI * 2
    });
  });
}

// Sinh cánh hoa Tử Đằng đọng lại trên thảm cỏ dưới gốc cây
function spawnGroundPetal(scene) {
  const petalGeo = new THREE.CircleGeometry(0.065 + Math.random() * 0.035, 6);
  petalGeo.rotateX(-Math.PI / 2);

  const colors = [0xd8b4fe, 0xe879f9, 0xf0abfc, 0xc084fc];
  const color = colors[Math.floor(Math.random() * colors.length)];

  const petalMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(petalGeo, petalMat);
  // Rơi rải rác trong bán kính tán cây Tử Đằng (0.6m -> 4.2m)
  const angle = Math.random() * Math.PI * 2;
  const dist = 0.65 + Math.random() * 3.5;
  mesh.position.set(Math.cos(angle) * dist, 0.255, Math.sin(angle) * dist);
  mesh.rotation.y = Math.random() * Math.PI * 2;

  scene.add(mesh);
  settledPetals.push({
    mesh,
    age: 0,
    maxAge: 10 + Math.random() * 5 // Đọng lại trên đất từ 10 - 15 giây rồi mới tan biến
  });
}

export function animateMeadowLife(scene, dt, time) {
  // 1. Điều khiển đàn bò & cừu đi dạo trong phạm vi bãi cỏ (bán kính 1.3m -> 4.3m)
  animals.forEach(a => {
    a.stateTimer -= dt;

    if (a.state === 'graze') {
      // Cúi đầu gặm cỏ nhịp nhàng
      a.headPivot.rotation.z = -0.45 + Math.sin(time * 4 + a.phase) * 0.12;
      a.legs.forEach(leg => (leg.rotation.z = 0));

      if (a.stateTimer <= 0) {
        a.state = 'walk';
        a.stateTimer = 2.5 + Math.random() * 3.5;
        // Chọn điểm đến ngẫu nhiên trên bãi cỏ xanh (tránh đâm vào gốc cây hoặc rơi xuống hồ)
        const angle = Math.random() * Math.PI * 2;
        const r = 1.4 + Math.random() * 2.8;
        a.targetX = Math.cos(angle) * r;
        a.targetZ = Math.sin(angle) * r;
      }
    } else {
      // Ngẩng đầu bước đi
      a.headPivot.rotation.z = Math.sin(time * 5 + a.phase) * 0.08;
      const dx = a.targetX - a.mesh.position.x;
      const dz = a.targetZ - a.mesh.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < 0.15 || a.stateTimer <= 0) {
        a.state = 'graze';
        a.stateTimer = 3.0 + Math.random() * 4.5;
      } else {
        const targetAngle = Math.atan2(-dz, dx);
        a.mesh.rotation.y = targetAngle;
        a.mesh.position.x += (dx / dist) * a.speed * dt;
        a.mesh.position.z += (dz / dist) * a.speed * dt;

        // Bước chân lạch bạch
        a.legs.forEach((leg, idx) => {
          const dir = idx % 2 === 0 ? 1 : -1;
          leg.rotation.z = Math.sin(time * 8 + a.phase) * 0.35 * dir;
        });
      }
    }
  });

  // 2. Cánh hoa rơi xuống đất, lưu lại thành thảm hoa tím rồi mờ dần
  petalSpawnTimer -= dt;
  if (petalSpawnTimer <= 0 && settledPetals.length < 160) {
    spawnGroundPetal(scene);
    petalSpawnTimer = 0.12; // Liên tục có cánh hoa mới chạm đất
  }

  for (let i = settledPetals.length - 1; i >= 0; i--) {
    const p = settledPetals[i];
    p.age += dt;
    if (p.age >= p.maxAge) {
      scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
      settledPetals.splice(i, 1);
    } else if (p.age > p.maxAge - 2.5) {
      // 2.5 giây cuối mờ dần rồi tan vào đất
      p.mesh.material.opacity = ((p.maxAge - p.age) / 2.5) * 0.9;
    }
  }
}
