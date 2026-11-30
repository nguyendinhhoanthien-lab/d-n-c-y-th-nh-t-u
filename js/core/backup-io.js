// --- NHÁNH LÕI: SAO LƯU & KHÔI PHỤC TOÀN BỘ RỪNG TỬ ĐẰNG (.JSON) ---

import { getLifeGoalText, setLifeGoalText } from '../graphics/tree-builder.js';

const STORAGE_KEY = 'achievement_tree_data_v1';

export function exportForestBackup() {
  const rawState = localStorage.getItem(STORAGE_KEY);
  const payload = {
    app: 'VuonTuDang3D',
    version: '2.0',
    exportedAt: new Date().toISOString(),
    lifeGoal: getLifeGoalText(),
    data: rawState ? JSON.parse(rawState) : null
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `vuon-tu-dang-backup-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function triggerImportForestBackup(onSuccess) {
  let fileInput = document.getElementById('forestBackupFileInput');
  if (!fileInput) {
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = 'forestBackupFileInput';
    fileInput.accept = '.json,application/json';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);
  }

  fileInput.value = '';
  fileInput.onchange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        const treeData = parsed.data && Array.isArray(parsed.data.trees)
          ? parsed.data
          : (Array.isArray(parsed.trees) ? parsed : null);

        if (!treeData) {
          alert('File JSON không đúng định dạng sao lưu của Vườn Tử Đằng 3D!');
          return;
        }

        if (parsed.lifeGoal) {
          setLifeGoalText(parsed.lifeGoal);
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(treeData));
        if (typeof onSuccess === 'function') onSuccess();
        window.location.reload();
      } catch (err) {
        alert('Không thể đọc file JSON: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  fileInput.click();
}
