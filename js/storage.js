// LocalStorage Persistence, Backwards-Compatible Normalizer & JSON Backup I/O
import {
  BEAUTY_CATEGORIES,
  BEAUTY_LEVELS,
  BEAUTY_STATUSES,
  PERIOD_SPECS,
  PERIOD_UNITS
} from './constants.js';

export const STORAGE_KEY = 'vanity_box_data_v1';
export const APP_ID = 'vanity-box';

const VALID_BEAUTY_CATS = new Set(BEAUTY_CATEGORIES.map((c) => c.id));
const VALID_BEAUTY_STATUS = new Set(BEAUTY_STATUSES.map((s) => s.id));
const VALID_BEAUTY_LEVEL = new Set(BEAUTY_LEVELS.map((l) => l.id));
const VALID_PERIOD_SPECS = new Set(PERIOD_SPECS.map((p) => p.id));
const VALID_PERIOD_UNITS = new Set(PERIOD_UNITS);

export function createEmptyState() {
  return {
    _app: APP_ID,
    version: 1,
    beautyItems: [],
    periodItems: [],
    lastBackupAt: null,
    updatedAt: null
  };
}

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function cleanDate(val) {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : '';
}

function cleanMonth(val) {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed.slice(0, 7);
  return '';
}

export function normalizeBeautyItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return null;

  const category = VALID_BEAUTY_CATS.has(raw.category) ? raw.category : 'other';
  const status = VALID_BEAUTY_STATUS.has(raw.status) ? raw.status : 'active';
  const level = VALID_BEAUTY_LEVEL.has(raw.level) ? raw.level : 'plenty';

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : makeId('bty'),
    name,
    category,
    status,
    level,
    openedDate: cleanDate(raw.openedDate),
    expiryMonth: cleanMonth(raw.expiryMonth),
    note: typeof raw.note === 'string' ? raw.note.trim() : '',
    finishedAt: typeof raw.finishedAt === 'string' ? raw.finishedAt : null,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
  };
}

export function normalizePeriodItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return null;

  const spec = VALID_PERIOD_SPECS.has(raw.spec) ? raw.spec : 'other';
  const unit = VALID_PERIOD_UNITS.has(raw.unit) ? raw.unit : '包';
  const qtyNum = Number(raw.quantity);
  const safetyNum = Number(raw.safetyStock);

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : makeId('prd'),
    name,
    spec,
    quantity: Number.isFinite(qtyNum) && qtyNum >= 0 ? Math.floor(qtyNum) : 0,
    unit,
    safetyStock: Number.isFinite(safetyNum) && safetyNum >= 0 ? Math.floor(safetyNum) : 1,
    note: typeof raw.note === 'string' ? raw.note.trim() : '',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
  };
}

export function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyState();
  const beautyList = Array.isArray(raw.beautyItems)
    ? raw.beautyItems.map(normalizeBeautyItem).filter(Boolean)
    : [];
  const periodList = Array.isArray(raw.periodItems)
    ? raw.periodItems.map(normalizePeriodItem).filter(Boolean)
    : [];

  return {
    _app: APP_ID,
    version: 1,
    beautyItems: beautyList,
    periodItems: periodList,
    lastBackupAt: typeof raw.lastBackupAt === 'string' ? raw.lastBackupAt : null,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null
  };
}

export function loadFromStorage() {
  try {
    const rawText = localStorage.getItem(STORAGE_KEY);
    if (!rawText) return createEmptyState();
    const parsed = JSON.parse(rawText);
    return normalizeState(parsed);
  } catch {
    return createEmptyState();
  }
}

export function saveToStorage(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota / private browsing errors
  }
}

function getTodayDateString() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function exportBackupJSON(state) {
  const dateStr = getTodayDateString();
  const filename = `vanity-box-backup-${dateStr}.json`;
  const payload = {
    _app: APP_ID,
    version: 1,
    exportedAt: new Date().toISOString(),
    lastBackupAt: state.lastBackupAt,
    updatedAt: state.updatedAt,
    beautyItems: state.beautyItems,
    periodItems: state.periodItems
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

function detectWrongApp(parsed) {
  if (parsed._app && parsed._app !== APP_ID) {
    const appNames = {
      'ink-ledger': '墨跡帳',
      'paper-bujo': '紙上收件匣',
      'reading-bookmark': '斷點書籤'
    };
    return appNames[parsed._app] || parsed._app;
  }
  if (Array.isArray(parsed.inks) || Array.isArray(parsed.pens) || Array.isArray(parsed.papers)) {
    return '墨跡帳';
  }
  if (Array.isArray(parsed.futureLog) || Array.isArray(parsed.weeklyPool) || Array.isArray(parsed.habits)) {
    return '紙上收件匣';
  }
  if (Array.isArray(parsed.bookmarks) || Array.isArray(parsed.copyQueue)) {
    return '斷點書籤';
  }
  return null;
}

export function parseBackupText(text) {
  if (!text || !text.trim()) {
    return { ok: false, error: '檔案內容為空。' };
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSON 格式不正確，請確認是否為本工具匯出的備份檔。' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '備份檔結構無效。' };
  }

  const wrongApp = detectWrongApp(parsed);
  if (wrongApp) {
    return { ok: false, error: `這份備份檔屬於「${wrongApp}」，請改至對應工具匯入。` };
  }

  const hasValidKey = Array.isArray(parsed.beautyItems) || Array.isArray(parsed.periodItems);
  if (!hasValidKey) {
    return { ok: false, error: '找不到有效的彩妝保養或生理期庫存資料。' };
  }

  const state = normalizeState(parsed);
  return {
    ok: true,
    state,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null
  };
}
