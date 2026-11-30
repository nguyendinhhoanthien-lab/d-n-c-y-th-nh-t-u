// --- TỆP KHỞI ĐỘNG CHÍNH (ENTRY POINT) ---

import { loadState, subscribe, getActiveTree } from './core/state.js';
import { bindUIEvents, renderUI, logCommandMessage } from './ui/dom-controller.js';
import { init3DScene, update3DTree, toggleDayNightPreview, focusCameraView } from './graphics/scene-manager.js';
import { getLifeGoalText, setLifeGoalText } from './graphics/tree-builder.js';
import { toggleAmbientSound, playChimeBell } from './audio/sound-engine.js';
import { initAdminHUD } from './core/admin-mode.js';

let latestState = { trees: [] };

function render(state, activeTree) {
  if (state) latestState = state;
  const currentTree = activeTree !== undefined ? activeTree : getActiveTree();
  renderUI(latestState, currentTree);
  update3DTree(currentTree);
}

function initApp() {
  init3DScene();
  bindUIEvents(() => {
    toggleDayNightPreview();
  });

  // Khởi tạo bảng Admin nếu đã mở khóa bằng /admin tudang2026
  initAdminHUD(() => render());

  document.querySelectorAll('[data-cam-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.getAttribute('data-cam-view');
      focusCameraView(view);
    });
  });

  const soundBtn = document.getElementById('toggleSoundBtn');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      const enabled = toggleAmbientSound();
      soundBtn.textContent = enabled ? '🔊 Âm thanh' : '🔇 Âm thanh';
      if (enabled) playChimeBell();
    });
  }

  const lifeGoalBtn = document.getElementById('editLifeGoalBtn');
  if (lifeGoalBtn) {
    lifeGoalBtn.addEventListener('click', () => {
      const current = getLifeGoalText();
      const updated = prompt('Nhập Mục tiêu lớn nhất / quan trọng nhất cả cuộc đời của bạn:', current);
      if (updated !== null && updated.trim() !== '') {
        const saved = setLifeGoalText(updated);
        playChimeBell();
        logCommandMessage(`💎 Đã khắc Mục tiêu cả đời lên Rễ Cọc: "${saved}"`);
        render();
      }
    });
  }

  subscribe((state, activeTree) => render(state, activeTree));
  loadState();
}

initApp();
