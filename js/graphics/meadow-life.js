// --- NHÁNH ĐỒ HỌA 7: ĐÀN BÒ, CỪU (NÉ VẬT CẢN, NGỦ ĐÊM) & CÁNH HOA ĐỌNG ĐẤT ---

const animals = [];
const settledPetals = [];
const sleepZParticles = [];
let petalSpawnTimer = 0;

function createCowMesh(scale = 1) {
  const cow = new THREE.Group();
  const bodyPivot = new THREE.Group(); // Khớp thân để hạ thấp khi nằm ngủ
  cow.add(bodyPivot);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.34), whiteMat);
  body.position.y = 0.36;
  body.castShadow = true;
  body.receiveShadow = true;
  bodyPivot.add(body);

  const spot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.35), spotMat);
  spot.position.set(0.05, 0.42, 0);
  bodyPivot.add(spot);

  const headPivot = new THREE.Group();
  headPivot.position.set(0.32, 0.44, 0);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.22), whiteMat);
  head.position.set(0.1, 0, 0);
  head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.18), pinkMat);
  snout.position.set(0.22, -0.04, 0);

  const hornGeo = new THREE.ConeGeometry(0.025, 0.09, 6);
  [-0.08, 0.08].forEach(z => {
    const horn = new THREE.Mesh(hornGeo, new THREE.MeshStandardMaterial({ color: 0xfef08a }));
    horn.position.set(0.08, 0.14, z);
    headPivot.add(horn);
  });

  headPivot.add(head, snout);
  bodyPivot.add(headPivot);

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
  return { mesh: cow, bodyPivot, headPivot, legs, standBodyY: 0 };
}

function createSheepMesh(scale = 1) {
  const sheep = new THREE.Group();
  const bodyPivot = new THREE.Group();
  sheep.add(bodyPivot);

  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.95 });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });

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
  bodyPivot.add(woolGroup);

  const headPivot = new THREE.Group();
  headPivot.position.set(0.22, 0.32, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), faceMat);
  head.scale.set(1.3, 1.0, 0.95);
  head.position.set(0.08, 0, 0);
  head.castShadow = true;
  headPivot.add(head);
  bodyPivot.add(headPivot);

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
  return { mesh: sheep, bodyPivot, headPivot, legs, standBodyY: 0 };
}

// Tạo sprite chữ "zZ" nhỏ bay lên khi thú ngủ ban đêm
function createSleepZSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 34px sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('zZ', 32, 32);
  const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0.85 });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.32, 0.32, 1);
  return sprite;
}

export function initMeadowLife(scene) {
  animals.length = 0;

  // Đặt vị trí ban đầu nằm hẳn ngoài vùng gốc cây và đá (bán kính >= 2.4m)
  const herd = [
    { type: 'cow', scale: 0.95, x: 2.7, z: 1.9 },
    { type: 'cow', scale: 0.85, x: -2.9, z: 1.7 },
    { type: 'cow', scale: 0.62, x: 2.2, z: 2.6 },
    { type: 'sheep', scale: 0.95, x: -2.3, z: -2.3 },
    { type: 'sheep', scale: 0.9, x: 2.8, z: -1.8 },
    { type: 'sheep', scale: 0.72, x: -2.7, z: -1.6 },
    { type: 'sheep', scale: 0.88, x: 0.4, z: 3.3 }
  ];

  herd.forEach(item => {
    const model = item.type === 'cow' ? createCowMesh(item.scale) : createSheepMesh(item.scale);
    model.mesh.position.set(item.x, 0.24, item.z);
    model.mesh.rotation.y = Math.random() * Math.PI * 2;
    scene.add(model.mesh);

    const zSprite = createSleepZSprite();
    zSprite.visible = false;
    scene.add(zSprite);

    animals.push({
      ...model,
      zSprite,
      targetX: item.x,
      targetZ: item.z,
      state: 'graze',
      stateTimer: 1 + Math.random() * 3,
      speed: item.type === 'cow' ? 0.34 : 0.42,
      phase: Math.random() * Math.PI * 2
    });
  });
}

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
  const angle = Math.random() * Math.PI * 2;
  const dist = 0.85 + Math.random() * 3.4;
  mesh.position.set(Math.cos(angle) * dist, 0.255, Math.sin(angle) * dist);
  mesh.rotation.y = Math.random() * Math.PI * 2;

  scene.add(mesh);
  settledPetals.push({
    mesh,
    age: 0,
    maxAge: 10 + Math.random() * 5
  });
}

export function animateMeadowLife(scene, dt, time, isNight = false) {
  const MIN_SAFE_RADIUS = 2.15; // Vùng cấm quanh gốc cây & mỏm đá (cấm đi xuyên qua)
  const MAX_ISLAND_RADIUS = 4.25; // Mé bờ cỏ đảo (cấm rơi xuống hồ)

  animals.forEach(a => {
    // CHẾ ĐỘ BAN ĐÊM: Tất cả bò và cừu nằm rạp xuống thảm cỏ ngủ say!
    if (isNight) {
      // Hạ thấp thân sát mặt cỏ, thu chân lại
      a.bodyPivot.position.y += (-0.16 - a.bodyPivot.position.y) * 4 * dt;
      a.bodyPivot.rotation.x += (0.18 - a.bodyPivot.rotation.x) * 4 * dt; // Nằm nghiêng nhẹ
      a.headPivot.rotation.z += (-0.52 - a.headPivot.rotation.z) * 4 * dt; // Gục đầu ngủ
      a.headPivot.rotation.y = Math.sin(time * 1.2 + a.phase) * 0.08;
      a.legs.forEach(leg => {
        leg.visible = false; // Thu gọn chân dưới bụng khi nằm
      });

      // Nhịp thở phập phồng khi ngủ
      const breathe = 1 + Math.sin(time * 2.2 + a.phase) * 0.025;
      a.bodyPivot.scale.set(1, breathe, breathe);

      // Hiện bong bóng "zZ" bay lên nhẹ nhàng
      a.zSprite.visible = true;
      const zCycle = (time * 0.45 + a.phase) % 1;
      a.zSprite.position.set(
        a.mesh.position.x + Math.sin(time * 2 + a.phase) * 0.08,
        a.mesh.position.y + 0.45 + zCycle * 0.55,
        a.mesh.position.z
      );
      a.zSprite.material.opacity = Math.sin(zCycle * Math.PI) * 0.85;
      return;
    }

    // CHẾ ĐỘ BAN NGÀY: Đứng dậy, đi dạo & gặm cỏ
    a.zSprite.visible = false;
    a.bodyPivot.position.y += (0 - a.bodyPivot.position.y) * 5 * dt;
    a.bodyPivot.rotation.x += (0 - a.bodyPivot.rotation.x) * 5 * dt;
    a.bodyPivot.scale.set(1, 1, 1);
    a.legs.forEach(leg => (leg.visible = true));

    a.stateTimer -= dt;

    if (a.state === 'graze') {
      a.headPivot.rotation.z = -0.45 + Math.sin(time * 4 + a.phase) * 0.12;
      a.headPivot.rotation.y = 0;
      a.legs.forEach(leg => (leg.rotation.z = 0));

      if (a.stateTimer <= 0) {
        a.state = 'walk';
        a.stateTimer = 2.5 + Math.random() * 3.5;

        // Chọn điểm đến mới chỉ lệch góc tối đa 70 độ để không bao giờ băng ngang qua gốc cây ở tâm (0,0)
        const curAngle = Math.atan2(a.mesh.position.z, a.mesh.position.x);
        const deltaAngle = (Math.random() - 0.5) * 2.2;
        const nextAngle = curAngle + deltaAngle;
        const nextR = MIN_SAFE_RADIUS + 0.2 + Math.random() * (MAX_ISLAND_RADIUS - MIN_SAFE_RADIUS - 0.3);
        a.targetX = Math.cos(nextAngle) * nextR;
        a.targetZ = Math.sin(nextAngle) * nextR;
      }
    } else {
      a.headPivot.rotation.z = Math.sin(time * 5 + a.phase) * 0.08;
      let vx = a.targetX - a.mesh.position.x;
      let vz = a.targetZ - a.mesh.position.z;
      const distToTarget = Math.sqrt(vx * vx + vz * vz);

      if (distToTarget < 0.18 || a.stateTimer <= 0) {
        a.state = 'graze';
        a.stateTimer = 3.0 + Math.random() * 4.5;
      } else {
        // Chuẩn hóa hướng tiến tới mục tiêu
        vx /= distToTarget;
        vz /= distToTarget;

        // Lực đẩy né gốc cây & mỏm đá ở tâm (0, 0)
        const px = a.mesh.position.x;
        const pz = a.mesh.position.z;
        const distFromCenter = Math.sqrt(px * px + pz * pz);

        if (distFromCenter < MIN_SAFE_RADIUS + 0.35) {
          // Đẩy hướng ra ngoài & rẽ tiếp tuyến vòng quanh gốc cây
          const nx = px / (distFromCenter || 1);
          const nz = pz / (distFromCenter || 1);
          vx += nx * 1.6 - nz * 0.6;
          vz += nz * 1.6 + nx * 0.6;
          const vLen = Math.sqrt(vx * vx + vz * vz) || 1;
          vx /= vLen;
          vz /= vLen;
        }

        const nextX = px + vx * a.speed * dt;
        const nextZ = pz + vz * a.speed * dt;
        const nextR = Math.sqrt(nextX * nextX + nextZ * nextZ);

        // Chỉ bước tiếp nếu nằm trong vành đai an toàn [MIN_SAFE_RADIUS, MAX_ISLAND_RADIUS]
        if (nextR >= MIN_SAFE_RADIUS && nextR <= MAX_ISLAND_RADIUS) {
          a.mesh.rotation.y = Math.atan2(-vz, vx);
          a.mesh.position.x = nextX;
          a.mesh.position.z = nextZ;
        } else {
          a.state = 'graze';
          a.stateTimer = 2.0;
        }

        a.legs.forEach((leg, idx) => {
          const dir = idx % 2 === 0 ? 1 : -1;
          leg.rotation.z = Math.sin(time * 8 + a.phase) * 0.35 * dir;
        });
      }
    }
  });

  // Cánh hoa rơi đọng trên thảm cỏ rồi mờ dần
  petalSpawnTimer -= dt;
  if (petalSpawnTimer <= 0 && settledPetals.length < 160) {
    spawnGroundPetal(scene);
    petalSpawnTimer = 0.12;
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
      p.mesh.material.opacity = ((p.maxAge - p.age) / 2.5) * 0.9;
    }
  }
}
