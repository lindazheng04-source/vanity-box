// Backup & Settings View: Export, Import (Backwards-Compatible), Tag Managers, Sample Data & Clear
import { ICONS } from '../constants.js';
import { exportBackupJSON, parseBackupText } from '../storage.js';
import {
  clearAllData,
  getBackupReminderStatus,
  getState,
  importBackupState,
  loadSampleData,
  recordBackupExported
} from '../store.js';
import { openConfirmModal, openTagManagerModal } from './modal.js';
import { showToast } from './toast.js';

let pendingImport = null;

function formatLocalTime(iso) {
  if (!iso) return '尚無紀錄';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function renderBackupView(container) {
  const state = getState();
  const reminder = getBackupReminderStatus();
  container.innerHTML = '';

  const finishedCount = state.beautyItems.filter((i) => i.status === 'finished').length;

  // 1. Summary Strip
  const summary = document.createElement('div');
  summary.className = 'summary-strip';
  const cells = [
    { label: '彩妝保養', value: state.beautyItems.length, unit: '件' },
    { label: '生理期用品', value: state.periodItems.length, unit: '種' },
    { label: '空瓶留存', value: finishedCount, unit: '件' }
  ];
  cells.forEach((c) => {
    const div = document.createElement('div');
    div.className = 'summary-cell';
    const lbl = document.createElement('span');
    lbl.className = 'summary-label';
    lbl.textContent = c.label;
    const val = document.createElement('span');
    val.className = 'summary-value';
    val.innerHTML = `${c.value}<small>${c.unit}</small>`;
    div.append(lbl, val);
    summary.appendChild(div);
  });
  container.appendChild(summary);

  // 2. Custom Categories & Specs Quick Access
  const tagCard = document.createElement('div');
  tagCard.className = 'panel-card';

  const tagTitle = document.createElement('h2');
  tagTitle.className = 'panel-title';
  tagTitle.innerHTML = `${ICONS.sliders}<span>自訂分類與規格標籤</span>`;

  const tagDesc = document.createElement('p');
  tagDesc.className = 'panel-desc';
  tagDesc.textContent = '可自由新增、重新命名或刪除分類與規格標籤；刪除底下仍有品項的標籤時，既有品項會自動歸入「其他」，不遺失資料。';

  const tagActions = document.createElement('div');
  tagActions.className = 'panel-actions';

  const beautyCatBtn = document.createElement('button');
  beautyCatBtn.type = 'button';
  beautyCatBtn.className = 'btn btn-secondary btn-sm';
  beautyCatBtn.textContent = `管理彩妝分類（${state.beautyCategories.length}）`;
  beautyCatBtn.addEventListener('click', () => openTagManagerModal('beauty'));

  const periodSpecBtn = document.createElement('button');
  periodSpecBtn.type = 'button';
  periodSpecBtn.className = 'btn btn-secondary btn-sm';
  periodSpecBtn.textContent = `管理生理期規格（${state.periodSpecs.length}）`;
  periodSpecBtn.addEventListener('click', () => openTagManagerModal('period'));

  tagActions.append(beautyCatBtn, periodSpecBtn);
  tagCard.append(tagTitle, tagDesc, tagActions);
  container.appendChild(tagCard);

  // 3. Export Card
  const exportCard = document.createElement('div');
  exportCard.className = 'panel-card';

  const expTitle = document.createElement('h2');
  expTitle.className = 'panel-title';
  expTitle.innerHTML = `${ICONS.download}<span>一鍵匯出 JSON 備份</span>`;

  const expDesc = document.createElement('p');
  expDesc.className = 'panel-desc';
  expDesc.textContent = '所有資料（含自訂分類、規格標籤、品項與空瓶留存）完全儲存在本機 localStorage，零聯網、不上傳雲端。檔名固定為 vanity-box-backup-YYYY-MM-DD.json。';

  const remLine = document.createElement('p');
  remLine.className = 'backup-reminder-inline';
  const lastText = reminder.daysSince === null
    ? '上次備份：尚未備份'
    : `上次備份：${reminder.daysSince} 天前`;
  remLine.textContent = lastText;
  if (reminder.needsReminder) {
    const warn = document.createElement('span');
    warn.className = 'backup-reminder-warn';
    warn.textContent = ' · 建議匯出 JSON 備份';
    remLine.appendChild(warn);
  }

  const updatedLine = document.createElement('p');
  updatedLine.className = 'backup-reminder-inline';
  updatedLine.textContent = `最後更新時間：${formatLocalTime(state.updatedAt)}`;

  const expActions = document.createElement('div');
  expActions.className = 'panel-actions';
  const expBtn = document.createElement('button');
  expBtn.type = 'button';
  expBtn.className = 'btn btn-primary btn-sm';
  expBtn.innerHTML = `${ICONS.download}<span>下載 JSON 備份檔</span>`;
  expBtn.addEventListener('click', () => {
    recordBackupExported();
    const filename = exportBackupJSON(getState());
    showToast(`已匯出 ${filename}`);
  });
  expActions.appendChild(expBtn);

  exportCard.append(expTitle, expDesc, remLine, updatedLine, expActions);
  container.appendChild(exportCard);

  // 4. Import Card
  const importCard = document.createElement('div');
  importCard.className = 'panel-card';

  const impTitle = document.createElement('h2');
  impTitle.className = 'panel-title';
  impTitle.innerHTML = `${ICONS.upload}<span>匯入 JSON 備份</span>`;

  const impDesc = document.createElement('p');
  impDesc.className = 'panel-desc';
  impDesc.textContent = '選擇先前匯出的備份檔（完全向下相容未含自訂分類的舊版備份），讀取後可選擇「合併匯入」或「覆蓋目前資料」。';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/json,.json';
  fileInput.hidden = true;
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseBackupText(String(reader.result || ''));
      if (!parsed.ok) {
        pendingImport = null;
        showToast(parsed.error, 3500);
      } else {
        pendingImport = {
          filename: file.name,
          state: parsed.state,
          exportedAt: parsed.exportedAt
        };
      }
      renderBackupView(container);
    };
    reader.onerror = () => {
      showToast('讀取檔案失敗，請再試一次。');
    };
    reader.readAsText(file);
  });

  const impActions = document.createElement('div');
  impActions.className = 'panel-actions';
  const pickBtn = document.createElement('button');
  pickBtn.type = 'button';
  pickBtn.className = 'btn btn-secondary btn-sm';
  pickBtn.innerHTML = `${ICONS.upload}<span>選擇 JSON 檔案</span>`;
  pickBtn.addEventListener('click', () => {
    fileInput.value = '';
    fileInput.click();
  });
  impActions.append(pickBtn, fileInput);

  importCard.append(impTitle, impDesc, impActions);

  if (pendingImport) {
    const preview = document.createElement('div');
    preview.className = 'import-preview';

    const p1 = document.createElement('p');
    p1.textContent = `已讀取備份檔：${pendingImport.filename}`;

    const p2 = document.createElement('p');
    const expStr = pendingImport.exportedAt ? `（匯出於 ${formatLocalTime(pendingImport.exportedAt)}）` : '';
    p2.textContent = `包含 ${pendingImport.state.beautyItems.length} 件彩妝保養、${pendingImport.state.periodItems.length} 種生理期用品、${pendingImport.state.beautyCategories.length} 個分類、${pendingImport.state.periodSpecs.length} 個規格${expStr}`;

    const pActions = document.createElement('div');
    pActions.className = 'panel-actions';

    const mergeBtn = document.createElement('button');
    mergeBtn.type = 'button';
    mergeBtn.className = 'btn btn-soft btn-xs';
    mergeBtn.textContent = '合併匯入（保留現有）';
    mergeBtn.addEventListener('click', () => {
      importBackupState(pendingImport.state, 'merge');
      pendingImport = null;
      showToast('已完成合併匯入');
    });

    const replaceBtn = document.createElement('button');
    replaceBtn.type = 'button';
    replaceBtn.className = 'btn btn-warn btn-xs';
    replaceBtn.textContent = '覆蓋目前資料';
    replaceBtn.addEventListener('click', () => {
      importBackupState(pendingImport.state, 'replace');
      pendingImport = null;
      showToast('已覆蓋目前資料');
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn-ghost btn-xs';
    cancelBtn.textContent = '取消';
    cancelBtn.addEventListener('click', () => {
      pendingImport = null;
      renderBackupView(container);
    });

    pActions.append(mergeBtn, replaceBtn, cancelBtn);
    preview.append(p1, p2, pActions);
    importCard.appendChild(preview);
  }

  container.appendChild(importCard);

  // 5. Other Management Options
  const otherCard = document.createElement('div');
  otherCard.className = 'panel-card';

  const othTitle = document.createElement('h2');
  othTitle.className = 'panel-title';
  othTitle.textContent = '其他管理選項';

  const othDesc = document.createElement('p');
  othDesc.className = 'panel-desc';
  othDesc.textContent = '可載入範例資料快速體驗彩妝效期、生理期庫存與自動補貨功能，或清空全部本機資料重新開始。';

  const othActions = document.createElement('div');
  othActions.className = 'panel-actions';

  const sampleBtn = document.createElement('button');
  sampleBtn.type = 'button';
  sampleBtn.className = 'btn btn-secondary btn-sm';
  sampleBtn.textContent = '載入範例資料';
  sampleBtn.addEventListener('click', () => {
    openConfirmModal({
      title: '載入範例資料',
      message: '載入範例資料會覆蓋目前本機的紀錄，建議先匯出 JSON 備份。確定要繼續嗎？',
      confirmLabel: '載入範例',
      onConfirm: () => {
        loadSampleData();
        showToast('已載入範例資料');
      }
    });
  });

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'btn btn-warn btn-sm';
  clearBtn.textContent = '清空全部本機資料';
  clearBtn.addEventListener('click', () => {
    openConfirmModal({
      title: '清空全部資料',
      message: '確定要刪除本機儲存的所有彩妝保養與生理期資料嗎？此操作無法復原。',
      confirmLabel: '確定清空',
      isWarn: true,
      onConfirm: () => {
        clearAllData();
        showToast('已清空本機全部資料');
      }
    });
  });

  othActions.append(sampleBtn, clearBtn);
  otherCard.append(othTitle, othDesc, othActions);
  container.appendChild(otherCard);
}
