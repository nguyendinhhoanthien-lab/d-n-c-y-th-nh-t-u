// --- TỆP KHỞI ĐỘNG CHÍNH (ENTRY POINT) ---

import { appState, loadState, subscribeState } from './core/state.js';
import { initDOMEvents, renderUI } from './ui/dom-controller.js';
import { init3DScene, update3DTree, toggleDayNightPreview } from './graphics/scene-manager.js';
import { initSoundEngine, playClickSound } from './audio/sound-engine.js';
import { getLifeGoalText, setLifeGoalText } from './graphics/tree-builder.js?v=7';

function render() {
  const activeTree = appState.trees.find(t => t.id === appState.activeTreeId) || null;
  renderUI(activeTree);
  update3DTree(activeTree);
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

  subscribeState(() => render());
  loadState();
}

initApp();
