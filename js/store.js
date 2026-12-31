// Pure Reactive State Store for Vanity Box (with Custom Categories & Specs)
import { BACKUP_REMINDER_DAYS, OTHER_TAG_ID, labelOf } from './constants.js';
import {
  createEmptyState,
  loadFromStorage,
  normalizeBeautyItem,
  normalizePeriodItem,
  saveToStorage
} from './storage.js';

let state = loadFromStorage();
const listeners = new Set();

function emit() {
  state.updatedAt = new Date().toISOString();
  saveToStorage(state);
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getValidBeautyCatIds() {
  return new Set(state.beautyCategories.map((c) => c.id));
}

function getValidPeriodSpecIds() {
  return new Set(state.periodSpecs.map((s) => s.id));
}

function makeTagId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function insertBeforeOther(list, newEntry) {
  const idx = list.findIndex((t) => t.id === OTHER_TAG_ID);
  if (idx === -1) return [...list, newEntry];
  return [...list.slice(0, idx), newEntry, ...list.slice(idx)];
}

function mergeTagLists(existing, incoming) {
  const existingIds = new Set(existing.map((t) => t.id));
  let merged = existing.map((t) => ({ ...t }));
  incoming.forEach((tag) => {
    if (!existingIds.has(tag.id) && tag.id !== OTHER_TAG_ID) {
      merged = insertBeforeOther(merged, { id: tag.id, label: tag.label });
      existingIds.add(tag.id);
    }
  });
  return merged;
}

// --- Custom Beauty Category Management ---
export function addBeautyCategory(rawLabel) {
  const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
  if (!label) return { ok: false, error: '請輸入分類名稱' };
  if (label.length > 20) return { ok: false, error: '分類名稱請控制在 20 字以內' };
  const exists = state.beautyCategories.some(
    (c) => c.label.toLowerCase() === label.toLowerCase()
  );
  if (exists) return { ok: false, error: `分類「${label}」已存在` };

  const category = { id: makeTagId('bcat'), label };
  state.beautyCategories = insertBeforeOther(state.beautyCategories, category);
  emit();
  return { ok: true, category };
}

export function renameBeautyCategory(id, rawLabel) {
  const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
  if (!label) return { ok: false, error: '分類名稱不能為空' };
  if (label.length > 20) return { ok: false, error: '分類名稱請控制在 20 字以內' };
  const target = state.beautyCategories.find((c) => c.id === id);
  if (!target) return { ok: false, error: '找不到此分類' };
  if (target.label === label) return { ok: true, category: target, unchanged: true };

  const dup = state.beautyCategories.some(
    (c) => c.id !== id && c.label.toLowerCase() === label.toLowerCase()
  );
  if (dup) return { ok: false, error: `分類「${label}」已存在` };

  state.beautyCategories = state.beautyCategories.map((c) =>
    c.id === id ? { ...c, label } : c
  );
  emit();
  return { ok: true, category: { id, label } };
}

export function deleteBeautyCategory(id) {
  if (id === OTHER_TAG_ID) {
    return { ok: false, error: '「其他」為預設保底分類，不可刪除' };
  }
  const target = state.beautyCategories.find((c) => c.id === id);
  if (!target) return { ok: false, error: '找不到此分類' };

  let movedCount = 0;
  state.beautyItems = state.beautyItems.map((item) => {
    if (item.category === id) {
      movedCount += 1;
      return { ...item, category: OTHER_TAG_ID };
    }
    return item;
  });
  state.beautyCategories = state.beautyCategories.filter((c) => c.id !== id);
  emit();
  return { ok: true, deletedLabel: target.label, movedCount };
}

// --- Custom Period Spec Management ---
export function addPeriodSpec(rawLabel) {
  const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
  if (!label) return { ok: false, error: '請輸入規格名稱' };
  if (label.length > 20) return { ok: false, error: '規格名稱請控制在 20 字以內' };
  const exists = state.periodSpecs.some(
    (s) => s.label.toLowerCase() === label.toLowerCase()
  );
  if (exists) return { ok: false, error: `規格「${label}」已存在` };

  const spec = { id: makeTagId('pspec'), label };
  state.periodSpecs = insertBeforeOther(state.periodSpecs, spec);
  emit();
  return { ok: true, spec };
}

export function renamePeriodSpec(id, rawLabel) {
  const label = typeof rawLabel === 'string' ? rawLabel.trim() : '';
  if (!label) return { ok: false, error: '規格名稱不能為空' };
  if (label.length > 20) return { ok: false, error: '規格名稱請控制在 20 字以內' };
  const target = state.periodSpecs.find((s) => s.id === id);
  if (!target) return { ok: false, error: '找不到此規格' };
  if (target.label === label) return { ok: true, spec: target, unchanged: true };

  const dup = state.periodSpecs.some(
    (s) => s.id !== id && s.label.toLowerCase() === label.toLowerCase()
  );
  if (dup) return { ok: false, error: `規格「${label}」已存在` };

  state.periodSpecs = state.periodSpecs.map((s) =>
    s.id === id ? { ...s, label } : s
  );
  emit();
  return { ok: true, spec: { id, label } };
}

export function deletePeriodSpec(id) {
  if (id === OTHER_TAG_ID) {
    return { ok: false, error: '「其他」為預設保底規格，不可刪除' };
  }
  const target = state.periodSpecs.find((s) => s.id === id);
  if (!target) return { ok: false, error: '找不到此規格' };

  let movedCount = 0;
  state.periodItems = state.periodItems.map((item) => {
    if (item.spec === id) {
      movedCount += 1;
      return { ...item, spec: OTHER_TAG_ID };
    }
    return item;
  });
  state.periodSpecs = state.periodSpecs.filter((s) => s.id !== id);
  emit();
  return { ok: true, deletedLabel: target.label, movedCount };
}

/**
 * Evaluate expiry status from YYYY-MM (treated as end of that month).
 * Returns { status: 'none' | 'ok' | 'soon' | 'expired', daysLeft: number | null }
 */
export function getExpiryStatus(expiryMonth) {
  if (!expiryMonth || !/^\d{4}-\d{2}$/.test(expiryMonth)) {
    return { status: 'none', daysLeft: null };
  }
  const [y, m] = expiryMonth.split('-').map(Number);
  const endOfMonth = new Date(y, m, 0, 23, 59, 59, 999);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((endOfMonth.getTime() - todayStart.getTime()) / 86400000);

  if (diffDays < 0) {
    return { status: 'expired', daysLeft: diffDays };
  }
  if (diffDays <= 30) {
    return { status: 'soon', daysLeft: diffDays };
  }
  return { status: 'ok', daysLeft: diffDays };
}

export function isPeriodLowStock(item) {
  return item.safetyStock > 0 && item.quantity < item.safetyStock;
}

export function getRestockSummary() {
  const beautyRestock = state.beautyItems.filter(
    (item) => item.status === 'active' && item.level === 'almost'
  );
  const periodRestock = state.periodItems.filter(isPeriodLowStock);
  return {
    beautyRestock,
    periodRestock,
    totalCount: beautyRestock.length + periodRestock.length
  };
}

export function buildRestockPlainText() {
  const { beautyRestock, periodRestock } = getRestockSummary();
  if (beautyRestock.length === 0 && periodRestock.length === 0) {
    return '';
  }

  const lines = [`【補貨清單 · ${getTodayISO()}】`];
  if (beautyRestock.length > 0) {
    lines.push('');
    lines.push('▸ 彩妝與保養（快空瓶）');
    beautyRestock.forEach((item) => {
      const cat = labelOf(state.beautyCategories, item.category);
      const notePart = item.note ? `（${item.note}）` : '';
      lines.push(`- [${cat}] ${item.name}${notePart}`);
    });
  }
  if (periodRestock.length > 0) {
    lines.push('');
    lines.push('▸ 生理期必需品（低於安全庫存）');
    periodRestock.forEach((item) => {
      const spec = labelOf(state.periodSpecs, item.spec);
      const need = Math.max(1, item.safetyStock - item.quantity);
      const notePart = item.note ? `（${item.note}）` : '';
      lines.push(`- [${spec}] ${item.name}：目前 ${item.quantity} ${item.unit}（建議補 ${need} ${item.unit}）${notePart}`);
    });
  }
  return lines.join('\n');
}

// --- Beauty CRUD & Actions ---
export function addBeautyItem(data) {
  const item = normalizeBeautyItem(data, getValidBeautyCatIds());
  if (!item) return null;
  if (item.status === 'finished' && !item.finishedAt) {
    item.finishedAt = getTodayISO();
  }
  state.beautyItems = [item, ...state.beautyItems];
  emit();
  return item;
}

export function updateBeautyItem(id, patch) {
  let updated = null;
  const validCatIds = getValidBeautyCatIds();
  state.beautyItems = state.beautyItems.map((item) => {
    if (item.id !== id) return item;
    const merged = normalizeBeautyItem(
      { ...item, ...patch, id: item.id, createdAt: item.createdAt },
      validCatIds
    );
    if (!merged) return item;
    if (merged.status === 'finished' && !merged.finishedAt) {
      merged.finishedAt = getTodayISO();
    } else if (merged.status !== 'finished') {
      merged.finishedAt = null;
    }
    updated = merged;
    return merged;
  });
  if (updated) emit();
  return updated;
}

export function setBeautyLevel(id, level) {
  return updateBeautyItem(id, { level });
}

export function openBeautyToday(id) {
  return updateBeautyItem(id, {
    status: 'active',
    openedDate: getTodayISO(),
    level: 'plenty'
  });
}

export function markBeautyFinished(id) {
  return updateBeautyItem(id, {
    status: 'finished',
    finishedAt: getTodayISO()
  });
}

export function restoreBeautyActive(id) {
  return updateBeautyItem(id, {
    status: 'active',
    level: 'plenty',
    finishedAt: null
  });
}

export function deleteBeautyItem(id) {
  const before = state.beautyItems.length;
  state.beautyItems = state.beautyItems.filter((item) => item.id !== id);
  if (state.beautyItems.length !== before) emit();
}

// --- Period CRUD & Actions ---
export function addPeriodItem(data) {
  const item = normalizePeriodItem(data, getValidPeriodSpecIds());
  if (!item) return null;
  state.periodItems = [item, ...state.periodItems];
  emit();
  return item;
}

export function updatePeriodItem(id, patch) {
  let updated = null;
  const validSpecIds = getValidPeriodSpecIds();
  state.periodItems = state.periodItems.map((item) => {
    if (item.id !== id) return item;
    const merged = normalizePeriodItem(
      { ...item, ...patch, id: item.id, createdAt: item.createdAt },
      validSpecIds
    );
    if (!merged) return item;
    updated = merged;
    return merged;
  });
  if (updated) emit();
  return updated;
}

export function adjustPeriodQuantity(id, delta) {
  let result = null;
  state.periodItems = state.periodItems.map((item) => {
    if (item.id !== id) return item;
    const nextQty = Math.max(0, item.quantity + delta);
    if (nextQty === item.quantity) return item;
    result = { ...item, quantity: nextQty };
    return result;
  });
  if (result) emit();
  return result;
}

export function deletePeriodItem(id) {
  const before = state.periodItems.length;
  state.periodItems = state.periodItems.filter((item) => item.id !== id);
  if (state.periodItems.length !== before) emit();
}

// --- Restock Refill Actions ---
export function refillBeautyItem(id) {
  return updateBeautyItem(id, { status: 'active', level: 'plenty' });
}

export function refillPeriodItem(id, addCount) {
  const add = Number(addCount);
  const amount = Number.isFinite(add) && add > 0 ? Math.floor(add) : 1;
  return adjustPeriodQuantity(id, amount);
}

export function refillAllRestock() {
  let beautyCount = 0;
  let periodCount = 0;

  state.beautyItems = state.beautyItems.map((item) => {
    if (item.status === 'active' && item.level === 'almost') {
      beautyCount += 1;
      return { ...item, level: 'plenty' };
    }
    return item;
  });

  state.periodItems = state.periodItems.map((item) => {
    if (isPeriodLowStock(item)) {
      periodCount += 1;
      return { ...item, quantity: item.safetyStock };
    }
    return item;
  });

  if (beautyCount > 0 || periodCount > 0) emit();
  return { beautyCount, periodCount };
}

// --- Backup & Sample Data ---
export function recordBackupExported() {
  state.lastBackupAt = new Date().toISOString();
  emit();
}

export function getBackupReminderStatus() {
  const hasData = state.beautyItems.length > 0 || state.periodItems.length > 0;
  if (!state.lastBackupAt) {
    return {
      daysSince: null,
      needsReminder: hasData
    };
  }
  const ts = Date.parse(state.lastBackupAt);
  if (Number.isNaN(ts)) {
    return { daysSince: null, needsReminder: hasData };
  }
  const daysSince = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
  return {
    daysSince,
    needsReminder: daysSince >= BACKUP_REMINDER_DAYS
  };
}

export function importBackupState(incoming, mode = 'replace') {
  if (mode === 'merge') {
    state.beautyCategories = mergeTagLists(state.beautyCategories, incoming.beautyCategories);
    state.periodSpecs = mergeTagLists(state.periodSpecs, incoming.periodSpecs);

    const existingBeautyIds = new Set(state.beautyItems.map((x) => x.id));
    const existingPeriodIds = new Set(state.periodItems.map((x) => x.id));
    const newBeauty = incoming.beautyItems.filter((x) => !existingBeautyIds.has(x.id));
    const newPeriod = incoming.periodItems.filter((x) => !existingPeriodIds.has(x.id));
    state.beautyItems = [...newBeauty, ...state.beautyItems];
    state.periodItems = [...newPeriod, ...state.periodItems];
    if (!state.lastBackupAt && incoming.lastBackupAt) {
      state.lastBackupAt = incoming.lastBackupAt;
    }
  } else {
    state = {
      ...createEmptyState(),
      beautyCategories: incoming.beautyCategories,
      periodSpecs: incoming.periodSpecs,
      beautyItems: incoming.beautyItems,
      periodItems: incoming.periodItems,
      lastBackupAt: incoming.lastBackupAt || null
    };
  }
  emit();
}

export function clearAllData() {
  state = createEmptyState();
  emit();
}

export function loadSampleData() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const pad2 = (n) => String(n).padStart(2, '0');
  const formatYM = (year, month) => {
    const d = new Date(year, month - 1, 1);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  };
  const today = getTodayISO();
  const baseState = createEmptyState();
  const validCatIds = new Set(baseState.beautyCategories.map((c) => c.id));
  const validSpecIds = new Set(baseState.periodSpecs.map((s) => s.id));

  state = {
    ...baseState,
    beautyItems: [
      normalizeBeautyItem({
        name: '清爽保濕防曬凝乳 SPF50+',
        category: 'base',
        status: 'active',
        level: 'almost',
        openedDate: `${y}-${pad2(Math.max(1, m - 2))}-10`,
        expiryMonth: formatYM(y, m + 1),
        note: '日常通勤用，不泛白，準備補貨'
      }, validCatIds),
      normalizeBeautyItem({
        name: '神經醯胺修護乳液',
        category: 'skincare',
        status: 'active',
        level: 'plenty',
        openedDate: today,
        expiryMonth: formatYM(y, m + 8),
        note: '夜間保濕，溫和不刺激'
      }, validCatIds),
      normalizeBeautyItem({
        name: '低飽和玫瑰潤色護唇膏',
        category: 'eye_lip',
        status: 'active',
        level: 'low',
        openedDate: `${y - 1}-${pad2(m)}-05`,
        expiryMonth: formatYM(y, m),
        note: '放隨身包裡，記得留意效期'
      }, validCatIds),
      normalizeBeautyItem({
        name: '溫和胺基酸潔顏慕斯（補充罐）',
        category: 'skincare',
        status: 'unopened',
        level: 'plenty',
        openedDate: '',
        expiryMonth: formatYM(y + 1, m + 4),
        note: '放在浴室櫃底層'
      }, validCatIds),
      normalizeBeautyItem({
        name: '維他命 C 透亮精華 30ml',
        category: 'skincare',
        status: 'finished',
        level: 'almost',
        openedDate: `${y}-${pad2(Math.max(1, m - 3))}-01`,
        expiryMonth: formatYM(y, m + 2),
        finishedAt: today,
        note: '穩定好用，會回購'
      }, validCatIds)
    ].filter(Boolean),
    periodItems: [
      normalizePeriodItem({
        name: '日用棉柔 24cm',
        spec: 'day',
        quantity: 2,
        unit: '包',
        safetyStock: 2,
        note: '每包 16 片，無香款'
      }, validSpecIds),
      normalizePeriodItem({
        name: '夜用加長 35cm',
        spec: 'night',
        quantity: 0,
        unit: '包',
        safetyStock: 1,
        note: '量多第 1～2 晚必備'
      }, validSpecIds),
      normalizePeriodItem({
        name: '安心褲（M-L）',
        spec: 'extra_long',
        quantity: 3,
        unit: '片',
        safetyStock: 4,
        note: '外出過夜或量多夜用'
      }, validSpecIds),
      normalizePeriodItem({
        name: '透氣無香護墊 15cm',
        spec: 'liner',
        quantity: 2,
        unit: '包',
        safetyStock: 1,
        note: '生理期前後備用'
      }, validSpecIds)
    ].filter(Boolean)
  };
  emit();
}
