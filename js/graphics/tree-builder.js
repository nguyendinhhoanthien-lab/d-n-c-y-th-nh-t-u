// --- NHÁNH ĐỒ HỌA 3: DỰNG HÌNH CÂY TỬ ĐẰNG, BỘ RỄ & CHÙM HOA ---

import { getBarkTextures } from './noise.js';

export const flowerClusters = [];
export const leafClusters = [];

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
    const subTwig = new THREE.Group();
    subTwig.rotation.y = (b - 1) * 0.7;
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

function createDetailedWisteriaRaceme(x, y, z, length = 2.4) {
  const cluster = new THREE.Group();
  cluster.position.set(x, y, z);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.008, length, 6),
    new THREE.MeshBasicMaterial({ color: 0x86efac })
  );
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
    const colorIdx = Math.min(palette.length - 1, Math.floor(progress * palette.length));

    const floret = new THREE.Mesh(petalGeo, new THREE.MeshPhongMaterial({
      color: palette[colorIdx],
      emissive: 0x4c1d95,
      emissiveIntensity: 0.28,
      shininess: 75
    }));
    floret.position.set(Math.cos(angle) * maxRadius, py, Math.sin(angle) * maxRadius);
    floret.scale.setScalar((1 - progress * 0.48) * 1.0);
    cluster.add(floret);
  }

  flowerClusters.push({ mesh: cluster, phase: Math.random() * Math.PI * 2 });
  return cluster;
}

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

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
  sprite.scale.set(3.8, 0.75, 1);
  return sprite;
}

export function buildWisteriaTree(treeGroup, tree) {
  if (!treeGroup || !tree) return;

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

  // 1. Thân chính cổ thụ & Dây leo quấn quanh
  const trunkHeight = Math.min(7.6, 4.6 + Math.sqrt(totalBranches) * 0.75 + doneBranches * 0.15);
  const baseRadius = Math.min(0.9, 0.38 + rootCount * 0.032);

  treeGroup.add(createOrganicTube([
    new THREE.Vector3(0, 0.25, 0),
    new THREE.Vector3(0.35, trunkHeight * 0.35, 0.2),
    new THREE.Vector3(-0.25, trunkHeight * 0.7, -0.2),
    new THREE.Vector3(0.05, trunkHeight, 0.05)
  ], baseRadius, 0.16, trunkMat, 32, 14, 0.04));

  const vinePoints = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const angle = t * Math.PI * 3.2;
    const r = (baseRadius * (1 - t) + 0.18 * t) + 0.04;
    vinePoints.push(new THREE.Vector3(Math.cos(angle) * r, 0.25 + t * (trunkHeight - 0.25), Math.sin(angle) * r));
  }
  treeGroup.add(createOrganicTube(vinePoints, 0.09, 0.025, rootMat, 32, 8, 0.02));

  // 2. Bộ rễ đâm sâu dưới đáy hồ (Rễ cái + Rễ phụ phát sáng)
  const maxDepth = Math.min(8.2, 2.2 + rootCount * 0.42);
  for (let m = 0; m < 4; m++) {
    const a = (m / 4) * Math.PI * 2;
    treeGroup.add(createOrganicTube([
      new THREE.Vector3(Math.cos(a) * 0.25, 0.1, Math.sin(a) * 0.25),
      new THREE.Vector3(Math.cos(a + 0.8) * 0.8, -maxDepth * 0.35, Math.sin(a + 0.8) * 0.8),
      new THREE.Vector3(Math.cos(a - 0.5) * 0.5, -maxDepth * 0.72, Math.sin(a - 0.5) * 0.5),
      new THREE.Vector3(Math.cos(a + 0.3) * 0.2, -maxDepth, Math.sin(a + 0.3) * 0.2)
    ], baseRadius * 0.45, 0.03, rootMat, 22, 10, 0.025));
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

    treeGroup.add(createOrganicTube([
      new THREE.Vector3(0, startY, 0),
      new THREE.Vector3(endX * 0.5, startY - 0.3, endZ * 0.5),
      new THREE.Vector3(endX, endY, endZ)
    ], 0.14, 0.02, rootMat, 14, 8, 0.02));

    const tip = new THREE.Mesh(nutrientGeo, nutrientMat);
    tip.position.set(endX, endY, endZ);
    treeGroup.add(tip);
  });

  // 3. Các nhánh cây tán vòm tự nhiên & Chùm hoa Tử Đằng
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

      const ctrl1X = endX * 0.45, ctrl1Y = startY + 0.75, ctrl1Z = endZ * 0.45;
      const ctrl2X = endX * 0.82, ctrl2Y = endY + 0.25, ctrl2Z = endZ * 0.82;

      const branchMat = new THREE.MeshStandardMaterial({
        map: barkTex.map,
        color: branch.done ? 0x7e22ce : 0x64748b,
        roughness: 0.8
      });

      const branchRadius = Math.max(0.08, 0.16 * (1 - heightRatio * 0.4));
      treeGroup.add(createOrganicTube([
        new THREE.Vector3(0, startY, 0),
        new THREE.Vector3(ctrl1X, ctrl1Y, ctrl1Z),
        new THREE.Vector3(ctrl2X, ctrl2Y, ctrl2Z),
        new THREE.Vector3(endX, endY, endZ)
      ], branchRadius, 0.03, branchMat, 20, 8, 0.015));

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
        const bud = new THREE.Mesh(
          new THREE.ConeGeometry(0.13, 0.4, 8),
          new THREE.MeshPhongMaterial({ color: 0xa855f7, emissive: 0x3b0764 })
        );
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
