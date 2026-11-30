// --- NHÁNH GIAO DIỆN: CẬP NHẬT DOM & LẮNG NGHE SỰ KIỆN ---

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
  removeBranch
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
    if (item) logCommandMessage(`🌿 Đã vươn thêm nhánh mới: "${item.text}"`);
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

  const branchScore = tree.branches.length > 0
    ? (tree.branches.filter(b => b.done).length / tree.branches.length) * 80
    : 0;
  const rootScore = Math.min(20, tree.roots.length * 2);
  const totalPercent = Math.round(
    tree.branches.length === 0 ? Math.min(100, tree.roots.length * 10) : branchScore + rootScore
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
  document.getElementById('branchCountBadge').textContent = `${doneCount}/${tree.branches.length}`;
  const branchList = document.getElementById('branchList');
  branchList.innerHTML = '';
  tree.branches.forEach((b, index) => {
    const li = document.createElement('li');
    if (b.done) li.className = 'done';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'title';
    titleSpan.style.cursor = 'pointer';
    titleSpan.textContent = `${index + 1}. ${b.text}`;
    titleSpan.onclick = () => toggleBranch(b.id);

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.className = `btn-sm ${b.done ? '' : 'primary'}`;
    toggleBtn.textContent = b.done ? 'Hoàn tác' : 'Xong';
    toggleBtn.onclick = () => {
      const updated = toggleBranch(b.id);
      if (updated?.done) logCommandMessage(`🪻 Tuyệt vời! Nhánh "${updated.text}" đã nở hoa!`);
    };

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-sm btn-danger';
    delBtn.textContent = '×';
    delBtn.onclick = () => removeBranch(b.id);

    actions.append(toggleBtn, delBtn);
    li.append(titleSpan, actions);
    branchList.appendChild(li);
  });
}
