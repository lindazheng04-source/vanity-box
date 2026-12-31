// Accessible Paper Modal Sheet: Add/Edit Beauty, Add/Edit Period, Tag Manager, and Confirm
import {
  BEAUTY_LEVELS,
  BEAUTY_STATUSES,
  ICONS,
  OTHER_TAG_ID,
  PERIOD_UNITS
} from '../constants.js';
import {
  addBeautyCategory,
  addBeautyItem,
  addPeriodItem,
  addPeriodSpec,
  deleteBeautyCategory,
  deletePeriodSpec,
  getState,
  getTodayISO,
  renameBeautyCategory,
  renamePeriodSpec,
  updateBeautyItem,
  updatePeriodItem
} from '../store.js';
import { showToast } from './toast.js';

const backdrop = document.getElementById('modal-backdrop');
const sheet = document.getElementById('modal-sheet');

export function closeModal() {
  if (!backdrop || !sheet) return;
  backdrop.hidden = true;
  sheet.innerHTML = '';
}

if (backdrop) {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && backdrop && !backdrop.hidden) {
    closeModal();
  }
});

function openSheet(titleText, buildBody, buildFooter) {
  if (!backdrop || !sheet) return;
  sheet.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'modal-header';

  const title = document.createElement('h2');
  title.id = 'modal-title';
  title.className = 'modal-title';
  title.textContent = titleText;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn btn-ghost btn-xs';
  closeBtn.setAttribute('aria-label', '關閉');
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', closeModal);

  header.append(title, closeBtn);

  const body = document.createElement('div');
  body.className = 'modal-body';
  buildBody(body);

  const footer = document.createElement('div');
  footer.className = 'modal-footer';
  buildFooter(footer);

  sheet.append(header, body, footer);
  backdrop.hidden = false;

  const firstInput = body.querySelector('input, select, textarea');
  if (firstInput) firstInput.focus();
}

export function openConfirmModal({ title, message, confirmLabel = '確認', isWarn = false, onConfirm }) {
  openSheet(
    title,
    (body) => {
      const p = document.createElement('p');
      p.className = 'panel-desc';
      p.textContent = message;
      body.appendChild(p);
    },
    (footer) => {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-secondary btn-sm';
      cancelBtn.textContent = '取消';
      cancelBtn.addEventListener('click', closeModal);

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = `btn btn-sm ${isWarn ? 'btn-warn' : 'btn-primary'}`;
      okBtn.textContent = confirmLabel;
      okBtn.addEventListener('click', () => {
        closeModal();
        if (onConfirm) onConfirm();
      });

      footer.append(cancelBtn, okBtn);
    }
  );
}

function makeSelect(options, selectedValue) {
  const select = document.createElement('select');
  select.className = 'input-field';
  options.forEach((opt) => {
    const o = document.createElement('option');
    if (typeof opt === 'string') {
      o.value = opt;
      o.textContent = opt;
    } else {
      o.value = opt.id;
      o.textContent = opt.label;
    }
    if (o.value === selectedValue) o.selected = true;
    select.appendChild(o);
  });
  return select;
}

function makeField(labelText, controlEl, hintText = '') {
  const wrap = document.createElement('label');
  wrap.className = 'form-field';

  const top = document.createElement('span');
  top.className = 'form-label';
  top.textContent = labelText;

  if (hintText) {
    const hint = document.createElement('span');
    hint.className = 'form-hint';
    hint.textContent = hintText;
    top.appendChild(hint);
  }

  wrap.append(top, controlEl);
  return wrap;
}

export function openTagManagerModal(kind = 'beauty') {
  const isBeauty = kind === 'beauty';
  const titleText = isBeauty ? '管理彩妝保養分類' : '管理生理期規格標籤';
  const placeholderText = isBeauty
    ? '新增分類，例如：防曬、卸妝、香水、身體護理、護髮'
    : '新增規格，例如：安心褲、液體衛生巾、棉條、暖宮貼';
  const unitLabel = isBeauty ? '件' : '種';

  let confirmDeleteId = null;

  openSheet(
    titleText,
    (body) => {
      const addForm = document.createElement('form');
      addForm.className = 'tag-mgr-add';
      addForm.autocomplete = 'off';

      const newInput = document.createElement('input');
      newInput.type = 'text';
      newInput.className = 'input-field';
      newInput.maxLength = 20;
      newInput.placeholder = placeholderText;
      newInput.setAttribute('aria-label', isBeauty ? '新增分類名稱' : '新增規格名稱');

      const addBtn = document.createElement('button');
      addBtn.type = 'submit';
      addBtn.className = 'btn btn-primary btn-sm';
      addBtn.textContent = '新增';

      addForm.append(newInput, addBtn);

      const note = document.createElement('p');
      note.className = 'tag-mgr-note';
      note.textContent = isBeauty
        ? '直接修改名稱後按 Enter 或點擊「改名」即可更新；刪除底下仍有品項的分類時，品項會自動歸入「其他」。'
        : '直接修改名稱後按 Enter 或點擊「改名」即可更新；刪除底下仍有品項的規格時，品項會自動歸入「其他」。';

      const listEl = document.createElement('div');
      listEl.className = 'tag-mgr-list';

      function renderRows() {
        const state = getState();
        const tags = isBeauty ? state.beautyCategories : state.periodSpecs;
        const items = isBeauty ? state.beautyItems : state.periodItems;
        listEl.innerHTML = '';

        tags.forEach((tag) => {
          const isOther = tag.id === OTHER_TAG_ID;
          const itemCount = items.filter((item) =>
            isBeauty ? item.category === tag.id : item.spec === tag.id
          ).length;

          const row = document.createElement('div');
          row.className = 'tag-mgr-row';

          const input = document.createElement('input');
          input.type = 'text';
          input.className = 'tag-mgr-input';
          input.maxLength = 20;
          input.value = tag.label;
          input.setAttribute('aria-label', `${tag.label} 名稱`);
          if (isOther) {
            input.readOnly = true;
            input.tabIndex = -1;
          }

          const countSpan = document.createElement('span');
          countSpan.className = 'tag-mgr-count';
          countSpan.textContent = `${itemCount} ${unitLabel}`;

          row.append(input, countSpan);

          if (isOther) {
            const prot = document.createElement('span');
            prot.className = 'tag-mgr-protected';
            prot.textContent = '預設保底';
            row.appendChild(prot);
          } else {
            const commitRename = () => {
              const res = isBeauty
                ? renameBeautyCategory(tag.id, input.value)
                : renamePeriodSpec(tag.id, input.value);
              if (!res.ok) {
                showToast(res.error);
                input.value = tag.label;
              } else if (!res.unchanged) {
                showToast(`已更名為「${input.value.trim()}」`);
                renderRows();
              }
            };

            input.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitRename();
              }
            });

            const renameBtn = document.createElement('button');
            renameBtn.type = 'button';
            renameBtn.className = 'btn btn-secondary btn-xs';
            renameBtn.textContent = '改名';
            renameBtn.addEventListener('click', commitRename);

            const isConfirming = confirmDeleteId === tag.id;
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = `btn btn-xs ${isConfirming ? 'btn-warn' : 'btn-ghost'}`;
            delBtn.textContent = isConfirming
              ? (itemCount > 0 ? `確認(${itemCount}歸入其他)` : '確認刪除')
              : '刪除';
            delBtn.addEventListener('click', () => {
              if (itemCount > 0 && confirmDeleteId !== tag.id) {
                confirmDeleteId = tag.id;
                renderRows();
                return;
              }
              confirmDeleteId = null;
              const res = isBeauty
                ? deleteBeautyCategory(tag.id)
                : deletePeriodSpec(tag.id);
              if (!res.ok) {
                showToast(res.error);
                return;
              }
              if (res.movedCount > 0) {
                showToast(`已刪除「${res.deletedLabel}」，原有 ${res.movedCount} ${unitLabel}品項已歸入「其他」`, 3400);
              } else {
                showToast(`已刪除「${res.deletedLabel}」`);
              }
              renderRows();
            });

            row.append(renameBtn, delBtn);
          }

          listEl.appendChild(row);
        });
      }

      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        confirmDeleteId = null;
        const res = isBeauty
          ? addBeautyCategory(newInput.value)
          : addPeriodSpec(newInput.value);
        if (!res.ok) {
          showToast(res.error);
          newInput.focus();
          return;
        }
        const created = isBeauty ? res.category.label : res.spec.label;
        newInput.value = '';
        showToast(`已新增「${created}」`);
        renderRows();
        newInput.focus();
      });

      body.append(addForm, note, listEl);
      renderRows();
    },
    (footer) => {
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'btn btn-primary btn-sm';
      doneBtn.textContent = '完成';
      doneBtn.addEventListener('click', closeModal);
      footer.appendChild(doneBtn);
    }
  );
}

export function openBeautyModal(existingItem = null) {
  const isEdit = Boolean(existingItem);
  const { beautyCategories = [] } = getState();
  const defaultCat = beautyCategories.some((c) => c.id === 'skincare')
    ? 'skincare'
    : (beautyCategories[0] ? beautyCategories[0].id : OTHER_TAG_ID);

  const draft = {
    name: existingItem ? existingItem.name : '',
    category: existingItem ? existingItem.category : defaultCat,
    status: existingItem ? existingItem.status : 'active',
    level: existingItem ? existingItem.level : 'plenty',
    openedDate: existingItem ? existingItem.openedDate : getTodayISO(),
    expiryMonth: existingItem ? existingItem.expiryMonth : '',
    note: existingItem ? existingItem.note : ''
  };

  let nameInput;
  let catSelect;
  let statusSelect;
  let levelSelect;
  let openedInput;
  let expiryInput;
  let noteInput;
  let levelWrap;

  function syncLevelVisibility() {
    if (!levelWrap || !statusSelect) return;
    levelWrap.hidden = statusSelect.value !== 'active';
  }

  openSheet(
    isEdit ? '編輯彩妝保養品' : '新增彩妝保養品',
    (body) => {
      const form = document.createElement('div');
      form.className = 'form-grid';

      nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'input-field';
      nameInput.placeholder = '例如：防曬凝乳、潤色護唇膏、精華液';
      nameInput.maxLength = 80;
      nameInput.value = draft.name;
      form.appendChild(makeField('品項名稱', nameInput));

      const row1 = document.createElement('div');
      row1.className = 'form-row-2';

      catSelect = makeSelect(beautyCategories, draft.category);
      statusSelect = makeSelect(BEAUTY_STATUSES, draft.status);
      statusSelect.addEventListener('change', () => {
        if (statusSelect.value === 'unopened' && !isEdit) {
          openedInput.value = '';
        } else if (statusSelect.value === 'active' && !openedInput.value) {
          openedInput.value = getTodayISO();
        }
        syncLevelVisibility();
      });

      row1.append(
        makeField('分類', catSelect),
        makeField('使用狀態', statusSelect)
      );
      form.appendChild(row1);

      levelSelect = makeSelect(BEAUTY_LEVELS, draft.level);
      levelWrap = makeField('剩餘感', levelSelect, '選「快空瓶」會自動列入補貨');
      form.appendChild(levelWrap);

      const row2 = document.createElement('div');
      row2.className = 'form-row-2';

      openedInput = document.createElement('input');
      openedInput.type = 'date';
      openedInput.className = 'input-field';
      openedInput.value = draft.status === 'unopened' && !isEdit ? '' : draft.openedDate;

      expiryInput = document.createElement('input');
      expiryInput.type = 'month';
      expiryInput.className = 'input-field';
      expiryInput.placeholder = 'YYYY-MM';
      expiryInput.value = draft.expiryMonth;

      row2.append(
        makeField('開封日期', openedInput, '選填'),
        makeField('建議到期月 / PAO', expiryInput, 'YYYY-MM，選填')
      );
      form.appendChild(row2);

      noteInput = document.createElement('textarea');
      noteInput.className = 'input-field';
      noteInput.rows = 2;
      noteInput.maxLength = 200;
      noteInput.placeholder = '色號、膚感、回購備忘（選填）…';
      noteInput.value = draft.note;
      form.appendChild(makeField('備註', noteInput, '選填'));

      body.appendChild(form);
      syncLevelVisibility();
    },
    (footer) => {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-secondary btn-sm';
      cancelBtn.textContent = '取消';
      cancelBtn.addEventListener('click', closeModal);

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-primary btn-sm';
      saveBtn.textContent = isEdit ? '儲存變更' : '加入清單';
      saveBtn.addEventListener('click', () => {
        const name = nameInput.value.trim();
        if (!name) {
          showToast('請輸入品項名稱');
          nameInput.focus();
          return;
        }
        const payload = {
          name,
          category: catSelect.value,
          status: statusSelect.value,
          level: levelSelect.value,
          openedDate: openedInput.value.trim(),
          expiryMonth: expiryInput.value.trim(),
          note: noteInput.value.trim()
        };
        if (isEdit) {
          updateBeautyItem(existingItem.id, payload);
          showToast(`已更新「${name}」`);
        } else {
          addBeautyItem(payload);
          showToast(`已加入「${name}」`);
        }
        closeModal();
      });

      footer.append(cancelBtn, saveBtn);
    }
  );
}

export function openPeriodModal(existingItem = null) {
  const isEdit = Boolean(existingItem);
  const { periodSpecs = [] } = getState();
  const defaultSpec = periodSpecs.some((s) => s.id === 'day')
    ? 'day'
    : (periodSpecs[0] ? periodSpecs[0].id : OTHER_TAG_ID);

  const draft = {
    name: existingItem ? existingItem.name : '',
    spec: existingItem ? existingItem.spec : defaultSpec,
    quantity: existingItem ? existingItem.quantity : 2,
    unit: existingItem ? existingItem.unit : '包',
    safetyStock: existingItem ? existingItem.safetyStock : 1,
    note: existingItem ? existingItem.note : ''
  };

  let nameInput;
  let specSelect;
  let unitSelect;
  let qtyInput;
  let safetyInput;
  let noteInput;

  openSheet(
    isEdit ? '編輯生理期必需品' : '新增生理期必需品',
    (body) => {
      const form = document.createElement('div');
      form.className = 'form-grid';

      nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'input-field';
      nameInput.placeholder = '例如：日用 24cm、夜用 35cm、安心褲、護墊';
      nameInput.maxLength = 80;
      nameInput.value = draft.name;
      form.appendChild(makeField('品項名稱', nameInput));

      const row1 = document.createElement('div');
      row1.className = 'form-row-2';

      specSelect = makeSelect(periodSpecs, draft.spec);
      unitSelect = makeSelect(PERIOD_UNITS, draft.unit);
      row1.append(
        makeField('規格標籤', specSelect),
        makeField('計量單位', unitSelect)
      );
      form.appendChild(row1);

      const row2 = document.createElement('div');
      row2.className = 'form-row-2';

      qtyInput = document.createElement('input');
      qtyInput.type = 'number';
      qtyInput.min = '0';
      qtyInput.max = '999';
      qtyInput.step = '1';
      qtyInput.className = 'input-field';
      qtyInput.value = String(draft.quantity);

      safetyInput = document.createElement('input');
      safetyInput.type = 'number';
      safetyInput.min = '0';
      safetyInput.max = '999';
      safetyInput.step = '1';
      safetyInput.className = 'input-field';
      safetyInput.value = String(draft.safetyStock);

      row2.append(
        makeField('目前數量', qtyInput),
        makeField('安全庫存線', safetyInput, '低於此數會列入補貨')
      );
      form.appendChild(row2);

      noteInput = document.createElement('textarea');
      noteInput.className = 'input-field';
      noteInput.rows = 2;
      noteInput.maxLength = 200;
      noteInput.placeholder = '品牌、長度、材質偏好（選填）…';
      noteInput.value = draft.note;
      form.appendChild(makeField('備註', noteInput, '選填'));

      body.appendChild(form);
    },
    (footer) => {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-secondary btn-sm';
      cancelBtn.textContent = '取消';
      cancelBtn.addEventListener('click', closeModal);

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-primary btn-sm';
      saveBtn.textContent = isEdit ? '儲存變更' : '加入清單';
      saveBtn.addEventListener('click', () => {
        const name = nameInput.value.trim();
        if (!name) {
          showToast('請輸入品項名稱');
          nameInput.focus();
          return;
        }
        const payload = {
          name,
          spec: specSelect.value,
          unit: unitSelect.value,
          quantity: Math.max(0, Math.floor(Number(qtyInput.value) || 0)),
          safetyStock: Math.max(0, Math.floor(Number(safetyInput.value) || 0)),
          note: noteInput.value.trim()
        };
        if (isEdit) {
          updatePeriodItem(existingItem.id, payload);
          showToast(`已更新「${name}」`);
        } else {
          addPeriodItem(payload);
          showToast(`已加入「${name}」`);
        }
        closeModal();
      });

      footer.append(cancelBtn, saveBtn);
    }
  );
}
