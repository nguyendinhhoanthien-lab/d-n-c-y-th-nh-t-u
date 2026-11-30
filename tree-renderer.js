// --- MODULE: CẢNH QUAN TỰ NHIÊN 85% & CÂY TỬ ĐẰNG 3D (THREE.JS) ---

let scene, camera, renderer, controls, treeGroup;
let waterMesh, waterNormalMap, skyUniforms, starField;
let sunMesh, moonMesh, sunLight, moonLight, hemiLight;
let fireflies, fallingPetals;
let barkTextureCache = null;
let is3DInitialized = false;
let manualNightOverride = null;

const flowerClusters = [];
const leafClusters = [];
const reedClusters = [];

// 1. HÀM NHIỄU TỰ NHIÊN (PROCEDURAL FBM NOISE CHO ĐỊA HÌNH NÚI & ĐÁ)
function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmNoise(x, y, octaves = 4) {
  let value = 0.0;
  let amplitude = 0.5;
  let frequency = 1.0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise(x * frequency, y * frequency);
    frequency *= 2.05;
    amplitude *= 0.5;
  }
  return value;
}

// 2. TẠO VÂN VỎ CÂY CỔ THỤ
function getBarkTextures() {
  if (barkTextureCache) return barkTextureCache;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3b251c';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 1 + Math.random() * 2.8;
    const h = 15 + Math.random() * 55;
    const shade = Math.random();

    if (shade > 0.6) ctx.fillStyle = 'rgba(109, 76, 65, 0.35)';
    else if (shade > 0.25) ctx.fillStyle = 'rgba(24, 14, 9, 0.48)';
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

// 3. TẠO BẢN ĐỒ GỢN SÓNG NƯỚC (PROCEDURAL WATER NORMAL MAP)
function createWaterNormalTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size * 10;
      const ny = y / size * 10;
      // Sóng giao thoa đa hướng
      const waveX = Math.sin(nx * 2.0 + Math.cos(ny * 1.5)) * 0.5 + 0.5;
      const waveY = Math.cos(ny * 2.0 + Math.sin(nx * 1.5)) * 0.5 + 0.5;
      const idx = (y * size + x) * 4;
      data[idx] = Math.floor(waveX * 255);     // R (Normal X)
      data[idx + 1] = Math.floor(waveY * 255); // G (Normal Y)
      data[idx + 2] = 240;                     // B (Normal Z hướng lên)
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

// 4. KHỞI TẠO KHÔNG GIAN 3D & VÒM TRỜI SHADER
function init3DScene() {
  const container = document.getElementById('tree3dContainer');
  if (!container) return;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbae6fd, 0.0085);

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
  camera.position.set(0, 4.8, 26);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 7;
  controls.maxDistance = 54;
  controls.target.set(0, 1.4, 0);

  // Vòm trời 3D chuyển sắc (Sky Dome Shader)
  buildSkyDome();

  // Ánh sáng bán cầu tự nhiên (Trời hắt xuống + Mặt hồ hắt lên)
  hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e3a8a, 0.75);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  scene.add(sunLight);

  moonLight = new THREE.DirectionalLight(0xc7d2fe, 0.85);
  scene.add(moonLight);

  // Mặt Trời kèm quầng sáng
  const sunGeo = new THREE.SphereGeometry(2.0, 32, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  sunMesh = new THREE.Mesh(sunGeo, sunMat);
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22 })
  );
  sunMesh.add(sunHalo);
  scene.add(sunMesh);

  // Mặt Trăng kèm hào quang bạc
  const moonGeo = new THREE.SphereGeometry(1.5, 32, 32);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  moonMesh = new THREE.Mesh(moonGeo, moonMat);
  const moonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xc7d2fe, transparent: true, opacity: 0.18 })
  );
  moonMesh.add(moonHalo);
  scene.add(moonMesh);

  // Dựng cảnh quan tự nhiên 85%: Hồ sóng, Núi Fractal liền mạch, Mỏm đá rêu & Lau sậy
  buildNaturalEnvironment();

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
  setInterval(updateDayNightCycle, 15000);
  animate3D();
}

// 5. VÒM TRỜI SHADER 3D & BẦU TRỜI SAO LẤP LÁNH
function buildSkyDome() {
  skyUniforms = {
    topColor: { value: new THREE.Color(0x0284c7) },
    bottomColor: { value: new THREE.Color(0xe0f2fe) },
    offset: { value: 12 },
    exponent: { value: 0.65 }
  };

  const skyGeo = new THREE.SphereGeometry(140, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + offset).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // 600 Ngôi sao trên vòm trời đêm
  const starCount = 600;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.85); // Chỉ nằm nửa bán cầu trên
    const r = 125;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 5;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf8fafc,
    size: 0.55,
    transparent: true,
    opacity: 0.85
  });
  starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);
}

// 6. CẢNH QUAN TỰ NHIÊN: HỒ SÓNG PHẢN CHIẾU, NÚI FRACTAL LIỀN MẠCH & ĐÁ RÊU
function buildNaturalEnvironment() {
  // A. Mặt hồ nước có sóng phản chiếu lăn tăn
  waterNormalMap = createWaterNormalTexture();
  const waterGeo = new THREE.CircleGeometry(65, 96);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.2,
    roughness: 0.14,
    metalness: 0.72,
    normalMap: waterNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    transparent: true,
    opacity: 0.62
  });
  waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // B. Dãy núi địa hình Fractal liền mạch 360 độ (chuyển màu theo độ cao)
  const radialSegs = 160;
  const ringSegs = 22;
  const innerR = 32;
  const outerR = 72;

  const mountainGeo = new THREE.RingGeometry(innerR, outerR, radialSegs, ringSegs);
  mountainGeo.rotateX(-Math.PI / 2);

  const posAttr = mountainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const v = new THREE.Vector3();

  const colorShore = new THREE.Color(0x3f6212);  // Cỏ rêu ven hồ
  const colorForest = new THREE.Color(0x166534); // Rừng xanh sườn núi
  const colorPine = new THREE.Color(0x14532d);   // Rừng thông trầm
  const colorRock = new THREE.Color(0x475569);   // Đá xám đỉnh núi
  const tempColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const dist = Math.sqrt(v.x * v.x + v.z * v.z);
    const radialRatio = Math.max(0, Math.min(1, (dist - innerR) / (outerR - innerR)));

    // Đường cong nâng độ cao: sát bờ hồ bằng phẳng (0), dâng cao ở giữa, hạ dần ở viền ngoài
    const envelope = Math.sin(radialRatio * Math.PI);
    const n1 = fbmNoise(v.x * 0.065 + 4.2, v.z * 0.065 + 1.7, 5);
    const n2 = fbmNoise(v.x * 0.18, v.z * 0.18, 3) * 0.25;
    const ridge = Math.pow(n1 + n2, 1.55);

    const elevation = envelope * ridge * 24 - 0.35;
    posAttr.setY(i, elevation);

    // Tô màu chuyển tiếp tự nhiên theo độ cao (Vertex Colors)
    if (elevation < 1.5) {
      tempColor.lerpColors(colorShore, colorForest, Math.max(0, elevation / 1.5));
    } else if (elevation < 8.5) {
      tempColor.lerpColors(colorForest, colorPine, (elevation - 1.5) / 7.0);
    } else {
      tempColor.lerpColors(colorPine, colorRock, Math.min(1, (elevation - 8.5) / 6.0));
    }

    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  mountainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  mountainGeo.computeVertexNormals();

  const mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02
  });
  const mountainRange = new THREE.Mesh(mountainGeo, mountainMat);
  mountainRange.receiveShadow = true;
  scene.add(mountainRange);

  // C. Mỏm đá rêu tự nhiên dưới gốc cây (thay cho khối trụ giả)
  const rockCluster = new THREE.Group();
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x365314,
    roughness: 0.92
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x44403c,
    roughness: 0.88
  });

  // 7 tảng đá biến dạng hữu cơ xếp chồng tự nhiên quanh gốc cây
  for (let r = 0; r < 7; r++) {
    const rGeo = new THREE.DodecahedronGeometry(r === 0 ? 1.55 : 0.75 + (r % 3) * 0.28, 2);
    const rPos = rGeo.attributes.position;
    const rv = new THREE.Vector3();
    for (let k = 0; k < rPos.count; k++) {
      rv.fromBufferAttribute(rPos, k);
      const disp = 0.85 + fbmNoise(rv.x * 1.8 + r, rv.z * 1.8, 3) * 0.35;
      rv.multiplyScalar(disp);
      rPos.setXYZ(k, rv.x, rv.y * 0.45, rv.z);
    }
    rGeo.computeVertexNormals();

    const rock = new THREE.Mesh(rGeo, r % 2 === 0 ? mossMat : stoneMat);
    const angle = (r / 6) * Math.PI * 2;
    const offset = r === 0 ? 0 : 1.05 + (r % 2) * 0.35;
    rock.position.set(Math.cos(angle) * offset, r === 0 ? 0.12 : 0.04, Math.sin(angle) * offset);
    rock.rotation.y = r * 1.1;
    rock.receiveShadow = true;
    rockCluster.add(rock);
  }
  scene.add(rockCluster);

  // D. Khóm cỏ lau & lá súng trôi nổi quanh gò đá
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.7, side: THREE.DoubleSide });
  for (let c = 0; c < 10; c++) {
    const angle = (c / 10) * Math.PI * 2 + 0.3;
    const dist = 1.65 + (c % 3) * 0.35;
    const tuft = new THREE.Group();
    tuft.position.set(Math.cos(angle) * dist, 0.02, Math.sin(angle) * dist);

    for (let blade = 0; blade < 5; blade++) {
      const h = 0.65 + Math.random() * 0.55;
      const bGeo = new THREE.ConeGeometry(0.035, h, 4);
      bGeo.translate(0, h / 2, 0);
      const mesh = new THREE.Mesh(bGeo, reedMat);
      mesh.rotation.z = (Math.random() - 0.5) * 0.45;
      mesh.rotation.x = (Math.random() - 0.5) * 0.45;
      tuft.add(mesh);
    }
    reedClusters.push({ mesh: tuft, phase: Math.random() * Math.PI * 2 });
    scene.add(tuft);
  }

  // Lá súng nhỏ trôi trên mặt hồ
  const padGeo = new THREE.CircleGeometry(0.32, 16, 0.2, Math.PI * 1.85);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  for (let p = 0; p < 12; p++) {
    const a = Math.random() * Math.PI * 2;
    const d = 2.6 + Math.random() * 4.5;
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(Math.cos(a) * d, 0.015, Math.sin(a) * d);
    pad.rotation.y = Math.random() * Math.PI * 2;
    scene.add(pad);
  }
}

// 7. HỆ THỐNG ĐOM ĐÓM & CÁNH HOA RƠI
function createParticles() {
  const ffCount = 120;
  const fPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount * 3; i += 3) {
    fPos[i] = (Math.random() - 0.5) * 24;
    fPos[i + 1] = 0.25 + Math.random() * 10;
    fPos[i + 2] = (Math.random() - 0.5) * 24;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    color: 0xfef08a,
    size: 0.22,
    transparent: true,
    opacity: 0.92
  });
  fireflies = new THREE.Points(fGeo, fMat);
  scene.add(fireflies);

  const petalCount = 110;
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
    opacity: 0.78
  });
  fallingPetals = new THREE.Points(pGeo, pMat);
  scene.add(fallingPetals);
}

// 8. ĐỒNG BỘ THỜI GIAN THỰC VỚI BẦU TRỜI, MẶT TRỜI, MẶT TRĂNG & MẶT HỒ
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

  const clockEl = document.getElementById('realTimeClock');
  const iconEl = document.getElementById('cycleIcon');
  if (clockEl) {
    clockEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  const isNight = manualNightOverride !== null ? manualNightOverride : (hours < 6 || hours >= 18);
  const containerEl = document.querySelector('.canvas-container');

  let progress;
  if (!isNight) {
    progress = manualNightOverride === false ? 0.45 : Math.max(0.05, Math.min(0.95, (timeDecimal - 6) / 12));
  } else {
    const nightHour = hours >= 18 ? timeDecimal - 18 : timeDecimal + 6;
    progress = manualNightOverride === true ? 0.55 : Math.max(0.05, Math.min(0.95, nightHour / 12));
  }

  const skyAngle = progress * Math.PI;
  const orbitRadius = 38;
  const orbX = -Math.cos(skyAngle) * orbitRadius;
  const orbY = Math.sin(skyAngle) * 24 + 4;
  const orbZ = -24;

  if (!isNight) {
    // --- BAN NGÀY ---
    if (containerEl) containerEl.classList.remove('night-mode');
    if (iconEl) iconEl.textContent = '☀️';

    skyUniforms.topColor.value.setHex(0x0284c7);
    skyUniforms.bottomColor.value.setHex(0xe0f2fe);
    if (starField) starField.visible = false;

    sunMesh.visible = true;
    sunMesh.position.set(orbX, orbY, orbZ);
    sunLight.position.copy(sunMesh.position);
    sunLight.intensity = 1.45;

    moonMesh.visible = false;
    moonLight.intensity = 0;

    hemiLight.color.setHex(0xe0f2fe);
    hemiLight.groundColor.setHex(0x0284c7);
    hemiLight.intensity = 0.8;

    scene.fog.color.setHex(0xbae6fd);
    waterMesh.material.color.setHex(0x0369a1);
    waterMesh.material.emissive.setHex(0x0c4a6e);

    if (fireflies) fireflies.visible = false;
  } else {
    // --- BAN ĐÊM ---
    if (containerEl) containerEl.classList.add('night-mode');
    if (iconEl) iconEl.textContent = '🌙';

    skyUniforms.topColor.value.setHex(0x040711);
    skyUniforms.bottomColor.value.setHex(0x1e1b4b);
    if (starField) starField.visible = true;

    sunMesh.visible = false;
    sunLight.intensity = 0;

    moonMesh.visible = true;
    moonMesh.position.set(orbX, orbY, orbZ);
    moonLight.position.copy(moonMesh.position);
    moonLight.intensity = 0.95;

    hemiLight.color.setHex(0x818cf8);
    hemiLight.groundColor.setHex(0x0f172a);
    hemiLight.intensity = 0.5;

    scene.fog.color.setHex(0x090d16);
    waterMesh.material.color.setHex(0x1e1b4b);
    waterMesh.material.emissive.setHex(0x1e1b4b);

    if (fireflies) fireflies.visible = true;
  }
}

// 9. TẠO ỐNG GỖ HỮU CƠ THUÔN NHỎ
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

// 10. CỤM LÁ KÉP LÔNG CHIM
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

// 11. CHÙM HOA TỬ ĐẰNG ĐA TẦNG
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

// 12. NHÃN CÔNG VIỆC THANH MẢNH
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

// 13. DỰNG CÂY TỬ ĐẰNG VỚI DÁNG TÁN VÒM TỰ NHIÊN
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

  const trunkHeight = Math.min(7.6, 4.6 + Math.sqrt(totalBranches) * 0.75 + doneBranches * 0.15);
  const baseRadius = Math.min(0.9, 0.38 + rootCount * 0.032);

  const trunkPoints = [
    new THREE.Vector3(0, 0.25, 0),
    new THREE.Vector3(0.35, trunkHeight * 0.35, 0.2),
    new THREE.Vector3(-0.25, trunkHeight * 0.7, -0.2),
    new THREE.Vector3(0.05, trunkHeight, 0.05)
  ];
  treeGroup.add(createOrganicTube(trunkPoints, baseRadius, 0.16, trunkMat, 32, 14, 0.04));

  const vinePoints = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const angle = t * Math.PI * 3.2;
    const r = (baseRadius * (1 - t) + 0.18 * t) + 0.04;
    vinePoints.push(new THREE.Vector3(Math.cos(angle) * r, 0.25 + t * (trunkHeight - 0.25), Math.sin(angle) * r));
  }
  treeGroup.add(createOrganicTube(vinePoints, 0.09, 0.025, rootMat, 32, 8, 0.02));

  // Bộ rễ đâm sâu dưới lòng hồ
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

  // Các nhánh cây mọc theo dáng tán vòm tự nhiên
  if (totalBranches === 0) {
    treeGroup.add(createPinnateLeafCluster(0, trunkHeight, 0, true, 1.2));
    treeGroup.add(createDetailedWisteriaRaceme(0.12, trunkHeight - 0.1, 0.12, 1.8));
  } else {
    tree.branches.forEach((branch, i) => {
      const heightRatio = (i + 1) / (totalBranches + 1);
      const angle = i * 2.39996;

      const startY = trunkHeight * (0.48 + heightRatio * 0.48);
      const canopyProfile = Math.sin((1 - heightRatio * 0.65) * Math.PI * 0.55);
      const span = 1.6 + canopyProfile * 2.4;

      const endX = Math.cos(angle) * span;
      const endZ = Math.sin(angle) * span;
      const endY = startY + 0.65 + heightRatio * 0.65;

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

      const branchRadius = Math.max(0.08, 0.16 * (1 - heightRatio * 0.4));
      treeGroup.add(createOrganicTube(bPoints, branchRadius, 0.03, branchMat, 20, 8, 0.015));

      const subAngle = angle + (i % 2 === 0 ? 0.6 : -0.6);
      const subEndX = ctrl1X + Math.cos(subAngle) * (span * 0.52);
      const subEndZ = ctrl1Z + Math.sin(subAngle) * (span * 0.52);
      const subEndY = ctrl1Y + 0.35;
      treeGroup.add(createOrganicTube(
        [new THREE.Vector3(ctrl1X, ctrl1Y, ctrl1Z), new THREE.Vector3(subEndX, subEndY, subEndZ)],
        branchRadius * 0.55, 0.018, branchMat, 10, 6, 0.01
      ));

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

// 14. VÒNG LẶP CHUYỂN ĐỘNG 60FPS: SÓNG NƯỚC, GIÓ THỔI & ĐOM ĐÓM
function animate3D() {
  requestAnimationFrame(animate3D);
  const time = performance.now() * 0.0015;

  // Mặt hồ gợn sóng lăn tăn liên tục
  if (waterNormalMap) {
    waterNormalMap.offset.x = time * 0.03;
    waterNormalMap.offset.y = time * 0.02;
  }

  const isNight = fireflies ? fireflies.visible : false;
  const windStrength = isNight ? 0.035 : 0.095;

  // Chùm hoa Tử Đằng đung đưa
  flowerClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.3 + item.phase) * windStrength;
    item.mesh.rotation.x = Math.cos(time * 0.9 + item.phase) * (windStrength * 0.6);
  });

  // Lá cây rung rinh khi gió thổi
  leafClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 2.2 + item.phase) * (windStrength * 1.1);
    item.mesh.rotation.y = Math.cos(time * 1.7 + item.phase) * (windStrength * 0.8);
  });

  // Khóm cỏ lau ven hồ nghiêng theo gió
  reedClusters.forEach(item => {
    item.mesh.rotation.z = Math.sin(time * 1.8 + item.phase) * (windStrength * 1.4);
  });

  // Đom đóm bay lập lòe quanh hồ ban đêm
  if (fireflies && fireflies.visible) {
    fireflies.rotation.y = time * 0.08;
    const fPos = fireflies.geometry.attributes.position.array;
    for (let i = 1; i < fPos.length; i += 3) {
      fPos[i] += Math.sin(time * 2 + i) * 0.006;
    }
    fireflies.geometry.attributes.position.needsUpdate = true;
  }

  // Bầu trời sao xoay rất chậm ban đêm
  if (starField && starField.visible) {
    starField.rotation.y = time * 0.005;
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
