// --- NHÁNH LÕI 2: PHÂN TÍCH & THỰC THI CÂU LỆNH ---

import {
  getTodayStr,
  addDaysStr,
  getActiveTree,
  createTree,
  addRoot,
  addBranch,
  toggleBranch,
  addMilestone
} from './state.js';

export function executeCommand(rawInput) {
  const raw = rawInput.trim();
  if (!raw) return '';

  const parts = raw.split(' ');
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').trim();

  if (cmd === '/help') {
    return 'Lệnh: /cay Tên | Ngày  •  /re Quá trình  •  /nhanh Mục tiêu  •  /moc Số_cành | Mốc nhỏ  •  /xong Số_cành';
  }

  if (cmd === '/cay') {
    if (!arg) return '⚠️ Cú pháp: /cay Tên mục tiêu | Số ngày (VD: /cay Học tiếng Anh | 90)';
    const [name, daysStr] = arg.split('|');
    const days = parseInt(daysStr) || 30;
    const today = getTodayStr();
    const tree = createTree(name, today, addDaysStr(today, days));
    return `🪻 Đã gieo hạt Tử Đằng mới: "${tree.name}"`;
  }

  if (cmd === '/re') {
    if (!arg) return '⚠️ Cú pháp: /re Nội dung quá trình hôm nay';
    const root = addRoot(arg);
    return `🪱 Rễ Tử Đằng đâm sâu thêm! Đã ghi nhận: "${root.text}" (+1 Chuỗi 🔥)`;
  }

  if (cmd === '/nhanh') {
    if (!arg) return '⚠️ Cú pháp: /nhanh Tên mục tiêu lớn (cành chính)';
    const branch = addBranch(arg);
    return `🌳 Đã vươn thêm cành mục tiêu lớn: "${branch.text}"`;
  }

  if (cmd === '/moc') {
    if (!arg || !arg.includes('|')) {
      return '⚠️ Cú pháp: /moc Số_thứ_tự_cành | Tên mốc thành tựu (VD: /moc 1 | Hoàn thành chương 1)';
    }
    const [branchRef, ...rest] = arg.split('|');
    const milestoneText = rest.join('|').trim();
    const tree = getActiveTree();
    const idx = parseInt(branchRef.trim()) - 1;
    let targetBranch = null;

    if (!isNaN(idx) && tree.branches[idx]) {
      targetBranch = tree.branches[idx];
    } else {
      targetBranch = tree.branches.find(b => b.text.toLowerCase().includes(branchRef.trim().toLowerCase()));
    }

    if (!targetBranch) return `❌ Không tìm thấy cành mục tiêu "${branchRef.trim()}"`;
    const res = addMilestone(targetBranch.id, milestoneText);
    if (!res) return '⚠️ Vui lòng nhập nội dung mốc thành tựu!';
    return `🌱 Đã đâm chồi nhánh con "${res.milestone.text}" trên cành "${targetBranch.text}"!`;
  }

  if (cmd === '/xong') {
    if (!arg) return '⚠️ Cú pháp: /xong Tên nhánh hoặc số thứ tự nhánh (VD: /xong 1)';
    const tree = getActiveTree();
    const idx = parseInt(arg) - 1;
    let target = null;

    if (!isNaN(idx) && tree.branches[idx]) {
      target = tree.branches[idx];
    } else {
      target = tree.branches.find(b => b.text.toLowerCase().includes(arg.toLowerCase()));
    }

    if (!target) return `❌ Không tìm thấy nhánh nào khớp với "${arg}"`;
    if (target.done) return `ℹ️ Nhánh "${target.text}" đã nở hoa hoàn thành trước đó rồi.`;

    toggleBranch(target.id);
    return `🪻 Tuyệt vời! Cành "${target.text}" đã nở rộ chùm hoa Tử Đằng!`;
  }

  if (!raw.startsWith('/')) {
    const root = addRoot(raw);
    return `🪱 Đã ghi nhận quá trình: "${root.text}" (+1 Chuỗi 🔥)`;
  }

  return `❓ Lệnh "${cmd}" không hợp lệ. Gõ /help để xem hướng dẫn.`;
}
