// --- MODULE: MÔ HÌNH CÂY TỬ ĐẰNG 3D SIÊU THỰC (~75% REALISM) ---

let scene, camera, renderer, controls, treeGroup;
let fallingPetals, fireflies;
let barkTextureCache = null;
let is3DInitialized = false;
const flowerClusters = [];

function getBarkTextures() {
  if (barkTextureCache) return barkTextureCache;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3b261d';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 1 + Math.random() * 3;
    const h = 15 + Math.random() * 55;
    const shade = Math.random();

    if (shade > 0.6) {
      ctx.fillStyle = 'rgba(93, 64, 55, 0.35)';
    } else if (shade > 0.25) {
      ctx.fillStyle = 'rgba(28, 16, 11, 0.45)';
    } else {
      ctx.fillStyle = 'rgba(121, 85, 72, 0.2)';
    }
    ctx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);

  barkTextureCache = { map, bumpMap: map };
  return barkTextureCache;
}

function init3DScene() {
  const container = document.getElementById('tree3dContainer');
  if (!container) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x110e1f, 0.016);

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
  camera.position.set(0, 3.5, 25);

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
  controls.minDistance = 7;
  controls.maxDistance = 48;
  controls.target.set(0, 0.5, 0);

  const ambientLight = new THREE.AmbientLight(0xc4b5fd, 0.55);
  scene.add(ambientLight);

  const moonLight = new THREE.DirectionalLight(0xf5d0fe, 1.3);
  moonLight.position.set(12, 24, 14);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.width = 1024;
  moonLight.shadow.mapSize.height = 1024;
  scene.add(moonLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.5);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);

  const earthLight = new THREE.PointLight(0xf59e0b, 1.5, 26);
  earthLight.position.set(0, -6, 3);
  scene.add(earthLight);

  const surfaceGeo = new THREE.CylinderGeometry(9.6, 9.6, 0.12, 64);
  const surfaceMat = new THREE.MeshStandardMaterial({
    color: 0x291d18,
    roughness: 0.9,
    transparent: true,
    opacity: 0.65
  });
  const surfaceDisc = new THREE.Mesh(surfaceGeo, surfaceMat);
  surfaceDisc.receiveShadow = true;
  scene.add(surfaceDisc);

  const ringGeo = new THREE.RingGeometry(9.55, 9.68, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xd8b4fe,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.35
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.07;
  scene.add(ring);

  treeGroup = new THREE.Group();
  scene.add(treeGroup);

  createFallingPetalsAndFireflies();

  window.addEventListener('resize', () => {
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  is3DInitialized = true;
  animate3D();
}

function createFallingPetalsAndFireflies() {
  const petalCount = 160;
  const pPos = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount * 3; i += 3) {
    pPos[i] = (Math.random() - 0.5) * 18;
    pPos[i + 1] = Math.random() * 11;
    pPos[i + 2] = (Math.random() - 0.5) * 18;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xf0abfc,
    size: 0.16,
    transparent: true,
    opacity: 0.85
  });
  fallingPetals = new THREE.Points(pGeo, pMat);
  scene.add(fallingPetals);

  const ffCount = 80;
  const fPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount * 3; i += 3) {
    fPos[i] = (Math.random() - 0.5) * 20;
    fPos[i + 1] = (Math.random() - 0.5) * 16;
    fPos[i + 2] = (Math.random() - 0.5) * 20;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    color: 0xfde047,
    size: 0.14,
    transparent: true,
    opacity: 0.75
  });
  fireflies = new THREE.Points(fGeo, fMat);
  scene.add(fireflies);
}

function createOrganicTube(points, radiusStart, radiusEnd, material, tubularSegments = 24, radialSegments = 10, gnarl = 0.04) {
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
  mesh.receiveShadow = true;
  return mesh;
}

function createPinnateLeafCluster(x, y, z, isDone, scale = 1) {
  const leafGroup = new THREE.Group();
  leafGroup.position.set(x, y, z);

  const leafletGeo = new THREE.SphereGeometry(0.18 * scale, 6, 6);
  leafletGeo.scale(1.6, 0.25, 0.7);

  const leafMat = new THREE.MeshStandardMaterial({
    color: isDone ? 0x10b981 : 0x475569,
    emissive: isDone ? 0x064e3b : 0x000000,
    emissiveIntensity: 0.25,
    roughness: 0.6,
    transparent: true,
    opacity: isDone ? 0.92 : 0.45
  });

  for (let b = 0; b < 3; b++) {
    const branchAngle = (b - 1) * 0.7 + (Math.random() - 0.5) * 0.3;
    const subTwig = new THREE.Group();
    subTwig.rotation.y = branchAngle;
    subTwig.rotation.z = -0.25;

    for (let pair = 0; pair < 4; pair++) {
      const dist = (pair + 1) * 0.28 * scale;
      const pairScale = 1 - pair * 0.14;

      [-1, 1].forEach(side => {
        const leaflet = new THREE.Mesh(leafletGeo, leafMat);
        leaflet.position.set(dist, 0, side * 0.22 * scale);
        leaflet.rotation.y = side * 0.5;
        leaflet.scale.setScalar(pairScale);
        subTwig.add(leaflet);
      });
    }
    leafGroup.add(subTwig);
  }

  return leafGroup;
}

function createDetailedWisteriaRaceme(x, y, z, length = 2.6) {
  const cluster = new THREE.Group();
  cluster.position.set(x, y, z);

  const stemGeo = new THREE.CylinderGeometry(0.015, 0.008, length, 6);
  const stemMat = new THREE.MeshBasicMaterial({ color: 0x86efac });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.y = -length / 2;
  cluster.add(stem);

  const palette = [
    0x6b21a8, 0x7e22ce, 0x9333ea, 0xa855f7,
    0xc084fc, 0xd8b4fe, 0xe879f9, 0xf5d0fe
  ];

  const floretCount = 38;
  const petalGeo = new THREE.DodecahedronGeometry(0.14, 1);
  petalGeo.scale(1.1, 1.45, 0.85);

  for (let i = 0; i < floretCount; i++) {
    const progress = i / floretCount;
    const py = -progress * length;

    const maxRadius = Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.65) * 0.42 * (1 - progress * 0.65);
    const angle = i * 2.39996;

    const px = Math.cos(angle) * maxRadius;
    const pz = Math.sin(angle) * maxRadius;
    const size = (1 - progress * 0.48) * 1.05;

    const colorIdx = Math.min(palette.length - 1, Math.floor(progress * palette.length));
    const mat = new THREE.MeshPhongMaterial({
      color: palette[colorIdx],
      emissive: 0x4c1d95,
      emissiveIntensity: 0.3,
      shininess: 75,
      specular: 0xfdf4ff
    });

    const floret = new THREE.Mesh(petalGeo, mat);
    floret.position.set(px, py, pz);
    floret.rotation.set(Math.random() * 0.5, angle, Math.random() * 0.5);
    floret.scale.setScalar(size);
    cluster.add(floret);
  }

  flowerClusters.push({ mesh: cluster, phase: Math.random() * Math.PI * 2 });
  return cluster;
}

function createTextSprite(text, isDone) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 512;
  canvas.height = 128;

  ctx.fillStyle = isDone ? 'rgba(76, 29, 149, 0.82)' : 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.roundRect(16, 24, 480, 80, 20);
  ctx.fill();

  ctx.strokeStyle = isDone ? '#f0abfc' : '#64748b';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = 'bold 28px Segoe UI, sans-serif';
  ctx.fillStyle = isDone ? '#fdf4ff' : '#cbd5e1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (isDone ? '🪻 ' : '• ') + (text.length > 22 ? text.slice(0, 22) + '...' : text);
  ctx.fillText(label, 256, 64);

  const texture = new THREE.CanvasTexture(canvas);
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(4.4, 1.1, 1);
  return sprite;
}

function renderTreeSVG(tree) {
  if (!is3DInitialized) {
    init3DScene();
  }

  while (treeGroup.children.length > 0) {
    treeGroup.remove(treeGroup.children[0]);
  }
  flowerClusters.length = 0;

  const barkTex = getBarkTextures();
  const rootCount = tree.roots.length;
  const doneBranches = tree.branches.filter(b => b.done).length;
  const totalBranches = tree.branches.length;

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.9,
    metalness: 0.05
  });

  const rootMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.05,
    color: 0xa1887f,
    roughness: 0.85
  });

  const trunkHeight = Math.min(7.8, 4.4 + totalBranches * 0.35 + doneBranches * 0.2);
  const baseRadius = Math.min(0.95, 0.38 + rootCount * 0.035);

  const trunkPoints = [
    new THREE.Vector3(0, -0.3, 0),
    new THREE.Vector3(0.45, trunkHeight * 0.3, 0.25),
    new THREE.Vector3(-0.35, trunkHeight * 0.65, -0.3),
    new THREE.Vector3(0.15, trunkHeight, 0.12)
  ];
  treeGroup.add(createOrganicTube(trunkPoints, baseRadius, 0.2, trunkMat, 32, 14, 0.05));

  for (let v = 0; v < 2; v++) {
    const vinePoints = [];
    const offsetAngle = v * Math.PI;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const angle = offsetAngle + t * Math.PI * 3.5;
      const r = (baseRadius * (1 - t) + 0.22 * t) + 0.05;
      vinePoints.push(new THREE.Vector3(Math.cos(angle) * r, t * trunkHeight, Math.sin(angle) * r));
    }
    treeGroup.add(createOrganicTube(vinePoints, 0.11, 0.03, rootMat, 32, 8, 0.02));
  }

  const maxDepth = Math.min(8.8, 2.4 + rootCount * 0.45);

  for (let m = 0; m < 4; m++) {
    const a = (m / 4) * Math.PI * 2;
    const tapPoints = [
      new THREE.Vector3(Math.cos(a) * 0.25, 0.05, Math.sin(a) * 0.25),
      new THREE.Vector3(Math.cos(a + 0.9) * 0.85, -maxDepth * 0.35, Math.sin(a + 0.9) * 0.85),
      new THREE.Vector3(Math.cos(a - 0.6) * 0.55, -maxDepth * 0.72, Math.sin(a - 0.6) * 0.55),
      new THREE.Vector3(Math.cos(a + 0.3) * 0.25, -maxDepth, Math.sin(a + 0.3) * 0.25)
    ];
    treeGroup.add(createOrganicTube(tapPoints, baseRadius * 0.48, 0.04, rootMat, 24, 10, 0.03));
  }

  const nutrientMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const nutrientGeo = new THREE.SphereGeometry(0.11, 8, 8);

  tree.roots.slice(0, 26).forEach((root, i) => {
    const goldenAngle = i * 2.39996;
    const tier = Math.floor(i / 3) + 1;
    const startY = -Math.min(maxDepth * 0.75, tier * 0.62);
    const reach = 1.8 + tier * 0.58 + (i % 3) * 0.32;
    const endY = startY - (1.1 + (i % 3) * 0.45);

    const endX = Math.cos(goldenAngle) * reach;
    const endZ = Math.sin(goldenAngle) * reach;

    const midX = endX * 0.55;
    const midY = startY - 0.35;
    const midZ = endZ * 0.55;

    const rPoints = [
      new THREE.Vector3(0, startY, 0),
      new THREE.Vector3(midX, midY, midZ),
      new THREE.Vector3(endX * 0.85, endY + 0.25, endZ * 0.85),
      new THREE.Vector3(endX, endY, endZ)
    ];
    treeGroup.add(createOrganicTube(rPoints, 0.16, 0.025, rootMat, 16, 8, 0.02));

    const hairAngle = goldenAngle + (i % 2 === 0 ? 0.55 : -0.55);
    const hairEndX = midX + Math.cos(hairAngle) * 1.15;
    const hairEndZ = midZ + Math.sin(hairAngle) * 1.15;
    const hairPoints = [
      new THREE.Vector3(midX, midY, midZ),
      new THREE.Vector3((midX + hairEndX) * 0.5, midY - 0.4, (midZ + hairEndZ) * 0.5),
      new THREE.Vector3(hairEndX, endY - 0.35, hairEndZ)
    ];
    treeGroup.add(createOrganicTube(hairPoints, 0.06, 0.01, rootMat, 10, 6, 0.01));

    const tip = new THREE.Mesh(nutrientGeo, nutrientMat);
    tip.position.set(endX, endY, endZ);
    treeGroup.add(tip);
  });

  if (totalBranches === 0) {
    treeGroup.add(createPinnateLeafCluster(0, trunkHeight, 0, true, 1.2));
    treeGroup.add(createDetailedWisteriaRaceme(0.15, trunkHeight - 0.1, 0.15, 1.8));
  } else {
    tree.branches.forEach((branch, i) => {
      const angle = i * 2.39996;
      const ratio = (i + 1) / (totalBranches + 1);
      const startY = trunkHeight * (0.44 + ratio * 0.52);
      const span = 2.8 + (i % 3) * 0.8;

      const endX = Math.cos(angle) * span;
      const endZ = Math.sin(angle) * span;
      const endY = startY + 0.85 + (i % 2) * 0.45;

      const midX = endX * 0.52;
      const midY = startY + 0.68;
      const midZ = endZ * 0.52;

      const bPoints = [
        new THREE.Vector3(0, startY, 0),
        new THREE.Vector3(midX, midY, midZ),
        new THREE.Vector3(endX, endY, endZ)
      ];
      const branchMat = new THREE.MeshStandardMaterial({
        map: barkTex.map,
        color: branch.done ? 0x7e22ce : 0x64748b,
        roughness: 0.8
      });
      treeGroup.add(createOrganicTube(bPoints, 0.18, 0.04, branchMat, 18, 8, 0.02));

      const subAngle = angle + (i % 2 === 0 ? 0.5 : -0.5);
      const subEndX = midX + Math.cos(subAngle) * (span * 0.55);
      const subEndZ = midZ + Math.sin(subAngle) * (span * 0.55);
      const subEndY = midY + 0.45;
      const subPoints = [
        new THREE.Vector3(midX, midY, midZ),
        new THREE.Vector3(subEndX, subEndY, subEndZ)
      ];
      treeGroup.add(createOrganicTube(subPoints, 0.09, 0.02, branchMat, 10, 6, 0.01));

      treeGroup.add(createPinnateLeafCluster(endX, endY + 0.1, endZ, branch.done, 1.15));
      treeGroup.add(createPinnateLeafCluster(subEndX, subEndY + 0.08, subEndZ, branch.done, 0.85));

      if (branch.done) {
        treeGroup.add(createDetailedWisteriaRaceme(midX, midY - 0.05, midZ, 2.1));
        treeGroup.add(createDetailedWisteriaRaceme(subEndX, subEndY - 0.05, subEndZ, 2.3));
        treeGroup.add(createDetailedWisteriaRaceme(endX, endY - 0.05, endZ, 2.8));
      } else {
        const budGeo = new THREE.ConeGeometry(0.15, 0.45, 8);
        const budMat = new THREE.MeshPhongMaterial({ color: 0xa855f7, emissive: 0x3b0764 });
        const bud = new THREE.Mesh(budGeo, budMat);
        bud.rotation.x = Math.PI;
        bud.position.set(endX, endY - 0.25, endZ);
        treeGroup.add(bud);
      }

      const labelSprite = createTextSprite(branch.text, branch.done);
      labelSprite.position.set(endX * 1.24, endY + 0.9, endZ * 1.24);
      treeGroup.add(labelSprite);
    });
  }
}

function animate3D() {
  requestAnimationFrame(animate3D);
  const time = performance.now() * 0.0015;

  flowerClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time + item.phase) * 0.075;
    item.mesh.rotation.x = Math.cos(time * 0.85 + item.phase) * 0.045;
  });

  if (fallingPetals) {
    const pos = fallingPetals.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= 0.022;
      pos[i] += Math.sin(time + i) * 0.008;
      if (pos[i + 1] < 0.1) {
        pos[i + 1] = 8 + Math.random() * 4;
      }
    }
    fallingPetals.geometry.attributes.position.needsUpdate = true;
  }

  if (fireflies) {
    fireflies.rotation.y = time * 0.06;
  }

  if (controls) controls.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}
