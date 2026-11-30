// --- NHÁNH TỔNG: ĐIỀU PHỐI & KẾT NỐI TOÀN BỘ MODULE ---

import { loadState, subscribe } from './core/state.js';
import { bindUIEvents, renderUI } from './ui/dom-controller.js';
import { init3DScene, update3DTree, toggleDayNightPreview } from './graphics/scene-manager.js';

// 1. Khởi tạo không gian 3D (Hồ nước, Núi Fractal, Mặt Trời/Trăng)
init3DScene();

// 2. Đăng ký phản ứng tự động: Dữ liệu đổi -> Cập nhật cả UI và Cây 3D
subscribe((appState, activeTree) => {
  renderUI(appState, activeTree);
  update3DTree(activeTree);
});

// 3. Gắn sự kiện cho các nút bấm & thanh nhận lệnh
bindUIEvents(() => {
  toggleDayNightPreview();
});

// 4. Nạp dữ liệu đã lưu từ trình duyệt và khởi chạy lần đầu
loadState();
