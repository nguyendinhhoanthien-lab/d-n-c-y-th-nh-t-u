// --- NHÁNH ĐỒ HỌA 5: RỪNG ĐẠI THỤ ĐA MỤC TIÊU (CÁC ĐẢO TỬ ĐẰNG VỆ TINH QUANH HỒ) ---

import { getState, getActiveTree, computeGrowthMetrics } from '../core/state.js';

let satelliteGroup = null;
export const satelliteClickTargets = [];

function disposeGroup(group) {
  if (!group) return;
  group.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
  while (group.children.length > 0) group.remove(group.children[0]);
}

function createSatellitePlaque(treeName, progress, isNight) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 480;
  canvas.height = 96;

  const x = 14, y = 12, w = 452, h = 72, r = 18;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = isNight ? 'rgba(15, 23, 42, 0.88)' : 'rgba(30, 41, 59, 0.84)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = 'bold 20px Segoe UI, sans-serif';
  ctx.fillStyle = '#e9d5ff';
  ctx.textAlign = 'center';
  const shortName = treeName.length > 26 ? treeName.slice(0, 26) + '...' : treeName;
  ctx.fillText(`🏝️ ${shortName}`, 240, 40);

  ctx.font = 'bold 18px Segoe UI, sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.fillText(`Tiến độ: ${progress}% • Bấm để chuyển sang cây này`, 240, 68);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true })
  );
  sprite.scale.set(13.5, 2.7, 1);
  return sprite;
}

function buildSingleSatelliteIsland(tree, index, totalOther, isNight) {
  const holder = new THREE.Group();
  const metrics = computeGrowthMetrics(tree);
  const ratio = Math.min(1, Math.max(0.15, metrics.totalProgress / 100));

  // Đặt các đảo vệ tinh trên vòng hồ bán kính 76m (cách đảo trung tâm 25.5m và nằm trong lòng hồ 105m)
  const angle = -Math.PI * 0.15 + (index / Math.max(1, totalOther)) * Math.PI * 1.3;
  const orbitR = 74.0 + (index % 2) * 8.0;
  const wx = Math.cos(angle) * orbitR;
  const wz = Math.sin(angle) * orbitR;
  holder.position.set(wx, 0, wz);

  // 1. Đảo cỏ vệ tinh bán kính 9.5m
  const islandMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 11.0, 1.5, 28),
    new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.82 })
  );
  islandMesh.position.y = 0.1;
  islandMesh.receiveShadow = true;
  holder.add(islandMesh);

  // Vòng sáng định vị quanh đảo vệ tinh
  const ringGeo = new THREE.RingGeometry(10.5, 11.4, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMesh = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: isNight ? 0.45 : 0.22,
      side: THREE.DoubleSide
    })
  );
  ringMesh.position.y = 0.08;
  holder.add(ringMesh);

  // 2. Thân cây Tử Đằng vệ tinh (tỉ lệ thu nhỏ vừa mắt ở tầm xa: cao 11m - 18m)
  const trunkH = 10.5 + ratio * 7.5;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.6, 0),
    new THREE.Vector3(-0.7, trunkH * 0.45, 0.4),
    new THREE.Vector3(0.4, trunkH, -0.2)
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 14, 0.72, 10, false);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x7c4d2b,
    emissive: 0xb45309,
    emissiveIntensity: isNight ? 0.45 : 0.1,
    roughness: 0.85
  });
  holder.add(new THREE.Mesh(trunkGeo, trunkMat));

  // 3. Vòm tán hoa Tử Đằng vệ tinh & các dải hoa rủ
  const canopyR = 7.5 + ratio * 4.5;
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x9333ea,
    emissive: 0xc084fc,
    emissiveIntensity: isNight ? 0.85 : 0.25,
    roughness: 0.45
  });
  const canopyDome = new THREE.Mesh(new THREE.SphereGeometry(canopyR, 18, 12), canopyMat);
  canopyDome.scale.set(1.25, 0.42, 1.25);
  canopyDome.position.set(0.3, trunkH + 0.8, -0.2);
  holder.add(canopyDome);

  const strandGeo = new THREE.ConeGeometry(0.38, 3.6, 6);
  strandGeo.rotateX(Math.PI);
  const strandMat = new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0xf0abfc,
    emissiveIntensity: isNight ? 0.95 : 0.3
  });

  for (let s = 0; s < 18; s++) {
    const a = (s / 18) * Math.PI * 2;
    const r = canopyR * (0.45 + (s % 3) * 0.24);
    const strand = new THREE.Mesh(strandGeo, strandMat);
    strand.position.set(
      0.3 + Math.cos(a) * r,
      trunkH - 0.8 - (s % 2) * 0.6,
      -0.2 + Math.sin(a) * r
    );
    holder.add(strand);
  }

  // 4. Biển tên nổi phía trên cây vệ tinh
  const plaque = createSatellitePlaque(tree.name, metrics.totalProgress, isNight);
  plaque.position.set(0, trunkH + 5.2, 0);
  holder.add(plaque);

  // Vùng nhận diện click vô hình bao trọn đảo vệ tinh để bấm cực nhạy
  const hitZone = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 11.5, trunkH + 6.0, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitZone.position.y = (trunkH + 6.0) * 0.5;
  hitZone.userData.satelliteTreeId = tree.id;
  hitZone.userData.satelliteTreeName = tree.name;
  holder.add(hitZone);
  satelliteClickTargets.push(hitZone);

  return holder;
}

export function rebuildSatelliteForest(scene, isNight = false) {
  if (!scene) return;
  if (!satelliteGroup) {
    satelliteGroup = new THREE.Group();
    scene.add(satelliteGroup);
  }

  disposeGroup(satelliteGroup);
  satelliteClickTargets.length = 0;

  const state = getState();
  const activeTree = getActiveTree();
  const otherTrees = (state.trees || []).filter(t => !activeTree || t.id !== activeTree.id);

  otherTrees.forEach((tree, idx) => {
    const island = buildSingleSatelliteIsland(tree, idx, otherTrees.length, isNight);
    satelliteGroup.add(island);
  });
}

export function animateSatelliteForest(time) {
  if (!satelliteGroup) return;
  satelliteGroup.children.forEach((island, idx) => {
    island.position.y = Math.sin(time * 1.1 + idx * 1.7) * 0.14;
  });
}
