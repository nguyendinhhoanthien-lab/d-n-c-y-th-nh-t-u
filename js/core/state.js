// --- NHÁNH LÕI 1: QUẢN LÝ TRẠNG THÁI, BỘ NHỚ, CHUỖI STREAK & MỐC NHÁNH CON ---

const STORAGE_KEY = 'achievement_tree_data_v1';

const appState = {
  trees: [],
  activeTreeId: null,
  streak: 0,
  lastActiveDate: null
};

const listeners = [];

export function subscribe(callback) {
  listeners.push(callback);
}

function notifyChange() {
  saveState();
  const activeTree = getActiveTree();
  listeners.forEach(cb => cb(appState, activeTree));
}

export function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

export function addDaysStr(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function normalizeTreeData(tree) {
  if (!tree) return;
  if (!Array.isArray(tree.roots)) tree.roots = [];
  if (!Array.isArray(tree.branches)) tree.branches = [];
  tree.branches.forEach(b => {
    if (!Array.isArray(b.milestones)) b.milestones = [];
  });
}

export function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    Object.assign(appState, parsed);
    appState.trees.forEach(normalizeTreeData);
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
        { id: 'r2', text: 'Chuẩn hóa kiến trúc ES6 Modules', date: today },
        { id: 'r3', text: 'Nâng cấp cảnh quan hồ & núi 3D', date: today }
      ],
      branches: [
        {
          id: 'b1',
          text: 'Xây dựng khung HTML/CSS',
          done: true,
          milestones: [
            { id: 'm1', text: 'Thiết kế giao diện tối & HUD 3D', done: true },
            { id: 'm2', text: 'Tối ưu bảng điều khiển & Terminal', done: true }
          ]
        },
        {
          id: 'b2',
          text: 'Dựng mô hình Cây Tử Đằng 3D',
          done: false,
          milestones: [
            { id: 'm3', text: 'Rễ Cọc cả đời & Hệ rễ thuôn nhọn', done: true },
            { id: 'm4', text: 'Thân cổ thụ xoắn bện & Vỏ gỗ', done: true },
            { id: 'm5', text: 'Hệ cành phân cấp & Nhánh con lộc non', done: false }
          ]
        },
        {
          id: 'b3',
          text: 'Tích hợp hệ thống nhận lệnh',
          done: false,
          milestones: []
        },
        {
          id: 'b4',
          text: 'Đẩy code lên GitHub Pages',
          done: false,
          milestones: []
        }
      ]
    };
    appState.trees = [sampleTree];
    appState.activeTreeId = sampleTree.id;
    appState.streak = 1;
    appState.lastActiveDate = today;
    saveState();
  }
  notifyChange();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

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
}

export function getState() {
  return appState;
}

export function getActiveTree() {
  return appState.trees.find(t => t.id === appState.activeTreeId) || appState.trees[0];
}

export function switchTree(id) {
  appState.activeTreeId = id;
  notifyChange();
}

export function createTree(name, startDate, endDate) {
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
  notifyChange();
  return newTree;
}

export function deleteCurrentTree() {
  if (appState.trees.length <= 1) return false;
  appState.trees = appState.trees.filter(t => t.id !== appState.activeTreeId);
  appState.activeTreeId = appState.trees[0].id;
  notifyChange();
  return true;
}

export function updateDeadline(newDate) {
  const tree = getActiveTree();
  if (tree && newDate) {
    tree.endDate = newDate;
    notifyChange();
  }
}

export function addRoot(text) {
  if (!text || !text.trim()) return null;
  const tree = getActiveTree();
  const item = { id: 'r_' + Date.now(), text: text.trim(), date: getTodayStr() };
  tree.roots.unshift(item);
  recordActivity();
  notifyChange();
  return item;
}

export function removeRoot(id) {
  const tree = getActiveTree();
  tree.roots = tree.roots.filter(r => r.id !== id);
  notifyChange();
}

export function addBranch(text) {
  if (!text || !text.trim()) return null;
  const tree = getActiveTree();
  const item = { id: 'b_' + Date.now(), text: text.trim(), done: false, milestones: [] };
  tree.branches.push(item);
  notifyChange();
  return item;
}

export function toggleBranch(id) {
  const tree = getActiveTree();
  const branch = tree.branches.find(item => item.id === id);
  if (branch) {
    branch.done = !branch.done;
    if (branch.done) recordActivity();
    notifyChange();
    return branch;
  }
  return null;
}

export function removeBranch(id) {
  const tree = getActiveTree();
  tree.branches = tree.branches.filter(b => b.id !== id);
  notifyChange();
}

// --- NHÁNH CON (MILESTONES / THÀNH TỰU TRUNG GIAN TRÊN TỪNG CÀNH LỚN) ---
export function addMilestone(branchId, text) {
  if (!text || !text.trim()) return null;
  const tree = getActiveTree();
  const branch = tree.branches.find(b => b.id === branchId);
  if (!branch) return null;
  if (!Array.isArray(branch.milestones)) branch.milestones = [];

  const milestone = { id: 'm_' + Date.now(), text: text.trim(), done: false };
  branch.milestones.push(milestone);
  recordActivity();
  notifyChange();
  return { branch, milestone };
}

export function toggleMilestone(branchId, milestoneId) {
  const tree = getActiveTree();
  const branch = tree.branches.find(b => b.id === branchId);
  if (!branch || !Array.isArray(branch.milestones)) return null;

  const milestone = branch.milestones.find(m => m.id === milestoneId);
  if (milestone) {
    milestone.done = !milestone.done;
    if (milestone.done) recordActivity();
    notifyChange();
    return { branch, milestone };
  }
  return null;
}

export function removeMilestone(branchId, milestoneId) {
  const tree = getActiveTree();
  const branch = tree.branches.find(b => b.id === branchId);
  if (!branch || !Array.isArray(branch.milestones)) return;
  branch.milestones = branch.milestones.filter(m => m.id !== milestoneId);
  notifyChange();
}
