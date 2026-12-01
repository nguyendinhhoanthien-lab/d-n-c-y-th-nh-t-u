// --- FILE HỆ THỐNG RIÊNG: LUẬT LIÊN KẾT NHÁNH -> RỄ -> TẦNG THÂN ---

import { getSimProgressOverride } from './admin-mode.js';

export const DEFAULT_TIERS = [
  { id: 't1', name: 'Tầng 1: Khởi nguyên & Nền móng', threshold: 25, requiredRoots: 1 },
  { id: 't2', name: 'Tầng 2: Vươn mình & Tích lũy', threshold: 55, requiredRoots: 3 },
  { id: 't3', name: 'Tầng 3: Bứt phá & Làm chủ', threshold: 85, requiredRoots: 5 },
  { id: 't4', name: 'Đỉnh Ngọn: Viên mãn & Ngừng cao', threshold: 100, requiredRoots: 7 }
];

export function evaluateRootChain(tree) {
  if (!tree || !Array.isArray(tree.roots)) return;

  tree.roots.forEach(root => {
    let linkedCount = 0;
    let totalScore = 0;

    (tree.paths || []).forEach(path => {
      (path.stages || []).forEach(stage => {
        if (stage.targetRootId === root.id) {
          linkedCount += 1;
          totalScore += stage.done ? 1 : 0.25;
        }
        (stage.habits || []).forEach(habit => {
          if (habit.targetRootId === root.id) {
            linkedCount += 1;
            totalScore += Math.min(1, habit.freqCount / Math.max(1, habit.targetFreq));
          }
        });
      });
    });

    root.linkedCount = linkedCount;
    if (linkedCount > 0) {
      root.progress = Math.min(100, Math.round((totalScore / linkedCount) * 100));
      if (root.progress >= 100) root.unlocked = true;
    } else {
      root.progress = root.unlocked ? 100 : 0;
    }
  });
}

export function calculateSystemMetrics(tree, todayStr, addDaysFn) {
  if (!tree) {
    return {
      totalProgress: 0,
      currentTierIndex: 0,
      currentTierName: 'Tầng 1',
      isCrownReached: false,
      velocityScore: 1,
      velocityLabel: 'Khởi động',
      estimatedDaysToCrown: 30,
      estimatedCrownDate: todayStr,
      rootPower: 0,
      unlockedRootsCount: 0,
      habitMomentum: 0,
      stageCompletion: 0,
      totalHabitTicks: 0,
      totalStages: 0,
      doneStages: 0
    };
  }

  evaluateRootChain(tree);

  const unlockedRoots = (tree.roots || []).filter(r => r.unlocked);
  const unlockedRootsCount = unlockedRoots.length;
  const rootPower = Math.min(100, unlockedRootsCount * 14);

  let totalStages = 0;
  let doneStages = 0;
  let totalHabitTicks = 0;
  let totalHabitTarget = 0;

  (tree.paths || []).forEach(p => {
    (p.stages || []).forEach(s => {
      totalStages += 1;
      if (s.done) doneStages += 1;
      (s.habits || []).forEach(h => {
        totalHabitTicks += h.freqCount;
        totalHabitTarget += h.targetFreq;
      });
    });
  });

  const stageCompletion = totalStages > 0 ? (doneStages / totalStages) * 100 : 0;
  const habitMomentum = totalHabitTarget > 0
    ? Math.min(100, (totalHabitTicks / totalHabitTarget) * 100)
    : Math.min(100, totalHabitTicks * 15);

  const rawProgress = rootPower * 0.40 + stageCompletion * 0.35 + habitMomentum * 0.25;
  const simOverride = getSimProgressOverride();
  const totalProgress = simOverride !== null
    ? Math.max(0, Math.min(100, simOverride))
    : Math.min(100, Math.round(rawProgress));

  const isCrownReached = totalProgress >= 100;
  const tiers = tree.tiers || DEFAULT_TIERS;

  let currentTierIndex = 0;
  for (let i = 0; i < tiers.length; i++) {
    const reqRoots = i === 0 ? 0 : (tiers[i - 1].requiredRoots || i);
    const reqPct = i === 0 ? 0 : tiers[i - 1].threshold;
    if (totalProgress >= reqPct || unlockedRootsCount >= reqRoots) {
      currentTierIndex = i;
    }
  }
  if (isCrownReached) currentTierIndex = tiers.length - 1;

  const velocityScore = Number((0.6 + (unlockedRootsCount * 0.16) + (totalHabitTicks * 0.04)).toFixed(2));
  let velocityLabel = `Ổn định (${velocityScore}x)`;
  if (velocityScore >= 2.2) velocityLabel = `Thần tốc (${velocityScore}x)`;
  else if (velocityScore >= 1.4) velocityLabel = `Tăng tốc (${velocityScore}x)`;
  else if (velocityScore < 0.9) velocityLabel = `Khởi động (${velocityScore}x)`;

  const baseRemainingDays = Math.max(
    1,
    Math.ceil((new Date(tree.endDate) - new Date(todayStr)) / (1000 * 60 * 60 * 24))
  );
  const remainingPercent = Math.max(0, 100 - totalProgress);
  const estimatedDaysToCrown = isCrownReached
    ? 0
    : Math.max(1, Math.round((remainingPercent / 100) * (baseRemainingDays / Math.max(0.5, velocityScore))));

  return {
    totalProgress,
    currentTierIndex,
    currentTierName: tiers[currentTierIndex]?.name || 'Tầng 1',
    isCrownReached,
    velocityScore,
    velocityLabel,
    estimatedDaysToCrown,
    estimatedCrownDate: addDaysFn(todayStr, estimatedDaysToCrown),
    rootPower: Math.round(rootPower),
    unlockedRootsCount,
    habitMomentum: Math.round(habitMomentum),
    stageCompletion: Math.round(stageCompletion),
    totalHabitTicks,
    totalStages,
    doneStages
  };
}
