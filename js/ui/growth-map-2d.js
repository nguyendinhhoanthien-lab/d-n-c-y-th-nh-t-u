// --- NHÁNH ĐỒ HỌA 2D: BẢN ĐỒ TƯ DUY SINH TRƯỞNG & CLICK SOI PHÂN KHÚC ---

import { computeGrowthMetrics, consumeLastMutation } from '../core/state.js';
import {
  showNodeInspector,
  refreshNodeInspector,
  getCurrentInspection,
  setInspectorFocusCallback
} from './inspector-card.js';

let currentTreeRef = null;
let viewBoxState = { x: 0, y: 0, w: 1000, h: 720 };
let isPanning = false;
let panStart = { x: 0, y: 0 };
let isMapEventsBound = false;

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncate(str, max = 18) {
  const s = String(str || '');
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

export function initGrowthMap2D() {
  const svg = document.getElementById('growthMapSvg');
  if (!svg || isMapEventsBound) return;
  isMapEventsBound = true;

  // Khi bảng soi đổi mục chọn -> vẽ lại bản đồ để tô sáng đúng nhánh/rễ đang xem
  setInspectorFocusCallback(() => {
    if (currentTreeRef) renderGrowthMap2D(currentTreeRef, true);
  });

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const scale = e.deltaY > 0 ? 1.1 : 0.9;
    const newW = Math.max(480, Math.min(2000, viewBoxState.w * scale));
    const newH = Math.max(350, Math.min(1440, viewBoxState.h * scale));
    viewBoxState.x += (viewBoxState.w - newW) * 0.5;
    viewBoxState.y += (viewBoxState.h - newH) * 0.5;
    viewBoxState.w = newW;
    viewBoxState.h = newH;
    svg.setAttribute('viewBox', `${viewBoxState.x} ${viewBoxState.y} ${viewBoxState.w} ${viewBoxState.h}`);
  }, { passive: false });

  svg.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-node-id]')) return;
    isPanning = true;
    panStart = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('pointermove', (e) => {
    if (!isPanning) return;
    const dx = (e.clientX - panStart.x) * (viewBoxState.w / svg.clientWidth);
    const dy = (e.clientY - panStart.y) * (viewBoxState.h / svg.clientHeight);
    panStart = { x: e.clientX, y: e.clientY };
    viewBoxState.x -= dx;
    viewBoxState.y -= dy;
    svg.setAttribute('viewBox', `${viewBoxState.x} ${viewBoxState.y} ${viewBoxState.w} ${viewBoxState.h}`);
  });

  window.addEventListener('pointerup', () => {
    isPanning = false;
  });

  document.getElementById('resetMapZoomBtn')?.addEventListener('click', () => {
    viewBoxState = { x: 0, y: 0, w: 1000, h: 720 };
    svg.setAttribute('viewBox', '0 0 1000 720');
  });
}

export function animateNodeRemoval(nodeId, onComplete) {
  const svg = document.getElementById('growthMapSvg');
  const targets = svg ? svg.querySelectorAll(`[data-node-id="${nodeId}"], [data-edge-target="${nodeId}"]`) : [];
  if (targets.length > 0) {
    targets.forEach(el => el.classList.add('svg-retracting'));
    setTimeout(() => {
      if (typeof onComplete === 'function') onComplete();
    }, 390);
  } else if (typeof onComplete === 'function') {
    onComplete();
  }
}

export function renderGrowthMap2D(tree, skipMutationConsume = false) {
  const svg = document.getElementById('growthMapSvg');
  if (!svg || !tree) return;
  currentTreeRef = tree;

  const metrics = computeGrowthMetrics(tree);
  const mutation = skipMutationConsume ? null : consumeLastMutation();
  const focus = getCurrentInspection();
  const tiers = tree.tiers || [];

  const trunkX = 500;
  const groundY = 425;
  const crownTopY = 125;
  const trunkBottomY = 445;

  const rootAnchors = {};
  const tierAnchors = [];
  const edgeSvg = [];
  const nodeSvg = [];

  // 1. MẶT ĐẤT & MẶT NƯỚC NGĂN CÁCH THÂN - RỄ
  edgeSvg.push(`
    <defs>
      <linearGradient id="trunkGrad" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#78350f"/>
        <stop offset="55%" stop-color="#a855f7"/>
        <stop offset="100%" stop-color="#f59e0b"/>
      </linearGradient>
      <linearGradient id="rootGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0284c7"/>
        <stop offset="100%" stop-color="#38bdf8"/>
      </linearGradient>
    </defs>
    <line x1="60" y1="${groundY}" x2="940" y2="${groundY}" stroke="rgba(56, 189, 248, 0.32)" stroke-width="2" stroke-dasharray="6 6"/>
    <text x="930" y="${groundY - 8}" text-anchor="end" fill="#94a3b8" font-size="11">▲ TẦNG THÂN &amp; NHÁNH HÀNH ĐỘNG (Click vào từng nhánh để soi)</text>
    <text x="930" y="${groundY + 16}" text-anchor="end" fill="#38bdf8" font-size="11">▼ HỆ RỄ THÀNH TỰU NUÔI DƯỠNG (Click vào Rễ để xem nhánh nuôi)</text>
  `);

  // 2. VẼ THÂN CHÍNH & CÁC TẦNG PHÂN CẤP
  const unlockedTopY = groundY - ((metrics.currentTierIndex + 1) / Math.max(1, tiers.length)) * (groundY - crownTopY);
  edgeSvg.push(`
    <line x1="${trunkX}" y1="${trunkBottomY}" x2="${trunkX}" y2="${crownTopY}" stroke="rgba(148, 163, 184, 0.22)" stroke-width="16" stroke-linecap="round"/>
    <line x1="${trunkX}" y1="${trunkBottomY}" x2="${trunkX}" y2="${unlockedTopY}" stroke="url(#trunkGrad)" stroke-width="16" stroke-linecap="round"/>
  `);

  tiers.forEach((tier, idx) => {
    const ratio = (idx + 1) / tiers.length;
    const ty = groundY - ratio * (groundY - crownTopY);
    const unlocked = idx <= metrics.currentTierIndex;
    tierAnchors.push({ x: trunkX, y: ty, unlocked });

    nodeSvg.push(`
      <g data-node-id="${tier.id}" class="svg-grow-node">
        <circle cx="${trunkX}" cy="${ty}" r="${unlocked ? 14 : 10}" fill="${unlocked ? '#f59e0b' : '#1e293b'}" stroke="${unlocked ? '#fef08a' : '#64748b'}" stroke-width="2.5"/>
        <text x="${trunkX}" y="${ty + 4}" text-anchor="middle" fill="${unlocked ? '#0f172a' : '#cbd5e1'}" font-size="10" font-weight="bold">T${idx + 1}</text>
        <rect x="${trunkX - 78}" y="${ty - 28}" width="156" height="17" rx="8" fill="rgba(15,23,42,0.88)" stroke="${unlocked ? 'rgba(251,191,36,0.6)' : 'rgba(148,163,184,0.3)'}"/>
        <text x="${trunkX}" y="${ty - 16}" text-anchor="middle" fill="${unlocked ? '#fde68a' : '#94a3b8'}" font-size="10" font-weight="600">
          ${unlocked ? '👑' : '🔒'} ${escapeXml(truncate(tier.name, 22))}
        </text>
      </g>
    `);
  });

  // 3. VẼ RỄ CỌC TRUNG TÂM & CÁC RỄ THÀNH TỰU BÊN DƯỚI
  edgeSvg.push(`
    <path d="M ${trunkX} ${trunkBottomY} L ${trunkX} 675" stroke="url(#rootGrad)" stroke-width="9" stroke-linecap="round"/>
  `);
  nodeSvg.push(`
    <g>
      <rect x="${trunkX - 95}" y="665" width="190" height="24" rx="12" fill="#0f172a" stroke="#fbbf24" stroke-width="1.5"/>
      <text x="${trunkX}" y="681" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="bold">💎 RỄ CỌC: MỤC TIÊU CẢ ĐỜI</text>
    </g>
  `);

  const roots = tree.roots || [];
  roots.forEach((root, idx) => {
    const side = idx % 2 === 0 ? -1 : 1;
    const rank = Math.floor(idx / 2);
    const startY = 470 + Math.min(130, rank * 36);
    const rx = trunkX + side * (165 + (rank % 2) * 85);
    const ry = 515 + rank * 52;
    rootAnchors[root.id] = { x: rx, y: ry };

    const isFocusedRoot = focus && (
      (focus.type === 'root' && focus.rootId === root.id) ||
      (focus.type !== 'root' && focus.targetRootId === root.id)
    );
    const isDimmed = focus && !isFocusedRoot;

    const isNewRoot = mutation?.action === 'add' && mutation?.nodeId === root.id;
    const d = `M ${trunkX} ${startY} C ${trunkX + side * 70} ${startY + 25}, ${rx - side * 50} ${ry - 10}, ${rx} ${ry}`;

    edgeSvg.push(`
      <path data-edge-target="${root.id}" d="${d}" fill="none"
        stroke="${root.unlocked ? '#fbbf24' : '#38bdf8'}"
        stroke-width="${isFocusedRoot ? 5.5 : (root.unlocked ? 3.5 : 2.2)}"
        opacity="${isDimmed ? 0.25 : 1}"
        class="${isNewRoot ? 'svg-grow-path' : ''}" style="--dash-len: 280"/>
    `);

    nodeSvg.push(`
      <g data-node-id="${root.id}" data-inspect-type="root" data-root-id="${root.id}"
         opacity="${isDimmed ? 0.35 : 1}" style="cursor:pointer;"
         class="${isNewRoot ? 'svg-grow-node' : ''}">
        <rect x="${rx - 86}" y="${ry - 18}" width="172" height="36" rx="10"
          fill="${root.unlocked ? 'rgba(120, 53, 15, 0.94)' : 'rgba(15, 23, 42, 0.94)'}"
          stroke="${isFocusedRoot ? '#ffffff' : (root.unlocked ? '#fbbf24' : '#38bdf8')}"
          stroke-width="${isFocusedRoot ? 2.6 : 1.6}"/>
        <text x="${rx}" y="${ry - 2}" text-anchor="middle" fill="${root.unlocked ? '#fef08a' : '#e0f2fe'}" font-size="11" font-weight="bold">
          ${root.unlocked ? '🏆' : '🔒'} ${escapeXml(truncate(root.text, 20))}
        </text>
        <text x="${rx}" y="${ry + 12}" text-anchor="middle" fill="#94a3b8" font-size="9.5">
          Nuôi: ${root.linkedCount || 0} nhánh • ${root.progress || 0}% (Click soi)
        </text>
      </g>
    `);
  });

  // 4. VẼ CÁC CÀNH LỚN -> NHÁNH GIAI ĐOẠN -> LÁ THÓI QUEN
  const paths = tree.paths || [];
  paths.forEach((path, pIdx) => {
    const side = pIdx % 2 === 0 ? -1 : 1;
    const rank = Math.floor(pIdx / 2);
    const tierAnchor = tierAnchors[Math.min(tierAnchors.length - 1, path.tierIndex || 0)] || { x: trunkX, y: 360 };
    const px = trunkX + side * (185 + rank * 35);
    const py = Math.max(95, tierAnchor.y - 28 - rank * 65);

    const isFocusPath = focus && focus.pathId === path.id;
    const isDimmedPath = focus && focus.type !== 'root' && !isFocusPath;
    const isNewPath = mutation?.action === 'add' && mutation?.nodeId === path.id;
    const pathD = `M ${trunkX} ${tierAnchor.y} Q ${trunkX + side * 85} ${tierAnchor.y - 10}, ${px} ${py}`;

    edgeSvg.push(`
      <path data-edge-target="${path.id}" d="${pathD}" fill="none" stroke="#c084fc"
        stroke-width="${isFocusPath ? 5.5 : 4}" opacity="${isDimmedPath ? 0.25 : 1}"
        class="${isNewPath ? 'svg-grow-path' : ''}" style="--dash-len: 260"/>
    `);

    nodeSvg.push(`
      <g data-node-id="${path.id}" data-inspect-type="path" data-path-id="${path.id}"
         opacity="${isDimmedPath ? 0.35 : 1}" style="cursor:pointer;"
         class="${isNewPath ? 'svg-grow-node' : ''}">
        <rect x="${px - 76}" y="${py - 16}" width="152" height="32" rx="9" fill="#2e1065"
          stroke="${isFocusPath && focus.type === 'path' ? '#ffffff' : '#c084fc'}"
          stroke-width="${isFocusPath && focus.type === 'path' ? 2.5 : 1.5}"/>
        <text x="${px}" y="${py + 4}" text-anchor="middle" fill="#f3e8ff" font-size="11" font-weight="bold">
          🌳 ${escapeXml(truncate(path.name, 19))}
        </text>
      </g>
    `);

    // 4B. NHÁNH GIAI ĐOẠN (CHỈ HIỆN RÕ CÁC KHÚC)
    (path.stages || []).forEach((stage, sIdx) => {
      const sx = px + side * (135 + (sIdx % 2) * 24);
      const sy = py - 35 + sIdx * 54;
      const isNewStage = mutation?.action === 'add' && mutation?.nodeId === stage.id;
      const isFocusStage = focus && focus.stageId === stage.id;
      const stageD = `M ${px} ${py} C ${px + side * 65} ${py}, ${sx - side * 55} ${sy}, ${sx} ${sy}`;

      edgeSvg.push(`
        <path data-edge-target="${stage.id}" d="${stageD}" fill="none"
          stroke="${stage.done ? '#34d399' : '#a855f7'}"
          stroke-width="${isFocusStage ? 4.2 : 2.6}" opacity="${isDimmedPath ? 0.25 : 1}"
          class="${isNewStage ? 'svg-grow-path' : ''}" style="--dash-len: 200"/>
      `);

      nodeSvg.push(`
        <g data-node-id="${stage.id}" data-inspect-type="stage"
           data-path-id="${path.id}" data-stage-id="${stage.id}" data-target-root="${stage.targetRootId || ''}"
           opacity="${isDimmedPath ? 0.35 : 1}" style="cursor:pointer;"
           class="${isNewStage ? 'svg-grow-node' : ''}">
          <rect x="${sx - 66}" y="${sy - 14}" width="132" height="28" rx="8"
            fill="${stage.done ? '#064e3b' : '#1e1b4b'}"
            stroke="${isFocusStage ? '#ffffff' : (stage.done ? '#34d399' : '#a855f7')}"
            stroke-width="${isFocusStage ? 2.4 : 1.4}"/>
          <text x="${sx}" y="${sy + 4}" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="600">
            ${stage.done ? '✅' : '🌿'} Khúc ${sIdx + 1}: ${escapeXml(truncate(stage.name, 13))}
          </text>
        </g>
      `);

      // ĐƯỜNG DẪN NĂNG LƯỢNG TỪ GIAI ĐOẠN -> RỄ ĐÍCH
      if (stage.targetRootId && rootAnchors[stage.targetRootId]) {
        const ra = rootAnchors[stage.targetRootId];
        const highlightLink = isFocusStage || (focus?.type === 'root' && focus.rootId === stage.targetRootId);
        edgeSvg.push(`
          <path data-edge-target="${stage.id}"
            d="M ${sx} ${sy + 14} C ${sx} ${groundY}, ${ra.x} ${groundY}, ${ra.x} ${ra.y - 18}"
            fill="none" stroke="${stage.done ? 'rgba(52,211,153,0.65)' : 'rgba(56,189,248,0.45)'}"
            stroke-width="${highlightLink ? 2.8 : 1.4}" stroke-dasharray="4 4"/>
        `);
      }

      // 4C. LÁ THÓI QUEN
      (stage.habits || []).forEach((habit, hIdx) => {
        const hx = sx + side * 95;
        const hy = sy - 14 + hIdx * 28;
        const isNewHabit = mutation?.action === 'add' && mutation?.nodeId === habit.id;
        const isFocusHabit = focus && focus.type === 'habit' && focus.habitId === habit.id;

        edgeSvg.push(`
          <line data-edge-target="${habit.id}" x1="${sx + side * 66}" y1="${sy}" x2="${hx - side * 44}" y2="${hy}"
            stroke="#38bdf8" stroke-width="${isFocusHabit ? 2.8 : 1.6}" opacity="${isDimmedPath ? 0.25 : 1}"
            class="${isNewHabit ? 'svg-grow-path' : ''}" style="--dash-len: 90"/>
        `);

        nodeSvg.push(`
          <g data-node-id="${habit.id}" data-inspect-type="habit"
             data-path-id="${path.id}" data-stage-id="${stage.id}" data-habit-id="${habit.id}" data-target-root="${habit.targetRootId || ''}"
             opacity="${isDimmedPath ? 0.35 : 1}" style="cursor:pointer;"
             class="${isNewHabit ? 'svg-grow-node' : ''}">
            <rect x="${hx - 46}" y="${hy - 11}" width="92" height="22" rx="11" fill="#0f172a"
              stroke="${isFocusHabit ? '#ffffff' : '#38bdf8'}" stroke-width="${isFocusHabit ? 2.2 : 1.2}"/>
            <text x="${hx}" y="${hy + 3.5}" text-anchor="middle" fill="#e0f2fe" font-size="9.5">
              🌱 ${escapeXml(truncate(habit.name, 9))} (${habit.freqCount}/${habit.targetFreq})
            </text>
          </g>
        `);

        if (habit.targetRootId && rootAnchors[habit.targetRootId]) {
          const ra = rootAnchors[habit.targetRootId];
          const highlightLink = isFocusHabit || (focus?.type === 'root' && focus.rootId === habit.targetRootId);
          edgeSvg.push(`
            <path data-edge-target="${habit.id}"
              d="M ${hx} ${hy + 11} C ${hx} ${groundY + 15}, ${ra.x} ${groundY + 15}, ${ra.x} ${ra.y - 18}"
              fill="none" stroke="rgba(192, 132, 252, 0.55)"
              stroke-width="${highlightLink ? 2.5 : 1.2}" stroke-dasharray="3 4"/>
          `);
        }
      });
    });
  });

  svg.innerHTML = edgeSvg.join('') + nodeSvg.join('');

  // Gắn sự kiện click mở Bảng phân khúc cho từng node SVG
  svg.querySelectorAll('[data-inspect-type]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const type = el.getAttribute('data-inspect-type');
      showNodeInspector({
        type,
        pathId: el.getAttribute('data-path-id') || null,
        stageId: el.getAttribute('data-stage-id') || null,
        habitId: el.getAttribute('data-habit-id') || null,
        rootId: el.getAttribute('data-root-id') || null,
        targetRootId: el.getAttribute('data-target-root') || null
      });
    });
  });

  // Nếu bảng soi đang mở thì cập nhật số liệu mới nhất ngay
  refreshNodeInspector();
}
