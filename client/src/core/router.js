// core/router.js — مسیریابی هش‌محور (ADR-02): تاریخچه، دکمه‌ی Back، حفظ اسکرول هر صفحه
import { Events, EV } from './events.js';

const routes = new Map();
const patterns = new Map();
const scrollPositions = new Map();

function queryOf(hash, extra) {
  const query = {};
  const qs = hash.slice(1).split('?')[1];
  if (qs) for (const pair of qs.split('&')) {
    const [k, v] = pair.split('=');
    if (k) query[decodeURIComponent(k)] = decodeURIComponent(v || '');
  }
  return { ...query, ...extra };
}
function prefixParamName(prefix) {
  return prefix.startsWith('/edu/lesson') ? 'slug' : 'id';
}
let current = null;
let outlet = null;

export const Router = {
  register(path, renderer) { routes.set(path, renderer); },

  setOutlet(el) { outlet = el; },

  path() { return current; },

  navigate(path, { replace } = {}) {
    if (replace) location.replace('#' + path);
    else location.hash = path;
  },

  back() { history.back(); },

  /** مسیرهای داینامیک: /edu/lesson/:slug و /support/:id */
  registerPattern(prefix, handler) { patterns.set(prefix, handler); },

  /** پردازش هش فعلی و رندر */
  async resolve() {
    const hash = location.hash || '#/dashboard';
    const path = hash.slice(1).split('?')[0] || '/dashboard';
    for (const [prefix, handler] of patterns) {
      if (path.startsWith(prefix) && !routes.has(path)) {
        const param = path.slice(prefix.length).split('/')[0];
        return this._render(queryOf(hash, { [prefixParamName(prefix)]: param }));
      }
    }
    const query = {};
    const qs = hash.slice(1).split('?')[1];
    if (qs) for (const pair of qs.split('&')) {
      const [k, v] = pair.split('=');
      if (k) query[decodeURIComponent(k)] = decodeURIComponent(v || '');
    }
    // حفظ اسکرول صفحه‌ی قبلی
    if (current && outlet) scrollPositions.set(current, outlet.closest('.app-main') ? outlet.closest('.app-main').scrollTop : 0);
    current = path;
    const renderer = routes.get(path) || routes.get('/404');
    if (!renderer) return;
    outlet.innerHTML = '';
    const view = await renderer(query);
    if (view) outlet.appendChild(view);
    Events.emit(EV.ROUTE_CHANGED, { path, query });
    // بازیابی اسکرول
    const saved = scrollPositions.get(path);
    const main = outlet.closest('.app-main');
    if (main) main.scrollTop = saved || 0;
  },

  async _render(query) {
    if (!outlet) return;
    const renderer = routes.get('/edu/lesson') || routes.get('/support/ticket');
    if (!renderer) return;
    outlet.innerHTML = '';
    const view = await renderer(query);
    if (view) outlet.appendChild(view);
    Events.emit(EV.ROUTE_CHANGED, { path: location.hash.slice(1).split('?')[0], query });
  },

  start() {
    window.addEventListener('hashchange', () => this.resolve());
    if (!location.hash) location.hash = '#/dashboard';
    return this.resolve();
  },
};
