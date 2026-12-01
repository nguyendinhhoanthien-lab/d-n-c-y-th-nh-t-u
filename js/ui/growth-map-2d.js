// --- BẢN ĐỒ TƯ DUY 2D ĐỘNG: HOẠT ẢNH MỌC NHÁNH, CẮM RỄ & THU HỒI KHI XÓA ---

import { computeGrowthMetrics } from '../core/state.js';

let panX = 0;
let panY = 0;
let zoomScale = 1;
let isPanning = false;
let panStart = { x: 0, y: 0 };
let isBound = false;

export function resetGrowthMapCamera() {
  panX = 0;
  panY = 0;
  zoomScale = 1;
  applyTransform();
}

function applyTransform() {
  const viewport = document.getElementById('growthMapViewport');
  if (viewport) {
    viewport.setAttribute('transform', `translate(${panX}, ${panY}) scale(${zoomScale})`);
  }
}

function bindPanZoom(svgEl) {
  if (isBound || !svgEl) return;
  isBound = true;

  svgEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.map-interactive-node')) return;
    isPanning = true;
    panStart = { x: e.clientX - panX, y: e.clientY - panY };
  });

  window.addEventListener('pointermove', (e) => {
    if (!isPanning) return;
    panX = e.clientX - panStart.x;
    panY = e.clientY - panStart.y;
    applyTransform();
  });

  window.addEventListener('pointerup', () => {
    isPanning = false;
  });

  svgEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.1 : 0.9;
    zoomScale = Math.min(2.2, Math.max(0.55, zoomScale * delta));
    applyTransform();
  }, { passive: false });
}

export function animateNodeRemoval(nodeId, onDone) {
  const svgEl = document.getElementById('growthMapSvg');
  if (!svgEl) {
    if (onDone) onDone();
    return;
  }
  const targets = svgEl.querySelectorAll(`[data-node-id="${nodeId}"]`);
  if (targets.length === 0) {
    if (onDone) onDone();
    return;
  }
  targets.forEach(el => el.classList.add('svg-retracting'));
  setTimeout(() => {
    if (onDone) onDone();
  }, 400);
}

export function renderGrowthMap2D(tree, mutation = null, callbacks = {}) {
  const svg = document.getElementById('growthMapSvg');
  if (!svg || !tree) return;
  bindPanZoom(svg);

  const metrics = computeGrowthMetrics(tree);
  const cx = 500;
  const groundY = 445;

  const isAdded = (type, id) => mutation && mutation.action === 'add' && mutation.nodeType === type && mutation.nodeId === id;
  const isPulsed = (type, id) => mutation && mutation.action === 'pulse' && mutation.nodeType === type && mutation.nodeId === id;

  let defs = `
    <defs>
      <filter id="glowGold" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="glowPurple" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3.5" result="blur" />
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <linearGradient id="trunkGrad" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#78350f"/>
        <stop offset="60%" stop-color="#9333ea"/>
        <stop offset="100%" stop-color="#f59e0b"/>
      </linearGradient>
    </defs>
  `;

  let layers = `<g id="growthMapViewport" transform="translate(${panX}, ${panY}) scale(${zoomScale})">`;

  // 1. ĐƯỜNG CHÂN TRỜI MẶT ĐẤT (PHÂN TÁCH TRÊN THÂN/NHÁNH & DƯỚI RỄ)
  layers += `
    <line x1="60" y1="${groundY}" x2="940" y2="${groundY}" stroke="rgba(16, 185, 129, 0.45)" stroke-width="2" stroke-dasharray="8 6"/>
    <text x="80" y="${groundY - 8}" fill="#6ee7b7" font-size="11" font-weight="600">🌿 TẦNG TRÊN: THÂN & NHÁNH HÀNH ĐỘNG</text>
    <text x="80" y="${groundY + 18}" fill="#fcd34d" font-size="11" font-weight="600">🏆 TẦNG DƯỚI: RỄ THÀNH TỰU & CỘT MỐC</text>
  `;

  // 2. TRỤC THÂN CHÍNH & CÁC TẦNG THÂN (T1 -> ĐỈNH NGỌN)
  const tiers = tree.tiers || [];
  const tierPositions = [];
  const trunkTopY = 75;
  const tierStepY = (groundY - trunkTopY) / Math.max(1, tiers.length);

  layers += `<path d="M ${cx} ${groundY} L ${cx} ${trunkTopY}" stroke="url(#trunkGrad)" stroke-width="14" stroke-linecap="round" opacity="0.85"/>`;

  tiers.forEach((tier, idx) => {
    const ty = groundY - (idx + 0.72) * tierStepY;
    const unlocked = idx <= metrics.currentTierIndex;
    tierPositions.push({ id: tier.id, x: cx, y: ty, unlocked });

    const ringColor = unlocked ? '#fbbf24' : '#475569';
    const fillBg = unlocked ? 'rgba(120, 53, 15, 0.88)' : 'rgba(15, 23, 42, 0.9)';
    const filterAttr = unlocked ? 'filter="url(#glowGold)"' : '';

    layers += `
      <g class="map-interactive-node" data-node-id="${tier.id}" ${filterAttr}>
        <rect x="${cx - 110}" y="${ty - 16}" width="220" height="32" rx="16" fill="${fillBg}" stroke="${ringColor}" stroke-width="${unlocked ? 2.2 : 1.2}"/>
        <text x="${cx}" y="${ty + 4}" text-anchor="middle" fill="${unlocked ? '#fef3c7' : '#94a3b8'}" font-size="11.5" font-weight="700">
          ${unlocked ? '👑' : '🔒'} ${tier.name.split(':')[0]} (Cần ${tier.requiredRoots || 1} Rễ)
        </text>
      </g>
    `;
  });

  // 3. KHO RỄ THÀNH TỰU PHÍA DƯỚI MẶT ĐẤT
  const roots = tree.roots || [];
  const rootCoordMap = new Map();
  const rootSpan = Math.min(760, Math.max(240, roots.length * 145));
  const rootStartX = cx - rootSpan / 2;

  roots.forEach((root, idx) => {
    const rx = roots.length === 1 ? cx : rootStartX + (idx / (roots.length - 1)) * rootSpan;
    const ry = groundY + 105 + (idx % 2) * 34;
    rootCoordMap.set(root.id, { x: rx, y: ry, root });

    const animPathClass = isAdded('root', root.id) ? 'svg-grow-path' : '';
    const animNodeClass = (isAdded('root', root.id) || isPulsed('root', root.id)) ? 'svg-grow-node' : '';
    const strokeColor = root.unlocked ? '#f59e0b' : '#38bdf8';
    const dPath = `M ${cx} ${groundY} C ${cx} ${groundY + 45}, ${rx} ${ry - 45}, ${rx} ${ry}`;

    layers += `
      <g class="map-interactive-node ${animNodeClass}" data-node-id="${root.id}" data-action="toggle-root" style="cursor:pointer;">
        <path d="${dPath}" fill="none" stroke="${strokeColor}" stroke-width="${root.unlocked ? 3.5 : 2}" class="${animPathClass}" style="--dash-len: 260;"/>
        <rect x="${rx - 78}" y="${ry - 18}" width="156" height="36" rx="10"
              fill="${root.unlocked ? 'rgba(120, 53, 15, 0.92)' : 'rgba(15, 23, 42, 0.92)'}"
              stroke="${strokeColor}" stroke-width="1.8" ${root.unlocked ? 'filter="url(#glowGold)"' : ''}/>
        <text x="${rx}" y="${ry - 2}" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="700">
          ${root.unlocked ? '🏆' : '🌱'} ${root.text.slice(0, 18)}${root.text.length > 18 ? '…' : ''}
        </text>
        <text x="${rx}" y="${ry + 11}" text-anchor="middle" fill="${root.unlocked ? '#fde68a' : '#7dd3fc'}" font-size="9.5">
          ${root.unlocked ? 'Đã mở khóa' : `Đang nuôi: ${root.progress || 0}%`}
        </text>
      </g>
    `;
  });

  // 4. HỆ THỐNG NHÁNH (CON ĐƯỜNG -> GIAI ĐOẠN -> THÓI QUEN) & DÂY DẪN NĂNG LƯỢNG TỚI RỄ
  const paths = tree.paths || [];
  paths.forEach((path, pIdx) => {
    const isLeft = pIdx % 2 === 0;
    const tierAnchor = tierPositions[Math.min(tierPositions.length - 1, path.tierIndex || 0)] || { x: cx, y: groundY - 90 };
    const dir = isLeft ? -1 : 1;
    const levelIndex = Math.floor(pIdx / 2);
    const branchEndX = cx + dir * (215 + levelIndex * 35);
    const branchEndY = Math.max(95, tierAnchor.y - 18 - levelIndex * 24);

    const pathGrowCls = isAdded('path', path.id) ? 'svg-grow-path' : '';
    const pathNodeCls = isAdded('path', path.id) ? 'svg-grow-node' : '';
    const branchD = `M ${cx} ${tierAnchor.y} Q ${(cx + branchEndX) / 2} ${tierAnchor.y - 25}, ${branchEndX} ${branchEndY}`;

    layers += `
      <g data-node-id="${path.id}" class="${pathNodeCls}">
        <path d="${branchD}" fill="none" stroke="#c084fc" stroke-width="4" stroke-linecap="round" class="${pathGrowCls}" style="--dash-len: 300;"/>
        <rect x="${branchEndX - 74}" y="${branchEndY - 14}" width="148" height="28" rx="14" fill="rgba(88, 28, 135, 0.92)" stroke="#e879f9" stroke-width="1.5"/>
        <text x="${branchEndX}" y="${branchEndY + 4}" text-anchor="middle" fill="#fae8ff" font-size="10.5" font-weight="700">
          🌳 ${path.name.slice(0, 17)}${path.name.length > 17 ? '…' : ''}
        </text>
      </g>
    `;

    // Vẽ các Giai đoạn & Thói quen mọc từ Cành lớn
    (path.stages || []).forEach((stage, sIdx) => {
      const sx = branchEndX + dir * (95 + (sIdx % 2) * 30);
      const sy = branchEndY - 42 + sIdx * 56;
      const stageGrowCls = isAdded('stage', stage.id) ? 'svg-grow-path' : '';
      const stageNodeCls = (isAdded('stage', stage.id) || isPulsed('stage', stage.id)) ? 'svg-grow-node' : '';
      const stageColor = stage.done ? '#34d399' : '#a855f7';

      layers += `
        <g data-node-id="${stage.id}" class="${stageNodeCls}">
          <path d="M ${branchEndX} ${branchEndY} Q ${(branchEndX + sx) / 2} ${sy}, ${sx} ${sy}" fill="none" stroke="${stageColor}" stroke-width="2.5" class="${stageGrowCls}" style="--dash-len: 180;"/>
          <circle cx="${sx}" cy="${sy}" r="13" fill="${stage.done ? '#065f46' : '#3b0764'}" stroke="${stageColor}" stroke-width="2"/>
          <text x="${sx}" y="${sy + 4}" text-anchor="middle" fill="#fff" font-size="11">${stage.done ? '✓' : '🌿'}</text>
          <text x="${sx}" y="${sy - 17}" text-anchor="middle" fill="#e2e8f0" font-size="9.5" font-weight="600">${stage.name.slice(0, 16)}</text>
        </g>
      `;

      // Dây dẫn năng lượng từ Giai đoạn -> Rễ mục tiêu
      if (stage.targetRootId && rootCoordMap.has(stage.targetRootId)) {
        const rPos = rootCoordMap.get(stage.targetRootId);
        layers += `<path d="M ${sx} ${sy + 13} C ${sx} ${groundY}, ${rPos.x} ${groundY}, ${rPos.x} ${rPos.y - 18}" fill="none" stroke="rgba(251, 191, 36, 0.35)" stroke-width="1.4" stroke-dasharray="4 4"/>`;
      }

      // Thói quen con mọc từ Giai đoạn
      (stage.habits || []).forEach((habit, hIdx) => {
        const hx = sx + dir * 72;
        const hy = sy - 18 + hIdx * 34;
        const hGrowCls = isAdded('habit', habit.id) ? 'svg-grow-path' : '';
        const hNodeCls = (isAdded('habit', habit.id) || isPulsed('habit', habit.id)) ? 'svg-grow-node' : '';

        layers += `
          <g class="map-interactive-node ${hNodeCls}" data-node-id="${habit.id}" data-action="tick-habit" data-path-id="${path.id}" data-stage-id="${stage.id}" style="cursor:pointer;">
            <line x1="${sx}" y1="${sy}" x2="${hx}" y2="${hy}" stroke="#38bdf8" stroke-width="1.8" class="${hGrowCls}" style="--dash-len: 110;"/>
            <rect x="${hx - 48}" y="${hy - 11}" width="96" height="22" rx="11" fill="rgba(12, 74, 110, 0.92)" stroke="#38bdf8" stroke-width="1.2"/>
            <text x="${hx}" y="${hy + 3}" text-anchor="middle" fill="#e0f2fe" font-size="9">
              🌱 ${habit.name.slice(0, 10)} (${habit.freqCount}/${habit.targetFreq})
            </text>
          </g>
        `;

        if (habit.targetRootId && rootCoordMap.has(habit.targetRootId)) {
          const rPos = rootCoordMap.get(habit.targetRootId);
          layers += `<path d="M ${hx} ${hy + 11} C ${hx} ${groundY + 10}, ${rPos.x} ${groundY - 10}, ${rPos.x} ${rPos.y - 18}" fill="none" stroke="rgba(56, 189, 248, 0.35)" stroke-width="1.3" stroke-dasharray="3 4"/>`;
        }
      });
    });
  });

  layers += `</g>`;
  svg.innerHTML = defs + layers;

  // Gắn sự kiện click trực tiếp trên các node của Bản đồ 2D
  svg.querySelectorAll('[data-action="toggle-root"]').forEach(el => {
    el.addEventListener('click', () => {
      const rootId = el.getAttribute('data-node-id');
      if (callbacks.onToggleRoot) callbacks.onToggleRoot(rootId);
    });
  });

  svg.querySelectorAll('[data-action="tick-habit"]').forEach(el => {
    el.addEventListener('click', () => {
      const pId = el.getAttribute('data-path-id');
      const sId = el.getAttribute('data-stage-id');
      const hId = el.getAttribute('data-node-id');
      if (callbacks.onTickHabit) callbacks.onTickHabit(pId, sId, hId);
    });
  });
}
