// --- TỆP KHỞI ĐỘNG CHÍNH (ENTRY POINT) ---

import { loadState, subscribe, getActiveTree } from './core/state.js';
import { initDOMEvents, renderUI } from './ui/dom-controller.js';
import { init3DScene, update3DTree, toggleDayNightPreview } from './graphics/scene-manager.js';
import { initSoundEngine, playClickSound } from './audio/sound-engine.js';
import { getLifeGoalText, setLifeGoalText } from './graphics/tree-builder.js?v=7';

function render(state, activeTree) {
  const currentTree = activeTree !== undefined ? activeTree : getActiveTree();
  renderUI(currentTree);
  update3DTree(currentTree);
}

function initApp() {
  init3DScene();
  initDOMEvents();

  const cycleBtn = document.getElementById('toggleCycleBtn');
  if (cycleBtn) {
    cycleBtn.addEventListener('click', () => {
      playClickSound();
      toggleDayNightPreview();
    });
  }

  // Nút chỉnh tên Mục tiêu lớn nhất cả cuộc đời (khắc trên Rễ Cọc dưới hồ)
  const lifeGoalBtn = document.getElementById('editLifeGoalBtn');
  if (lifeGoalBtn) {
    lifeGoalBtn.addEventListener('click', () => {
      playClickSound();
      const current = getLifeGoalText();
      const updated = prompt('Nhập Mục tiêu lớn nhất / quan trọng nhất cả cuộc đời của bạn:', current);
      if (updated !== null && updated.trim() !== '') {
        setLifeGoalText(updated);
        render();
      }
    });
  }

  document.addEventListener('pointerdown', () => initSoundEngine(), { once: true });

  subscribe((state, activeTree) => render(state, activeTree));
  loadState();
}

initApp();
