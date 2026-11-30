// --- THẺ CHI TIẾT NHÁNH NỔI KHI CLICK TRỰC TIẾP TRÊN ĐẠI THỤ 3D ---

import {
  getActiveTree,
  computeGrowthMetrics,
  toggleWorkStage,
  tickHabitFrequency,
  addWorkStage,
  addStageHabit
} from '../core/state.js';
import { getLifeGoalText } from '../graphics/tree-builder.js';

let cardEl = null;
let currentMeta = null;
let onDataMutated = null;

function ensureCardElement() {
  if (cardEl) return cardEl;
  const container = document.querySelector('.canvas-container');
  if (!container) return null;

  cardEl = document.createElement('div');
  cardEl.id = 'treeNodeInspector';
  cardEl.style.cssText = [
    'position: absolute',
    'bottom: 58px',
    'left: 16px',
    'z-index: 30',
    'width: 310px',
    'max-width: calc(100% - 32px)',
    'background: rgba(15, 23, 42, 0.92)',
    'backdrop-filter: blur(12px)',
    'border: 1.5px solid rgba(192, 132, 252, 0.55)',
    'border-radius: 14px',
    'padding: 12px 14px',
    'color: #f8fafc',
    'box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55)',
    'display: none',
    'font-size: 0.84rem'
  ].join(';');

  container.appendChild(cardEl);
  return cardEl;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function hideNodeInspector() {
  currentMeta = null;
  if (cardEl) cardEl.style.display = 'none';
}

export function showNodeInspector(meta, refreshCallback) {
  const el = ensureCardElement();
  if (!el || !meta) return;
  currentMeta = meta;
  if (refreshCallback) onDataMutated = refreshCallback;

  const tree = getActiveTree();
  if (!tree) return;

  let badge = '🌿 Chi tiết Đại Thụ';
  let title = meta.title || '';
  let bodyHtml = '';

  if (meta.type === 'taproot') {
    badge = '💎 RỄ CỌC — MỤC TIÊU CUỘC ĐỜI';
    title = getLifeGoalText();
    bodyHtml = `
      <p style="color:#cbd5e1; margin: 6px 0 10px; line-height: 1.45;">
        Gốc rễ sâu nhất neo giữ toàn bộ Đại Thụ Tử Đằng. Mọi thành tựu và thói quen hằng ngày đều nuôi dưỡng mục tiêu tối thượng này.
      </p>
      <button id="inspEditLifeGoal" class="btn-sm" style="background: rgba(251, 191, 36, 0.2); border: 1px solid #fbbf24; color: #fde68a; width: 100%;">
        ✏️ Đổi Mục tiêu cuộc đời trên thanh trên
      </button>
    `;
  } else if (meta.type === 'root') {
    const rootObj = (tree.roots || []).find(r => r.id === meta.rootId);
    badge = '🏆 RỄ THÀNH TỰU (TĂNG TỐC ĐỘ)';
    title = rootObj ? rootObj.text : meta.title;
    bodyHtml = `
      <div style="color:#fde68a; margin: 6px 0;">📅 Ngày đạt được: <strong>${escapeHtml(rootObj?.date || meta.date || 'Đã ghi nhận')}</strong></div>
      <p style="color:#94a3b8; font-size:0.78rem; margin: 4px 0 0;">
        Mỗi rễ thành tựu giúp Đại Thụ hấp thụ linh khí mạnh hơn và rút ngắn thời gian vươn tới Đỉnh Ngọn.
      </p>
    `;
  } else if (meta.type === 'tier') {
    const metrics = computeGrowthMetrics(tree);
    const tier = (tree.tiers || [])[meta.tierIndex];
    badge = meta.isUnlocked ? '🏛️ TẦNG THÂN ĐÃ MỞ KHÓA' : '🔒 TẦNG THÂN CHƯA CHẠM TỚI';
    title = tier ? tier.name : meta.title;
    bodyHtml = `
      <div style="color:#fde68a; margin: 6px 0;">Mốc chiều cao yêu cầu: <strong>${tier ? tier.threshold : meta.threshold}%</strong> (Hiện tại: <strong>${metrics.totalProgress}%</strong>)</div>
      <p style="color:#cbd5e1; font-size:0.78rem; margin: 4px 0 0;">
        Các tầng bên dưới luôn giữ nguyên vẹn và nở hoa rực rỡ khi cây tiếp tục vươn lên đỉnh ngọn.
      </p>
    `;
  } else if (meta.type === 'path') {
    const path = (tree.paths || []).find(p => p.id === meta.pathId);
    if (!path) return hideNodeInspector();
    const doneStages = path.stages.filter(s => s.done).length;
    badge = '🌳 CÀNH LỚN (CON ĐƯỜNG)';
    title = path.name;

    const stageItems = path.stages.map(st => `
      <li style="display:flex; justify-content:space-between; align-items:center; padding: 4px 0; border-bottom: 1px solid rgba(148,163,184,0.15);">
        <span>${st.done ? '🪻' : '🌿'} ${escapeHtml(st.name)}</span>
        <button class="btn-sm" data-insp-toggle-stage="${st.id}" style="padding: 2px 7px; font-size: 0.72rem;">
          ${st.done ? 'Mở lại' : 'Xong'}
        </button>
      </li>
    `).join('');

    bodyHtml = `
      <div style="color:#e9d5ff; margin: 4px 0 8px;">Tiến độ: <strong>${doneStages}/${path.stages.length}</strong> giai đoạn hoàn thành</div>
      <ul style="list-style:none; padding:0; margin:0 0 8px; max-height: 120px; overflow-y:auto;">${stageItems || '<li style="color:#94a3b8;">Chưa có giai đoạn nào</li>'}</ul>
      <div style="display:flex; gap:6px;">
        <input id="inspNewStageInput" type="text" placeholder="Thêm nhánh giai đoạn mới..." style="flex:1; padding:5px 8px; border-radius:8px; border:1px solid rgba(148,163,184,0.35); background:rgba(15,23,42,0.8); color:#fff; font-size:0.78rem;" />
        <button id="inspAddStageBtn" class="primary btn-sm">+ Nhánh</button>
      </div>
    `;
  } else if (meta.type === 'stage') {
    const path = (tree.paths || []).find(p => p.id === meta.pathId);
    const stage = path ? path.stages.find(s => s.id === meta.stageId) : null;
    if (!path || !stage) return hideNodeInspector();

    badge = stage.done ? '🪻 NHÁNH GIAI ĐOẠN (ĐÃ NỞ HOA)' : '🌿 NHÁNH GIAI ĐOẠN (ĐANG NUÔI)';
    title = `${stage.name} (${path.name})`;

    const habitItems = (stage.habits || []).map(h => `
      <li style="display:flex; justify-content:space-between; align-items:center; padding: 4px 0; border-bottom: 1px solid rgba(148,163,184,0.15);">
        <span>🍃 ${escapeHtml(h.name)} <strong style="color:#a3e635;">(${h.freqCount}/${h.targetFreq})</strong></span>
        <button class="btn-sm" data-insp-inc-habit="${h.id}" style="background: rgba(101, 163, 13, 0.35); color: #ecfccb; padding: 2px 8px; font-size: 0.74rem;">
          +1 Lần
        </button>
      </li>
    `).join('');

    bodyHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin: 6px 0 8px;">
        <span style="color:#cbd5e1;">Trạng thái: <strong>${stage.done ? 'Đã hoàn thành' : 'Đang rèn luyện'}</strong></span>
        <button id="inspToggleCurrentStage" class="btn-sm" style="background: rgba(168, 85, 247, 0.35); color: #f3e8ff;">
          ${stage.done ? '↩️ Mở lại' : '🪻 Đánh dấu Xong'}
        </button>
      </div>
      <ul style="list-style:none; padding:0; margin:0 0 8px; max-height: 120px; overflow-y:auto;">${habitItems || '<li style="color:#94a3b8;">Chưa có nhánh nhỏ thói quen</li>'}</ul>
      <div style="display:flex; gap:6px;">
        <input id="inspNewHabitInput" type="text" placeholder="Thêm thói quen (nhánh nhỏ)..." style="flex:1; padding:5px 8px; border-radius:8px; border:1px solid rgba(148,163,184,0.35); background:rgba(15,23,42,0.8); color:#fff; font-size:0.78rem;" />
        <button id="inspAddHabitBtn" class="primary btn-sm">+ Lá</button>
      </div>
    `;
  }

  el.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
      <span style="font-size:0.7rem; font-weight:700; letter-spacing:0.4px; color:#d8b4fe;">${badge}</span>
      <button id="inspCloseBtn" style="background:transparent; border:none; color:#94a3b8; cursor:pointer; font-size:1rem; padding:0 4px;">✕</button>
    </div>
    <div style="font-weight:700; font-size:0.95rem; color:#ffffff; margin-bottom:4px;">${escapeHtml(title)}</div>
    ${bodyHtml}
  `;

  el.style.display = 'block';

  const triggerRefresh = () => {
    if (typeof onDataMutated === 'function') onDataMutated();
    if (currentMeta) showNodeInspector(currentMeta, onDataMutated);
  };

  el.querySelector('#inspCloseBtn')?.addEventListener('click', hideNodeInspector);

  el.querySelector('#inspEditLifeGoal')?.addEventListener('click', () => {
    document.getElementById('editLifeGoalBtn')?.click();
  });

  el.querySelectorAll('[data-insp-toggle-stage]').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleWorkStage(meta.pathId, btn.dataset.inspToggleStage);
      triggerRefresh();
    });
  });

  el.querySelector('#inspAddStageBtn')?.addEventListener('click', () => {
    const inp = el.querySelector('#inspNewStageInput');
    if (inp && inp.value.trim()) {
      addWorkStage(meta.pathId, inp.value.trim());
      triggerRefresh();
    }
  });

  el.querySelector('#inspToggleCurrentStage')?.addEventListener('click', () => {
    toggleWorkStage(meta.pathId, meta.stageId);
    triggerRefresh();
  });

  el.querySelectorAll('[data-insp-inc-habit]').forEach(btn => {
    btn.addEventListener('click', () => {
      tickHabitFrequency(meta.pathId, meta.stageId, btn.dataset.inspIncHabit);
      triggerRefresh();
    });
  });

  el.querySelector('#inspAddHabitBtn')?.addEventListener('click', () => {
    const inp = el.querySelector('#inspNewHabitInput');
    if (inp && inp.value.trim()) {
      addStageHabit(meta.pathId, meta.stageId, inp.value.trim(), 7);
      triggerRefresh();
    }
  });
}
