// --- NHÁNH LÕI 1: MÔ HÌNH PHÂN TẦNG PHÁT TRIỂN, TỐC ĐỘ SINH TRƯỞNG & GIỚI HẠN NGỌN ---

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

// Chuyển đổi dữ liệu cũ (nếu có) sang kiến trúc Phân Tầng mới mà không làm mất dữ liệu
function normalizeTreeData(tree) {
  if (!tree) return;
  if (!Array.isArray(tree.roots)) tree.roots = []; // Rễ = Thành tựu đã đạt được

  if (!Array.isArray(tree.tiers) || tree.tiers.length === 0) {
    tree.tiers = [
      { id: 't1', name: 'Tầng 1: Khởi nguyên & Nền móng', threshold: 25 },
      { id: 't2', name: 'Tầng 2: Vươn mình & Tích lũy', threshold: 55 },
      { id: 't3', name: 'Tầng 3: Bứt phá & Làm chủ', threshold: 85 },
      { id: 't4', name: 'Đỉnh Ngọn: Viên mãn & Dừng cao', threshold: 100 }
    ];
  }

  // Migrating từ cấu trúc branches cũ sang paths (Cành lớn) -> stages (Nhánh) -> habits (Nhánh nhỏ)
  if (!Array.isArray(tree.paths)) {
    const oldBranches = Array.isArray(tree.branches) ? tree.branches : [];
    tree.paths = [
      {
        id: 'p_' + Date.now(),
        name: 'Con đường Chính',
        tierIndex: 0,
        stages: oldBranches.map((b, idx) => ({
          id: b.id || 's_' + idx,
          name: b.text || 'Giai đoạn ' + (idx + 1),
          done: !!b.done,
          habits: (b.milestones || []).map((m, mIdx) => ({
            id: m.id || 'h_' + mIdx,
            name: m.text || 'Thói quen',
            freqCount: m.done ? 5 : 1,
            targetFreq: 7,
            lastDoneDate: m.done ? getTodayStr() : null
          }))
        }))
      }
    ];
  }

  tree.paths.forEach((p, pIdx) => {
    if (typeof p.tierIndex !== 'number') p.tierIndex = Math.min(tree.tiers.length - 1, pIdx);
    if (!Array.isArray(p.stages)) p.stages = [];
    p.stages.forEach(s => {
      if (!Array.isArray(s.habits)) s.habits = [];
      s.habits.forEach(h => {
        if (typeof h.freqCount !== 'number') h.freqCount = 0;
        if (typeof h.targetFreq !== 'number' || h.targetFreq < 1) h.targetFreq = 7;
      });
    });
  });
}

// =========================================================================
// THUẬT TOÁN TÍNH TỐC ĐỘ PHÁT TRIỂN, PHÂN TẦNG & THỜI HẠN CHẠM NGỌN
// =========================================================================
export function computeGrowthMetrics(tree) {
  if (!tree) {
    return {
      totalProgress: 0,
      currentTierIndex: 0,
      currentTierName: 'Tầng 1',
      isCrownReached: false,
      velocityScore: 1,
      velocityLabel: 'Khởi động',
      estimatedDaysToCrown: 30,
      estimatedCrownDate: getTodayStr(),
      rootPower: 0,
      habitMomentum: 0,
      stageCompletion: 0,
      totalHabitTicks: 0,
      totalStages: 0,
      doneStages: 0
    };
  }

  normalizeTreeData(tree);

  // 1. Nội lực Rễ Thành Tựu (roots): Rễ càng nhiều & chi chít -> gia tốc càng cao
  const rootCount = tree.roots.length;
  const rootPower = Math.min(100, rootCount * 12); // Tối đa 100 điểm nội lực rễ

  // 2. Thống kê Cành Lớn (paths) -> Nhánh Vừa (stages) -> Nhánh Nhỏ (habits & tần suất)
  let totalStages = 0;
  let doneStages = 0;
  let totalHabitTicks = 0;
  let totalHabitTarget = 0;

  tree.paths.forEach(p => {
    p.stages.forEach(s => {
      totalStages += 1;
      if (s.done) doneStages += 1;
      s.habits.forEach(h => {
        totalHabitTicks += h.freqCount;
        totalHabitTarget += h.targetFreq;
      });
    });
  });

  const stageCompletion = totalStages > 0 ? (doneStages / totalStages) * 100 : 0;
  const habitMomentum = totalHabitTarget > 0
    ? Math.min(100, (totalHabitTicks / totalHabitTarget) * 100)
    : Math.min(100, totalHabitTicks * 15);

  // 3. Điểm sinh trưởng tổng hợp quyết định chiều cao các tầng thân (0% -> 100% chạm ngọn)
  // Rễ thành tựu (35%) + Nhánh giai đoạn (40%) + Nhánh nhỏ thói quen & tần suất (25%)
  const rawProgress = rootPower * 0.35 + stageCompletion * 0.40 + habitMomentum * 0.25;
  const totalProgress = Math.min(100, Math.round(rawProgress));
  const isCrownReached = totalProgress >= 100;

  // 4. Xác định Tầng Thân hiện tại của con người
  let currentTierIndex = 0;
  for (let i = 0; i < tree.tiers.length; i++) {
    if (totalProgress >= (i === 0 ? 0 : tree.tiers[i - 1].threshold)) {
      currentTierIndex = i;
    }
  }
  if (isCrownReached) currentTierIndex = tree.tiers.length - 1;

  // 5. Tốc độ phát triển (Growth Velocity): Phụ thuộc trực tiếp vào độ dày Rễ Thành Tựu + Tần suất Nhánh Nhỏ
  // Hệ số tốc độ từ 0.5x (chậm) đến 3.0x (bứt tốc nhờ rễ sâu & thói quen đều)
  const velocityScore = Number((0.6 + (rootCount * 0.14) + (totalHabitTicks * 0.04)).toFixed(2));
  let velocityLabel = 'Bình ổn (1.0x)';
  if (velocityScore >= 2.2) velocityLabel = `Thần tốc (${velocityScore}x)`;
  else if (velocityScore >= 1.4) velocityLabel = `Tăng tốc (${velocityScore}x)`;
  else if (velocityScore < 0.9) velocityLabel = `Khởi động (${velocityScore}x)`;
  else velocityLabel = `Ổn định (${velocityScore}x)`;

  // 6. Thời hạn phân tầng động dựa vào tốc độ phát triển thực tế
  const baseRemainingDays = Math.max(1, Math.ceil((new Date(tree.endDate) - new Date(getTodayStr())) / (1000 * 60 * 60 * 24)));
  const remainingPercent = Math.max(0, 100 - totalProgress);
  const estimatedDaysToCrown = isCrownReached
    ? 0
    : Math.max(1, Math.round((remainingPercent / 100) * (baseRemainingDays / Math.max(0.5, velocityScore))));
  const estimatedCrownDate = addDaysStr(getTodayStr(), estimatedDaysToCrown);

  return {
    totalProgress,
    currentTierIndex,
    currentTierName: tree.tiers[currentTierIndex]?.name || 'Tầng 1',
    isCrownReached,
    velocityScore,
    velocityLabel,
    estimatedDaysToCrown,
    estimatedCrownDate,
    rootPower: Math.round(rootPower),
    habitMomentum: Math.round(habitMomentum),
    stageCompletion: Math.round(stageCompletion),
    totalHabitTicks,
    totalStages,
    doneStages
  };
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
      tiers: [
        { id: 't1', name: 'Tầng 1: Nhập môn & Kỷ luật nền', threshold: 25 },
        { id: 't2', name: 'Tầng 2: Thực chiến & Tích lũy', threshold: 55 },
        { id: 't3', name: 'Tầng 3: Làm chủ & Chuyên sâu', threshold: 85 },
        { id: 't4', name: 'Đỉnh Ngọn: Viên mãn & Ngừng cao', threshold: 100 }
      ],
      // RỄ = THÀNH TỰU ĐÃ ĐẠT ĐƯỢC (càng nhiều càng đẩy nhanh tốc độ lên tầng)
      roots: [
        { id: 'r1', text: 'Hoàn thành nền tảng kiến trúc Web 3D', date: today },
        { id: 'r2', text: 'Xây dựng kỷ luật tự học mỗi tối', date: today },
        { id: 'r3', text: 'Triển khai thành công bản chạy đầu tiên', date: today }
      ],
      // CÀNH LỚN (Con đường) -> NHÁNH (Giai đoạn) -> NHÁNH NHỎ (Thói quen & Tần suất)
      paths: [
        {
          id: 'p1',
          name: 'Con đường Kỹ thuật & Sản phẩm',
          tierIndex: 0,
          stages: [
            {
              id: 's1',
              name: 'Giai đoạn 1: Dựng lõi hệ thống',
              done: true,
              habits: [
                { id: 'h1', name: 'Code & tối ưu module mỗi ngày', freqCount: 6, targetFreq: 7, lastDoneDate: today },
                { id: 'h2', name: 'Ghi chép & kiểm thử logic', freqCount: 4, targetFreq: 5, lastDoneDate: today }
              ]
            },
            {
              id: 's2',
              name: 'Giai đoạn 2: Mở rộng quy mô 500 người',
              done: false,
              habits: [
                { id: 'h3', name: 'Tinh chỉnh chi tiết không gian 3D', freqCount: 2, targetFreq: 7, lastDoneDate: today }
              ]
            }
          ]
        },
        {
          id: 'p2',
          name: 'Con đường Nội lực & Tư duy',
          tierIndex: 1,
          stages: [
            {
              id: 's3',
              name: 'Giai đoạn 1: Rèn sự tập trung sâu',
              done: false,
              habits: [
                { id: 'h4', name: 'Đọc sách chuyên môn 30 phút', freqCount: 3, targetFreq: 7, lastDoneDate: today }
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
  const t = appState.trees.find(item => item.id === appState.activeTreeId) || appState.trees[0];
  normalizeTreeData(t);
  return t;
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
    endDate: endDate || addDaysStr(getTodayStr(), 60),
    tiers: [
      { id: 't1', name: 'Tầng 1: Khởi nguyên & Nền móng', threshold: 25 },
      { id: 't2', name: 'Tầng 2: Vươn mình & Tích lũy', threshold: 55 },
      { id: 't3', name: 'Tầng 3: Bứt phá & Làm chủ', threshold: 85 },
      { id: 't4', name: 'Đỉnh Ngọn: Viên mãn & Ngừng cao', threshold: 100 }
    ],
    roots: [],
    paths: [
      { id: 'p_' + Date.now(), name: 'Con đường Chính', tierIndex: 0, stages: [] }
    ]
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

// --- 1. RỄ = THÀNH TỰU ĐẠT ĐƯỢC ---
export function addAchievementRoot(text) {
  if (!text || !text.trim()) return null;
  const tree = getActiveTree();
  const item = { id: 'r_' + Date.now(), text: text.trim(), date: getTodayStr() };
  tree.roots.unshift(item);
  recordActivity();
  notifyChange();
  return item;
}

export function removeAchievementRoot(id) {
  const tree = getActiveTree();
  tree.roots = tree.roots.filter(r => r.id !== id);
  notifyChange();
}

// --- 2. CÀNH LỚN = CON ĐƯỜNG CÔNG VIỆC ---
export function addWorkPath(name, tierIndex = 0) {
  if (!name || !name.trim()) return null;
  const tree = getActiveTree();
  const safeTier = Math.max(0, Math.min(tree.tiers.length - 1, tierIndex));
  const path = { id: 'p_' + Date.now(), name: name.trim(), tierIndex: safeTier, stages: [] };
  tree.paths.push(path);
  notifyChange();
  return path;
}

export function removeWorkPath(pathId) {
  const tree = getActiveTree();
  if (tree.paths.length <= 1) return false;
  tree.paths = tree.paths.filter(p => p.id !== pathId);
  notifyChange();
  return true;
}

// --- 3. NHÁNH VỪA = GIAI ĐOẠN CÔNG VIỆC ---
export function addWorkStage(pathId, stageName) {
  if (!stageName || !stageName.trim()) return null;
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId) || tree.paths[0];
  if (!path) return null;
  const stage = { id: 's_' + Date.now(), name: stageName.trim(), done: false, habits: [] };
  path.stages.push(stage);
  notifyChange();
  return { path, stage };
}

export function toggleWorkStage(pathId, stageId) {
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId);
  const stage = path?.stages.find(s => s.id === stageId);
  if (stage) {
    stage.done = !stage.done;
    if (stage.done) recordActivity();
    notifyChange();
    return stage;
  }
  return null;
}

export function removeWorkStage(pathId, stageId) {
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId);
  if (!path) return;
  path.stages = path.stages.filter(s => s.id !== stageId);
  notifyChange();
}

// --- 4. NHÁNH NHỎ = THÓI QUEN & TẦN SUẤT THUỘC GIAI ĐOẠN ĐÓ ---
export function addStageHabit(pathId, stageId, habitName, targetFreq = 7) {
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
    lastDoneDate: getTodayStr()
  };
  stage.habits.push(habit);
  recordActivity();
  notifyChange();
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
    notifyChange();
    return habit;
  }
  return null;
}

export function removeStageHabit(pathId, stageId, habitId) {
  const tree = getActiveTree();
  const path = tree.paths.find(p => p.id === pathId);
  const stage = path?.stages.find(s => s.id === stageId);
  if (!stage) return;
  stage.habits = stage.habits.filter(h => h.id !== habitId);
  notifyChange();
}
