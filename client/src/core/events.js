// core/events.js — باس رویداد سبک (pub/sub)
const listeners = new Map();

export const Events = {
  on(name, fn) {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(fn);
    return () => listeners.get(name).delete(fn);
  },
  emit(name, payload) {
    const set = listeners.get(name);
    if (set) for (const fn of [...set]) {
      try { fn(payload); } catch (err) { console.error('[events]', name, err); }
    }
  },
  off(name, fn) {
    const set = listeners.get(name);
    if (set) set.delete(fn);
  },
};

/** نام رویدادهای شناخته‌شده */
export const EV = {
  DATA_CHANGED: 'data:changed',        // تغییر داده‌ی محلی (entity store)
  SYNC_STATE: 'sync:state',            // وضعیت همگام‌سازی
  CONFLICTS: 'sync:conflicts',         // تعارض جدید
  SETTINGS: 'settings:changed',
  SESSION: 'session:changed',
  RATES: 'rates:changed',
  NAVIGATE: 'router:navigate',
  TOAST: 'ui:toast',
  LOCK: 'app:lock',
  ROUTE_CHANGED: 'router:changed',
  FEATURE_UNLOCKED: 'feature:unlocked',
  PROGRESS: 'edu:progress',
};
