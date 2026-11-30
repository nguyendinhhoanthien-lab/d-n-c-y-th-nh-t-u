// --- NHÁNH LÕI 2: PHÂN TÍCH CÂU LỆNH PHÂN TẦNG SINH TRƯỞNG ---

import {
  getTodayStr,
  addDaysStr,
  getActiveTree,
  createTree,
  addAchievementRoot,
  addWorkPath,
  addWorkStage,
  toggleWorkStage,
  addStageHabit,
  tickHabitFrequency
} from './state.js';

export function executeCommand(rawInput) {
  const raw = rawInput.trim();
  if (!raw) return '';

  const parts = raw.split(' ');
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').trim();
  const tree = getActiveTree();

  if (cmd === '/help') {
    return 'Lệnh: /re Thành tựu  •  /duong Con đường  •  /giaidoan Giai đoạn  •  /thoiquen Thói quen  •  /tick Tên thói quen';
  }

  if (cmd === '/cay') {
    if (!arg) return '⚠️ Cú pháp: /cay Tên mục tiêu | Số ngày (VD: /cay Chinh phục AI | 90)';
    const [name, daysStr] = arg.split('|');
    const days = parseInt(daysStr) || 60;
    const today = getTodayStr();
    const created = createTree(name, today, addDaysStr(today, days));
    return `🪻 Đã gieo hạt Đại Thụ mới: "${created.name}"`;
  }

  // /re = Ghi nhận THÀNH TỰU mới (bồi đắp bộ rễ để tăng tốc độ vươn tầng)
  if (cmd === '/re' || cmd === '/thanhtuu') {
    if (!arg) return '⚠️ Cú pháp: /re Tên thành tựu đã đạt được';
    const root = addAchievementRoot(arg);
    return `🏆 Thành tựu mới bám rễ sâu: "${root.text}" — Gia tốc vươn tầng tăng lên!`;
  }

  // /duong = Mở CÀNH LỚN mới (Con đường công việc)
  if (cmd === '/duong' || cmd === '/canh') {
    if (!arg) return '⚠️ Cú pháp: /duong Tên con đường công việc (VD: /duong Con đường Tài chính)';
    const path = addWorkPath(arg, Math.min(3, tree.paths.length));
    return `🌳 Đã vươn Cành Lớn mới: "${path.name}"`;
  }

  // /giaidoan = Thêm NHÁNH VỪA (Giai đoạn của công việc)
  if (cmd === '/giaidoan' || cmd === '/nhanh') {
    if (!arg) return '⚠️ Cú pháp: /giaidoan Tên giai đoạn (hoặc: Số_cành | Tên giai đoạn)';
    let path = tree.paths[0];
    let stageName = arg;
    if (arg.includes('|')) {
      const [pRef, sName] = arg.split('|');
      const pIdx = parseInt(pRef.trim()) - 1;
      if (!isNaN(pIdx) && tree.paths[pIdx]) path = tree.paths[pIdx];
      stageName = sName.trim();
    }
    const res = addWorkStage(path.id, stageName);
    return `🌿 Đã tách Nhánh Giai Đoạn "${res.stage.name}" trên "${res.path.name}"`;
  }

  // /thoiquen = Thêm NHÁNH NHỎ (Thói quen & tần suất thuộc giai đoạn)
  if (cmd === '/thoiquen') {
    if (!arg) return '⚠️ Cú pháp: /thoiquen Tên thói quen | Tần suất_tuần (VD: /thoiquen Đọc sách 30p | 7)';
    const [hName, freqStr] = arg.split('|');
    const targetPath = tree.paths[0];
    const targetStage = targetPath?.stages[targetPath.stages.length - 1];
    if (!targetStage) return '⚠️ Hãy tạo ít nhất 1 Giai đoạn (/giaidoan) trước khi gắn thói quen!';
    const res = addStageHabit(targetPath.id, targetStage.id, hName.trim(), parseInt(freqStr) || 7);
    return `🌱 Đã mọc Nhánh Nhỏ thói quen "${res.habit.name}" (Mục tiêu ${res.habit.targetFreq} lần/tuần)`;
  }

  // /tick = Ghi nhận tần suất thực hiện thói quen
  if (cmd === '/tick') {
    if (!arg) return '⚠️ Cú pháp: /tick Tên thói quen vừa làm';
    for (const p of tree.paths) {
      for (const s of p.stages) {
        const h = s.habits.find(item => item.name.toLowerCase().includes(arg.toLowerCase()));
        if (h) {
          tickHabitFrequency(p.id, s.id, h.id);
          return `✨ Đã bồi đắp tần suất "${h.name}" (${h.freqCount}/${h.targetFreq}) — Nhánh nhỏ xanh tốt hơn!`;
        }
      }
    }
    return `❌ Không tìm thấy thói quen nào khớp với "${arg}"`;
  }

  if (cmd === '/xong') {
    if (!arg) return '⚠️ Cú pháp: /xong Tên giai đoạn';
    for (const p of tree.paths) {
      const s = p.stages.find(item => item.name.toLowerCase().includes(arg.toLowerCase()));
      if (s) {
        if (s.done) return `ℹ️ Giai đoạn "${s.name}" đã hoàn thành rồi.`;
        toggleWorkStage(p.id, s.id);
        return `🪻 Giai đoạn "${s.name}" đã hoàn tất & nở hoa rực rỡ!`;
      }
    }
    return `❌ Không tìm thấy giai đoạn "${arg}"`;
  }

  // Gõ tự do không có dấu / -> tự động ghi nhận là Thành Tựu (Rễ)
  if (!raw.startsWith('/')) {
    const root = addAchievementRoot(raw);
    return `🏆 Đã ghi nhận Thành tựu vào bộ rễ: "${root.text}"`;
  }

  return `❓ Lệnh "${cmd}" không hợp lệ. Gõ /help để xem hướng dẫn.`;
}
