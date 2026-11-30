// --- MODULE: VẼ ĐỒ HỌA SVG CÂY HOA TỬ ĐẰNG ---

function createWisteriaRaceme(svg, x, y, length, scale, delaySec) {
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.setAttribute('class', 'wisteria-cluster');
  group.style.animationDelay = `${delaySec}s`;

  const stem = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  stem.setAttribute('x1', x);
  stem.setAttribute('y1', y);
  stem.setAttribute('x2', x);
  stem.setAttribute('y2', y + length);
  stem.setAttribute('stroke', '#86efac');
  stem.setAttribute('stroke-width', '1.2');
  group.appendChild(stem);

  const colors = ['#7e22ce', '#9333ea', '#a855f7', '#c084fc', '#d8b4fe', '#f0abfc', '#f5d0fe'];
  const steps = Math.floor(length / 6);

  for (let s = 0; s < steps; s++) {
    const progress = s / steps;
    const cy = y + 4 + s * 6;
    const spread = (1 - progress * 0.75) * 9 * scale;
    const radius = (1 - progress * 0.5) * 4.2 * scale;
    const colorIdx = Math.min(colors.length - 1, Math.floor(progress * colors.length));

    [-1, 0, 1].forEach((offset, idx) => {
      if (progress > 0.75 && offset !== 0) return;
      const cx = x + offset * spread * (idx === 1 ? 0 : 0.85) + (s % 2 === 0 ? 1.5 : -1.5);
      const petal = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      petal.setAttribute('cx', cx);
      petal.setAttribute('cy', cy);
      petal.setAttribute('r', Math.max(1.8, radius));
      petal.setAttribute('fill', colors[colorIdx]);
      petal.setAttribute('opacity', 0.92 - progress * 0.15);
      group.appendChild(petal);
    });
  }

  svg.appendChild(group);
}

function renderTreeSVG(tree) {
  const svg = document.getElementById('treeSvg');
  svg.innerHTML = '';

  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.innerHTML = `
    <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#3e2723" />
      <stop offset="45%" stop-color="#6d4c41" />
      <stop offset="100%" stop-color="#2c1810" />
    </linearGradient>
    <linearGradient id="rootGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6d4c41" />
      <stop offset="60%" stop-color="#a1887f" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  `;
  svg.appendChild(defs);

  const groundY = 336;
  const centerX = 400;

  // Đom đóm & cánh hoa bay trên trời
  for (let i = 0; i < 14; i++) {
    const spark = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    spark.setAttribute('cx', 80 + (i * 53) % 640);
    spark.setAttribute('cy', 60 + (i * 37) % 240);
    spark.setAttribute('r', (i % 2) + 1.2);
    spark.setAttribute('fill', i % 2 === 0 ? '#e879f9' : '#fde047');
    spark.setAttribute('opacity', '0.45');
    svg.appendChild(spark);
  }

  // Đường mặt đất
  const groundMound = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  groundMound.setAttribute('d', `M 0 ${groundY} Q ${centerX} ${groundY - 14} 800 ${groundY}`);
  groundMound.setAttribute('stroke', '#5d4037');
  groundMound.setAttribute('stroke-width', '4');
  groundMound.setAttribute('fill', 'none');
  svg.appendChild(groundMound);

  // Bộ rễ cổ thụ dưới lòng đất
  const rootCount = tree.roots.length;
  const maxDepth = Math.min(235, 55 + rootCount * 16);
  const baseThickness = Math.min(38, 16 + rootCount * 1.4);

  const mainCurves = [
    `M ${centerX - 8} ${groundY - 4} C ${centerX - 35} ${groundY + maxDepth * 0.35}, ${centerX + 25} ${groundY + maxDepth * 0.7}, ${centerX - 12} ${groundY + maxDepth}`,
    `M ${centerX + 8} ${groundY - 4} C ${centerX + 38} ${groundY + maxDepth * 0.4}, ${centerX - 22} ${groundY + maxDepth * 0.75}, ${centerX + 14} ${groundY + maxDepth * 0.92}`,
    `M ${centerX} ${groundY - 2} C ${centerX - 15} ${groundY + maxDepth * 0.45}, ${centerX + 15} ${groundY + maxDepth * 0.65}, ${centerX} ${groundY + maxDepth * 1.04}`
  ];

  mainCurves.forEach((d, idx) => {
    const rPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    rPath.setAttribute('d', d);
    rPath.setAttribute('stroke', 'url(#rootGrad)');
    rPath.setAttribute('stroke-width', Math.max(3.5, (baseThickness * 0.35) - idx * 1.5));
    rPath.setAttribute('fill', 'none');
    rPath.setAttribute('stroke-linecap', 'round');
    svg.appendChild(rPath);
  });

  tree.roots.slice(0, 18).forEach((root, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const tier = Math.floor(i / 2) + 1;
    const startY = groundY + Math.min(maxDepth - 20, tier * 20);
    const reachX = side * (45 + tier * 24 + (i % 3) * 14);
    const endY = startY + 28 + (i % 3) * 15;

    const cp1x = centerX + reachX * 0.35;
    const cp1y = startY - 6 + (i % 2) * 12;
    const cp2x = centerX + reachX * 0.75;
    const cp2y = endY + 10;

    const latRoot = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    latRoot.setAttribute('d', `M ${centerX + side * 4} ${startY} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${centerX + reachX} ${endY}`);
    latRoot.setAttribute('stroke', i < 5 ? '#d7ccc8' : '#8d6e63');
    latRoot.setAttribute('stroke-width', Math.max(1.8, 5.5 - tier * 0.35));
    latRoot.setAttribute('fill', 'none');
    latRoot.setAttribute('stroke-linecap', 'round');
    svg.appendChild(latRoot);

    const subTendril = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    subTendril.setAttribute('d', `M ${cp2x} ${cp2y - 4} Q ${cp2x + side * 15} ${endY + 14} ${centerX + reachX * 0.9} ${endY + 22}`);
    subTendril.setAttribute('stroke', '#a1887f');
    subTendril.setAttribute('stroke-width', '1.2');
    subTendril.setAttribute('fill', 'none');
    subTendril.setAttribute('opacity', '0.7');
    svg.appendChild(subTendril);

    const tip = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    tip.setAttribute('cx', centerX + reachX);
    tip.setAttribute('cy', endY);
    tip.setAttribute('r', '2.8');
    tip.setAttribute('fill', '#fbbf24');
    tip.setAttribute('filter', 'url(#glow)');
    svg.appendChild(tip);
  });

  // Thân cây Tử Đằng uốn lượn
  const doneBranches = tree.branches.filter(b => b.done).length;
  const totalBranches = tree.branches.length;
  const trunkHeight = Math.min(185, 115 + totalBranches * 10 + doneBranches * 6);
  const topY = groundY - trunkHeight;

  const trunkBody = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  trunkBody.setAttribute('d', `
    M ${centerX - baseThickness / 2} ${groundY + 2}
    C ${centerX - baseThickness * 0.7} ${groundY - trunkHeight * 0.35},
      ${centerX + 28} ${groundY - trunkHeight * 0.7},
      ${centerX - 8} ${topY}
    L ${centerX + 8} ${topY}
    C ${centerX + 42} ${groundY - trunkHeight * 0.68},
      ${centerX - baseThickness * 0.25} ${groundY - trunkHeight * 0.35},
      ${centerX + baseThickness / 2} ${groundY + 2}
    Z
  `);
  trunkBody.setAttribute('fill', 'url(#trunkGrad)');
  svg.appendChild(trunkBody);

  const barkVine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  barkVine.setAttribute('d', `M ${centerX - 4} ${groundY} C ${centerX + 18} ${groundY - trunkHeight * 0.35}, ${centerX - 18} ${groundY - trunkHeight * 0.65}, ${centerX + 2} ${topY + 5}`);
  barkVine.setAttribute('stroke', '#a1887f');
  barkVine.setAttribute('stroke-width', '2.2');
  barkVine.setAttribute('fill', 'none');
  barkVine.setAttribute('opacity', '0.55');
  svg.appendChild(barkVine);

  // Các cành hoa Tử Đằng
  if (totalBranches === 0) {
    const sprout = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    sprout.setAttribute('cx', centerX);
    sprout.setAttribute('cy', topY);
    sprout.setAttribute('r', '14');
    sprout.setAttribute('fill', '#10b981');
    svg.appendChild(sprout);
    createWisteriaRaceme(svg, centerX, topY + 6, 32, 0.85, 0);
  } else {
    tree.branches.forEach((branch, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      const ratio = (tier + 1) / (Math.ceil(totalBranches / 2) + 0.4);

      const trunkCurveOffset = Math.sin(ratio * Math.PI) * 12;
      const startX = centerX + trunkCurveOffset;
      const startY = groundY - trunkHeight * (0.38 + ratio * 0.58);

      const spanX = side * (115 + (tier % 2) * 40 + (i % 3) * 15);
      const endX = startX + spanX;
      const endY = startY - 28 - (tier % 2) * 16;

      const ctrlX = startX + spanX * 0.55;
      const ctrlY = startY - 42;

      const bough = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      bough.setAttribute('d', `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`);
      bough.setAttribute('stroke', branch.done ? '#7e22ce' : '#78716c');
      bough.setAttribute('stroke-width', branch.done ? '5.5' : '3.5');
      bough.setAttribute('fill', 'none');
      bough.setAttribute('stroke-linecap', 'round');
      bough.style.cursor = 'pointer';
      bough.onclick = () => toggleBranch(branch.id);
      svg.appendChild(bough);

      const leafColor = branch.done ? '#059669' : '#475569';
      [
        { lx: startX + spanX * 0.5, ly: startY - 22, r: branch.done ? 16 : 9 },
        { lx: endX, ly: endY - 4, r: branch.done ? 20 : 10 }
      ].forEach(leaf => {
        const foliage = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        foliage.setAttribute('cx', leaf.lx);
        foliage.setAttribute('cy', leaf.ly);
        foliage.setAttribute('rx', leaf.r * 1.3);
        foliage.setAttribute('ry', leaf.r * 0.75);
        foliage.setAttribute('fill', leafColor);
        foliage.setAttribute('opacity', branch.done ? '0.88' : '0.45');
        foliage.style.cursor = 'pointer';
        foliage.onclick = () => toggleBranch(branch.id);
        svg.appendChild(foliage);
      });

      if (branch.done) {
        createWisteriaRaceme(svg, startX + spanX * 0.45, startY - 14, 46, 0.85, i * 0.3);
        createWisteriaRaceme(svg, startX + spanX * 0.72, endY + 4, 62, 1.0, i * 0.3 + 0.5);
        createWisteriaRaceme(svg, endX, endY + 2, 52, 0.92, i * 0.3 + 1.0);
      } else {
        const bud = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        bud.setAttribute('cx', endX);
        bud.setAttribute('cy', endY + 10);
        bud.setAttribute('rx', '4');
        bud.setAttribute('ry', '8');
        bud.setAttribute('fill', '#a855f7');
        bud.setAttribute('opacity', '0.6');
        bud.style.cursor = 'pointer';
        bud.onclick = () => toggleBranch(branch.id);
        svg.appendChild(bud);
      }

      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', endX + side * 18);
      label.setAttribute('y', endY - 12);
      label.setAttribute('fill', branch.done ? '#f3e8ff' : '#cbd5e1');
      label.setAttribute('font-size', '12');
      label.setAttribute('font-weight', branch.done ? 'bold' : 'normal');
      label.setAttribute('text-anchor', side === -1 ? 'end' : 'start');
      label.style.cursor = 'pointer';
      label.onclick = () => toggleBranch(branch.id);
      label.textContent = (branch.done ? '🪻 ' : '• ') + (branch.text.length > 22 ? branch.text.slice(0, 22) + '...' : branch.text);
      svg.appendChild(label);
    });
  }
}
