// --- MODULE ADMIN KEY: CHẾ ĐỘ KIỂM THỬ TOÀN DIỆN ĐẠI THỤ TỬ ĐẰNG ---

import {
  getActiveTree,
  addAchievementRoot,
  addWorkPath,
  addWorkStage,
  addStageHabit
} from './state.js';

// Cậu có thể đổi mã Admin Key bí mật tại đây:
const ADMIN_SECRET_KEY = 'tudang2026';
const ADMIN_SESSION_KEY = 'wisteria_admin_unlocked_v1';

let isAdminUnlocked = sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
let simProgressOverride = null; // null = chạy theo dữ liệu thật; 0..100 = ép mức tầng để xem trước
let timeScaleMultiplier = 1;

export function isAdminActive() {
  return isAdminUnlocked;
}

export function getSimProgressOverride() {
  return simProgressOverride;
}

export function getTimeScaleMultiplier() {
  return timeScaleMultiplier;
}

export function tryUnlockAdmin(inputKey, onRefresh) {
  const clean = (inputKey || '').trim();
  if (clean === 'off' || clean === 'lock') {
    isAdminUnlocked = false;
    simProgressOverride = null;
    timeScaleMultiplier = 1;
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    renderAdminPanel(onRefresh);
    if (onRefresh) onRefresh();
    return '🔒 Đã tắt chế độ Admin & đưa cây về dữ liệu thực tế.';
  }

  if (clean === ADMIN_SECRET_KEY) {
    isAdminUnlocked = true;
    sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    renderAdminPanel(onRefresh);
    return '👑 Xác thực Admin Key thành công! Bảng điều khiển toàn quyền đã mở trên màn hình 3D.';
  }

  return '❌ Sai Admin Key! (Gợi ý mặc định: /admin tudang2026)';
}

export function initAdminHUD(onRefresh) {
  renderAdminPanel(onRefresh);
}

function renderAdminPanel(onRefresh) {
  let panel = document.getElementById('adminControlPanel');

  if (!isAdminUnlocked) {
    if (panel) panel.remove();
    return;
  }

  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'adminControlPanel';
    panel.style.cssText = `
      position: absolute;
      top: 64px;
      right: 14px;
      z-index: 30;
      background: rgba(15, 23, 42, 0.92);
      border: 1px solid rgba(251, 191, 36, 0.7);
      border-radius: 12px;
      padding: 10px 12px;
      width: 255px;
      color: #fefce8;
      font-size: 0.78rem;
      box-shadow: 0 10px 25px rgba(0,0,0,0.55);
      backdrop-filter: blur(8px);
      display: flex;
      flex-direction: column;
      gap: 8px;
    `;
    document.querySelector('.canvas-container')?.appendChild(panel);
  }

  panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(251,191,36,0.3); padding-bottom:5px;">
      <strong style="color:#fbbf24;">👑 ADMIN GOD MODE</strong>
      <button id="adminCloseBtn" style="padding:2px 6px; font-size:0.7rem; background:#7f1d1d; color:#fecaca;">Khóa</button>
    </div>

    <div>
      <div style="color:#cbd5e1; margin-bottom:4px;">🏛️ Xem trước các Tầng Thân:</div>
      <div style="display:flex; gap:4px; flex-wrap:wrap;">
        <button class="btn-sm" data-sim-pct="real" style="background:${simProgressOverride === null ? '#7e22ce' : '#1e293b'};">Thật</button>
        <button class="btn-sm" data-sim-pct="10" style="background:${simProgressOverride === 10 ? '#7e22ce' : '#1e293b'};">T1</button>
        <button class="btn-sm" data-sim-pct="40" style="background:${simProgressOverride === 40 ? '#7e22ce' : '#1e293b'};">T2</button>
        <button class="btn-sm" data-sim-pct="70" style="background:${simProgressOverride === 70 ? '#7e22ce' : '#1e293b'};">T3</button>
        <button class="btn-sm" data-sim-pct="100" style="background:${simProgressOverride === 100 ? '#ca8a04' : '#1e293b'};">👑 Ngọn</button>
      </div>
    </div>

    <div>
      <div style="color:#cbd5e1; margin-bottom:4px;">⏩ Tua nhanh thời gian 3D:</div>
      <div style="display:flex; gap:4px;">
        <button class="btn-sm" data-speed="1" style="background:${timeScaleMultiplier === 1 ? '#0369a1' : '#1e293b'};">1x</button>
        <button class="btn-sm" data-speed="5" style="background:${timeScaleMultiplier === 5 ? '#0369a1' : '#1e293b'};">5x</button>
        <button class="btn-sm" data-speed="15" style="background:${timeScaleMultiplier === 15 ? '#0369a1' : '#1e293b'};">15x</button>
      </div>
    </div>

    <div style="display:flex; flex-direction:column; gap:4px;">
      <div style="color:#cbd5e1;">⚡ Bơm dữ liệu test nhanh:</div>
      <button id="adminBoostRootsBtn" class="btn-sm" style="background:rgba(217,119,6,0.3); border-color:#f59e0b; color:#fde68a;">+5 Rễ Thành Tựu (Tăng tốc)</button>
      <button id="adminBoostTreeBtn" class="btn-sm" style="background:rgba(16,185,129,0.25); border-color:#10b981; color:#a7f3d0;">+1 Con đường & Nhánh đầy đủ</button>
    </div>
  `;

  panel.querySelector('#adminCloseBtn')?.addEventListener('click', () => {
    tryUnlockAdmin('off', onRefresh);
  });

  panel.querySelectorAll('[data-sim-pct]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-sim-pct');
      simProgressOverride = val === 'real' ? null : Number(val);
      renderAdminPanel(onRefresh);
      if (onRefresh) onRefresh();
    });
  });

  panel.querySelectorAll('[data-speed]').forEach(btn => {
    btn.addEventListener('click', () => {
      timeScaleMultiplier = Number(btn.getAttribute('data-speed')) || 1;
      renderAdminPanel(onRefresh);
    });
  });

  panel.querySelector('#adminBoostRootsBtn')?.addEventListener('click', () => {
    const samples = [
      'Đạt cột mốc 100 người dùng đầu tiên',
      'Hoàn thiện kiến trúc tối ưu RAM 3D',
      'Duy trì kỷ luật 30 ngày không gián đoạn',
      'Xây dựng thành công hệ thống phân tầng',
      'Chinh phục bài kiểm tra năng lực cốt lõi'
    ];
    samples.forEach(txt => addAchievementRoot(txt));
  });

  panel.querySelector('#adminBoostTreeBtn')?.addEventListener('click', () => {
    const tree = getActiveTree();
    const path = addWorkPath(`Con đường Mở rộng #${tree.paths.length + 1}`, Math.min(3, tree.paths.length));
    const st1 = addWorkStage(path.id, 'Giai đoạn Nền tảng');
    addStageHabit(path.id, st1.stage.id, 'Luyện tập chuyên sâu 1h', 7);
    addStageHabit(path.id, st1.stage.id, 'Tổng kết & cải tiến', 5);
    const st2 = addWorkStage(path.id, 'Giai đoạn Bứt tốc');
    addStageHabit(path.id, st2.stage.id, 'Triển khai thực tế', 7);
  });
}
