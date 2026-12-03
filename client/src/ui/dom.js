// ui/dom.js — سازنده‌ی عناصر DOM (h) و ابزارهای کمکی رندر
import { icon } from './icons.js';

/**
 * h('div', {class: 'card', onclick: fn, dataset: {...}}, children...)
 * children: Node | string | number | null | array
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (key === 'dataset') for (const [dk, dv] of Object.entries(value)) el.dataset[dk] = dv;
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'html') el.innerHTML = value; // فقط برای محتوای امن (sanitize شده)
    else if (key === 'props') Object.assign(el, value);
    else if (key in el && key !== 'list' && key !== 'form' && typeof value !== 'string' && !(key === 'value' || key === 'checked' || key === 'selected')) {
      try { el[key] = value; } catch { el.setAttribute(key, value); }
    } else el.setAttribute(key, value === true ? '' : String(value));
  }
  appendChildren(el, children);
  return el;
}

export function appendChildren(el, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) appendChildren(el, child);
    else if (child instanceof Node) el.appendChild(child);
    else el.appendChild(document.createTextNode(String(child)));
  }
}

/** آیکون با کلاس: iconEl('check', 'w-4') */
export function iconEl(name, size) {
  return icon(name, { size });
}

/** پاک‌سازی متن HTML (STD امنیت محتوا): فقط متن */
export function esc(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

/** بخش (section) با برچسب */
export function sectionLabel(text) {
  return h('p', { class: 'section-label' }, text);
}

export function frag(...children) {
  const f = document.createDocumentFragment();
  appendChildren(f, children);
  return f;
}

/** تأخیر اجرا */
export function debounce(fn, ms = 400) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function vibrate(ms = 10) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* ignore */ }
}
