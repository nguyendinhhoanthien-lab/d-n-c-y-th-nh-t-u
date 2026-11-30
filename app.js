// --- MODULE: QUẢN LÝ DỮ LIỆU, CHUỖI STREAK & NHẬN LỆNH ---

const STORAGE_KEY = 'achievement_tree_data_v1';
let appState = {
  trees: [],
  activeTreeId: null,
  streak: 0,
  lastActiveDate: null
};

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

function addDaysStr(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    appState = JSON.parse(raw);
    validateStreak();
  } else {
    const today = getTodayStr();
    const sampleTree = {
      id: 'tree_' + Date.now(),
      name: 'Thành thạo Lập trình Web',
      startDate: today,
      endDate: addDaysStr(today, 60),
      roots: [
        { id: 'r1', text: 'Code 1 tiếng mỗi tối', date: today },
        { id: 'r2', text: 'Tách kiến trúc web thành 4 module', date: today },
        { id: 'r3', text: 'Thực hành hiệu ứng hoạt ảnh CSS', date: today }
      ],
      branches: [
        { id: 'b1', text: 'Xây dựng khung HTML/CSS', done: true },
        { id: 'b2', text: 'Nâng cấp cây Tử Đằng SVG', done: true },
        { id: 'b3', text: 'Tích hợp hệ thống nhận lệnh', done: false },
        { id: 'b4', text: 'Đẩy code lên GitHub', done: false }
      ]
    };
    appState.trees = [sampleTree];
    appState.activeTreeId = sampleTree.id;
    appState.streak = 1;
    appState.lastActiveDate = today;
    saveState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

// --- STREAK LOGIC ---
function validateStreak() {
  if (!appState.lastActiveDate) return;
  const today = getTodayStr();
  const yesterday = addDaysStr(today, -1);
  if (appState.lastActiveDate !== today && appState.lastActiveDate !== yesterday) {
    appState.streak = 0;
    saveState();
  }
}

function recordActivity() {
  const today = getTodayStr();
  if (appState.lastActiveDate === today) {
    if (appState.streak === 0) appState.streak = 1;
  } else if (appState.lastActiveDate === addDaysStr(today, -1)) {
    appState.streak += 1;
  } else {
    appState.streak = 1;
  }
  appState.lastActiveDate = today;
  saveState();
}

// --- TREE OPERATIONS ---
function getActiveTree() {
  return appState.trees.find(t => t.id === appState.activeTreeId) || appState.trees[0];
}

function switchTree(id) {
  appState.activeTreeId = id;
  saveState();
  render();
}

function createTree(name, startDate, endDate) {
  const newTree = {
    id: 'tree_' + Date.now(),
    name: name.trim() || 'Mục tiêu mới',
    startDate: startDate || getTodayStr(),
    endDate: endDate || addDaysStr(getTodayStr(), 30),
    roots: [],
    branches: []
  };
  appState.trees.push(newTree);
  appState.activeTreeId = newTree.id;
  recordActivity();
  render();
  logCmd(`🪻 Đã gieo hạt Tử Đằng mới: "${newTree.name}"`);
}

function deleteCurrentTree() {
  if (appState.trees.length <= 1) {
    alert('Cậu cần giữ lại ít nhất 1 cây Tử Đằng trong vườn nhé!');
    return;
  }
  if (!confirm('Xóa cây mục tiêu này?')) return;
  appState.trees = appState.trees.filter(t => t.id !== appState.activeTreeId);
  appState.activeTreeId = appState.trees[0].id;
  saveState();
  render();
}

function updateDeadline(newDate) {
  const tree = getActiveTree();
  if (tree && newDate) {
    tree.endDate = newDate;
    saveState();
    render();
  }
}

// --- ROOTS (PROCESS) ---
function addRoot(text) {
  if (!text.trim()) return;
  const tree = getActiveTree();
  tree.roots.unshift({
    id: 'r_' + Date.now(),
    text: text.trim(),
    date: getTodayStr()
  });
  recordActivity();
  render();
  logCmd(`🪱 Rễ Tử Đằng đâm sâu thêm! Đã ghi nhận quá trình: "${text.trim()}" (+1 Chuỗi 🔥)`);
}

function addRootUI() {
  const input = document.getElementById('rootInput');
  addRoot(input.value);
  input.value = '';
}

function removeRoot(id) {
  const tree = getActiveTree();
  tree.roots = tree.roots.filter(r => r.id !== id);
  saveState();
  render();
}

// --- BRANCHES (TASKS) ---
function addBranch(text) {
  if (!text.trim()) return;
  const tree = getActiveTree();
  tree.branches.push({
    id: 'b_' + Date.now(),
    text: text.trim(),
    done: false
  });
  saveState();
  render();
  logCmd(`🌿 Đã vươn thêm nhánh Tử Đằng mới: "${text.trim()}"`);
}

function addBranchUI() {
  const input = document.getElementById('branchInput');
  addBranch(input.value);
  input.value = '';
}

function toggleBranch(id) {
  const tree = getActiveTree();
  const b = tree.branches.find(item => item.id === id);
  if (b) {
    b.done = !b.done;
    if (b.done) {
      recordActivity();
      logCmd(`🪻 Tuyệt vời! Nhánh "${b.text}" đã nở rộ chùm hoa Tử Đằng!`);
    }
    saveState();
    render();
  }
}

function removeBranch(id) {
  const tree = getActiveTree();
  tree.branches = tree.branches.filter(b => b.id !== id);
  saveState();
  render();
}

// --- COMMAND PARSER ---
function logCmd(msg) {
  document.getElementById('cmdLog').textContent = msg;
}

function handleCommand() {
  const input = document.getElementById('cmdInput');
  const raw = input.value.trim();
  if (!raw) return;
  input.value = '';

  const parts = raw.split(' ');
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').trim();

  if (cmd === '/help') {
    logCmd('Lệnh: /cay Tên | Số_ngày  •  /re Nội dung  •  /nhanh Tên việc  •  /xong Tên việc (hoặc số thứ tự)');
    return;
  }

  if (cmd === '/cay') {
    if (!arg) return logCmd('⚠️ Cú pháp: /cay Tên mục tiêu | Số ngày (VD: /cay Học tiếng Anh | 90)');
    const [name, daysStr] = arg.split('|');
    const days = parseInt(daysStr) || 30;
    const today = getTodayStr();
    createTree(name, today, addDaysStr(today, days));
    return;
  }

  if (cmd === '/re') {
    if (!arg) return logCmd('⚠️ Cú pháp: /re Nội dung quá trình hôm nay');
    addRoot(arg);
    return;
  }

  if (cmd === '/nhanh') {
    if (!arg) return logCmd('⚠️ Cú pháp: /nhanh Tên công việc cần làm');
    addBranch(arg);
    return;
  }

  if (cmd === '/xong') {
    if (!arg) return logCmd('⚠️ Cú pháp: /xong Tên nhánh hoặc số thứ tự nhánh (VD: /xong 1)');
    const tree = getActiveTree();
    const idx = parseInt(arg) - 1;
    let target = null;
    if (!isNaN(idx) && tree.branches[idx]) {
      target = tree.branches[idx];
    } else {
      target = tree.branches.find(b => b.text.toLowerCase().includes(arg.toLowerCase()));
    }
    if (target) {
      if (!target.done) toggleBranch(target.id);
      else logCmd(`ℹ️ Nhánh "${target.text}" đã nở hoa hoàn thành rồi.`);
    } else {
      logCmd(`❌ Không tìm thấy nhánh nào khớp với "${arg}"`);
    }
    return;
  }

  if (!raw.startsWith('/')) {
    addRoot(raw);
  } else {
    logCmd(`❓ Lệnh "${cmd}" không hợp lệ. Gõ /help để xem hướng dẫn.`);
  }
}

// --- UI RENDER ---
function render() {
  const tree = getActiveTree();
  if (!tree) return;

  const select = document.getElementById('treeSelect');
  select.innerHTML = appState.trees.map(t =>
    `<option value="${t.id}" ${t.id === tree.id ? 'selected' : ''}>🪻 ${t.name}</option>`
  ).join('');

  document.getElementById('streakCount').textContent = appState.streak;

  document.getElementById('goalTitle').textContent = tree.name;
  document.getElementById('goalDates').textContent = `📅 ${tree.startDate} → ${tree.endDate}`;
  document.getElementById('editDeadline').value = tree.endDate;

  const diffDays = Math.ceil((new Date(tree.endDate) - new Date(getTodayStr())) / (1000 * 60 * 60 * 24));
  document.getElementById('goalCountdown').textContent = diffDays >= 0
    ? `⏳ Còn ${diffDays} ngày`
    : `⚠️ Quá hạn ${Math.abs(diffDays)} ngày`;

  document.getElementById('rootDepthLabel').textContent = `🌱 Độ sâu rễ: ${tree.roots.length} tầng`;

  const branchScore = tree.branches.length > 0
    ? (tree.branches.filter(b => b.done).length / tree.branches.length) * 80
    : 0;
  const rootScore = Math.min(20, tree.roots.length * 2);
  const totalPercent = Math.round(tree.branches.length === 0 ? Math.min(100, tree.roots.length * 10) : branchScore + rootScore);

  document.getElementById('progressText').textContent = `${totalPercent}% Hoàn thành`;
  document.getElementById('progressBar').style.width = `${totalPercent}%`;

  document.getElementById('rootCountBadge').textContent = `${tree.roots.length} lần`;
  const rootList = document.getElementById('rootList');
  rootList.innerHTML = tree.roots.map(r => `
    <li>
      <div>
        <div class="title">${r.text}</div>
        <small style="color: var(--muted); font-size: 0.72rem;">${r.date}</small>
      </div>
      <button class="btn-sm btn-danger" onclick="removeRoot('${r.id}')">×</button>
    </li>
  `).join('');

  const doneCount = tree.branches.filter(b => b.done).length;
  document.getElementById('branchCountBadge').textContent = `${doneCount}/${tree.branches.length}`;
  const branchList = document.getElementById('branchList');
  branchList.innerHTML = tree.branches.map((b, index) => `
    <li class="${b.done ? 'done' : ''}">
      <span class="title" style="cursor:pointer;" onclick="toggleBranch('${b.id}')">
        ${index + 1}. ${b.text}
      </span>
      <div class="item-actions">
        <button class="btn-sm ${b.done ? '' : 'primary'}" onclick="toggleBranch('${b.id}')">
          ${b.done ? 'Hoàn tác' : 'Xong'}
        </button>
        <button class="btn-sm btn-danger" onclick="removeBranch('${b.id}')">×</button>
      </div>
    </li>
  `).join('');

  // Gọi hàm vẽ từ file tree-renderer.js
  renderTreeSVG(tree);
}

// --- MODAL ---
function openModal() {
  const today = getTodayStr();
  document.getElementById('newTreeName').value = '';
  document.getElementById('newTreeStart').value = today;
  document.getElementById('newTreeEnd').value = addDaysStr(today, 30);
  document.getElementById('newTreeModal').classList.add('active');
}

function closeModal() {
  document.getElementById('newTreeModal').classList.remove('active');
}

function createTreeFromModal() {
  const name = document.getElementById('newTreeName').value;
  const start = document.getElementById('newTreeStart').value;
  const end = document.getElementById('newTreeEnd').value;
  if (!name.trim()) return alert('Hãy nhập tên mục tiêu!');
  createTree(name, start, end);
  closeModal();
}

// Khởi chạy ứng dụng
loadState();
render();
