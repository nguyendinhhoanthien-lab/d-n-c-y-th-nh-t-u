// --- NHÁNH LÕI 1: QUẢN LÝ DỮ LIỆU & SỰ KIỆN MỌC / THU HỒI ---

import {
  DEFAULT_TIERS,
  evaluateRootChain,
  calculateSystemMetrics
} from './progression-rules.js';

const STORAGE_KEY = 'achievement_tree_data_v1';

const appState = {
  trees: [],
  activeTreeId: null,
  streak: 0,
  lastActiveDate: null
};

const listeners = [];
let lastMutationEvent = null;

export function subscribe(callback) {
  listeners.push(callback);
}

export function consumeLastMutation() {
  const ev = lastMutationEvent;
  lastMutationEvent = null;
  return ev;
}

function notifyChange(mutation = null) {
  if (mutation) lastMutationEvent = { ...mutation, ts: Date.now() };
  saveState();
  const activeTree = getActiveTree();
  listeners.forEach(cb => cb(appState, activeTree, lastMutationEvent));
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

  if (!Array.isArray(tree.tiers) || tree.tiers.length === 0) {
    tree.tiers = JSON.parse(JSON.stringify(DEFAULT_TIERS));
  }

  tree.tiers.forEach((t, idx) => {
    if (typeof t.requiredRoots !== 'number') t.requiredRoots = (idx + 1) * 2 - 1;
  });

  tree.roots.forEach(r => {
    if (typeof r.tierIndex !== 'number') r.tierIndex = 0;
    if (typeof r.unlocked !== 'boolean') r.unlocked = true;
  });

  if (!Array.isArray(tree.paths)) {
    tree.paths = [
      { id: 'p_' + Date.now(), name: 'Con đường Chính', tierIndex: 0, targetRootId: null, stages: [] }
    ];
  }

  tree.paths.forEach((p, pIdx) => {
    if (typeof p.tierIndex !== 'number') p.tierIndex = Math.min(tree.tiers.length - 1, pIdx);
    if (p.targetRootId === undefined) p.targetRootId = null;
    if (!Array.isArray(p.stages)) p.stages = [];

    p.stages.forEach(s => {
      if (s.targetRootId === undefined) s.targetRootId = p.targetRootId || null;
      if (!Array.isArray(s.habits)) s.habits = [];
      s.habits.forEach(h => {
        if (typeof h.freqCount !== 'number') h.freqCount = 0;
        if (typeof h.targetFreq !== 'number' || h.targetFreq < 1) h.targetFreq = 7;
        if (h.targetRootId === undefined) h.targetRootId = s.targetRootId || null;
      });
    });
  });

  evaluateRootChain(tree);
}

export function computeGrowthMetrics(tree) {
  normalizeTreeData(tree);
  return calculateSystemMetrics(tree, getTodayStr(), addDaysStr);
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
      name: 'Hành trình Trưởng thành & Sự nghiệp',
      startDate: today,
      endDate: addDaysStr(today, 90),
      tiers: JSON.parse(JSON.stringify(DEFAULT_TIERS)),
      roots: [
        { id: 'r1', text: 'Hoàn thành nền tảng kiến trúc Web', date: today, tierIndex: 0, unlocked: true },
        { id: 'r2', text: 'Xây dựng kỷ luật tự học mỗi tối', date: today, tierIndex: 0, unlocked: true },
        { id: 'r3', text: 'Làm chủ hệ thống phân tầng', date: today, tierIndex: 1, unlocked: false }
      ],
      paths: [
        {
          id: 'p1',
          name: 'Con đường Kỹ thuật & Sản phẩm',
          tierIndex: 0,
          targetRootId: 'r1',
          stages: [
            {
              id: 's1',
              name: 'Giai đoạn 1: Dựng lõi hệ thống',
              done: true,
              targetRootId: 'r1',
              habits: [
                { id: 'h1', name: 'Code & tối ưu mỗi ngày', freqCount: 6, targetFreq: 7, targetRootId: 'r2', lastDoneDate: today },
                { id: 'h2', name: 'Ghi chép & kiểm thử logic', freqCount: 4, targetFreq: 5, targetRootId: 'r3', lastDoneDate: today }
              ]
            }
          ]
        }
      ]
    };
    appState.trees = [sampleTree];
    appState.activeTreeId = sampleTree.id;
    appState.streak = 1;
    appState.lastActiveDate = today;
    saveState();
  }
  notifyChange({ action: 'init', nodeType: 'tree' });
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
  const t = appState.trees.find(item => item.id === appState.activeTreeId) || appState.trees[0];
  normalizeTreeData(t);
  return t;
}

export function switchTree(id) {
  appState.activeTreeId = id;
  notifyChange({ action: 'init', nodeType: 'tree' });
}

export function createTree(name, startDate, endDate) {
  const newTree = {
    id: 'tree_' + Date.now(),
    name: name.trim() || 'Mục tiêu mới',
    startDate: startDate || getTodayStr(),
    endDate: endDate || addDaysStr(getTodayStr(), 60),
    tiers: JSON.parse(JSON.stringify(DEFAULT_TIERS)),
    roots: [],
    paths: [
      { id: 'p_' + Date.now(), name: 'Con đường Chính', tierIndex: 0, targetRootId: null, stages: [] }
    ]
  };
  appState.trees.push(newTree);
  appState.activeTreeId = newTree.id;
  recordActivity();
  notifyChange({ action: 'init', nodeType: 'tree' });
  return newTree;
}

export function deleteCurrentTree() {
  if (appState.trees.length <= 1) return false;
  appState.trees = appState.trees.filter(t => t.id !== appState.activeTreeId);
  appState.activeTreeId = appState.trees[0].id;
  notifyChange({ action: 'init', nodeType: 'tree' });
  return true;
}

export function updateDeadline(newDate) {
  const tree = getActiveTree();
  if (tree && newDate) {
    tree.endDate = newDate;
    notifyChange();
  }
}

export function updateTierRequirement(tierId, requiredRoots) {
  const tree = getActiveTree();
  const tier = tree?.tiers.find(t => t.id === tierId);
  if (tier) {
    tier.requiredRoots = Math.max(1, parseInt(requiredRoots) || 1);
    notifyChange({ action: 'pulse', nodeType: 'tier', nodeId: tierId });
  }
}

export function addAchievementRoot(text, tierIndex = 0, startUnlocked = true) {
  if (!text || !text.trim()) return null;
  const tree = getActiveTree();
  const item = {
    id: 'r_' + Date.now(),
    text: text.trim(),
    date: getTodayStr(),
    tierIndex: Math.max(0, Math.min(tree.tiers.length - 1, Number(tierIndex) || 0)),
    unlocked: !!startUnlocked
  };
  tree.roots.unshift(item);
  recordActivity();
  notifyChange({ action: 'add', nodeType: 'root', nodeId: item.id });
  return item;
}

export function toggleRootUnlocked(rootId) {
  const tree = getActiveTree();
  const root = tree.roots.find(r => r.id === rootId);
  if (root) {
    root.unlocked = !root.unlocked;
    if (root.unlocked) {
      root.date = getTodayStr();
      recordActivity();
    }
    notifyChange({ action: 'pulse', nodeType: 'root', nodeId: rootId });
  }
}

export function removeAchievementRoot(id) {
  const tree = getActiveTree();
  tree.roots = tree.roots.filter(r => r.id !== id);
  tree.paths.forEach(p => {
    if (p.targetRootId === id) p.targetRootId = null;
    p.stages.forEach(s => {
      if (s.targetRootId === id) s.targetRootId = null;
      s.habits.forEach(h => {
        if (h.targetRootId === id) h.targetRootId = null;
      });
    });
  });
  notifyChange({ action: 'remove', nodeType: 'root', nodeId: id });
}

export function addWorkPath(name, tierIndex = 0, targetRootId = null) {
  if (!name || !name.trim()) return null;
  const tree = getActiveTree();
  const safeTier = Math.max(0, Math.min(tree.tiers.length - 1, tierIndex));
  const path = {
    id: 'p_' + Date.now(),
    name: name.trim(),
    tierIndex: safeTier,
    targetRootId: targetRootId || null,
    stages: []
  };
  tree.paths.push(path);
  notifyChange({ action: 'add', nodeType: 'path', nodeId: path.id, targetId: path.targetRootId });
  return path;
}

export function removeWorkPath(pathId) {
  const tree = getActiveTree();
  if (tree.paths.length <= 1) return false;
  tree.paths = tree.paths.filter(p => p.id !== pathId);
  notifyChange({ action: 'remove', nodeType: 'path', nodeId: pathId });
  return true;
}

export function addWorkStage(pathId, stageName, targetRootId = null) {
  if (!stageName || !stageName.trim()) return null;
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId) || tree.paths[0];
  if (!path) return null;
  const stage = {
    id: 's_' + Date.now(),
    name: stageName.trim(),
    done: false,
    targetRootId: targetRootId || path.targetRootId || null,
    habits: []
  };
  path.stages.push(stage);
  notifyChange({ action: 'add', nodeType: 'stage', nodeId: stage.id, parentId: path.id, targetId: stage.targetRootId });
  return { path, stage };
}

export function toggleWorkStage(pathId, stageId) {
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId);
  const stage = path?.stages.find(s => s.id === stageId);
  if (stage) {
    stage.done = !stage.done;
    if (stage.done) recordActivity();
    notifyChange({ action: 'pulse', nodeType: 'stage', nodeId: stage.id, targetId: stage.targetRootId });
    return stage;
  }
  return null;
}

export function removeWorkStage(pathId, stageId) {
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId);
  if (!path) return;
  path.stages = path.stages.filter(s => s.id !== stageId);
  notifyChange({ action: 'remove', nodeType: 'stage', nodeId: stageId, parentId: pathId });
}

export function addStageHabit(pathId, stageId, habitName, targetFreq = 7, targetRootId = null) {
  if (!habitName || !habitName.trim()) return null;
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId);
  const stage = path?.stages.find(s => s.id === stageId);
  if (!stage) return null;
  const habit = {
    id: 'h_' + Date.now(),
    name: habitName.trim(),
    freqCount: 1,
    targetFreq: Math.max(1, parseInt(targetFreq) || 7),
    targetRootId: targetRootId || stage.targetRootId || null,
    lastDoneDate: getTodayStr()
  };
  stage.habits.push(habit);
  recordActivity();
  notifyChange({ action: 'add', nodeType: 'habit', nodeId: habit.id, parentId: stage.id, targetId: habit.targetRootId });
  return { stage, habit };
}

export function tickHabitFrequency(pathId, stageId, habitId) {
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId);
  const stage = path?.stages.find(s => s.id === stageId);
  const habit = stage?.habits.find(h => h.id === habitId);
  if (habit) {
    habit.freqCount += 1;
    habit.lastDoneDate = getTodayStr();
    recordActivity();
    notifyChange({ action: 'pulse', nodeType: 'habit', nodeId: habit.id, targetId: habit.targetRootId });
    return habit;
  }
  return null;
}

export function linkNodeToRoot(nodeType, ids, rootId) {
  const tree = getActiveTree();
  const cleanRootId = rootId || null;
  if (nodeType === 'path') {
    const p = tree.paths.find(x => x.id === ids.pathId);
    if (p) p.targetRootId = cleanRootId;
  } else if (nodeType === 'stage') {
    const p = tree.paths.find(x => x.id === ids.pathId);
    const s = p?.stages.find(x => x.id === ids.stageId);
    if (s) s.targetRootId = cleanRootId;
  } else if (nodeType === 'habit') {
    const p = tree.paths.find(x => x.id === ids.pathId);
    const s = p?.stages.find(x => x.id === ids.stageId);
    const h = s?.habits.find(x => x.id === ids.habitId);
    if (h) h.targetRootId = cleanRootId;
  }
  notifyChange({ action: 'pulse', nodeType, nodeId: ids.habitId || ids.stageId || ids.pathId, targetId: cleanRootId });
}

export function removeStageHabit(pathId, stageId, habitId) {
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId);
  const stage = path?.stages.find(s => s.id === stageId);
  if (!stage) return;
  stage.habits = stage.habits.filter(h => h.id !== habitId);
  notifyChange({ action: 'remove', nodeType: 'habit', nodeId: habitId, parentId: stageId });
}

export const toggleStage = toggleWorkStage;
export const incrementHabitFreq = tickHabitFrequency;
export const addStage = addWorkStage;
export const addHabit = addStageHabit;
export function forceSaveState() {
  notifyChange();
}
