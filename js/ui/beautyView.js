// Beauty & Skincare View: Custom Categories, Opened Date, Expiry Badge, 3-Step Level & Archive
import { BEAUTY_LEVELS, ICONS, labelOf } from '../constants.js';
import {
  deleteBeautyItem,
  getExpiryStatus,
  getState,
  loadSampleData,
  markBeautyFinished,
  openBeautyToday,
  restoreBeautyActive,
  setBeautyLevel
} from '../store.js';
import { openBeautyModal, openConfirmModal, openTagManagerModal } from './modal.js';
import { showToast } from './toast.js';

let selectedCategory = 'all';
let selectedStatus = 'in_use'; // 'in_use' (active + unopened) | 'active' | 'unopened'

export function renderBeautyView(container) {
  const { beautyItems = [], beautyCategories = [] } = getState();
  container.innerHTML = '';

  if (selectedCategory !== 'all' && !beautyCategories.some((c) => c.id === selectedCategory)) {
    selectedCategory = 'all';
  }

  const activeItems = beautyItems.filter((i) => i.status === 'active');
  const unopenedItems = beautyItems.filter((i) => i.status === 'unopened');
  const finishedItems = beautyItems.filter((i) => i.status === 'finished');
  const expiryWarnCount = beautyItems.filter((i) => {
    if (i.status === 'finished') return false;
    const exp = getExpiryStatus(i.expiryMonth);
    return exp.status === 'soon' || exp.status === 'expired';
  }).length;

  // 1. Summary Strip
  const summary = document.createElement('div');
  summary.className = 'summary-strip summary-strip-4';
  const summaryData = [
    { label: '服役中', value: activeItems.length, unit: '件', warn: false },
    { label: '未開封', value: unopenedItems.length, unit: '件', warn: false },
    { label: '效期留意', value: expiryWarnCount, unit: '件', warn: expiryWarnCount > 0 },
    { label: '已空瓶', value: finishedItems.length, unit: '件', warn: false }
  ];
  summaryData.forEach((cell) => {
    const div = document.createElement('div');
    div.className = 'summary-cell';
    const lbl = document.createElement('span');
    lbl.className = 'summary-label';
    lbl.textContent = cell.label;
    const val = document.createElement('span');
    val.className = `summary-value${cell.warn ? ' is-warn' : ''}`;
    val.innerHTML = `${cell.value}<small>${cell.unit}</small>`;
    div.append(lbl, val);
    summary.appendChild(div);
  });
  container.appendChild(summary);

  // Empty State on Brand New App
  if (beautyItems.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = `
      <span class="empty-icon" aria-hidden="true">${ICONS.bottle}</span>
      <h2 class="empty-title">彩妝與保養清單目前是空的</h2>
      <p class="empty-desc">記錄正在服役或備用的保養品與彩妝，標記開封日期、效期與剩餘感，快空瓶時會自動收進補貨頁。</p>
    `;
    const actions = document.createElement('div');
    actions.className = 'empty-actions';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-primary btn-sm';
    addBtn.textContent = '新增第一件品項';
    addBtn.addEventListener('click', () => openBeautyModal(null));

    const manageBtn = document.createElement('button');
    manageBtn.type = 'button';
    manageBtn.className = 'btn btn-secondary btn-sm';
    manageBtn.textContent = '管理分類';
    manageBtn.addEventListener('click', () => openTagManagerModal('beauty'));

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

  // 2. Filter Panel
  const filterPanel = document.createElement('div');
  filterPanel.className = 'filter-panel';

  const statusRow = document.createElement('div');
  statusRow.className = 'filter-row';
  const statusLbl = document.createElement('span');
  statusLbl.className = 'filter-label';
  statusLbl.textContent = '狀態';
  statusRow.appendChild(statusLbl);

  const statusOptions = [
    { id: 'in_use', label: '手邊庫存', count: activeItems.length + unopenedItems.length },
    { id: 'active', label: '服役中', count: activeItems.length },
    { id: 'unopened', label: '未開封', count: unopenedItems.length }
  ];
  statusOptions.forEach((opt) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `pill${selectedStatus === opt.id ? ' is-active' : ''}`;
    pill.innerHTML = `${opt.label} <span class="pill-count">${opt.count}</span>`;
    pill.addEventListener('click', () => {
      selectedStatus = opt.id;
      renderBeautyView(container);
    });
    statusRow.appendChild(pill);
  });
  filterPanel.appendChild(statusRow);

  const catRow = document.createElement('div');
  catRow.className = 'filter-row';
  const catLbl = document.createElement('span');
  catLbl.className = 'filter-label';
  catLbl.textContent = '分類';
  catRow.appendChild(catLbl);

  const poolForCounts = beautyItems.filter((i) => {
    if (selectedStatus === 'active') return i.status === 'active';
    if (selectedStatus === 'unopened') return i.status === 'unopened';
    return i.status !== 'finished';
  });

  const catPills = [
    { id: 'all', label: '全部', count: poolForCounts.length },
    ...beautyCategories.map((c) => ({
      id: c.id,
      label: c.label,
      count: poolForCounts.filter((i) => i.category === c.id).length
    }))
  ];
  catPills.forEach((opt) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `pill${selectedCategory === opt.id ? ' is-active' : ''}`;
    const lblSpan = document.createElement('span');
    lblSpan.textContent = opt.label;
    const cntSpan = document.createElement('span');
    cntSpan.className = 'pill-count';
    cntSpan.textContent = String(opt.count);
    pill.append(lblSpan, cntSpan);
    pill.addEventListener('click', () => {
      selectedCategory = opt.id;
      renderBeautyView(container);
    });
    catRow.appendChild(pill);
  });

  const manageCatBtn = document.createElement('button');
  manageCatBtn.type = 'button';
  manageCatBtn.className = 'pill-manage';
  manageCatBtn.id = 'manage-beauty-cats-btn';
  manageCatBtn.innerHTML = `${ICONS.sliders}<span>管理分類</span>`;
  manageCatBtn.addEventListener('click', () => openTagManagerModal('beauty'));
  catRow.appendChild(manageCatBtn);

  filterPanel.appendChild(catRow);
  container.appendChild(filterPanel);

  // 3. Filtered Active/Unopened Cards
  const filtered = poolForCounts.filter((i) =>
    selectedCategory === 'all' ? true : i.category === selectedCategory
  );

  if (filtered.length === 0) {
    const noMatch = document.createElement('div');
    noMatch.className = 'empty-state';
    noMatch.innerHTML = `
      <h2 class="empty-title">此篩選條件下尚無品項</h2>
      <p class="empty-desc">可以切換分類或狀態，或直接新增一件彩妝保養品。</p>
    `;
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-secondary btn-sm';
    resetBtn.textContent = '重置篩選';
    resetBtn.addEventListener('click', () => {
      selectedCategory = 'all';
      selectedStatus = 'in_use';
      renderBeautyView(container);
    });
    noMatch.appendChild(resetBtn);
    container.appendChild(noMatch);
  } else {
    const list = document.createElement('div');
    list.className = 'card-list';

    filtered.forEach((item) => {
      const expiry = getExpiryStatus(item.expiryMonth);
      const isWarnExpiry = expiry.status === 'expired' || expiry.status === 'soon';
      const isAlmost = item.status === 'active' && item.level === 'almost';

      const card = document.createElement('article');
      card.className = `item-card${isWarnExpiry || isAlmost ? ' is-warn-edge' : ''}`;

      // Top row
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
      badges.appendChild(catTag);

      const statusTag = document.createElement('span');
      statusTag.className = `tag${item.status === 'active' ? ' tag-accent' : ''}`;
      statusTag.textContent = item.status === 'active' ? '服役中' : '未開封';
      badges.appendChild(statusTag);

      if (expiry.status === 'expired') {
        const expTag = document.createElement('span');
        expTag.className = 'tag tag-warn';
        expTag.textContent = '已過期';
        badges.appendChild(expTag);
      } else if (expiry.status === 'soon') {
        const expTag = document.createElement('span');
        expTag.className = 'tag tag-warn';
        expTag.textContent = '快到期';
        badges.appendChild(expTag);
      }

      top.append(titleCol, badges);
      card.appendChild(top);

      // Meta row (Opened Date & Expiry Month)
      if (item.openedDate || item.expiryMonth) {
        const meta = document.createElement('div');
        meta.className = 'card-meta-row';
        if (item.openedDate) {
          const s = document.createElement('span');
          s.textContent = `開封：${item.openedDate}`;
          meta.appendChild(s);
        }
        if (item.expiryMonth) {
          const s = document.createElement('span');
          s.textContent = `效期：${item.expiryMonth}`;
          meta.appendChild(s);
        }
        card.appendChild(meta);
      }

      // Inline 3-step remaining selector for active items
      if (item.status === 'active') {
        const levelRow = document.createElement('div');
        levelRow.className = 'level-row';

        const lvlLabel = document.createElement('span');
        lvlLabel.className = 'level-label';
        lvlLabel.textContent = '剩餘感';

        const group = document.createElement('div');
        group.className = 'level-group';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', `${item.name} 剩餘感`);

        BEAUTY_LEVELS.forEach((lvl) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          const extra = lvl.id === 'low' ? ' is-low' : lvl.id === 'almost' ? ' is-almost' : '';
          btn.className = `level-btn${item.level === lvl.id ? ` is-active${extra}` : ''}`;
          btn.textContent = lvl.label;
          btn.addEventListener('click', () => {
            if (item.level === lvl.id) return;
            setBeautyLevel(item.id, lvl.id);
            if (lvl.id === 'almost') {
              showToast(`「${item.name}」已標記快空瓶並列入補貨`);
            }
          });
          group.appendChild(btn);
        });

        levelRow.append(lvlLabel, group);
        card.appendChild(levelRow);
      }

      if (item.note) {
        const note = document.createElement('p');
        note.className = 'card-note';
        note.textContent = item.note;
        card.appendChild(note);
      }

      // Actions
      const actions = document.createElement('div');
      actions.className = 'card-actions';

      if (item.status === 'unopened') {
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn btn-soft btn-xs';
        openBtn.textContent = '今日開封';
        openBtn.addEventListener('click', () => {
          openBeautyToday(item.id);
          showToast(`已將「${item.name}」切換為服役中`);
        });
        actions.appendChild(openBtn);
      } else {
        const emptyBtn = document.createElement('button');
        emptyBtn.type = 'button';
        emptyBtn.className = 'btn btn-soft btn-xs';
        emptyBtn.textContent = '已空瓶';
        emptyBtn.addEventListener('click', () => {
          markBeautyFinished(item.id);
          showToast(`已將「${item.name}」歸檔至空瓶留存`);
        });
        actions.appendChild(emptyBtn);
      }

      const spacer = document.createElement('span');
      spacer.className = 'actions-spacer';
      actions.appendChild(spacer);

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-ghost btn-xs';
      editBtn.textContent = '編輯';
      editBtn.addEventListener('click', () => openBeautyModal(item));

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
            deleteBeautyItem(item.id);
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

  // 4. Collapsible Finished Archive (空瓶留存)
  if (finishedItems.length > 0) {
    const details = document.createElement('details');
    details.className = 'archive-details';

    const sum = document.createElement('summary');
    sum.className = 'archive-summary';
    sum.innerHTML = `<span>已空瓶留存（${finishedItems.length} 件）</span><span class="section-heading-meta">展開／收合</span>`;
    details.appendChild(sum);

    const archList = document.createElement('div');
    archList.className = 'archive-list';

    finishedItems.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'archive-row';

      const info = document.createElement('div');
      info.className = 'archive-info';

      const name = document.createElement('div');
      name.className = 'archive-name';
      name.textContent = item.name;

      const metaParts = [labelOf(beautyCategories, item.category)];
      if (item.openedDate) metaParts.push(`開封 ${item.openedDate}`);
      if (item.finishedAt) metaParts.push(`空瓶 ${item.finishedAt}`);
      if (item.note) metaParts.push(item.note);

      const meta = document.createElement('div');
      meta.className = 'archive-meta';
      meta.textContent = metaParts.join(' · ');

      info.append(name, meta);

      const btns = document.createElement('div');
      btns.className = 'restock-row-actions';

      const restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.className = 'btn btn-secondary btn-xs';
      restoreBtn.textContent = '回購復役';
      restoreBtn.addEventListener('click', () => {
        restoreBeautyActive(item.id);
        showToast(`已將「${item.name}」恢復為服役中（充足）`);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-ghost btn-xs';
      delBtn.textContent = '刪除';
      delBtn.addEventListener('click', () => {
        deleteBeautyItem(item.id);
        showToast(`已移除空瓶紀錄「${item.name}」`);
      });

      btns.append(restoreBtn, delBtn);
      row.append(info, btns);
      archList.appendChild(row);
    });

    details.appendChild(archList);
    container.appendChild(details);
  }
}
