// --- ĐIỂM KHỞI CHẠY CHÍNH: ĐỒNG BỘ BẢN ĐỒ CÂY 2D ĐỘNG & KHÔNG GIAN 3D ---

import {
  loadState,
  subscribe,
  getActiveTree,
  consumeLastMutation,
  toggleRootUnlocked,
  tickHabitFrequency
} from './core/state.js';
import {
  init3DScene,
  update3DTree,
  toggleDayNightPreview,
  focusCameraView
} from './graphics/scene-manager.js';
import { initDomEvents, renderDashboard } from './ui/dom-controller.js';
import { renderGrowthMap2D, resetGrowthMapCamera } from './ui/growth-map-2d.js';
import { initAdminHUD } from './core/admin-mode.js';

let currentViewMode = '2d'; // '2d' | '3d'

function syncAllViews() {
  const currentTree = getActiveTree();
  const mutation = consumeLastMutation();

  renderDashboard(syncAllViews);

  if (currentTree) {
    renderGrowthMap2D(currentTree, mutation, {
      onToggleRoot: (rootId) => toggleRootUnlocked(rootId),
      onTickHabit: (pId, sId, hId) => tickHabitFrequency(pId, sId, hId)
    });

    if (currentViewMode === '3d') {
      update3DTree(currentTree);
    }
  }
}

function setViewMode(mode) {
  currentViewMode = mode;
  const mapWrapper = document.getElementById('growthMap2DWrapper');
  const tree3dEl = document.getElementById('tree3dContainer');
  const camControls = document.getElementById('camViewControls');
  const btn2D = document.getElementById('modeMap2DBtn');
  const btn3D = document.getElementById('modeScene3DBtn');

  if (mode === '2d') {
    mapWrapper?.classList.add('active');
    if (tree3dEl) tree3dEl.style.display = 'none';
    if (camControls) camControls.style.display = 'none';
    btn2D?.classList.add('active');
    btn3D?.classList.remove('active');
  } else {
    mapWrapper?.classList.remove('active');
    if (tree3dEl) tree3dEl.style.display = 'block';
    if (camControls) camControls.style.display = 'flex';
    btn2D?.classList.remove('active');
    btn3D?.classList.add('active');

    init3DScene();
    const currentTree = getActiveTree();
    if (currentTree) update3DTree(currentTree);
    setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initDomEvents(syncAllViews);
  initAdminHUD(syncAllViews);

  document.getElementById('modeMap2DBtn')?.addEventListener('click', () => setViewMode('2d'));
  document.getElementById('modeScene3DBtn')?.addEventListener('click', () => setViewMode('3d'));
  document.getElementById('resetMapZoomBtn')?.addEventListener('click', resetGrowthMapCamera);

  document.querySelector('.btn-cycle-toggle')?.addEventListener('click', toggleDayNightPreview);

  document.querySelectorAll('[data-cam-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const viewName = btn.getAttribute('data-cam-view');
      focusCameraView(viewName);
    });
  });

  subscribe(() => {
    syncAllViews();
  });

  window.addEventListener('wisteria:tree-updated', () => syncAllViews());

  loadState();
});
