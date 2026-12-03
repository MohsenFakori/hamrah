// ui/components.js — کتابخانه‌ی کامپوننت (STD-7.1: اجزای کیت + اجزای جدید روی همان توکن‌ها)
import { h, iconEl } from './dom.js';
import { t } from '../core/labels.js';
import { formatIRR, irrToWords, unitInputToIRR, irrToUnit, parseInputNumber, formatIRRShort } from '../utils/money.js';
import { enDigits, faDigits, groupThousands, formatNumber } from '../utils/digits.js';
import { formatDateFa, timeAgoFa } from '../utils/calendar.js';
import { vibrate } from './dom.js';

let toastRoot = null;
let sheetRoot = null;
let dialogStack = [];

// ───────── دکمه‌ها (کیت) ─────────
export function Button({ variant = 'brand', icon, size, block, label, onClick, disabled, type, ariaLabel, id }) {
  const btn = h('button', { class: `btn ${variant}${size === 'sm' ? ' sm' : ''}${block ? ' block' : ''}`, type: type || 'button', onclick: onClick, disabled, 'aria-label': ariaLabel, id });
  if (icon) btn.appendChild(iconEl(icon, size === 'sm' ? 14 : 16));
  if (label) btn.appendChild(h('span', {}, label));
  return btn;
}

export function IconButton({ icon, onClick, ariaLabel, size, variant, disabled }) {
  const btn = h('button', { class: `icon-btn${size === 'sm' ? ' sm' : ''}${variant === 'back' ? ' back' : ''}`, onclick: onClick, 'aria-label': ariaLabel || icon, disabled });
  btn.appendChild(iconEl(icon, size === 'sm' ? 15 : 18));
  return btn;
}

// ───────── نشان‌ها و چیپ‌ها (کیت) ─────────
export function Badge({ tone = 'plain', icon, label }) {
  const b = h('span', { class: `badge ${tone}` });
  if (icon) b.appendChild(iconEl(icon, 12));
  if (label) b.appendChild(h('span', {}, label));
  return b;
}

export function Chips({ items, active, onSelect }) {
  const wrap = h('div', { class: 'chips no-scrollbar', role: 'tablist' });
  for (const item of items) {
    const chip = h('button', {
      class: `chip${item.key === active ? ' active' : ''}`,
      role: 'tab',
      'aria-selected': String(item.key === active),
      onclick: () => onSelect && onSelect(item.key),
    }, t(item.labelKey, item.values));
    wrap.appendChild(chip);
  }
  return wrap;
}

// ───────── کارت‌ها (کیت) ─────────
export function Card({ title, sub, tone, children, padSm, onClick, id }) {
  const card = h('div', { class: `card${padSm ? ' pad-sm' : ''}${tone ? ' ' + tone : ''}`, onclick, id });
  if (title) card.appendChild(h('p', { class: 'card-title' }, title));
  if (sub) card.appendChild(h('p', { class: 'card-sub' }, sub));
  appendKids(card, children);
  return card;
}

export function StatCard({ label, value, sub, icon, tone = 'brand', trend }) {
  const rowIcon = h('div', { class: `row-icon ${tone}` }, iconEl(icon, 18));
  return h('div', { class: 'card pad-sm' },
    h('div', { class: 'top-row', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' } },
      rowIcon,
      trend ? Badge({ tone: trend > 0 ? 'success' : 'danger', icon: trend > 0 ? 'trending-up' : 'trending-down', label: formatNumber(Math.abs(trend)) }) : null,
    ),
    h('p', { class: 'stat-label' }, label),
    h('p', { class: 'stat-num tabular-nums' }, value),
    sub ? h('p', { class: 'card-sub' }, sub) : null,
  );
}

/** کارت موجودی گرادیانی (Balance card کیت) */
export function GradientCard({ label, value, unit, badge, children }) {
  const card = h('div', { class: 'card-gradient' },
    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } },
      h('span', { style: { fontSize: '11px', opacity: '0.75' } }, label),
    ),
    h('p', { style: { fontSize: '28px', fontWeight: '700', margin: '0 0 2px' }, class: 'tabular-nums' }, value),
    unit ? h('p', { style: { fontSize: '11px', opacity: '0.75', margin: '0 0 8px' } }, unit) : null,
  );
  if (badge) card.appendChild(badge);
  appendKids(card, children);
  return card;
}

// ───────── فرم‌ها (کیت + MoneyInput/DateField جدید) ─────────
export function Field({ label, hint, error, children }) {
  const field = h('label', { class: 'field' });
  if (label) field.appendChild(h('span', { class: 'label' }, label));
  appendKids(field, children);
  if (hint) field.appendChild(h('span', { class: 'hint' }, hint));
  if (error) field.appendChild(h('span', { class: 'error-text' }, error));
  return field;
}

export function TextInput({ placeholder, value, onChange, type = 'text', icon, suffix, inputMode, ariaLabel, id, autocomplete, invalid }) {
  const wrap = h('div', { class: 'input-wrap' });
  const input = h('input', {
    class: `input${type === 'number' || inputMode === 'numeric' ? ' num' : ''}${invalid ? ' invalid' : ''}`,
    type, placeholder, value: value ?? '', inputMode, 'aria-label': ariaLabel, id, autocomplete,
  });
  if (icon) wrap.appendChild(h('span', { class: 'prefix-icon' }, iconEl(icon, 15)));
  wrap.appendChild(input);
  if (suffix) wrap.appendChild(h('span', { class: 'suffix' }, suffix));
  if (onChange) input.addEventListener('input', () => onChange(input.value));
  return { el: wrap, input };
}

export function TextArea({ placeholder, value, onChange, rows = 4 }) {
  const ta = h('textarea', { class: 'textarea', placeholder, rows: String(rows) }, value || '');
  if (onChange) ta.addEventListener('input', () => onChange(ta.value));
  return ta;
}

export function Select({ options, value, onChange }) {
  const sel = h('select', { class: 'select', onchange: (e) => onChange && onChange(e.target.value) });
  for (const opt of options) {
    const label = opt.labelKey ? t(opt.labelKey, opt.values) : (opt.label || '');
    sel.appendChild(h('option', { value: opt.value, selected: opt.value === value ? true : undefined }, label));
  }
  return sel;
}

/**
 * MoneyInput (STD-6.2/6.3/6.4): ارقام فارسی/انگلیسی، جداکننده‌ی هزارگان حین تایپ،
 * مبلغ به حروف زیر فیلد، واحد فعال، Enter آخرین فیلد = ثبت.
 * onChange(valueIRR) — مقدار داخلی ریال صحیح.
 */
export function MoneyInput({ unitKey, onChange, placeholder, initialIRR, big, label }) {
  const state = { irr: initialIRR ?? null };
  const words = h('p', { class: 'words-below', 'aria-live': 'polite' });
  const initialDisplay = initialIRR != null ? faDigits(groupThousands(String(Math.round(irrToUnit(initialIRR, unitKey))))) : '';
  const input = h('input', {
    class: `input num${big ? '' : ''}`, inputMode: 'decimal', placeholder: placeholder ?? '۰',
    value: initialDisplay || '', 'aria-label': label || t('common.amount'),
  });
  const wrap = h('div', { class: 'input-wrap' },
    input,
    h('span', { class: 'suffix' }, unitShortLabel(unitKey)),
  );
  const box = h('div', {}, wrap, words);
  if (big) wrap.classList.add('big');

  function refreshWords() {
    if (state.irr === null || state.irr === 0) { words.textContent = ''; return; }
    words.textContent = irrToWords(state.irr, unitKey);
  }
  input.addEventListener('input', () => {
    // نمایش با جداکننده‌ی هزارگان روی رقم‌های لاتین‌شده (حین تایپ)
    const raw = enDigits(input.value).replace(/[٬,\s]/g, '');
    const hasDot = raw.includes('.');
    const [intPart, fracPart] = raw.split('.');
    const cleanInt = (intPart || '').replace(/[^0-9]/g, '');
    if (cleanInt.length > 15) { input.value = input.value.slice(0, -1); return; }
    const display = cleanInt ? groupThousands(cleanInt) + (hasDot ? '.' + (fracPart || '') : '') : (hasDot ? '.' + (fracPart || '') : '');
    input.value = cleanInt || hasDot ? faDigits(display) : '';
    const parsed = parseInputNumber(display);
    state.irr = parsed !== null ? unitInputToIRR(display, unitKey) : null;
    refreshWords();
    if (onChange) onChange(state.irr);
  });
  refreshWords();
  return { el: box, input, get irr() { return state.irr; }, setIRR(v) { state.irr = v; if (v != null) input.value = faDigits(groupThousands(String(Math.round(irrToUnit(v, unitKey))))); refreshWords(); } };
}

function unitShortLabel(unitKey) {
  switch (unitKey) {
    case 'toman': return 'تومان';
    case 'rial': return 'ریال';
    case 'hezar_toman': return 'هزار تومان';
    case 'hezar_rial': return 'هزار ریال';
    case 'milion_toman': return 'میلیون تومان';
    case 'milion_rial': return 'میلیون ریال';
    default: return 'تومان';
  }
}

/** DateField: انتخاب تاریخ جلالی/میلادی با کامپوننت واحد (STD-7.6) */
export function DateField({ calendar, value, onChange, label }) {
  // نمایش + شیت انتخاب‌گر ساده (سال/ماه/روز)
  const display = h('button', { class: 'input', type: 'button', style: { textAlign: 'start', display: 'flex', alignItems: 'center', gap: '8px' } },
    iconEl('calendar', 15),
    h('span', {}, value ? formatDateFa(value, calendar, { weekday: true }) : t('common.date')),
  );
  display.addEventListener('click', () => openDatePicker({ calendar, value, onChange: (v) => { display.children[1].textContent = formatDateFa(v, calendar, { weekday: true }); onChange && onChange(v); } }));
  return display;
}

function openDatePicker({ calendar, value, onChange }) {
  let [y, m, d] = (value || new Date().toISOString().slice(0, 10)).split('-').map(Number);
  const cur = new Date(y, m - 1, d);
  const isJalali = calendar !== 'gregorian';
  // state در تقویم فعال
  let jy, jm, jd;
  if (isJalali) {
    const toJ = jalaliPartsFromISO(value || new Date().toISOString().slice(0, 10));
    jy = toJ.jy; jm = toJ.jm; jd = toJ.jd;
  }
  const title = h('p', { class: 'sheet-title' });
  const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginTop: '10px' } });
  const yearBtn = h('button', { class: 'btn ghost sm' });
  const monthSel = h('select', { class: 'select', style: { minHeight: '38px' } });

  function render() {
    title.textContent = isJalali ? faDigits(jy) : faDigits(y);
    yearBtn.textContent = (isJalali ? faDigits(jy) : faDigits(y));
    grid.innerHTML = '';
    const monthNames = isJalali ? JALALI_MONTHS_LOCAL : GREG_MONTHS_LOCAL;
    monthSel.innerHTML = '';
    monthNames.forEach((name, idx) => {
      monthSel.appendChild(h('option', { value: String(idx + 1), selected: (isJalali ? jm : m) === idx + 1 ? true : undefined }, name));
    });
    // روزهای هفته از شنبه
    ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].forEach((wd) => grid.appendChild(h('span', { style: { fontSize: '10px', color: 'var(--fg-subtle)', textAlign: 'center' } }, wd)));
    // روز اول ماه: به ISO و از آن روز هفته با شنبه=۰
    const firstISO = isoOf(isJalali ? { jy, jm, jd: 1 } : { y, m, d: 1 });
    const firstDate = new Date(firstISO + 'T00:00:00');
    const startOffset = (firstDate.getDay() + 1) % 7;
    const daysInMonth = isJalali ? jalaliMonthLen(jy, jm) : new Date(y, m, 0).getDate();
    for (let i = 0; i < startOffset; i += 1) grid.appendChild(h('span', {}));
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = isoOf(isJalali ? { jy, jm, jd: day } : { y, m, d: day });
      const selected = iso === (value || '');
      grid.appendChild(h('button', {
        class: 'chip', style: {
          textAlign: 'center', padding: '8px 0', borderRadius: '9999px',
          background: selected ? 'var(--brand)' : undefined, color: selected ? '#fff' : undefined,
        },
        onclick: () => { value = iso; onChange(iso); Sheet.close(sheet); },
      }, faDigits(day)));
    }
  }
  const yearRow = h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', margin: '10px 0' } },
    IconButton({ icon: 'chevron-right', onClick: () => { if (isJalali) jy -= 1; else y -= 1; render(); }, ariaLabel: 'سال قبل' }),
    yearBtn,
    IconButton({ icon: 'chevron-left', onClick: () => { if (isJalali) jy += 1; else y += 1; render(); }, ariaLabel: 'سال بعد' }),
    monthSel,
  );
  monthSel.addEventListener('change', () => {
    const v = Number(monthSel.value);
    if (isJalali) jm = v; else m = v;
    render();
  });
  const sheet = Sheet.open({ title: t('common.date'), children: [yearRow, grid] });
  render();
}

// کمکی‌های تاریخ (بدون import دایره‌ای با calendar.js — از همان توابع استفاده می‌کنیم)
import { toJalaali, toGregorian, isLeapJalaaliYear, JALALI_MONTHS, GREGORIAN_MONTHS_FA } from '../utils/calendar.js';
function jalaliPartsFromISO(iso) {
  const [gy, gm, gd] = iso.split('-').map(Number);
  return toJalaali(gy, gm, gd);
}
function isoOf(jOrG) {
  if (jOrG.jy) {
    const g = toGregorian(jOrG.jy, jOrG.jm, jOrG.jd);
    return `${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`;
  }
  return `${jOrG.y}-${String(jOrG.m).padStart(2, '0')}-${String(jOrG.d).padStart(2, '0')}`;
}
function jalaliMonthLen(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaaliYear(jy) ? 30 : 29;
}
const JALALI_MONTHS_LOCAL = JALALI_MONTHS;
const GREG_MONTHS_LOCAL = GREGORIAN_MONTHS_FA;

// ───────── سوییچ/چک‌باکس (کیت) ─────────
export function Toggle({ checked, onChange, label }) {
  const knob = h('span', { class: 'knob' });
  const btn = h('button', { class: 'toggle', role: 'switch', 'aria-checked': String(!!checked), type: 'button' }, knob);
  btn.addEventListener('click', () => {
    const next = btn.getAttribute('aria-checked') !== 'true';
    btn.setAttribute('aria-checked', String(next));
    vibrate(6);
    if (onChange) onChange(next);
  });
  if (label) return h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', minHeight: '44px' } },
    h('span', { style: { fontSize: '13px' } }, label), btn);
  return btn;
}

export function Checkbox({ checked, onChange, label }) {
  const box = h('span', { class: `checkbox${checked ? '' : ' off'}` }, checked ? iconEl('check', 13) : null);
  const row = h('label', { class: 'checkrow' }, box, h('span', { style: { fontSize: '13px' } }, label));
  row.addEventListener('click', (e) => {
    e.preventDefault();
    const next = !box.classList.contains('off');
    box.classList.toggle('off', next);
    box.innerHTML = '';
    if (!next) box.appendChild(iconEl('check', 13));
    if (onChange) onChange(!next);
  });
  return row;
}

/** گزینه‌ی رادیویی آزمون (QuizOption) */
export function QuizOption({ text, selected, state, onClick }) {
  const opt = h('button', {
    class: `quiz-option${selected ? ' selected' : ''}${state === 'correct' ? ' correct' : ''}${state === 'wrong' ? ' wrong' : ''}`,
    type: 'button', onclick: onClick,
  }, h('span', { class: 'radio-dot' }), h('span', {}, text));
  return opt;
}

// ───────── سگمنت (کیت) ─────────
export function Segmented({ options, value, onChange }) {
  const seg = h('div', { class: 'segmented', role: 'tablist' });
  for (const opt of options) {
    const btn = h('button', {
      type: 'button', role: 'tab', 'aria-selected': String(opt.value === value),
      class: opt.value === value ? 'active' : '',
      onclick: () => { if (onChange) onChange(opt.value); rerender(); },
    }, t(opt.labelKey) === opt.labelKey ? (opt.label || opt.value) : t(opt.labelKey));
    seg.appendChild(btn);
    function rerender() {
      for (const b of seg.children) b.classList.remove('active');
      btn.classList.add('active');
    }
  }
  return seg;
}

// ───────── شیت پایین (کیت؛ داخل قاب — STD-7.2) ─────────
const Sheet = {
  open({ title, children, onClose }) {
    if (!sheetRoot) {
      sheetRoot = h('div', { class: 'sheet-root' });
      document.body.appendChild(sheetRoot);
    }
    const backdrop = h('div', { class: 'sheet-backdrop', onclick: () => Sheet.close(panel) });
    const header = h('div', { class: 'sheet-header' },
      h('h3', { class: 'sheet-title' }, title || ''),
      IconButton({ icon: 'x', onClick: () => Sheet.close(panel), ariaLabel: t('common.close') }),
    );
    const panel = h('div', { class: 'sheet-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': title || '' },
      h('div', { class: 'sheet-handle' }),
      header,
      ...[],
    );
    appendKids(panel, children);
    sheetRoot.appendChild(backdrop);
    sheetRoot.appendChild(panel);
    sheetRoot.classList.add('open');
    document.body.style.overflow = 'hidden';
    panel._onClose = onClose;
    const esc = (e) => { if (e.key === 'Escape') Sheet.close(panel); };
    document.addEventListener('keydown', esc);
    panel._escHandler = esc;
    return panel;
  },
  close(panel) {
    if (!panel || !sheetRoot) return;
    if (panel._onClose) panel._onClose();
    sheetRoot.classList.remove('open');
    sheetRoot.innerHTML = '';
    document.body.style.overflow = '';
    if (panel._escHandler) document.removeEventListener('keydown', panel._escHandler);
  },
};
export { Sheet };

// ───────── دیالوگ تأیید (بخش ۹٫۵: جزء غایب کیت — روی همان توکن‌ها) ─────────
export function Dialog({ title, body, actions, onDismiss }) {
  const root = h('div', { class: 'dialog-root open' });
  const panel = h('div', { class: 'dialog-panel', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': title || '' },
    h('h3', { class: 'dialog-title' }, title || ''),
    h('p', { class: 'dialog-body' }, body || ''),
  );
  const actionsRow = h('div', { class: 'dialog-actions' });
  for (const a of actions || []) actionsRow.appendChild(a);
  panel.appendChild(actionsRow);
  const backdrop = h('div', { class: 'dialog-backdrop', onclick: () => close() });
  root.appendChild(backdrop);
  root.appendChild(panel);
  document.body.appendChild(root);
  function close() {
    root.remove();
    if (onDismiss) onDismiss();
  }
  return { close, panel };
}

export function ConfirmDialog({ title, body, confirmLabel, cancelLabel, tone = 'brand', onConfirm }) {
  return new Promise((resolve) => {
    const dlg = Dialog({
      title, body,
      actions: [
        Button({ variant: 'ghost', label: cancelLabel ?? t('common.cancel'), onClick: () => { dlg.close(); resolve(false); } }),
        Button({ variant: tone === 'danger' ? 'danger-soft' : 'brand', label: confirmLabel ?? t('common.ok'), onClick: () => { dlg.close(); resolve(true); if (onConfirm) onConfirm(); } }),
      ],
    });
  });
}

// ───────── توست (کیت؛ aria-live STD-6.8) ─────────
export function Toast(message, type = 'info', { duration = 3200, actionLabel, onAction } = {}) {
  if (!toastRoot) {
    toastRoot = h('div', { class: 'toast-container', 'aria-live': 'polite' });
    document.body.appendChild(toastRoot);
  }
  const iconMap = { success: 'check-circle', error: 'x-circle', warning: 'alert-triangle', info: 'info' };
  const toast = h('div', { class: `toast ${type}` });
  toast.appendChild(iconEl(iconMap[type] || 'info', 16));
  toast.appendChild(h('span', {}, message));
  if (actionLabel) {
    toast.appendChild(h('button', { class: 'toast-action', onclick: () => { onAction && onAction(); dismiss(); } }, actionLabel));
  }
  toastRoot.appendChild(toast);
  let dismissed = false;
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 190);
  }
  setTimeout(dismiss, duration);
  return { dismiss };
}

// ───────── اسکلت/خالی (کیت) ─────────
export function Skeleton({ lines = 3, card }) {
  if (card) return h('div', { class: 'card', 'aria-busy': 'true' }, h('div', { class: 'skeleton', style: { height: '20px', marginBottom: '10px' } }), h('div', { class: 'skeleton', style: { height: '12px', width: '60%' } }));
  const box = h('div', { 'aria-busy': 'true' });
  for (let i = 0; i < lines; i += 1) {
    box.appendChild(h('div', { class: 'skeleton', style: { height: '12px', width: `${90 - i * 12}%`, margin: '8px 0' } }));
  }
  return box;
}

export function EmptyState({ icon = 'inbox', title, body, actionLabel, onAction }) {
  const box = h('div', { class: 'empty-state' },
    h('div', { class: 'icon-box' }, iconEl(icon, 30)),
    h('h4', {}, title),
    h('p', {}, body),
  );
  if (actionLabel) box.appendChild(Button({ variant: 'cta', icon: 'plus', label: actionLabel, onClick: onAction }));
  return box;
}

// ───────── نوار پیشرفت/نردبان/هرم ─────────
export function ProgressBar({ value, thin, label }) {
  const fill = h('div', { class: 'fill', style: { width: `${Math.min(100, Math.max(0, (value || 0) * 100))}%` } });
  const bar = h('div', { class: `progress${thin ? ' thin' : ''}`, role: 'progressbar', 'aria-valuenow': Math.round((value || 0) * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
  if (label) return h('div', {}, h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--fg-muted)', marginBottom: '4px' } }, h('span', {}, label), h('span', { class: 'tabular-nums' }, formatNumber(Math.round((value || 0) * 100)) + '٪')), bar);
  return bar;
}

/** LadderBar — نردبان ضربه‌گیر (۷/۳۰/۹۰/۱۸۰ روز) */
export function LadderBar({ stages, daysLabel }) {
  const ladder = h('div', { class: 'ladder', role: 'img', 'aria-label': daysLabel || '' });
  for (const s of stages) {
    const fill = h('div', { class: 'fill', style: { height: `${Math.round(s.progress * 100)}%` } });
    ladder.appendChild(h('div', { class: `step${s.reached ? ' reached' : ''}${s.is_current ? ' current' : ''}` },
      h('div', { class: 'bar' }, fill),
      h('span', { class: 'cap' }, faDigits(s.days)),
    ));
  }
  return ladder;
}

/** PyramidStack — ۷ پله با پله‌ی فعلی (جدول جایگزین متنی در صفحه‌ی هرم) */
export function PyramidStack({ levels, current, onSelect }) {
  const stack = h('div', { class: 'pyramid-stack' });
  for (let i = 7; i >= 1; i -= 1) {
    const lv = levels.find((l) => l.level === i);
    const isCurrent = current === i;
    const passed = current !== null && i < current;
    stack.appendChild(h('button', {
      class: `level-row${isCurrent ? ' current' : ''}${passed ? ' passed' : ''}`,
      onclick: () => onSelect && onSelect(i),
      'aria-current': isCurrent ? 'true' : undefined,
    },
      h('span', { class: 'num' }, faDigits(i)),
      h('span', { style: { flex: '1' } }, t(lv.nameKey)),
      isCurrent ? Badge({ tone: 'success', icon: 'check-circle' }) : null,
    ));
  }
  return stack;
}

// ───────── ردیف لیست (کیت Transaction card) ─────────
export function ListRow({ icon, tone = 'brand', title, sub, value, valueTone, end, onClick, menu }) {
  const titleEl = title instanceof Node ? h('p', { class: 'row-title', style: { display: 'flex', alignItems: 'center', gap: '6px' } }, title) : h('p', { class: 'row-title' }, title);
  const row = h('div', { class: 'row', onclick },
    h('div', { class: `row-icon ${tone}` }, iconEl(icon, 18)),
    h('div', { class: 'row-body' },
      titleEl,
      sub ? h('p', { class: 'row-sub' }, sub) : null,
    ),
    end || (value !== undefined ? h('div', { class: 'row-end' },
      h('p', { class: `val${valueTone ? ' text-' + valueTone : ''}`, style: valueTone ? { color: `var(--${valueTone})` } : undefined }, value),
    ) : null),
  );
  if (menu) row.appendChild(menu);
  return row;
}

export function ListCard({ rows }) {
  const card = h('div', { class: 'list-card' });
  for (const r of rows) card.appendChild(r);
  return card;
}

// ───────── آکاردئون ─────────
export function Accordion({ title, children, open }) {
  const details = h('details', { class: 'accordion', open: open ? true : undefined },
    h('summary', {}, h('span', {}, title), h('span', { class: 'chev' }, iconEl('chevron-down', 16))),
    h('div', { class: 'acc-body' }, children),
  );
  return details;
}

// ───────── استپر ─────────
export function Stepper({ steps, current }) {
  const stepper = h('div', { class: 'stepper' });
  steps.forEach((s, i) => {
    const state = i < current ? 'done' : i === current ? 'current' : '';
    stepper.appendChild(h('div', { class: `st ${state}` },
      h('span', { class: 'dot' }, i < current ? iconEl('check', 12) : faDigits(i + 1)),
      h('span', {}, s),
    ));
    if (i < steps.length - 1) stepper.appendChild(h('div', { class: `connector${i < current ? ' done' : ''}` }));
  });
  return stepper;
}

// ───────── نکته‌ی «؟» (TipPopover — D5) ─────────
export function TipButton({ text, lessonLink, onLesson }) {
  const btn = h('button', { class: 'tip-btn', 'aria-label': t('common.why'), type: 'button' }, '؟');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const existing = document.querySelector('.tip-popover');
    if (existing) { existing.remove(); return; }
    const pop = h('div', { class: 'tip-popover', role: 'tooltip' },
      h('p', { style: { margin: '0 0 6px' } }, text),
      lessonLink ? h('button', { class: 'toast-action', style: { background: 'none', border: 'none', color: 'var(--brand)', fontFamily: 'inherit', cursor: 'pointer', padding: 0, fontSize: '11px' }, onclick: () => { pop.remove(); onLesson && onLesson(); } }, t('common.showMore') + ' ←') : null,
    );
    document.body.appendChild(pop);
    const rect = btn.getBoundingClientRect();
    pop.style.top = Math.max(10, rect.bottom + 8) + 'px';
    const isRTL = getComputedStyle(document.documentElement).direction === 'rtl';
    pop.style.left = Math.min(window.innerWidth - 270, Math.max(10, isRTL ? rect.left - 130 : rect.left - 130)) + 'px';
    setTimeout(() => document.addEventListener('click', function once() { pop.remove(); document.removeEventListener('click', once); }, { once: true }), 10);
  });
  return btn;
}

// ───────── PinPad (قفل رمز) ─────────
export function PinPad({ onSubmit, dots = 4 }) {
  const state = { value: '' };
  const dotsRow = h('div', { class: 'pin-dots', 'aria-live': 'polite' });
  function refreshDots() {
    dotsRow.innerHTML = '';
    for (let i = 0; i < dots; i += 1) dotsRow.appendChild(h('span', { class: `d${i < state.value.length ? ' on' : ''}` }));
  }
  const pad = h('div', { class: 'pinpad', role: 'group', 'aria-label': t('pin.enter') });
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'del'].forEach((k) => {
    pad.appendChild(h('button', {
      type: 'button',
      onclick: () => {
        if (k === 'clear') state.value = '';
        else if (k === 'del') state.value = state.value.slice(0, -1);
        else if (state.value.length < dots) state.value += k;
        vibrate(6);
        refreshDots();
        if (state.value.length === dots) onSubmit(state.value);
      },
      'aria-label': k === 'del' ? 'حذف' : k === 'clear' ? 'پاک‌کردن' : k,
    }, k === 'del' ? '⌫' : k === 'clear' ? 'C' : faDigits(k)));
  });
  refreshDots();
  const root = h('div', {}, dotsRow, pad);
  return { el: root, get value() { return state.value; }, clear() { state.value = ''; refreshDots(); } };
}

// ───────── ConflictCompareCard (فاز ۴) ─────────
export function ConflictCompareCard({ conflict, onChoose, formatValue }) {
  const fmt = formatValue || ((v) => formatNumber(v));
  let chosen = null;
  const sideA = h('div', { class: 'side', onclick: () => { chosen = 'a'; sideA.classList.add('selected'); sideB.classList.remove('selected'); } },
    h('p', { style: { margin: '0 0 4px', fontSize: '10px', color: 'var(--fg-muted)' } }, (conflict.device_a || 'دستگاه A')),
    h('p', { class: 'tabular-nums', style: { fontWeight: '700', margin: 0 } }, fmt(conflict.value_a && conflict.value_a[conflict.field])),
  );
  const sideB = h('div', { class: 'side', onclick: () => { chosen = 'b'; sideB.classList.add('selected'); sideA.classList.remove('selected'); } },
    h('p', { style: { margin: '0 0 4px', fontSize: '10px', color: 'var(--fg-muted)' } }, (conflict.device_b || 'دستگاه B')),
    h('p', { class: 'tabular-nums', style: { fontWeight: '700', margin: 0 } }, fmt(conflict.value_b && conflict.value_b[conflict.field])),
  );
  const root = h('div', { class: 'conflict-compare' }, sideA, sideB);
  root.getChosen = () => chosen;
  return root;
}

// ───────── نمودار دونات SVG (با معادل متنی — STD-6.8) ─────────
export function Donut({ segments, centerLabel, centerValue, altTable, size = 150 }) {
  const colors = ['var(--brand)', 'var(--cta)', 'var(--success)', '#b8a9f0', 'var(--warning)', 'var(--danger)'];
  const r = 60, C = 2 * Math.PI * r;
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 160 160');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.classList.add('-rotate-90');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', altTable || centerLabel || '');
  const bg = document.createElementNS(svgNS, 'circle');
  bg.setAttribute('cx', '80'); bg.setAttribute('cy', '80'); bg.setAttribute('r', String(r));
  bg.setAttribute('fill', 'none'); bg.setAttribute('stroke', 'rgba(255,255,255,0.06)'); bg.setAttribute('stroke-width', '16');
  svg.appendChild(bg);
  let offset = 0;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  segments.forEach((seg, i) => {
    const len = (seg.value / total) * C;
    const c = document.createElementNS(svgNS, 'circle');
    c.setAttribute('cx', '80'); c.setAttribute('cy', '80'); c.setAttribute('r', String(r));
    c.setAttribute('fill', 'none');
    c.setAttribute('stroke', colors[i % colors.length]);
    c.setAttribute('stroke-width', '16');
    c.setAttribute('stroke-dasharray', `${Math.max(0, len - 2)} ${C - Math.max(0, len - 2)}`);
    c.setAttribute('stroke-dashoffset', String(-offset));
    c.setAttribute('stroke-linecap', 'round');
    c.style.stroke = colors[i % colors.length];
    svg.appendChild(c);
    offset += len;
  });
  const wrap = h('div', { class: 'donut-wrap' }, svg,
    h('div', { class: 'donut-center' },
      h('p', { style: { fontSize: '10px', color: 'var(--fg-muted)', margin: 0 } }, centerLabel || ''),
      h('p', { class: 'tabular-nums', style: { fontWeight: '700', fontSize: '15px', margin: 0 } }, centerValue || ''),
    ),
  );
  return wrap;
}

export function Legend({ items }) {
  const box = h('div', {});
  for (const item of items) {
    box.appendChild(h('div', { class: 'legend-row' },
      h('span', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h('span', { class: 'legend-swatch', style: { background: item.color } }), item.label),
      h('span', { class: 'tabular-nums' }, item.pct != null ? formatNumber(item.pct) + '٪' : (item.value ?? '')),
    ));
  }
  return box;
}

// ───────── بار چارت ساده (درآمد/هزینه — کیت Bar chart) ─────────
export function BarPair({ label, income, expense, max }) {
  const row = h('div', { style: { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px' } });
  const bar = (val, cls) => h('div', {
    class: `bar-seg ${cls}`,
    style: {
      width: '100%', borderRadius: '6px 6px 0 0',
      background: cls === 'in' ? 'var(--brand)' : 'var(--cta)',
      height: `${Math.max(4, (val / (max || 1)) * 70)}px`,
      transition: 'height 200ms ease-out',
    },
  });
  row.appendChild(h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flex: 1 } },
    h('div', { style: { display: 'flex', gap: '3px', alignItems: 'flex-end', height: '74px' } }, bar(income, 'in'), bar(expense, 'out')),
    h('span', { style: { fontSize: '9.5px', color: 'var(--fg-muted)' } }, label),
  ));
  return row;
}

// ───────── حذف امن (STD-7.5): تأیید + توست بازگردانی ─────────
export async function safeDelete({ title, body, onConfirm, onRestore, restoreLabel }) {
  const ok = await ConfirmDialog({
    title: title ?? t('common.confirmDelete'),
    body: body ?? t('common.confirmDeleteBody'),
    confirmLabel: t('common.delete'), cancelLabel: t('common.cancel'), tone: 'danger',
  });
  if (!ok) return false;
  await onConfirm();
  Toast(t('common.delete') + ' ✓', 'warning', {
    duration: 5000,
    actionLabel: restoreLabel ?? t('common.undelete'),
    onAction: async () => { await onRestore(); Toast(t('common.restored'), 'success'); },
  });
  return true;
}

function appendKids(el, children) {
  for (const child of [children].flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) el.appendChild(child);
    else el.appendChild(document.createTextNode(String(child)));
  }
}

/** نمایش مبلغ با واحد فعال (میان‌بر) */
export function money(IRR, unitKey, opts) { return formatIRR(IRR, unitKey, opts); }
export function moneyShort(IRR, unitKey) { return formatIRRShort(IRR, unitKey); }
export function ago(ts) { return timeAgoFa(ts); }
