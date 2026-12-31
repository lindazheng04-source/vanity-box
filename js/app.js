// Main Application Controller: 4-Tab Navigation, Theme Switcher, Footer Backup Reminder & Offline SW
import { ICONS } from './constants.js';
import {
  getBackupReminderStatus,
  getRestockSummary,
  getState,
  subscribe
} from './store.js';
import { openBeautyModal, openPeriodModal } from './ui/modal.js';
import { renderBackupView } from './ui/backupView.js';
import { renderBeautyView } from './ui/beautyView.js';
import { renderPeriodView } from './ui/periodView.js';
import { renderRestockView } from './ui/restockView.js';
import { showToast } from './ui/toast.js';

const THEME_STORAGE_KEY = 'bujo_theme_mode';
const THEME_MODES = ['auto', 'dark', 'light'];
const THEME_LABELS = { auto: '自動', dark: '黑夜', light: '白天' };
const THEME_ICONS = {
  auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none"/></svg>',
  light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"/></svg>',
  dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 14.8A8.2 8.2 0 1 1 9.2 3.8a6.5 6.5 0 0 0 11 11z"/></svg>'
};

const themeMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

let activeTab = 'beauty';

const views = {
  beauty: document.getElementById('view-beauty'),
  period: document.getElementById('view-period'),
  restock: document.getElementById('view-restock'),
  backup: document.getElementById('view-backup')
};

function getThemeMode() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return THEME_MODES.includes(saved) ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

function applyTheme(mode) {
  const effectiveDark = mode === 'dark' || (mode === 'auto' && Boolean(themeMq && themeMq.matches));
  document.documentElement.setAttribute('data-theme', effectiveDark ? 'dark' : 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', effectiveDark ? '#1E1D1B' : '#F7F4EF');

  const btn = document.getElementById('theme-toggle-btn');
  const iconEl = document.getElementById('theme-btn-icon');
  const labelEl = document.getElementById('theme-btn-label');
  const label = THEME_LABELS[mode] || THEME_LABELS.auto;
  if (iconEl) iconEl.innerHTML = THEME_ICONS[mode] || THEME_ICONS.auto;
  if (labelEl) labelEl.textContent = label;
  if (btn) {
    btn.title = `顯示主題：${label}`;
    btn.setAttribute('aria-label', `顯示主題：${label}`);
  }
}

function initTheme() {
  applyTheme(getThemeMode());
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) {
    btn.addEventListener('click', () => {
      const cur = getThemeMode();
      const next = THEME_MODES[(THEME_MODES.indexOf(cur) + 1) % THEME_MODES.length];
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      applyTheme(next);
      showToast(`顯示主題：${THEME_LABELS[next]}`);
    });
  }

  if (themeMq) {
    const onSystemChange = () => {
      if (getThemeMode() === 'auto') applyTheme('auto');
    };
    if (themeMq.addEventListener) {
      themeMq.addEventListener('change', onSystemChange);
    } else if (themeMq.addListener) {
      themeMq.addListener(onSystemChange);
    }
  }
}

function mountStaticIcons() {
  const brandIcon = document.getElementById('brand-icon');
  if (brandIcon) brandIcon.innerHTML = ICONS.brand;

  const addIcon = document.getElementById('header-add-icon');
  if (addIcon) addIcon.innerHTML = ICONS.plus;

  document.querySelectorAll('[data-icon]').forEach((el) => {
    const key = el.dataset.icon;
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });
}

function updateHeaderAction() {
  const addBtn = document.getElementById('header-add-btn');
  const addLabel = document.getElementById('header-add-label');
  if (!addBtn || !addLabel) return;

  if (activeTab === 'beauty') {
    addBtn.hidden = false;
    addLabel.textContent = '新增彩妝保養';
  } else if (activeTab === 'period') {
    addBtn.hidden = false;
    addLabel.textContent = '新增生理期用品';
  } else {
    addBtn.hidden = true;
  }
}

function updateTabCounts() {
  const { beautyItems = [], periodItems = [] } = getState();
  const inUseBeauty = beautyItems.filter((i) => i.status !== 'finished').length;
  const { totalCount: restockCount } = getRestockSummary();

  const bEl = document.getElementById('top-count-beauty');
  const pEl = document.getElementById('top-count-period');
  const rEl = document.getElementById('top-count-restock');
  const mbEl = document.getElementById('bottom-count-restock');

  if (bEl) bEl.textContent = String(inUseBeauty);
  if (pEl) pEl.textContent = String(periodItems.length);
  if (rEl) {
    rEl.textContent = String(restockCount);
    rEl.classList.toggle('is-alert', restockCount > 0);
  }
  if (mbEl) {
    mbEl.textContent = String(restockCount);
    mbEl.hidden = restockCount === 0;
  }
}

function updateFooterBackupReminder() {
  const footer = document.getElementById('app-footer');
  if (!footer) return;
  const status = getBackupReminderStatus();
  const lastText = status.daysSince === null
    ? '上次備份：尚未備份'
    : `上次備份：${status.daysSince} 天前`;

  footer.innerHTML = '';
  const statusSpan = document.createElement('span');
  statusSpan.textContent = `完全離線 · ${lastText}`;
  footer.appendChild(statusSpan);

  if (status.needsReminder) {
    const warnBtn = document.createElement('button');
    warnBtn.type = 'button';
    warnBtn.className = 'app-footer-warn';
    warnBtn.textContent = '· 建議匯出 JSON 備份';
    warnBtn.addEventListener('click', () => switchTab('backup'));
    footer.appendChild(warnBtn);
  }
}

function renderActiveView() {
  updateTabCounts();
  updateHeaderAction();
  updateFooterBackupReminder();

  if (activeTab === 'beauty') {
    renderBeautyView(views.beauty);
  } else if (activeTab === 'period') {
    renderPeriodView(views.period);
  } else if (activeTab === 'restock') {
    renderRestockView(views.restock);
  } else if (activeTab === 'backup') {
    renderBackupView(views.backup);
  }
}

function switchTab(nextTab) {
  if (!views[nextTab]) return;
  activeTab = nextTab;

  Object.entries(views).forEach(([key, section]) => {
    const isCurrent = key === activeTab;
    section.hidden = !isCurrent;
    section.classList.toggle('is-active', isCurrent);
  });

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === activeTab);
  });

  renderActiveView();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function init() {
  mountStaticIcons();
  initTheme();

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  const headerAddBtn = document.getElementById('header-add-btn');
  if (headerAddBtn) {
    headerAddBtn.addEventListener('click', () => {
      if (activeTab === 'period') {
        openPeriodModal(null);
      } else {
        openBeautyModal(null);
      }
    });
  }

  subscribe(() => renderActiveView());
  renderActiveView();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
