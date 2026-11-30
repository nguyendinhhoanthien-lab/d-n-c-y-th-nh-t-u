// --- NHÁNH GIAO DIỆN: HIỂN THỊ PHÂN TẦNG SINH TRƯỞNG, CON ĐƯỜNG - GIAI ĐOẠN - THÓI QUEN & RỄ THÀNH TỰU ---

import {
  getTodayStr,
  addDaysStr,
  switchTree,
  createTree,
  deleteCurrentTree,
  updateDeadline,
  computeGrowthMetrics,
  addAchievementRoot,
  removeAchievementRoot,
  addWorkPath,
  removeWorkPath,
  addWorkStage,
  toggleWorkStage,
  removeWorkStage,
  addStageHabit,
  tickHabitFrequency,
  removeStageHabit
} from '../core/state.js';
import { executeCommand } from '../core/commands.js';

export function logCommandMessage(msg) {
  const logEl = document.getElementById('cmdLog');
  if (logEl && msg) logEl.textContent = msg;
}

export function bindUIEvents(onToggleDayNight) {
  document.getElementById('treeSelect')?.addEventListener('change', (e) => {
    switchTree(e.target.value);
  });

  document.querySelector('.btn-cycle-toggle')?.addEventListener('click', () => {
    if (onToggleDayNight) onToggleDayNight();
  });

  // 1. Nhập Thành Tựu Mới (Rễ cây)
  const rootInput = document.getElementById('rootInput');
  const handleAddRoot = () => {
    if (!rootInput.value.trim()) return;
    const item = addAchievementRoot(rootInput.value);
    if (item) logCommandMessage(`🏆 Thành tựu "${item.text}" đã bám rễ sâu — Tăng tốc độ vươn tầng!`);
    rootInput.value = '';
  };
  document.querySelector('#rootInput + button')?.addEventListener('click', handleAddRoot);
  rootInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAddRoot(); });

  // 2. Nhập Con Đường Công Việc Mới (Cành Lớn)
  const branchInput = document.getElementById('branchInput');
  const handleAddPath = () => {
    if (!branchInput.value.trim()) return;
    const path = addWorkPath(branchInput.value, 0);
    if (path) logCommandMessage(`🌳 Đã mở Cành Lớn mới: "${path.name}"`);
    branchInput.value = '';
  };
  document.querySelector('#branchInput + button')?.addEventListener('click', handleAddPath);
  branchInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAddPath(); });

  // 3. Thanh Terminal lệnh nhanh
  const cmdInput = document.getElementById('cmdInput');
  const handleCmdSubmit = () => {
    const feedback = executeCommand(cmdInput.value);
    logCommandMessage(feedback);
    cmdInput.value = '';
  };
  document.querySelector('#cmdInput + button')?.addEventListener('click', handleCmdSubmit);
  cmdInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleCmdSubmit(); });

  document.getElementById('editDeadline')?.addEventListener('change', (e) => {
    updateDeadline(e.target.value);
  });
  document.querySelector('.sidebar .btn-danger')?.addEventListener('click', () => {
    if (!confirm('Xóa cây mục tiêu này?')) return;
    const ok = deleteCurrentTree();
    if (!ok) alert('Cậu cần giữ lại ít nhất 1 Đại Thụ Tử Đằng trong vườn nhé!');
  });

  const modal = document.getElementById('newTreeModal');
  document.querySelector('header .primary')?.addEventListener('click', () => {
    const today = getTodayStr();
    document.getElementById('newTreeName').value = '';
    document.getElementById('newTreeStart').value = today;
    document.getElementById('newTreeEnd').value = addDaysStr(today, 90);
    modal?.classList.add('active');
  });

  modal?.querySelector('button:not(.primary)')?.addEventListener('click', () => {
    modal.classList.remove('active');
  });

  modal?.querySelector('button.primary')?.addEventListener('click', () => {
    const name = document.getElementById('newTreeName').value;
    const start = document.getElementById('newTreeStart').value;
    const end = document.getElementById('newTreeEnd').value;
    if (!name.trim()) return alert('Hãy nhập tên mục tiêu!');
    const tree = createTree(name, start, end);
    logCommandMessage(`🪻 Đã gieo hạt Đại Thụ mới: "${tree.name}"`);
    modal.classList.remove('active');
  });
}

export function renderUI(appState, tree) {
  if (!tree) return;

  const metrics = computeGrowthMetrics(tree);

  const select = document.getElementById('treeSelect');
  if (select) {
    select.innerHTML = appState.trees.map(t =>
      `<option value="${t.id}" ${t.id === tree.id ? 'selected' : ''}>🪻 ${t.name}</option>`
    ).join('');
  }

  document.getElementById('streakCount').textContent = appState.streak;
  document.getElementById('goalTitle').textContent = tree.name;

  // Hiển thị thông tin Phân Tầng & Tốc độ phát triển ngay trên HUD
  document.getElementById('goalDates').textContent = `🏛️ ${metrics.currentTierName}`;
  document.getElementById('goalCountdown').textContent = metrics.isCrownReached
    ? `👑 Đã chạm đỉnh ngọn (Ngừng cao thêm)`
    : `⚡ Tốc độ: ${metrics.velocityLabel} • Dự kiến chạm ngọn: ${metrics.estimatedDaysToCrown} ngày`;
  document.getElementById('rootDepthLabel').textContent = `🏆 Rễ thành tựu: ${tree.roots.length} nhánh (${metrics.rootPower}%)`;

  document.getElementById('progressText').textContent = `${metrics.totalProgress}%`;
  document.getElementById('progressBar').style.height = `${metrics.totalProgress}%`;

  // =====================================================================
  // KHỐI 1 (SIDEBAR): RỄ CÂY = THÀNH TỰU ĐÃ ĐẠT ĐƯỢC
  // =====================================================================
  if (rootInput) rootInput.placeholder = 'VD: Đạt chứng chỉ, Xong dự án đầu tay...';
  document.getElementById('rootCountBadge').textContent = `${tree.roots.length} thành tựu`;

  const rootList = document.getElementById('rootList');
  rootList.innerHTML = '';
  tree.roots.forEach(r => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div>
        <div class="title">🏆 ${r.text}</div>
        <small style="color: #fde68a; font-size: 0.72rem;">Đạt ngày: ${r.date} • Tăng tốc sinh trưởng</small>
      </div>
    `;
    const delBtn = document.createElement('button');
    delBtn.className = 'btn-sm btn-danger';
    delBtn.textContent = '×';
    delBtn.onclick = () => removeAchievementRoot(r.id);
    li.appendChild(delBtn);
    rootList.appendChild(li);
  });

  // =====================================================================
  // KHỐI 2 (SIDEBAR): CÀNH LỚN (Con đường) -> NHÁNH (Giai đoạn) -> NHÁNH NHỎ (Thói quen & Tần suất)
  // =====================================================================
  const branchInput = document.getElementById('branchInput');
  if (branchInput) branchInput.placeholder = 'Mở Cành Lớn (Con đường công việc mới)...';
  document.getElementById('branchCountBadge').textContent = `${metrics.doneStages}/${metrics.totalStages} giai đoạn`;

  const branchList = document.getElementById('branchList');
  branchList.style.maxHeight = '320px';
  branchList.innerHTML = '';

  tree.paths.forEach((path, pIdx) => {
    const pathCard = document.createElement('li');
    pathCard.style.flexDirection = 'column';
    pathCard.style.alignItems = 'stretch';
    pathCard.style.gap = '8px';
    pathCard.style.background = 'rgba(30, 27, 54, 0.9)';
    pathCard.style.border = '1px solid rgba(192, 132, 252, 0.35)';

    // Tiêu đề Cành Lớn (Con đường)
    const pathHeader = document.createElement('div');
    pathHeader.style.display = 'flex';
    pathHeader.style.justifyContent = 'space-between';
    pathHeader.style.alignItems = 'center';
    pathHeader.style.gap = '6px';

    const pathTitle = document.createElement('span');
    pathTitle.style.fontWeight = '700';
    pathTitle.style.color = '#e9d5ff';
    pathTitle.textContent = `🌳 ${pIdx + 1}. ${path.name}`;

    const pathActions = document.createElement('div');
    pathActions.className = 'item-actions';

    const addStageBtn = document.createElement('button');
    addStageBtn.className = 'btn-sm primary';
    addStageBtn.textContent = '+ Giai đoạn';
    addStageBtn.onclick = () => {
      const sName = prompt(`Thêm Nhánh Vừa (Giai đoạn công việc) cho "${path.name}":`);
      if (sName && sName.trim()) {
        addWorkStage(path.id, sName);
        logCommandMessage(`🌿 Đã tách Nhánh Giai Đoạn "${sName.trim()}"`);
      }
    };

    pathActions.appendChild(addStageBtn);

    if (tree.paths.length > 1) {
      const delPathBtn = document.createElement('button');
      delPathBtn.className = 'btn-sm btn-danger';
      delPathBtn.textContent = '×';
      delPathBtn.onclick = () => removeWorkPath(path.id);
      pathActions.appendChild(delPathBtn);
    }

    pathHeader.append(pathTitle, pathActions);
    pathCard.appendChild(pathHeader);

    // Danh sách Nhánh Vừa (Các giai đoạn của công việc)
    (path.stages || []).forEach((stage, sIdx) => {
      const stageBox = document.createElement('div');
      stageBox.style.marginLeft = '10px';
      stageBox.style.paddingLeft = '10px';
      stageBox.style.borderLeft = '2px solid rgba(56, 189, 248, 0.45)';
      stageBox.style.display = 'flex';
      stageBox.style.flexDirection = 'column';
      stageBox.style.gap = '5px';

      const stageRow = document.createElement('div');
      stageRow.style.display = 'flex';
      stageRow.style.justifyContent = 'space-between';
      stageRow.style.alignItems = 'center';
      stageRow.style.fontSize = '0.82rem';

      const stageLabel = document.createElement('span');
      stageLabel.style.cursor = 'pointer';
      stageLabel.style.fontWeight = '600';
      stageLabel.style.color = stage.done ? '#a7f3d0' : '#bae6fd';
      stageLabel.style.textDecoration = stage.done ? 'line-through' : 'none';
      stageLabel.textContent = `${stage.done ? '🪻' : '🌿'} GĐ ${sIdx + 1}: ${stage.name}`;
      stageLabel.onclick = () => toggleWorkStage(path.id, stage.id);

      const stageBtns = document.createElement('div');
      stageBtns.style.display = 'flex';
      stageBtns.style.gap = '4px';

      const addHabitBtn = document.createElement('button');
      addHabitBtn.className = 'btn-sm';
      addHabitBtn.style.padding = '2px 6px';
      addHabitBtn.style.fontSize = '0.72rem';
      addHabitBtn.style.background = 'rgba(16, 185, 129, 0.2)';
      addHabitBtn.style.color = '#6ee7b7';
      addHabitBtn.textContent = '+ Thói quen';
      addHabitBtn.onclick = () => {
        const hName = prompt(`Thêm Nhánh Nhỏ (Thói quen) cho "${stage.name}":`);
        if (hName && hName.trim()) {
          const freq = prompt('Mục tiêu tần suất thực hiện mỗi tuần (VD: 7):', '7');
          addStageHabit(path.id, stage.id, hName, freq);
          logCommandMessage(`🌱 Đã mọc Nhánh Nhỏ thói quen "${hName.trim()}"`);
        }
      };

      const delStageBtn = document.createElement('button');
      delStageBtn.className = 'btn-sm btn-danger';
      delStageBtn.style.padding = '2px 6px';
      delStageBtn.style.fontSize = '0.72rem';
      delStageBtn.textContent = '×';
      delStageBtn.onclick = () => removeWorkStage(path.id, stage.id);

      stageBtns.append(addHabitBtn, delStageBtn);
      stageRow.append(stageLabel, stageBtns);
      stageBox.appendChild(stageRow);

      // Danh sách Nhánh Nhỏ (Thói quen & Tần suất thực hiện)
      (stage.habits || []).forEach(habit => {
        const habitRow = document.createElement('div');
        habitRow.style.marginLeft = '12px';
        habitRow.style.display = 'flex';
        habitRow.style.justifyContent = 'space-between';
        habitRow.style.alignItems = 'center';
        habitRow.style.fontSize = '0.76rem';
        habitRow.style.color = '#cbd5e1';
        habitRow.style.background = 'rgba(15, 23, 42, 0.55)';
        habitRow.style.padding = '3px 8px';
        habitRow.style.borderRadius = '6px';

        const hText = document.createElement('span');
        hText.textContent = `🍃 ${habit.name} (${habit.freqCount}/${habit.targetFreq})`;

        const hActions = document.createElement('div');
        hActions.style.display = 'flex';
        hActions.style.gap = '4px';

        const tickBtn = document.createElement('button');
        tickBtn.style.padding = '1px 6px';
        tickBtn.style.fontSize = '0.7rem';
        tickBtn.style.background = 'rgba(192, 132, 252, 0.25)';
        tickBtn.style.color = '#f3e8ff';
        tickBtn.textContent = '+1 Lần';
        tickBtn.onclick = () => {
          tickHabitFrequency(path.id, stage.id, habit.id);
          logCommandMessage(`✨ Tần suất "${habit.name}": ${habit.freqCount}/${habit.targetFreq} — Nhánh nhỏ thêm xanh!`);
        };

        const delHBtn = document.createElement('button');
        delHBtn.style.background = 'transparent';
        delHBtn.style.border = 'none';
        delHBtn.style.color = '#94a3b8';
        delHBtn.style.padding = '0 3px';
        delHBtn.textContent = '×';
        delHBtn.onclick = () => removeStageHabit(path.id, stage.id, habit.id);

        hActions.append(tickBtn, delHBtn);
        habitRow.append(hText, hActions);
        stageBox.appendChild(habitRow);
      });

      pathCard.appendChild(stageBox);
    });

    branchList.appendChild(pathCard);
  });
}
