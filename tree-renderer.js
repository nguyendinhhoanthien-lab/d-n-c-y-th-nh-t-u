// --- MODULE: CÂY TỬ ĐẰNG 3D GIỮA HỒ TĨNH, NÚI XANH & CHU KỲ NGÀY/ĐÊM ---

let scene, camera, renderer, controls, treeGroup;
let waterMesh, sunMesh, moonMesh, sunLight, moonLight, ambientLight;
let fireflies, fallingPetals;
let barkTextureCache = null;
let is3DInitialized = false;
let manualNightOverride = null; // null = theo giờ thực tế, true/false = xem thử

const flowerClusters = [];
const leafClusters = [];

// 1. TẠO VÂN VỎ CÂY CỔ THỤ
function getBarkTextures() {
  if (barkTextureCache) return barkTextureCache;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3e2723';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 1 + Math.random() * 3;
    const h = 15 + Math.random() * 55;
    const shade = Math.random();

    if (shade > 0.6) ctx.fillStyle = 'rgba(109, 76, 65, 0.35)';
    else if (shade > 0.25) ctx.fillStyle = 'rgba(28, 16, 11, 0.45)';
    else ctx.fillStyle = 'rgba(141, 110, 99, 0.22)';
    ctx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);

  barkTextureCache = { map, bumpMap: map };
  return barkTextureCache;
}

// 2. KHỞI TẠO KHÔNG GIAN 3D: HỒ NƯỚC, NÚI XANH, MẶT TRỜI & MẶT TRĂNG
function init3DScene() {
  const container = document.getElementById('tree3dContainer');
  if (!container) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1e293b, 0.0085);

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
  camera.position.set(0, 4.5, 26);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 8;
  controls.maxDistance = 55;
  controls.target.set(0, 1.2, 0);

  // Ánh sáng môi trường & Mặt Trời / Mặt Trăng
  ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(ambientLight);

  sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
  sunLight.castShadow = true;
  scene.add(sunLight);

  moonLight = new THREE.DirectionalLight(0xc7d2fe, 0.75);
  scene.add(moonLight);

  // Quả cầu Mặt Trời phát sáng
  const sunGeo = new THREE.SphereGeometry(1.8, 24, 24);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  sunMesh = new THREE.Mesh(sunGeo, sunMat);
  scene.add(sunMesh);

  // Quả cầu Mặt Trăng ánh bạc
  const moonGeo = new THREE.SphereGeometry(1.4, 24, 24);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  moonMesh = new THREE.Mesh(moonGeo, moonMat);
  scene.add(moonMesh);

  // Dựng khung cảnh Hồ nước tĩnh & Núi xanh bao quanh
  buildLakeAndMountains();

  treeGroup = new THREE.Group();
  scene.add(treeGroup);

  createParticles();

  window.addEventListener('resize', () => {
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  is3DInitialized = true;
  updateDayNightCycle();
  setInterval(updateDayNightCycle, 15000); // Cập nhật đồng hồ mỗi 15 giây
  animate3D();
}

// 3. DỰNG HỒ NƯỚC TĨNH BÁN TRONG SUỐT & DÃY NÚI XANH 360 ĐỘ
function buildLakeAndMountains() {
  // Mặt hồ nước tĩnh (bán trong suốt để nhìn xuyên xuống bộ rễ bên dưới)
  const waterGeo = new THREE.CircleGeometry(46, 64);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshPhongMaterial({
    color: 0x0284c7,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
    shininess: 95,
    specular: 0xe0f2fe,
    transparent: true,
    opacity: 0.58
  });
  waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // Vòng gợn sóng lăn tăn quanh gốc cây
  for (let r = 1; r <= 3; r++) {
    const rippleGeo = new THREE.RingGeometry(1.4 + r * 1.1, 1.46 + r * 1.1, 64);
    rippleGeo.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.28 - r * 0.06,
      side: THREE.DoubleSide
    });
    const ripple = new THREE.Mesh(rippleGeo, rippleMat);
    ripple.position.y = 0.02;
    scene.add(ripple);
  }

  // Mô đất rêu nhỏ nổi lên giữa mặt hồ nâng đỡ gốc cây
  const islandGeo = new THREE.CylinderGeometry(1.4, 2.2, 0.45, 32);
  const islandMat = new THREE.MeshStandardMaterial({
    color: 0x365314,
    roughness: 0.9
  });
  const island = new THREE.Mesh(islandGeo, islandMat);
  island.position.y = 0.1;
  scene.add(island);

  // Dãy núi xanh trùng điệp bao quanh bờ hồ (24 ngọn núi xếp vòng tròn)
  const mountainCount = 24;
  for (let i = 0; i < mountainCount; i++) {
    const angle = (i / mountainCount) * Math.PI * 2;
    const dist = 36 + (i % 3) * 5;
    const height = 9 + ((i * 7) % 11);
    const radius = 8 + (i % 4) * 2.5;

    const mGeo = new THREE.ConeGeometry(radius, height, 7);
    const mMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x166534 : 0x15803d,
      roughness: 0.92,
      flatShading: true
    });

    const mountain = new THREE.Mesh(mGeo, mMat);
    mountain.position.set(
      Math.cos(angle) * dist,
      height / 2 - 0.3,
      Math.sin(angle) * dist
    );
    mountain.rotation.y = Math.random() * Math.PI;
    scene.add(mountain);
  }
}

// 4. HỆ THỐNG ĐOM ĐÓM BAN ĐÊM & CÁNH HOA RƠI
function createParticles() {
  // Đom đóm (chỉ hiện sáng rực vào ban đêm)
  const ffCount = 110;
  const fPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount * 3; i += 3) {
    fPos[i] = (Math.random() - 0.5) * 22;
    fPos[i + 1] = 0.3 + Math.random() * 10;
    fPos[i + 2] = (Math.random() - 0.5) * 22;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    color: 0xfde047,
    size: 0.22,
    transparent: true,
    opacity: 0.9
  });
  fireflies = new THREE.Points(fGeo, fMat);
  scene.add(fireflies);

  // Cánh hoa rơi nhẹ
  const petalCount = 100;
  const pPos = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount * 3; i += 3) {
    pPos[i] = (Math.random() - 0.5) * 14;
    pPos[i + 1] = Math.random() * 10;
    pPos[i + 2] = (Math.random() - 0.5) * 14;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xf0abfc,
    size: 0.14,
    transparent: true,
    opacity: 0.75
  });
  fallingPetals = new THREE.Points(pGeo, pMat);
  scene.add(fallingPetals);
}

// 5. ĐỒNG BỘ THỜI GIAN THỰC VỚI MẶT TRỜI, MẶT TRĂNG & NGÀY/ĐÊM
function toggleDayNightPreview() {
  if (manualNightOverride === null) {
    const hour = new Date().getHours();
    const isCurrentlyNight = hour < 6 || hour >= 18;
    manualNightOverride = !isCurrentlyNight;
  } else {
    manualNightOverride = !manualNightOverride;
  }
  updateDayNightCycle();
}

function updateDayNightCycle() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const timeDecimal = hours + minutes / 60;

  // Cập nhật đồng hồ mini
  const clockEl = document.getElementById('realTimeClock');
  const iconEl = document.getElementById('cycleIcon');
  if (clockEl) {
    clockEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  const isNight = manualNightOverride !== null ? manualNightOverride : (hours < 6 || hours >= 18);
  const containerEl = document.querySelector('.canvas-container');

  // Tính góc di chuyển trên vòm trời (từ Đông sang Tây)
  // Ban ngày: 6h -> 18h (góc 0 -> PI)
  // Ban đêm: 18h -> 6h (góc 0 -> PI)
  let progress;
  if (!isNight) {
    progress = manualNightOverride === false ? 0.45 : Math.max(0.05, Math.min(0.95, (timeDecimal - 6) / 12));
  } else {
    const nightHour = hours >= 18 ? timeDecimal - 18 : timeDecimal + 6;
    progress = manualNightOverride === true ? 0.55 : Math.max(0.05, Math.min(0.95, nightHour / 12));
  }

  const skyAngle = progress * Math.PI;
  const orbitRadius = 32;
  const orbX = -Math.cos(skyAngle) * orbitRadius;
  const orbY = Math.sin(skyAngle) * 20 + 4;
  const orbZ = -18;

  if (!isNight) {
    // --- CHẾ ĐỘ BAN NGÀY ---
    if (containerEl) containerEl.classList.remove('night-mode');
    if (iconEl) iconEl.textContent = '☀️';

    sunMesh.visible = true;
    sunMesh.position.set(orbX, orbY, orbZ);
    sunLight.position.copy(sunMesh.position);
    sunLight.intensity = 1.35;

    moonMesh.visible = false;
    moonLight.intensity = 0;

    ambientLight.color.setHex(0xfffbeb);
    ambientLight.intensity = 0.75;
    scene.fog.color.setHex(0xbae6fd);
    waterMesh.material.color.setHex(0x0284c7);

    // Ban ngày ẩn đom đóm
    if (fireflies) fireflies.visible = false;
  } else {
    // --- CHẾ ĐỘ BAN ĐÊM ---
    if (containerEl) containerEl.classList.add('night-mode');
    if (iconEl) iconEl.textContent = '🌙';

    sunMesh.visible = false;
    sunLight.intensity = 0;

    moonMesh.visible = true;
    moonMesh.position.set(orbX, orbY, orbZ);
    moonLight.position.copy(moonMesh.position);
    moonLight.intensity = 0.9;

    ambientLight.color.setHex(0x818cf8);
    ambientLight.intensity = 0.45;
    scene.fog.color.setHex(0x090d16);
    waterMesh.material.color.setHex(0x1e1b4b);

    // Ban đêm bật đom đóm bay sáng rực
    if (fireflies) fireflies.visible = true;
  }
}

// 6. TẠO ỐNG GỖ HỮU CƠ THUÔN NHỎ
function createOrganicTube(points, radiusStart, radiusEnd, material, tubularSegments = 24, radialSegments = 10, gnarl = 0.03) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const segIdx = Math.floor(i / (radialSegments + 1));
    const radIdx = i % (radialSegments + 1);
    const t = segIdx / tubularSegments;

    const twist = Math.sin(t * 14 + radIdx * 1.5) * gnarl * (1 - t * 0.5);
    const radius = Math.max(0.01, radiusStart * (1 - t) + radiusEnd * t + twist);

    curve.getPointAt(Math.min(1, t), c);
    v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(radius).add(c);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

// 7. CỤM LÁ KÉP LÔNG CHIM (CÓ ĐĂNG KÝ ĐỂ RUNG RINH KHI GIÓ THỔI)
function createPinnateLeafCluster(x, y, z, isDone, scale = 1) {
  const leafGroup = new THREE.Group();
  leafGroup.position.set(x, y, z);

  const leafletGeo = new THREE.SphereGeometry(0.17 * scale, 6, 6);
  leafletGeo.scale(1.6, 0.25, 0.7);

  const leafMat = new THREE.MeshStandardMaterial({
    color: isDone ? 0x10b981 : 0x64748b,
    emissive: isDone ? 0x064e3b : 0x000000,
    emissiveIntensity: 0.2,
    roughness: 0.6,
    transparent: true,
    opacity: isDone ? 0.94 : 0.55
  });

  for (let b = 0; b < 3; b++) {
    const branchAngle = (b - 1) * 0.7;
    const subTwig = new THREE.Group();
    subTwig.rotation.y = branchAngle;
    subTwig.rotation.z = -0.22;

    for (let pair = 0; pair < 4; pair++) {
      const dist = (pair + 1) * 0.26 * scale;
      const pairScale = 1 - pair * 0.14;

      [-1, 1].forEach(side => {
        const leaflet = new THREE.Mesh(leafletGeo, leafMat);
        leaflet.position.set(dist, 0, side * 0.2 * scale);
        leaflet.rotation.y = side * 0.5;
        leaflet.scale.setScalar(pairScale);
        subTwig.add(leaflet);
      });
    }
    leafGroup.add(subTwig);
  }

  leafClusters.push({ mesh: leafGroup, phase: Math.random() * Math.PI * 2 });
  return leafGroup;
}

// 8. CHÙM HOA TỬ ĐẰNG ĐA TẦNG
function createDetailedWisteriaRaceme(x, y, z, length = 2.4) {
  const cluster = new THREE.Group();
  cluster.position.set(x, y, z);

  const stemGeo = new THREE.CylinderGeometry(0.015, 0.008, length, 6);
  const stemMat = new THREE.MeshBasicMaterial({ color: 0x86efac });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.y = -length / 2;
  cluster.add(stem);

  const palette = [0x6b21a8, 0x7e22ce, 0x9333ea, 0xa855f7, 0xc084fc, 0xd8b4fe, 0xe879f9, 0xf5d0fe];
  const floretCount = 34;
  const petalGeo = new THREE.DodecahedronGeometry(0.13, 1);
  petalGeo.scale(1.1, 1.45, 0.85);

  for (let i = 0; i < floretCount; i++) {
    const progress = i / floretCount;
    const py = -progress * length;
    const maxRadius = Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.65) * 0.38 * (1 - progress * 0.65);
    const angle = i * 2.39996;

    const px = Math.cos(angle) * maxRadius;
    const pz = Math.sin(angle) * maxRadius;
    const size = (1 - progress * 0.48) * 1.0;

    const colorIdx = Math.min(palette.length - 1, Math.floor(progress * palette.length));
    const mat = new THREE.MeshPhongMaterial({
      color: palette[colorIdx],
      emissive: 0x4c1d95,
      emissiveIntensity: 0.28,
      shininess: 75
    });

    const floret = new THREE.Mesh(petalGeo, mat);
    floret.position.set(px, py, pz);
    floret.scale.setScalar(size);
    cluster.add(floret);
  }

  flowerClusters.push({ mesh: cluster, phase: Math.random() * Math.PI * 2 });
  return cluster;
}

// 9. NHÃN CÔNG VIỆC THANH MẢNH
function createTextSprite(text, isDone) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 512;
  canvas.height = 100;

  ctx.fillStyle = isDone ? 'rgba(76, 29, 149, 0.78)' : 'rgba(15, 23, 42, 0.75)';
  ctx.beginPath();
  ctx.roundRect(24, 18, 464, 64, 16);
  ctx.fill();

  ctx.strokeStyle = isDone ? '#e879f9' : '#94a3b8';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = 'bold 25px Segoe UI, sans-serif';
  ctx.fillStyle = isDone ? '#fdf4ff' : '#f1f5f9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (isDone ? '🪻 ' : '• ') + (text.length > 22 ? text.slice(0, 22) + '...' : text);
  ctx.fillText(label, 256, 50);

  const texture = new THREE.CanvasTexture(canvas);
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(3.8, 0.75, 1);
  return sprite;
}

// 10. DỰNG CÂY TỬ ĐẰNG VỚI DÁNG TÁN VÒM TỰ NHIÊN KHI THÊM CÔNG VIỆC
function renderTreeSVG(tree) {
  if (!is3DInitialized) {
    init3DScene();
  }

  while (treeGroup.children.length > 0) {
    treeGroup.remove(treeGroup.children[0]);
  }
  flowerClusters.length = 0;
  leafClusters.length = 0;

  const barkTex = getBarkTextures();
  const rootCount = tree.roots.length;
  const doneBranches = tree.branches.filter(b => b.done).length;
  const totalBranches = tree.branches.length;

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.9
  });

  const rootMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.05,
    color: 0xa1887f,
    roughness: 0.85
  });

  // Thân cây chính uốn lượn mềm mại
  const trunkHeight = Math.min(7.6, 4.6 + Math.sqrt(totalBranches) * 0.75 + doneBranches * 0.15);
  const baseRadius = Math.min(0.9, 0.38 + rootCount * 0.032);

  const trunkPoints = [
    new THREE.Vector3(0, 0.1, 0),
    new THREE.Vector3(0.35, trunkHeight * 0.35, 0.2),
    new THREE.Vector3(-0.25, trunkHeight * 0.7, -0.2),
    new THREE.Vector3(0.05, trunkHeight, 0.05)
  ];
  treeGroup.add(createOrganicTube(trunkPoints, baseRadius, 0.16, trunkMat, 32, 14, 0.04));

  // Dây leo quấn quanh thân
  const vinePoints = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const angle = t * Math.PI * 3.2;
    const r = (baseRadius * (1 - t) + 0.18 * t) + 0.04;
    vinePoints.push(new THREE.Vector3(Math.cos(angle) * r, 0.1 + t * (trunkHeight - 0.1), Math.sin(angle) * r));
  }
  treeGroup.add(createOrganicTube(vinePoints, 0.09, 0.025, rootMat, 32, 8, 0.02));

  // --- BỘ RỄ DƯỚI ĐÁY HỒ ---
  const maxDepth = Math.min(8.2, 2.2 + rootCount * 0.42);
  for (let m = 0; m < 4; m++) {
    const a = (m / 4) * Math.PI * 2;
    const tapPoints = [
      new THREE.Vector3(Math.cos(a) * 0.25, 0.1, Math.sin(a) * 0.25),
      new THREE.Vector3(Math.cos(a + 0.8) * 0.8, -maxDepth * 0.35, Math.sin(a + 0.8) * 0.8),
      new THREE.Vector3(Math.cos(a - 0.5) * 0.5, -maxDepth * 0.72, Math.sin(a - 0.5) * 0.5),
      new THREE.Vector3(Math.cos(a + 0.3) * 0.2, -maxDepth, Math.sin(a + 0.3) * 0.2)
    ];
    treeGroup.add(createOrganicTube(tapPoints, baseRadius * 0.45, 0.03, rootMat, 22, 10, 0.025));
  }

  const nutrientMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const nutrientGeo = new THREE.SphereGeometry(0.1, 8, 8);

  tree.roots.slice(0, 26).forEach((root, i) => {
    const goldenAngle = i * 2.39996;
    const tier = Math.floor(i / 3) + 1;
    const startY = -Math.min(maxDepth * 0.75, tier * 0.6);
    const reach = 1.7 + tier * 0.55 + (i % 3) * 0.3;
    const endY = startY - (1.0 + (i % 3) * 0.4);

    const endX = Math.cos(goldenAngle) * reach;
    const endZ = Math.sin(goldenAngle) * reach;

    const rPoints = [
      new THREE.Vector3(0, startY, 0),
      new THREE.Vector3(endX * 0.5, startY - 0.3, endZ * 0.5),
      new THREE.Vector3(endX, endY, endZ)
    ];
    treeGroup.add(createOrganicTube(rPoints, 0.14, 0.02, rootMat, 14, 8, 0.02));

    const tip = new THREE.Mesh(nutrientGeo, nutrientMat);
    tip.position.set(endX, endY, endZ);
    treeGroup.add(tip);
  });

  // --- CÁC NHÁNH CÂY MỌC THEO DÁNG TÁN VÒM (CROWN CANOPY) ---
  if (totalBranches === 0) {
    treeGroup.add(createPinnateLeafCluster(0, trunkHeight, 0, true, 1.2));
    treeGroup.add(createDetailedWisteriaRaceme(0.12, trunkHeight - 0.1, 0.12, 1.8));
  } else {
    tree.branches.forEach((branch, i) => {
      // Sắp xếp nhánh theo hình xoắn ốc từ dưới lên đỉnh, càng lên cao tán càng thu gọn lại tự nhiên
      const heightRatio = (i + 1) / (totalBranches + 1); // 0 -> 1 từ dưới lên đỉnh
      const angle = i * 2.39996; // Góc vàng tránh các cành che khuất nhau

      const startY = trunkHeight * (0.48 + heightRatio * 0.48);

      // Tán dưới vươn rộng (span ~ 3.8), tán gần đỉnh thu gọn (span ~ 1.6) tạo dáng cổ thụ cân đối
      const canopyProfile = Math.sin((1 - heightRatio * 0.65) * Math.PI * 0.55);
      const span = 1.6 + canopyProfile * 2.4;

      const endX = Math.cos(angle) * span;
      const endZ = Math.sin(angle) * span;
      const endY = startY + 0.65 + heightRatio * 0.65; // Càng lên cao nhánh càng vươn chếch lên trời

      // Điểm uốn cong tự nhiên (vươn lên rồi hơi rủ nhẹ ở đầu cành vì sức nặng của hoa)
      const ctrl1X = endX * 0.45;
      const ctrl1Y = startY + 0.75;
      const ctrl1Z = endZ * 0.45;

      const ctrl2X = endX * 0.82;
      const ctrl2Y = endY + 0.25;
      const ctrl2Z = endZ * 0.82;

      const bPoints = [
        new THREE.Vector3(0, startY, 0),
        new THREE.Vector3(ctrl1X, ctrl1Y, ctrl1Z),
        new THREE.Vector3(ctrl2X, ctrl2Y, ctrl2Z),
        new THREE.Vector3(endX, endY, endZ)
      ];

      const branchMat = new THREE.MeshStandardMaterial({
        map: barkTex.map,
        color: branch.done ? 0x7e22ce : 0x64748b,
        roughness: 0.8
      });

      // Độ dày cành giảm dần theo độ cao
      const branchRadius = Math.max(0.08, 0.16 * (1 - heightRatio * 0.4));
      treeGroup.add(createOrganicTube(bPoints, branchRadius, 0.03, branchMat, 20, 8, 0.015));

      // Nhánh phụ nhỏ tỏa sang 2 bên tạo độ xum xuê
      const subAngle = angle + (i % 2 === 0 ? 0.6 : -0.6);
      const subEndX = ctrl1X + Math.cos(subAngle) * (span * 0.52);
      const subEndZ = ctrl1Z + Math.sin(subAngle) * (span * 0.52);
      const subEndY = ctrl1Y + 0.35;
      treeGroup.add(createOrganicTube(
        [new THREE.Vector3(ctrl1X, ctrl1Y, ctrl1Z), new THREE.Vector3(subEndX, subEndY, subEndZ)],
        branchRadius * 0.55, 0.018, branchMat, 10, 6, 0.01
      ));

      // Cụm lá kép lông chim
      treeGroup.add(createPinnateLeafCluster(endX, endY + 0.08, endZ, branch.done, 1.1));
      treeGroup.add(createPinnateLeafCluster(subEndX, subEndY + 0.06, subEndZ, branch.done, 0.85));

      if (branch.done) {
        treeGroup.add(createDetailedWisteriaRaceme(ctrl1X, ctrl1Y - 0.05, ctrl1Z, 1.9));
        treeGroup.add(createDetailedWisteriaRaceme(subEndX, subEndY - 0.05, subEndZ, 2.1));
        treeGroup.add(createDetailedWisteriaRaceme(endX, endY - 0.05, endZ, 2.5));
      } else {
        const budGeo = new THREE.ConeGeometry(0.13, 0.4, 8);
        const budMat = new THREE.MeshPhongMaterial({ color: 0xa855f7, emissive: 0x3b0764 });
        const bud = new THREE.Mesh(budGeo, budMat);
        bud.rotation.x = Math.PI;
        bud.position.set(endX, endY - 0.22, endZ);
        treeGroup.add(bud);
      }

      const labelSprite = createTextSprite(branch.text, branch.done);
      labelSprite.position.set(endX * 1.18, endY + 0.72, endZ * 1.18);
      treeGroup.add(labelSprite);
    });
  }
}

// 11. VÒNG LẶP CHUYỂN ĐỘNG: GIÓ THỔI BAN NGÀY & ĐOM ĐÓM BAN ĐÊM
function animate3D() {
  requestAnimationFrame(animate3D);
  const time = performance.now() * 0.0015;

  const isNight = fireflies ? fireflies.visible : false;
  // Ban ngày gió thổi rõ rệt hơn, ban đêm gió nhẹ tĩnh lặng
  const windStrength = isNight ? 0.035 : 0.095;

  // Chùm hoa Tử Đằng đung đưa theo gió
  flowerClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.3 + item.phase) * windStrength;
    item.mesh.rotation.x = Math.cos(time * 0.9 + item.phase) * (windStrength * 0.6);
  });

  // Lá cây rung rinh khi gió thổi ban ngày
  leafClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 2.2 + item.phase) * (windStrength * 1.1);
    item.mesh.rotation.y = Math.cos(time * 1.7 + item.phase) * (windStrength * 0.8);
  });

  // Đom đóm bay lập lòe quanh hồ vào ban đêm
  if (fireflies && fireflies.visible) {
    fireflies.rotation.y = time * 0.08;
    const fPos = fireflies.geometry.attributes.position.array;
    for (let i = 1; i < fPos.length; i += 3) {
      fPos[i] += Math.sin(time * 2 + i) * 0.006;
    }
    fireflies.geometry.attributes.position.needsUpdate = true;
  }

  // Cánh hoa rơi nhẹ
  if (fallingPetals) {
    const pos = fallingPetals.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= 0.018;
      pos[i] += Math.sin(time + i) * 0.009;
      if (pos[i + 1] < 0.08) {
        pos[i + 1] = 7.5 + Math.random() * 3.5;
      }
    }
    fallingPetals.geometry.attributes.position.needsUpdate = true;
  }

  if (controls) controls.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}
