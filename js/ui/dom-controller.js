// --- NHÁNH GIAO DIỆN: ĐIỀU KHIỂN 3 TAB (NHÁNH - RỄ - THÂN) & LIÊN KẾT ---

import {
  getState,
  getActiveTree,
  switchTree,
  createTree,
  deleteCurrentTree,
  updateDeadline,
  updateTierRequirement,
  computeGrowthMetrics,
  addAchievementRoot,
  toggleRootUnlocked,
  removeAchievementRoot,
  addWorkPath,
  removeWorkPath,
  addWorkStage,
  toggleWorkStage,
  removeWorkStage,
  addStageHabit,
  tickHabitFrequency,
  linkNodeToRoot,
  removeStageHabit,
  getTodayStr,
  addDaysStr
} from '../core/state.js';
import { executeCommand } from '../core/commands.js';
import { getLifeGoalText, setLifeGoalText } from '../graphics/tree-builder.js';
import { toggleAmbientSound } from '../audio/sound-engine.js';
import { animateNodeRemoval } from './growth-map-2d.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildRootOptionsHtml(roots, selectedId) {
  let opts = `<option value="">-- Chưa gắn Rễ --</option>`;
  (roots || []).forEach(r => {
    const sel = r.id === selectedId ? 'selected' : '';
    opts += `<option value="${r.id}" ${sel}>🏆 ${escapeHtml(r.text.slice(0, 22))}</option>`;
  });
  return opts;
}

export function initDomEvents(onForceRefresh) {
  // 1. Chuyển đổi 3 Tab bên phải
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tabPanel-${target}`)?.classList.add('active');
    });
  });

  // 2. Chọn / Tạo / Xóa Cây
  document.getElementById('treeSelect')?.addEventListener('change', (e) => {
    switchTree(e.target.value);
  });

  const modal = document.getElementById('newTreeModal');
  document.getElementById('openNewTreeBtn')?.addEventListener('click', () => {
    const today = getTodayStr();
    document.getElementById('newTreeName').value = '';
    document.getElementById('newTreeStart').value = today;
    document.getElementById('newTreeEnd').value = addDaysStr(today, 60);
    modal?.classList.add('active');
  });

  document.getElementById('cancelNewTreeBtn')?.addEventListener('click', () => modal?.classList.remove('active'));
  document.getElementById('confirmNewTreeBtn')?.addEventListener('click', () => {
    const name = document.getElementById('newTreeName').value;
    if (!name.trim()) return alert('Vui lòng nhập tên mục tiêu!');
    createTree(name, document.getElementById('newTreeStart').value, document.getElementById('newTreeEnd').value);
    modal?.classList.remove('active');
  });

  document.getElementById('editDeadline')?.addEventListener('change', (e) => {
    updateDeadline(e.target.value);
  });

  document.getElementById('deleteTreeBtn')?.addEventListener('click', () => {
    if (confirm('Bạn có chắc muốn xóa cây mục tiêu này?')) {
      if (!deleteCurrentTree()) alert('Cần giữ lại ít nhất 1 Đại Thụ Tử Đằng trong vườn!');
    }
  });

  // 3. Tab Rễ: Thêm Thành tựu (có hiệu ứng mọc rễ trên bản đồ 2D)
  const rootInput = document.getElementById('rootInput');
  const rootStatusSelect = document.getElementById('rootStatusSelect');
  const handleAddRoot = () => {
    if (!rootInput?.value.trim()) return;
    const isUnlocked = rootStatusSelect?.value === 'unlocked';
    addAchievementRoot(rootInput.value, 0, isUnlocked);
    rootInput.value = '';
  };
  document.getElementById('addRootBtn')?.addEventListener('click', handleAddRoot);
  rootInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAddRoot(); });

  // 4. Tab Nhánh: Thêm Con đường lớn
  const branchInput = document.getElementById('branchInput');
  const handleAddPath = () => {
    if (!branchInput?.value.trim()) return;
    const tree = getActiveTree();
    addWorkPath(branchInput.value, Math.min(3, tree.paths.length));
    branchInput.value = '';
  };
  document.getElementById('addBranchBtn')?.addEventListener('click', handleAddPath);
  branchInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAddPath(); });

  // 5. Khắc Mục tiêu đời & Âm thanh
  document.getElementById('editLifeGoalBtn')?.addEventListener('click', () => {
    const current = getLifeGoalText();
    const next = prompt('Nhập Mục tiêu lớn nhất cả đời khắc trên Rễ Cọc:', current);
    if (next && next.trim()) {
      setLifeGoalText(next);
      if (onForceRefresh) onForceRefresh();
    }
  });

  const soundBtn = document.getElementById('toggleSoundBtn');
  soundBtn?.addEventListener('click', () => {
    const active = toggleAmbientSound();
    soundBtn.textContent = active ? '🔊 Âm thanh: Bật' : '🔇 Âm thanh';
  });

  // 6. Thanh lệnh Terminal
  const cmdInput = document.getElementById('cmdInput');
  const cmdLog = document.getElementById('cmdLog');
  const handleCmdSubmit = () => {
    if (!cmdInput?.value.trim()) return;
    const output = executeCommand(cmdInput.value, onForceRefresh);
    if (cmdLog) cmdLog.textContent = output;
    cmdInput.value = '';
  };
  document.getElementById('cmdSubmitBtn')?.addEventListener('click', handleCmdSubmit);
  cmdInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleCmdSubmit(); });
}

export function renderDashboard(onForceRefresh) {
  const state = getState();
  const tree = getActiveTree();
  if (!tree) return;

  const metrics = computeGrowthMetrics(tree);

  const treeSelect = document.getElementById('treeSelect');
  if (treeSelect) {
    treeSelect.innerHTML = '';
    state.trees.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `🪻 ${t.name}`;
      if (t.id === tree.id) opt.selected = true;
      treeSelect.appendChild(opt);
    });
  }

  document.getElementById('streakCount').textContent = state.streak;
  document.getElementById('goalTitle').textContent = tree.name;
  document.getElementById('goalDates').textContent = `🏛️ ${metrics.currentTierName}`;
  document.getElementById('goalCountdown').textContent = metrics.isCrownReached
    ? '👑 Đã chạm đỉnh ngọn!'
    : `⚡ ${metrics.velocityLabel} • Còn ~${metrics.estimatedDaysToCrown} ngày`;
  document.getElementById('rootDepthLabel').textContent = `🏆 Rễ đạt: ${metrics.unlockedRootsCount}/${tree.roots.length}`;

  const deadlineEl = document.getElementById('editDeadline');
  if (deadlineEl) deadlineEl.value = tree.endDate;

  document.getElementById('progressText').textContent = `${metrics.totalProgress}%`;
  document.getElementById('progressBar').style.height = `${metrics.totalProgress}%`;

  // Cập nhật số đếm trên 3 Tab
  document.getElementById('tabBranchCount').textContent = `${metrics.doneStages}/${metrics.totalStages}`;
  document.getElementById('tabRootCount').textContent = `${metrics.unlockedRootsCount}/${tree.roots.length}`;
  document.getElementById('tabTierLabel').textContent = `T${metrics.currentTierIndex + 1}`;

  // --- RENDER TAB 2: RỄ THÀNH TỰU ---
  const rootList = document.getElementById('rootList');
  if (rootList) {
    rootList.innerHTML = '';
    document.getElementById('rootCountBadge').textContent = `${metrics.unlockedRootsCount}/${tree.roots.length} đạt`;

    tree.roots.forEach(r => {
      const li = document.createElement('li');
      li.style.flexDirection = 'column';
      li.style.alignItems = 'stretch';
      li.style.gap = '6px';
      li.style.borderColor = r.unlocked ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.35)';

      li.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span style="font-weight:600; color:${r.unlocked ? '#fde68a' : '#e0f2fe'};">
            ${r.unlocked ? '🏆' : '🔒'} ${escapeHtml(r.text)}
          </span>
          <div class="item-actions">
            <button class="btn-sm" data-toggle-root="${r.id}">${r.unlocked ? 'Đã đạt' : 'Mở khóa'}</button>
            <button class="btn-sm btn-danger" data-del-root="${r.id}">×</button>
          </div>
        </div>
        <div style="font-size:0.73rem; color:#94a3b8; display:flex; justify-content:space-between;">
          <span>Nhánh đang nuôi: ${r.linkedCount || 0} nhánh</span>
          <span style="color:${r.unlocked ? '#34d399' : '#38bdf8'}; font-weight:600;">${r.progress || 0}%</span>
        </div>
      `;
      rootList.appendChild(li);
    });

    rootList.querySelectorAll('[data-toggle-root]').forEach(btn => {
      btn.addEventListener('click', () => toggleRootUnlocked(btn.getAttribute('data-toggle-root')));
    });
    rootList.querySelectorAll('[data-del-root]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-root');
        animateNodeRemoval(id, () => removeAchievementRoot(id));
      });
    });
  }

  // --- RENDER TAB 1: NHÁNH HÀNH ĐỘNG (GẮN KẾT TỚI RỄ) ---
  const branchList = document.getElementById('branchList');
  if (branchList) {
    branchList.innerHTML = '';
    document.getElementById('branchCountBadge').textContent = `${metrics.doneStages}/${metrics.totalStages} giai đoạn`;

    tree.paths.forEach((p, pIdx) => {
      const li = document.createElement('li');
      li.style.flexDirection = 'column';
      li.style.alignItems = 'stretch';
      li.style.gap = '7px';
      li.style.borderLeft = '3px solid #c084fc';

      let stagesHtml = '';
      p.stages.forEach(s => {
        let habitsHtml = '';
        s.habits.forEach(h => {
          habitsHtml += `
            <div style="display:flex; flex-direction:column; gap:3px; padding:5px 7px; background:rgba(15,23,42,0.75); border-radius:6px; font-size:0.76rem; margin-left:10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
                <span>🌱 ${escapeHtml(h.name)} <strong style="color:#38bdf8;">(${h.freqCount}/${h.targetFreq})</strong></span>
                <div style="display:flex; gap:3px;">
                  <button class="btn-sm" style="padding:2px 6px; background:rgba(16,185,129,0.22); color:#6ee7b7;" data-tick-habit="${p.id}|${s.id}|${h.id}">+1</button>
                  <button class="btn-sm btn-danger" style="padding:2px 6px;" data-del-habit="${p.id}|${s.id}|${h.id}">×</button>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:5px;">
                <span style="font-size:0.7rem; color:#94a3b8;">Nuôi Rễ:</span>
                <select class="btn-sm" style="flex:1; padding:2px 5px; font-size:0.72rem;" data-link-habit="${p.id}|${s.id}|${h.id}">
                  ${buildRootOptionsHtml(tree.roots, h.targetRootId)}
                </select>
              </div>
            </div>
          `;
        });

        stagesHtml += `
          <div style="background:rgba(30,27,46,0.85); border:1px solid rgba(192,132,252,0.25); border-radius:8px; padding:7px; display:flex; flex-direction:column; gap:5px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:0.8rem; ${s.done ? 'text-decoration:line-through; color:#94a3b8;' : 'color:#f3e8ff;'}">
                <input type="checkbox" ${s.done ? 'checked' : ''} data-toggle-stage="${p.id}|${s.id}" />
                <span>🌿 ${escapeHtml(s.name)}</span>
              </label>
              <button class="btn-sm btn-danger" style="padding:2px 6px;" data-del-stage="${p.id}|${s.id}">×</button>
            </div>
            <div style="display:flex; align-items:center; gap:5px; font-size:0.72rem;">
              <span style="color:#94a3b8;">Nuôi Rễ:</span>
              <select class="btn-sm" style="flex:1; padding:2px 5px; font-size:0.72rem;" data-link-stage="${p.id}|${s.id}">
                ${buildRootOptionsHtml(tree.roots, s.targetRootId)}
              </select>
            </div>
            ${habitsHtml}
            <div style="display:flex; gap:4px; margin-left:10px;">
              <input type="text" placeholder="+ Thói quen nhỏ..." data-habit-input="${p.id}|${s.id}" style="flex:1; padding:3px 7px; font-size:0.75rem;" />
              <button class="btn-sm" data-add-habit="${p.id}|${s.id}">+ Thêm</button>
            </div>
          </div>
        `;
      });

      li.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:#e9d5ff; font-size:0.86rem;">🌳 ${pIdx + 1}. ${escapeHtml(p.name)}</strong>
          ${tree.paths.length > 1 ? `<button class="btn-sm btn-danger" data-del-path="${p.id}">Xóa cành</button>` : ''}
        </div>
        ${stagesHtml}
        <div style="display:flex; gap:5px;">
          <input type="text" placeholder="+ Tách giai đoạn mới..." data-stage-input="${p.id}" style="flex:1; padding:4px 8px; font-size:0.78rem;" />
          <button class="btn-sm primary" data-add-stage="${p.id}">+ Giai đoạn</button>
        </div>
      `;
      branchList.appendChild(li);
    });

    // Bind sự kiện Tab Nhánh (kèm hiệu ứng thu hồi trên bản đồ 2D khi xóa)
    branchList.querySelectorAll('[data-del-path]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-path');
        animateNodeRemoval(id, () => removeWorkPath(id));
      });
    });

    branchList.querySelectorAll('[data-add-stage]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pId = btn.getAttribute('data-add-stage');
        const inp = branchList.querySelector(`[data-stage-input="${pId}"]`);
        if (inp?.value.trim()) addWorkStage(pId, inp.value);
      });
    });

    branchList.querySelectorAll('[data-toggle-stage]').forEach(cb => {
      cb.addEventListener('change', () => {
        const [pId, sId] = cb.getAttribute('data-toggle-stage').split('|');
        toggleWorkStage(pId, sId);
      });
    });

    branchList.querySelectorAll('[data-del-stage]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [pId, sId] = btn.getAttribute('data-del-stage').split('|');
        animateNodeRemoval(sId, () => removeWorkStage(pId, sId));
      });
    });

    branchList.querySelectorAll('[data-link-stage]').forEach(sel => {
      sel.addEventListener('change', () => {
        const [pId, sId] = sel.getAttribute('data-link-stage').split('|');
        linkNodeToRoot('stage', { pathId: pId, stageId: sId }, sel.value);
      });
    });

    branchList.querySelectorAll('[data-add-habit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-add-habit');
        const [pId, sId] = key.split('|');
        const inp = branchList.querySelector(`[data-habit-input="${key}"]`);
        if (inp?.value.trim()) addStageHabit(pId, sId, inp.value, 7);
      });
    });

    branchList.querySelectorAll('[data-tick-habit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [pId, sId, hId] = btn.getAttribute('data-tick-habit').split('|');
        tickHabitFrequency(pId, sId, hId);
      });
    });

    branchList.querySelectorAll('[data-del-habit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [pId, sId, hId] = btn.getAttribute('data-del-habit').split('|');
        animateNodeRemoval(hId, () => removeStageHabit(pId, sId, hId));
      });
    });

    branchList.querySelectorAll('[data-link-habit]').forEach(sel => {
      sel.addEventListener('change', () => {
        const [pId, sId, hId] = sel.getAttribute('data-link-habit').split('|');
        linkNodeToRoot('habit', { pathId: pId, stageId: sId, habitId: hId }, sel.value);
      });
    });
  }

  // --- RENDER TAB 3: THÂN (THÁP PHÂN TẦNG & SỐ RỄ YÊU CẦU) ---
  const tierTowerList = document.getElementById('tierTowerList');
  if (tierTowerList) {
    tierTowerList.innerHTML = '';
    (tree.tiers || []).forEach((tier, idx) => {
      const unlocked = idx <= metrics.currentTierIndex;
      const row = document.createElement('div');
      row.className = `tier-row-card ${unlocked ? 'unlocked' : ''}`;
      row.innerHTML = `
        <div>
          <div style="font-weight:700; color:${unlocked ? '#fde68a' : '#cbd5e1'};">
            ${unlocked ? '👑' : '🔒'} ${escapeHtml(tier.name)}
          </div>
          <div style="font-size:0.72rem; color:#94a3b8;">
            Yêu cầu mở khóa: <b>${metrics.unlockedRootsCount}/${tier.requiredRoots || 1} Rễ đạt</b>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:4px;">
          <span style="font-size:0.72rem; color:#94a3b8;">Số Rễ:</span>
          <input type="number" min="1" max="50" value="${tier.requiredRoots || 1}" data-tier-req="${tier.id}" style="width:52px; padding:3px 6px; text-align:center;" />
        </div>
      `;
      tierTowerList.appendChild(row);
    });

    tierTowerList.querySelectorAll('[data-tier-req]').forEach(inp => {
      inp.addEventListener('change', () => {
        updateTierRequirement(inp.getAttribute('data-tier-req'), inp.value);
      });
    });
  }
}
