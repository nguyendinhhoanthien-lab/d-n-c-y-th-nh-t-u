// --- NHÁNH GIAO DIỆN: CẬP NHẬT DOM, CÀNH PHÂN CẤP & LẮNG NGHE SỰ KIỆN ---

import {
  getTodayStr,
  addDaysStr,
  switchTree,
  createTree,
  deleteCurrentTree,
  updateDeadline,
  addRoot,
  removeRoot,
  addBranch,
  toggleBranch,
  removeBranch,
  addMilestone,
  toggleMilestone,
  removeMilestone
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

  const rootInput = document.getElementById('rootInput');
  const handleAddRoot = () => {
    if (!rootInput.value.trim()) return;
    const item = addRoot(rootInput.value);
    if (item) logCommandMessage(`🪱 Đã ghi nhận quá trình: "${item.text}" (+1 Chuỗi 🔥)`);
    rootInput.value = '';
  };
  document.querySelector('#rootInput + button')?.addEventListener('click', handleAddRoot);
  rootInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAddRoot(); });

  const branchInput = document.getElementById('branchInput');
  const handleAddBranch = () => {
    if (!branchInput.value.trim()) return;
    const item = addBranch(branchInput.value);
    if (item) logCommandMessage(`🌳 Đã vươn thêm cành mục tiêu lớn: "${item.text}"`);
    branchInput.value = '';
  };
  document.querySelector('#branchInput + button')?.addEventListener('click', handleAddBranch);
  branchInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAddBranch(); });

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
    if (!ok) alert('Cậu cần giữ lại ít nhất 1 cây Tử Đằng trong vườn nhé!');
  });

  const modal = document.getElementById('newTreeModal');
  document.querySelector('header .primary')?.addEventListener('click', () => {
    const today = getTodayStr();
    document.getElementById('newTreeName').value = '';
    document.getElementById('newTreeStart').value = today;
    document.getElementById('newTreeEnd').value = addDaysStr(today, 30);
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
    logCommandMessage(`🪻 Đã gieo hạt Tử Đằng mới: "${tree.name}"`);
    modal.classList.remove('active');
  });
}

export function renderUI(appState, tree) {
  if (!tree) return;

  const select = document.getElementById('treeSelect');
  if (select) {
    select.innerHTML = appState.trees.map(t =>
      `<option value="${t.id}" ${t.id === tree.id ? 'selected' : ''}>🪻 ${t.name}</option>`
    ).join('');
  }

  document.getElementById('streakCount').textContent = appState.streak;
  document.getElementById('goalTitle').textContent = tree.name;
  document.getElementById('goalDates').textContent = `📅 ${tree.startDate} → ${tree.endDate}`;
  document.getElementById('editDeadline').value = tree.endDate;

  const diffDays = Math.ceil((new Date(tree.endDate) - new Date(getTodayStr())) / (1000 * 60 * 60 * 24));
  document.getElementById('goalCountdown').textContent = diffDays >= 0
    ? `⏳ Còn ${diffDays} ngày`
    : `⚠️ Quá hạn ${Math.abs(diffDays)} ngày`;

  document.getElementById('rootDepthLabel').textContent = `🌱 Rễ: ${tree.roots.length} tầng`;

  // Tính điểm tiến độ: Cành lớn (65%) + Nhánh con/Mốc trung gian (15%) + Rễ quá trình (20%)
  const branchScore = tree.branches.length > 0
    ? (tree.branches.filter(b => b.done).length / tree.branches.length) * 65
    : 0;

  let allMilestones = 0;
  let doneMilestones = 0;
  tree.branches.forEach(b => {
    const ms = b.milestones || [];
    allMilestones += ms.length;
    doneMilestones += ms.filter(m => m.done).length;
  });
  const milestoneScore = allMilestones > 0 ? (doneMilestones / allMilestones) * 15 : (branchScore > 0 ? 15 : 0);
  const rootScore = Math.min(20, tree.roots.length * 2);

  const totalPercent = Math.round(
    tree.branches.length === 0 ? Math.min(100, tree.roots.length * 10) : branchScore + milestoneScore + rootScore
  );

  document.getElementById('progressText').textContent = `${totalPercent}%`;
  document.getElementById('progressBar').style.height = `${totalPercent}%`;

  document.getElementById('rootCountBadge').textContent = `${tree.roots.length} lần`;
  const rootList = document.getElementById('rootList');
  rootList.innerHTML = '';
  tree.roots.forEach(r => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div>
        <div class="title">${r.text}</div>
        <small style="color: var(--muted); font-size: 0.72rem;">${r.date}</small>
      </div>
    `;
    const delBtn = document.createElement('button');
    delBtn.className = 'btn-sm btn-danger';
    delBtn.textContent = '×';
    delBtn.onclick = () => removeRoot(r.id);
    li.appendChild(delBtn);
    rootList.appendChild(li);
  });

  const doneCount = tree.branches.filter(b => b.done).length;
  document.getElementById('branchCountBadge').textContent = `${doneCount}/${tree.branches.length} cành`;
  const branchList = document.getElementById('branchList');
  branchList.innerHTML = '';

  tree.branches.forEach((b, index) => {
    const li = document.createElement('li');
    li.style.flexDirection = 'column';
    li.style.alignItems = 'stretch';
    li.style.gap = '6px';
    if (b.done) li.className = 'done';

    // Hàng trên: Cành lớn (Mục tiêu)
    const topRow = document.createElement('div');
    topRow.style.display = 'flex';
    topRow.style.justifyContent = 'space-between';
    topRow.style.alignItems = 'center';
    topRow.style.gap = '6px';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'title';
    titleSpan.style.cursor = 'pointer';
    titleSpan.style.fontWeight = '600';
    titleSpan.textContent = `${index + 1}. ${b.text}`;
    titleSpan.onclick = () => toggleBranch(b.id);

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    // Nút thêm nhánh con (mốc thành tựu trung gian)
    const addSubBtn = document.createElement('button');
    addSubBtn.className = 'btn-sm';
    addSubBtn.title = 'Thêm nhánh con / mốc tiến độ nhỏ cho cành này';
    addSubBtn.style.background = 'rgba(16, 185, 129, 0.2)';
    addSubBtn.style.color = '#6ee7b7';
    addSubBtn.style.borderColor = 'rgba(16, 185, 129, 0.4)';
    addSubBtn.textContent = '+ Mốc';
    addSubBtn.onclick = () => {
      const mText = prompt(`Thêm nhánh con (thành tựu nhỏ) cho cành "${b.text}":`);
      if (mText && mText.trim()) {
        const res = addMilestone(b.id, mText);
        if (res) logCommandMessage(`🌱 Đã đâm chồi nhánh con "${res.milestone.text}" trên cành "${b.text}"!`);
      }
    };

    const toggleBtn = document.createElement('button');
    toggleBtn.className = `btn-sm ${b.done ? '' : 'primary'}`;
    toggleBtn.textContent = b.done ? 'Hoàn tác' : 'Xong';
    toggleBtn.onclick = () => {
      const updated = toggleBranch(b.id);
      if (updated?.done) logCommandMessage(`🪻 Tuyệt vời! Cành "${updated.text}" đã nở hoa!`);
    };

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-sm btn-danger';
    delBtn.textContent = '×';
    delBtn.onclick = () => removeBranch(b.id);

    actions.append(addSubBtn, toggleBtn, delBtn);
    topRow.append(titleSpan, actions);
    li.appendChild(topRow);

    // Hàng dưới: Danh sách các nhánh con (Milestones) mọc trên cành lớn này
    const milestones = b.milestones || [];
    if (milestones.length > 0) {
      const subWrap = document.createElement('div');
      subWrap.style.paddingLeft = '12px';
      subWrap.style.borderLeft = '2px solid rgba(192, 132, 252, 0.35)';
      subWrap.style.display = 'flex';
      subWrap.style.flexDirection = 'column';
      subWrap.style.gap = '4px';

      milestones.forEach(m => {
        const mRow = document.createElement('div');
        mRow.style.display = 'flex';
        mRow.style.justifyContent = 'space-between';
        mRow.style.alignItems = 'center';
        mRow.style.fontSize = '0.78rem';
        mRow.style.color = m.done ? '#a7f3d0' : '#cbd5e1';

        const mLabel = document.createElement('span');
        mLabel.style.cursor = 'pointer';
        mLabel.style.textDecoration = m.done ? 'line-through' : 'none';
        mLabel.textContent = `${m.done ? '🌸' : '🌿'} ${m.text}`;
        mLabel.onclick = () => {
          const res = toggleMilestone(b.id, m.id);
          if (res?.milestone.done) logCommandMessage(`🌸 Chồi non "${res.milestone.text}" đã đơm nụ hoa!`);
        };

        const mDel = document.createElement('button');
        mDel.style.background = 'transparent';
        mDel.style.border = 'none';
        mDel.style.color = '#94a3b8';
        mDel.style.padding = '0 4px';
        mDel.style.fontSize = '0.85rem';
        mDel.textContent = '×';
        mDel.onclick = () => removeMilestone(b.id, m.id);

        mRow.append(mLabel, mDel);
        subWrap.appendChild(mRow);
      });

      li.appendChild(subWrap);
    }

    branchList.appendChild(li);
  });
}
