// --- NHÁNH GIAO DIỆN: BẢNG SOI PHÂN KHÚC & LỊCH SỬ HÀNH ĐỘNG KHI CLICK NHÁNH / RỄ ---

import {
  getActiveTree,
  toggleRootUnlocked,
  toggleWorkStage,
  tickHabitFrequency,
  addWorkStage,
  addStageHabit
} from '../core/state.js';

let inspectorEl = null;
let currentSelection = null; // { type: 'path'|'stage'|'habit'|'root', pathId, stageId, habitId, rootId }
let onFocusChangeCallback = null;

export function setInspectorFocusCallback(cb) {
  onFocusChangeCallback = cb;
}

export function getCurrentInspection() {
  return currentSelection;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function ensureInspectorElement() {
  if (inspectorEl) return inspectorEl;
  const container = document.querySelector('.canvas-container');
  if (!container) return null;

  inspectorEl = document.createElement('div');
  inspectorEl.id = 'nodeInspectorCard';
  inspectorEl.className = 'node-inspector-panel';
  container.appendChild(inspectorEl);
  return inspectorEl;
}

export function hideNodeInspector() {
  currentSelection = null;
  if (inspectorEl) inspectorEl.classList.remove('active');
  if (typeof onFocusChangeCallback === 'function') onFocusChangeCallback(null);
}

export function refreshNodeInspector() {
  if (!currentSelection) return;
  showNodeInspector(currentSelection, true);
}

export function showNodeInspector(selection, isRefresh = false) {
  const el = ensureInspectorElement();
  const tree = getActiveTree();
  if (!el || !tree || !selection) return;

  currentSelection = selection;
  if (!isRefresh && typeof onFocusChangeCallback === 'function') {
    onFocusChangeCallback(selection);
  }

  let html = '';

  // --- TRƯỜNG HỢP 1: CLICK VÀO RỄ THÀNH TỰU ---
  if (selection.type === 'root') {
    const root = tree.roots.find(r => r.id === selection.rootId);
    if (!root) return hideNodeInspector();

    const feeders = [];
    tree.paths.forEach(p => {
      p.stages.forEach(s => {
        if (s.targetRootId === root.id) {
          feeders.push({ kind: 'Giai đoạn', name: s.name, status: s.done ? '✅ Xong' : '⏳ Đang chạy', pathName: p.name });
        }
        s.habits.forEach(h => {
          if (h.targetRootId === root.id) {
            feeders.push({ kind: 'Thói quen', name: h.name, status: `${h.freqCount}/${h.targetFreq} lần`, pathName: `${p.name} › ${s.name}` });
          }
        });
      });
    });

    const pct = root.progress || 0;
    html = `
      <div class="ni-header">
        <span class="ni-badge ni-badge-root">${root.unlocked ? '🏆 RỄ ĐÃ ĐẠT' : '🔒 RỄ ĐANG NUÔI'}</span>
        <button class="ni-close" id="niCloseBtn">✕</button>
      </div>
      <h4 class="ni-title">${escapeHtml(root.text)}</h4>
      <div class="ni-progress-wrap">
        <div class="ni-progress-bar"><div class="ni-progress-fill" style="width:${pct}%; background:#38bdf8;"></div></div>
        <span>${pct}%</span>
      </div>
      <div class="ni-meta">📅 Ngày ghi nhận: ${root.date || 'Hôm nay'} • Nguồn nuôi: <b>${feeders.length} nhánh</b></div>

      <div class="ni-section-title">🌿 Các phân khúc nhánh đang nuôi Rễ này:</div>
      <div class="ni-list">
        ${feeders.length === 0
          ? `<div class="ni-empty">Chưa có nhánh nào gắn vào Rễ này. Hãy vào Tab <b>🌿 Nhánh</b> để nối nhánh nuôi Rễ!</div>`
          : feeders.map(f => `
              <div class="ni-item">
                <div>
                  <div class="ni-item-main">${f.kind === 'Giai đoạn' ? '🌿' : '🌱'} ${escapeHtml(f.name)}</div>
                  <div class="ni-item-sub">${escapeHtml(f.pathName)}</div>
                </div>
                <span class="ni-tag">${f.status}</span>
              </div>
            `).join('')
        }
      </div>

      <div class="ni-footer">
        <button class="btn-sm primary" id="niToggleRootBtn" style="width:100%;">
          ${root.unlocked ? '↩️ Chuyển lại trạng thái Đang nuôi' : '🏆 Đánh dấu Đã mở khóa Rễ này'}
        </button>
      </div>
    `;
  }

  // --- TRƯỜNG HỢP 2: CLICK VÀO CÀNH LỚN (CON ĐƯỜNG) ---
  else if (selection.type === 'path') {
    const path = tree.paths.find(p => p.id === selection.pathId);
    if (!path) return hideNodeInspector();

    const totalStages = path.stages.length;
    const doneStages = path.stages.filter(s => s.done).length;
    const pct = totalStages > 0 ? Math.round((doneStages / totalStages) * 100) : 0;

    html = `
      <div class="ni-header">
        <span class="ni-badge ni-badge-branch">🌳 CÀNH LỚN (CON ĐƯỜNG)</span>
        <button class="ni-close" id="niCloseBtn">✕</button>
      </div>
      <h4 class="ni-title">${escapeHtml(path.name)}</h4>
      <div class="ni-progress-wrap">
        <div class="ni-progress-bar"><div class="ni-progress-fill" style="width:${pct}%;"></div></div>
        <span>${pct}% (${doneStages}/${totalStages})</span>
      </div>

      <div class="ni-section-title">📍 Phân khúc các Giai đoạn trên Cành này:</div>
      <div class="ni-list">
        ${path.stages.length === 0
          ? `<div class="ni-empty">Cành này chưa tách giai đoạn nào. Thêm ngay bên dưới!</div>`
          : path.stages.map((s, idx) => {
              const ticks = s.habits.reduce((acc, h) => acc + h.freqCount, 0);
              return `
                <div class="ni-item ni-clickable" data-jump-stage="${path.id}|${s.id}">
                  <div>
                    <div class="ni-item-main">${s.done ? '✅' : '⏳'} Khúc ${idx + 1}: ${escapeHtml(s.name)}</div>
                    <div class="ni-item-sub">${s.habits.length} thói quen • Đã thực hành ${ticks} lượt</div>
                  </div>
                  <span class="ni-tag">Soi ›</span>
                </div>
              `;
            }).join('')
        }
      </div>

      <div class="ni-quick-add">
        <input type="text" id="niQuickStageInput" placeholder="+ Tách giai đoạn mới trên cành..." />
        <button class="btn-sm primary" id="niQuickStageBtn">+ Khúc</button>
      </div>
    `;
  }

  // --- TRƯỜNG HỢP 3: CLICK VÀO NHÁNH GIAI ĐOẠN HOẶC LÁ THÓI QUEN ---
  else if (selection.type === 'stage' || selection.type === 'habit') {
    const path = tree.paths.find(p => p.id === selection.pathId);
    const stage = path?.stages.find(s => s.id === selection.stageId);
    if (!path || !stage) return hideNodeInspector();

    const targetRoot = tree.roots.find(r => r.id === stage.targetRootId);
    const totalTicks = stage.habits.reduce((sum, h) => sum + h.freqCount, 0);
    const totalTarget = stage.habits.reduce((sum, h) => sum + h.targetFreq, 0);
    const habitPct = totalTarget > 0 ? Math.min(100, Math.round((totalTicks / totalTarget) * 100)) : (stage.done ? 100 : 0);

    html = `
      <div class="ni-header">
        <span class="ni-badge ni-badge-branch">🌿 NHÁNH GIAI ĐOẠN</span>
        <button class="ni-close" id="niCloseBtn">✕</button>
      </div>
      <div class="ni-breadcrumb">🌳 ${escapeHtml(path.name)}</div>
      <h4 class="ni-title">${escapeHtml(stage.name)}</h4>

      <div class="ni-progress-wrap">
        <div class="ni-progress-bar"><div class="ni-progress-fill" style="width:${stage.done ? 100 : habitPct}%;"></div></div>
        <span>${stage.done ? '100% (Xong)' : habitPct + '%'}</span>
      </div>

      <div class="ni-meta">
        ${targetRoot
          ? `🎯 Đang nuôi Rễ: <b style="color:#fde68a;">${escapeHtml(targetRoot.text)}</b>`
          : `⚠️ Chưa gắn Rễ đích (Gắn ở Tab 🌿 Nhánh)`}
      </div>

      <div class="ni-section-title">🌱 Chi tiết những việc đã làm trên nhánh này:</div>
      <div class="ni-list">
        ${stage.habits.length === 0
          ? `<div class="ni-empty">Chưa có thói quen / hành động con nào. Ghi nhận việc đầu tiên bên dưới!</div>`
          : stage.habits.map(h => {
              const isFocusHabit = selection.type === 'habit' && selection.habitId === h.id;
              return `
                <div class="ni-item" style="${isFocusHabit ? 'border-color:#38bdf8; background:rgba(3,105,161,0.28);' : ''}">
                  <div>
                    <div class="ni-item-main">🌱 ${escapeHtml(h.name)}</div>
                    <div class="ni-item-sub">Đã làm: <b>${h.freqCount}/${h.targetFreq}</b> lần • Gần nhất: ${h.lastDoneDate || 'Hôm nay'}</div>
                  </div>
                  <button class="btn-sm" style="background:rgba(16,185,129,0.25); color:#6ee7b7;" data-ni-tick="${path.id}|${stage.id}|${h.id}">+1 Lần</button>
                </div>
              `;
            }).join('')
        }
      </div>

      <div class="ni-quick-add">
        <input type="text" id="niQuickHabitInput" placeholder="+ Thêm việc / thói quen nhỏ..." />
        <button class="btn-sm" id="niQuickHabitBtn">+ Thêm</button>
      </div>

      <div class="ni-footer">
        <button class="btn-sm primary" id="niToggleStageBtn" style="width:100%;">
          ${stage.done ? '↩️ Mở lại giai đoạn này' : '🪻 Đánh dấu Hoàn thành Giai đoạn'}
        </button>
      </div>
    `;
  }

  el.innerHTML = html;
  el.classList.add('active');

  // Gắn sự kiện tương tác ngay trong bảng soi
  el.querySelector('#niCloseBtn')?.addEventListener('click', hideNodeInspector);

  el.querySelector('#niToggleRootBtn')?.addEventListener('click', () => {
    toggleRootUnlocked(selection.rootId);
  });

  el.querySelector('#niToggleStageBtn')?.addEventListener('click', () => {
    toggleWorkStage(selection.pathId, selection.stageId);
  });

  el.querySelectorAll('[data-ni-tick]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [pId, sId, hId] = btn.getAttribute('data-ni-tick').split('|');
      tickHabitFrequency(pId, sId, hId);
    });
  });

  el.querySelectorAll('[data-jump-stage]').forEach(row => {
    row.addEventListener('click', () => {
      const [pId, sId] = row.getAttribute('data-jump-stage').split('|');
      showNodeInspector({ type: 'stage', pathId: pId, stageId: sId });
    });
  });

  el.querySelector('#niQuickStageBtn')?.addEventListener('click', () => {
    const inp = el.querySelector('#niQuickStageInput');
    if (inp?.value.trim()) addWorkStage(selection.pathId, inp.value);
  });

  el.querySelector('#niQuickHabitBtn')?.addEventListener('click', () => {
    const inp = el.querySelector('#niQuickHabitInput');
    if (inp?.value.trim()) addStageHabit(selection.pathId, selection.stageId, inp.value, 7);
  });
}
