// data/settings-store.js — تنظیمات، پروفایل، نشست و وضعیت sync در localStorage (فاز ۱، ADR-03)

export const SETTINGS_KEY = 'hm.settings.v1';
export const PROFILE_KEY = 'hm.profile.v1';
export const SESSION_KEY = 'hm.session.v1';
export const AUTH_KEY = 'hm.auth.v1';
export const SYNC_META_KEY = 'hm.syncmeta.v1';

const DEFAULT_SETTINGS = {
  calendar: 'jalali',
  display_unit: 'toman',
  session_ttl_days: 30,
  checkin_period: 'monthly',
  schema_version: 1,
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch { return fallback; }
}

function writeJSON(key, obj) {
  localStorage.setItem(key, JSON.stringify(obj));
}

export const SettingsStore = {
  getSettings() { return readJSON(SETTINGS_KEY, DEFAULT_SETTINGS); },
  saveSettings(patch) {
    const next = { ...this.getSettings(), ...patch };
    writeJSON(SETTINGS_KEY, next);
    return next;
  },

  getProfile() { return readJSON(PROFILE_KEY, { username: null, display_name: null, first_login_done: false, created_at: null }); },
  saveProfile(patch) {
    const next = { ...this.getProfile(), ...patch };
    writeJSON(PROFILE_KEY, next);
    return next;
  },

  getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },
  saveSession(session) { writeJSON(SESSION_KEY, session); },
  clearSession() { localStorage.removeItem(SESSION_KEY); },

  getAuth() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },
  saveAuth(auth) { writeJSON(AUTH_KEY, auth); },
  clearAuth() { localStorage.removeItem(AUTH_KEY); },

  getSyncMeta() { return readJSON(SYNC_META_KEY, { cursor: 0, last_pull_at: null, device_id: null, schema_version: 1, hlc_state: null, crypto: null }); },
  saveSyncMeta(patch) {
    const next = { ...this.getSyncMeta(), ...patch };
    writeJSON(SYNC_META_KEY, next);
    return next;
  },

  clearAll() {
    for (const key of [SETTINGS_KEY, PROFILE_KEY, SESSION_KEY, AUTH_KEY, SYNC_META_KEY]) localStorage.removeItem(key);
  },
};
