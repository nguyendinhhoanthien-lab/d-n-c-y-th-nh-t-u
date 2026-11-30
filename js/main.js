// --- NHÁNH TỔNG: ĐIỀU PHỐI & KẾT NỐI TOÀN BỘ MODULE ---

import { loadState, subscribe } from './core/state.js';
import { bindUIEvents, renderUI } from './ui/dom-controller.js';
import { init3DScene, update3DTree, toggleDayNightPreview } from './graphics/scene-manager.js';
import { toggleAmbientSound, playChimeBell } from './audio/sound-engine.js';

init3DScene();

let previousDoneCount = null;

subscribe((appState, activeTree) => {
  renderUI(appState, activeTree);
  update3DTree(activeTree);

  // Phát tiếng chuông thiền khi có thêm nhánh hoa hoàn thành
  if (activeTree) {
    const currentDone = activeTree.branches.filter(b => b.done).length;
    if (previousDoneCount !== null && currentDone > previousDoneCount) {
      playChimeBell();
    }
    previousDoneCount = currentDone;
  }
});

bindUIEvents(() => {
  toggleDayNightPreview();
});

// Nút bật/tắt âm thanh thiên nhiên trên thanh đồng hồ
const soundBtn = document.getElementById('btnSoundToggle');
soundBtn?.addEventListener('click', () => {
  const isOn = toggleAmbientSound();
  soundBtn.textContent = isOn ? '🔊' : '🔇';
});

loadState();
