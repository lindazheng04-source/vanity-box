// Period Essentials View: Custom Specs, Quantity Stepper (-1 / +1) & Safety Stock Line
import { ICONS, labelOf } from '../constants.js';
import {
  adjustPeriodQuantity,
  deletePeriodItem,
  getState,
  isPeriodLowStock,
  loadSampleData
} from '../store.js';
import { openConfirmModal, openPeriodModal, openTagManagerModal } from './modal.js';
import { showToast } from './toast.js';

let selectedSpec = 'all';

export function renderPeriodView(container) {
  const { periodItems = [], periodSpecs = [] } = getState();
  container.innerHTML = '';

  if (selectedSpec !== 'all' && !periodSpecs.some((s) => s.id === selectedSpec)) {
    selectedSpec = 'all';
  }

  const lowCount = periodItems.filter(isPeriodLowStock).length;
  const totalPacks = periodItems.filter((i) => i.unit === '包').reduce((sum, i) => sum + i.quantity, 0);
  const totalPieces = periodItems.filter((i) => i.unit === '片').reduce((sum, i) => sum + i.quantity, 0);

  // 1. Summary Strip
  const summary = document.createElement('div');
  summary.className = 'summary-strip';
  const stockSummaryText = totalPieces > 0
    ? `${totalPacks}<small>包</small> ${totalPieces}<small>片</small>`
    : `${totalPacks}<small>包</small>`;

  const cells = [
    { label: '管理品項', html: `${periodItems.length}<small>種</small>`, warn: false },
    { label: '目前總存量', html: stockSummaryText, warn: false },
    { label: '低於安全線', html: `${lowCount}<small>種</small>`, warn: lowCount > 0 }
  ];
  cells.forEach((c) => {
    const div = document.createElement('div');
    div.className = 'summary-cell';
    const lbl = document.createElement('span');
    lbl.className = 'summary-label';
    lbl.textContent = c.label;
    const val = document.createElement('span');
    val.className = `summary-value${c.warn ? ' is-warn' : ''}`;
    val.innerHTML = c.html;
    div.append(lbl, val);
    summary.appendChild(div);
  });
  container.appendChild(summary);

  if (periodItems.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = `
      <span class="empty-icon" aria-hidden="true">${ICONS.pad}</span>
      <h2 class="empty-title">生理期必需品庫存目前是空的</h2>
      <p class="empty-desc">記錄日用、夜用、加長、安心褲或護墊的包數與安全庫存線，點一下「-1」就能隨手扣減，低於安全線自動收進補貨頁。</p>
    `;
    const actions = document.createElement('div');
    actions.className = 'empty-actions';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-primary btn-sm';
    addBtn.textContent = '新增第一項用品';
    addBtn.addEventListener('click', () => openPeriodModal(null));

    const manageBtn = document.createElement('button');
    manageBtn.type = 'button';
    manageBtn.className = 'btn btn-secondary btn-sm';
    manageBtn.textContent = '管理規格';
    manageBtn.addEventListener('click', () => openTagManagerModal('period'));

    const sampleBtn = document.createElement('button');
    sampleBtn.type = 'button';
    sampleBtn.className = 'btn btn-ghost btn-sm';
    sampleBtn.textContent = '載入範例資料試用';
    sampleBtn.addEventListener('click', () => {
      loadSampleData();
      showToast('已載入範例資料');
    });

    actions.append(addBtn, manageBtn, sampleBtn);
    empty.appendChild(actions);
    container.appendChild(empty);
    return;
  }

  // 2. Spec Filter Row
  const filterRow = document.createElement('div');
  filterRow.className = 'filter-row';
  const specPills = [
    { id: 'all', label: '全部', count: periodItems.length },
    ...periodSpecs.map((s) => ({
      id: s.id,
      label: s.label,
      count: periodItems.filter((i) => i.spec === s.id).length
    }))
  ];
  specPills.forEach((opt) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `pill${selectedSpec === opt.id ? ' is-active' : ''}`;
    const lblSpan = document.createElement('span');
    lblSpan.textContent = opt.label;
    const cntSpan = document.createElement('span');
    cntSpan.className = 'pill-count';
    cntSpan.textContent = String(opt.count);
    pill.append(lblSpan, cntSpan);
    pill.addEventListener('click', () => {
      selectedSpec = opt.id;
      renderPeriodView(container);
    });
    filterRow.appendChild(pill);
  });

  const manageSpecBtn = document.createElement('button');
  manageSpecBtn.type = 'button';
  manageSpecBtn.className = 'pill-manage';
  manageSpecBtn.id = 'manage-period-specs-btn';
  manageSpecBtn.innerHTML = `${ICONS.sliders}<span>管理規格</span>`;
  manageSpecBtn.addEventListener('click', () => openTagManagerModal('period'));
  filterRow.appendChild(manageSpecBtn);

  container.appendChild(filterRow);

  // 3. Period Item Cards
  const filtered = periodItems.filter((i) =>
    selectedSpec === 'all' ? true : i.spec === selectedSpec
  );

  if (filtered.length === 0) {
    const noMatch = document.createElement('div');
    noMatch.className = 'empty-state';
    noMatch.innerHTML = '<h2 class="empty-title">此規格尚無庫存項目</h2>';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-secondary btn-sm';
    resetBtn.textContent = '顯示全部';
    resetBtn.addEventListener('click', () => {
      selectedSpec = 'all';
      renderPeriodView(container);
    });
    noMatch.appendChild(resetBtn);
    container.appendChild(noMatch);
    return;
  }

  const list = document.createElement('div');
  list.className = 'card-list';

  filtered.forEach((item) => {
    const isLow = isPeriodLowStock(item);
    const card = document.createElement('article');
    card.className = `item-card${isLow ? ' is-warn-edge' : ''}`;

    const top = document.createElement('div');
    top.className = 'card-top';

    const titleCol = document.createElement('div');
    titleCol.className = 'card-title-col';
    const h3 = document.createElement('h3');
    h3.className = 'card-title';
    h3.textContent = item.name;
    titleCol.appendChild(h3);

    const badges = document.createElement('div');
    badges.className = 'card-badges';

    const specTag = document.createElement('span');
    specTag.className = 'tag tag-accent';
    specTag.textContent = labelOf(periodSpecs, item.spec);
    badges.appendChild(specTag);

    if (isLow) {
      const lowTag = document.createElement('span');
      lowTag.className = 'tag tag-warn';
      lowTag.textContent = item.quantity === 0 ? '已用完 · 需補貨' : '低於安全線';
      badges.appendChild(lowTag);
    }

    top.append(titleCol, badges);
    card.appendChild(top);

    // Stock Row with One-Click -1 / +1
    const stockRow = document.createElement('div');
    stockRow.className = 'stock-row';

    const nums = document.createElement('div');
    nums.className = 'stock-numbers';

    const qtySpan = document.createElement('span');
    qtySpan.className = `stock-qty${isLow ? ' is-warn' : ''}`;
    qtySpan.innerHTML = `${item.quantity}<span class="stock-unit">${item.unit}</span>`;

    const safetySpan = document.createElement('span');
    safetySpan.className = 'stock-safety';
    safetySpan.textContent = `安全線 ${item.safetyStock} ${item.unit}`;

    nums.append(qtySpan, safetySpan);

    const controls = document.createElement('div');
    controls.className = 'stepper-controls';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'stepper-btn is-minus';
    minusBtn.textContent = '-1';
    minusBtn.disabled = item.quantity <= 0;
    minusBtn.setAttribute('aria-label', `${item.name} 減少 1 ${item.unit}`);
    minusBtn.addEventListener('click', () => {
      const updated = adjustPeriodQuantity(item.id, -1);
      if (updated && isPeriodLowStock(updated) && !isLow) {
        showToast(`「${item.name}」低於安全線，已自動歸入補貨頁`);
      }
    });

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'stepper-btn';
    plusBtn.textContent = '+1';
    plusBtn.setAttribute('aria-label', `${item.name} 增加 1 ${item.unit}`);
    plusBtn.addEventListener('click', () => {
      adjustPeriodQuantity(item.id, 1);
    });

    controls.append(minusBtn, plusBtn);
    stockRow.append(nums, controls);
    card.appendChild(stockRow);

    if (item.note) {
      const note = document.createElement('p');
      note.className = 'card-note';
      note.textContent = item.note;
      card.appendChild(note);
    }

    // Actions
    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const spacer = document.createElement('span');
    spacer.className = 'actions-spacer';
    actions.appendChild(spacer);

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-ghost btn-xs';
    editBtn.textContent = '編輯';
    editBtn.addEventListener('click', () => openPeriodModal(item));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-xs';
    delBtn.textContent = '刪除';
    delBtn.addEventListener('click', () => {
      openConfirmModal({
        title: '刪除品項',
        message: `確定要刪除「${item.name}」嗎？此操作無法復原。`,
        confirmLabel: '確認刪除',
        isWarn: true,
        onConfirm: () => {
          deletePeriodItem(item.id);
          showToast(`已刪除「${item.name}」`);
        }
      });
    });

    actions.append(editBtn, delBtn);
    card.appendChild(actions);
    list.appendChild(card);
  });

  container.appendChild(list);
}
