// Restock View: Auto-Aggregated Almost-Empty Beauty + Below-Safety Period Essentials
import { ICONS, labelOf } from '../constants.js';
import {
  buildRestockPlainText,
  getRestockSummary,
  getState,
  refillAllRestock,
  refillBeautyItem,
  refillPeriodItem
} from '../store.js';
import { openConfirmModal } from './modal.js';
import { showToast } from './toast.js';

function copyTextOffline(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => fallbackCopy(text)
    );
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return Boolean(ok);
  } catch {
    return false;
  }
}

export function renderRestockView(container) {
  const { beautyCategories = [], periodSpecs = [] } = getState();
  const { beautyRestock, periodRestock, totalCount } = getRestockSummary();
  container.innerHTML = '';

  // 1. Summary Strip
  const summary = document.createElement('div');
  summary.className = 'summary-strip';
  const cells = [
    { label: '待補總計', value: totalCount, unit: '項', warn: totalCount > 0 },
    { label: '彩妝保養', value: beautyRestock.length, unit: '件', warn: false },
    { label: '生理期用品', value: periodRestock.length, unit: '種', warn: false }
  ];
  cells.forEach((c) => {
    const div = document.createElement('div');
    div.className = 'summary-cell';
    const lbl = document.createElement('span');
    lbl.className = 'summary-label';
    lbl.textContent = c.label;
    const val = document.createElement('span');
    val.className = `summary-value${c.warn ? ' is-warn' : ''}`;
    val.innerHTML = `${c.value}<small>${c.unit}</small>`;
    div.append(lbl, val);
    summary.appendChild(div);
  });
  container.appendChild(summary);

  if (totalCount === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = `
      <span class="empty-icon" aria-hidden="true">${ICONS.check}</span>
      <h2 class="empty-title">目前庫存充足，沒有待補項目</h2>
      <p class="empty-desc">當彩妝保養被標記為「快空瓶」，或生理期用品低於安全庫存線時，都會自動出現在這裡。</p>
    `;
    container.appendChild(empty);
    return;
  }

  // 2. Top Toolbar (One-Click Copy & Refill All)
  const toolbar = document.createElement('div');
  toolbar.className = 'restock-toolbar';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'btn btn-primary btn-sm';
  copyBtn.innerHTML = `${ICONS.copy}<span>一鍵複製純文字補貨單</span>`;
  copyBtn.addEventListener('click', () => {
    const text = buildRestockPlainText();
    copyTextOffline(text).then((ok) => {
      showToast(ok ? `已複製補貨單（共 ${totalCount} 項）` : '無法自動複製，請手動記錄');
    });
  });

  const refillAllBtn = document.createElement('button');
  refillAllBtn.type = 'button';
  refillAllBtn.className = 'btn btn-soft btn-sm';
  refillAllBtn.innerHTML = `${ICONS.check}<span>全部買齊回填</span>`;
  refillAllBtn.addEventListener('click', () => {
    openConfirmModal({
      title: '全部買齊回填',
      message: `將 ${beautyRestock.length} 件彩妝保養重置為「充足」，並將 ${periodRestock.length} 種生理期用品補回安全庫存線？`,
      confirmLabel: '確認回填',
      onConfirm: () => {
        refillAllRestock();
        showToast('已全部買齊回填');
      }
    });
  });

  toolbar.append(copyBtn, refillAllBtn);
  container.appendChild(toolbar);

  // 3. Beauty Restock Group
  if (beautyRestock.length > 0) {
    const group = document.createElement('div');
    group.className = 'restock-group';

    const heading = document.createElement('h2');
    heading.className = 'section-heading';
    heading.innerHTML = `<span>彩妝與保養（快空瓶）</span><span class="section-heading-meta">${beautyRestock.length} 件</span>`;
    group.appendChild(heading);

    const list = document.createElement('div');
    list.className = 'card-list';

    beautyRestock.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'item-card is-warn-edge';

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
      const catTag = document.createElement('span');
      catTag.className = 'tag';
      catTag.textContent = labelOf(beautyCategories, item.category);
      const lvlTag = document.createElement('span');
      lvlTag.className = 'tag tag-warn';
      lvlTag.textContent = '快空瓶';
      badges.append(catTag, lvlTag);

      top.append(titleCol, badges);
      card.appendChild(top);

      if (item.note) {
        const note = document.createElement('p');
        note.className = 'card-note';
        note.textContent = item.note;
        card.appendChild(note);
      }

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const refillBtn = document.createElement('button');
      refillBtn.type = 'button';
      refillBtn.className = 'btn btn-soft btn-xs';
      refillBtn.textContent = '買齊回填（重置為充足）';
      refillBtn.addEventListener('click', () => {
        refillBeautyItem(item.id);
        showToast(`已將「${item.name}」回填為充足`);
      });

      actions.appendChild(refillBtn);
      card.appendChild(actions);
      list.appendChild(card);
    });

    group.appendChild(list);
    container.appendChild(group);
  }

  // 4. Period Restock Group
  if (periodRestock.length > 0) {
    const group = document.createElement('div');
    group.className = 'restock-group';

    const heading = document.createElement('h2');
    heading.className = 'section-heading';
    heading.innerHTML = `<span>生理期必需品（低於安全線）</span><span class="section-heading-meta">${periodRestock.length} 種</span>`;
    group.appendChild(heading);

    const list = document.createElement('div');
    list.className = 'card-list';

    periodRestock.forEach((item) => {
      const shortage = Math.max(1, item.safetyStock - item.quantity);

      const card = document.createElement('article');
      card.className = 'item-card is-warn-edge';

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
      const stockTag = document.createElement('span');
      stockTag.className = 'tag tag-warn';
      stockTag.textContent = `目前 ${item.quantity} / 安全線 ${item.safetyStock} ${item.unit}`;
      badges.append(specTag, stockTag);

      top.append(titleCol, badges);
      card.appendChild(top);

      if (item.note) {
        const note = document.createElement('p');
        note.className = 'card-note';
        note.textContent = item.note;
        card.appendChild(note);
      }

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const qtyLabel = document.createElement('span');
      qtyLabel.className = 'level-label';
      qtyLabel.textContent = '補入數量';

      const addInput = document.createElement('input');
      addInput.type = 'number';
      addInput.min = '1';
      addInput.max = '999';
      addInput.step = '1';
      addInput.className = 'refill-input';
      addInput.value = String(shortage);
      addInput.setAttribute('aria-label', `${item.name} 補入數量`);

      const unitLabel = document.createElement('span');
      unitLabel.className = 'level-label';
      unitLabel.textContent = item.unit;

      const refillBtn = document.createElement('button');
      refillBtn.type = 'button';
      refillBtn.className = 'btn btn-soft btn-xs';
      refillBtn.textContent = '買齊回填';
      refillBtn.addEventListener('click', () => {
        const amt = Math.max(1, Math.floor(Number(addInput.value) || shortage));
        refillPeriodItem(item.id, amt);
        showToast(`已為「${item.name}」補回 +${amt} ${item.unit}`);
      });

      actions.append(qtyLabel, addInput, unitLabel, refillBtn);
      card.appendChild(actions);
      list.appendChild(card);
    });

    group.appendChild(list);
    container.appendChild(group);
  }
}
