// Constants, Default Categories/Specs, Enums, and 2D Monochrome SVG Silhouettes

export const OTHER_TAG_ID = 'other';

export const BEAUTY_CATEGORIES = [
  { id: 'base', label: '底妝' },
  { id: 'eye_lip', label: '眼唇' },
  { id: 'skincare', label: '保養' },
  { id: 'other', label: '其他' }
];

export const DEFAULT_BEAUTY_CATEGORIES = BEAUTY_CATEGORIES;

export const BEAUTY_STATUSES = [
  { id: 'active', label: '服役中' },
  { id: 'unopened', label: '未開封' },
  { id: 'finished', label: '已空瓶' }
];

export const BEAUTY_LEVELS = [
  { id: 'plenty', label: '充足' },
  { id: 'low', label: '偏少' },
  { id: 'almost', label: '快空瓶' }
];

export const PERIOD_SPECS = [
  { id: 'day', label: '日用' },
  { id: 'night', label: '夜用' },
  { id: 'extra_long', label: '加長' },
  { id: 'liner', label: '護墊' },
  { id: 'other', label: '其他' }
];

export const DEFAULT_PERIOD_SPECS = PERIOD_SPECS;

export const PERIOD_UNITS = ['包', '片'];

export const BACKUP_REMINDER_DAYS = 14;

export const ICONS = {
  brand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="7" height="10"/><path d="M6 10V7h3v3M7.5 7V4.5"/><circle cx="16.5" cy="16.5" r="3.5"/><line x1="2.5" y1="20" x2="21.5" y2="20"/></svg>',
  bottle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="9" width="10" height="12" rx="1"/><path d="M9.5 9V5.5h5V9M12 5.5V3M9.5 14h5"/></svg>',
  pad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3.5" width="12" height="17" rx="4"/><path d="M9.5 8.5h5M9.5 12h5M9.5 15.5h5"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none"/></svg>',
  archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12.5h4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="1"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0l-4-4m4 4l4-4M4 19h16"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4m0 0l-4 4m4-4l4 4M4 19h16"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
};

export function labelOf(list, id, fallback = '其他') {
  if (!Array.isArray(list)) return fallback;
  const found = list.find((item) => item.id === id);
  return found ? found.label : fallback;
}
