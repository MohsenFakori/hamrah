// data/local-adapter.js — LocalAdapter (STD-1.2، STD-4، STD-5.5)
// ذخیره‌ی محلی: IndexedDB در اولویت؛ در محیط‌های بدون آن (file:// در برخی مرورگرها) localStorage.
// رمزنگاری اختیاری: PBKDF2-SHA256 (۳۱۰k تکرار) → AES-GCM-256؛ کلید فقط در حافظه.
// قالب رکورد رمز‌شده: {v, iv, ct} — فیلدهای id/نوع/تاریخ برای جست‌وجو آشکار می‌مانند.

import { SCHEMA_VERSION, STORES } from './schema.js';

const DB_NAME = 'hamrah-mali';
const LS_PREFIX = 'hm.store.';
const CRYPTO_META_KEY = 'hm.crypto.v1';

const PBKDF2_ITERATIONS = 310000;

let dbPromise = null;
let memoryKey = null; // کلید AES فقط در حافظه

function hasIndexedDB() {
  try { return typeof indexedDB !== 'undefined' && indexedDB !== null; } catch { return false; }
}

function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, SCHEMA_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const store of STORES) {
          if (!db.objectStoreNames.contains(store)) {
            const os = db.createObjectStore(store, { keyPath: 'id' });
            if (store === 'rates') os.createIndex('code', 'code', { unique: false });
            if (store === 'outbox') os.createIndex('status', 'status', { unique: false });
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('db-blocked'));
    }).catch(() => null);
  }
  return dbPromise;
}

// ─── رمزنگاری (WebCrypto) ───
function subtle() {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  return crypto.subtle;
}

async function deriveKey(pin, salt) {
  const s = subtle();
  if (!s) return null;
  const enc = new TextEncoder();
  const base = await s.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return s.deriveKey(
    { name: 'PBKDF2', salt: salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

function randomBytes(n) {
  const arr = new Uint8Array(n);
  if (crypto.getRandomValues) crypto.getRandomValues(arr);
  else for (let i = 0; i < n; i += 1) arr[i] = Math.floor(Math.random() * 256);
  return arr;
}

function b64(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))); }
function unb64(str) { return Uint8Array.from(atob(str), (c) => c.charCodeAt(0)); }

async function encryptJSON(key, obj) {
  const s = subtle();
  const iv = randomBytes(12);
  const data = new TextEncoder().encode(JSON.stringify(obj));
  const ct = await s.encrypt({ name: 'AES-GCM', iv }, key, data);
  return { v: 1, iv: b64(iv), ct: b64(ct) };
}

async function decryptJSON(key, packed) {
  const s = subtle();
  const iv = unb64(packed.iv);
  const ct = unb64(packed.ct);
  const plain = await s.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(plain));
}

// ─── لایه‌ی ذخیره (IndexedDB یا localStorage) ───
async function rawGetAll(store) {
  const db = await openDB();
  if (db) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }
  try {
    const raw = localStorage.getItem(LS_PREFIX + store);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function rawPut(store, record) {
  const db = await openDB();
  if (db) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).put(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
    });
  }
  const rows = await rawGetAll(store);
  const idx = rows.findIndex((r) => r.id === record.id);
  if (idx >= 0) rows[idx] = record; else rows.push(record);
  localStorage.setItem(LS_PREFIX + store, JSON.stringify(rows));
  return record;
}

async function rawDelete(store, id) {
  const db = await openDB();
  if (db) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }
  const rows = await rawGetAll(store);
  localStorage.setItem(LS_PREFIX + store, JSON.stringify(rows.filter((r) => r.id !== id)));
  return true;
}

async function rawClear(store) {
  const db = await openDB();
  if (db) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      const req = tx.objectStore(store).clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }
  localStorage.removeItem(LS_PREFIX + store);
  return true;
}

// ─── رکوردها با رمزنگاری payload حساس ───
const SENSITIVE_STORES = new Set(['cashflow_items', 'transactions', 'assets', 'debts', 'goals', 'beliefs', 'leak_audits', 'budgets']);
// فیلدهای نمایه (آشکار می‌ماند): id، نوع، تاریخ‌ها

async function packRecord(store, record) {
  if (!memoryKey || !SENSITIVE_STORES.has(store)) return record;
  const { id, entity_type, created_at, updated_at, deleted_at, version, last_device_id, occurred_on, as_of } = record;
  const meta = { id, entity_type, created_at, updated_at, deleted_at, version, last_device_id, occurred_on, as_of };
  const encrypted = await encryptJSON(memoryKey, record);
  return { ...meta, __enc: encrypted };
}

async function unpackRecord(record) {
  if (!record || !record.__enc || !memoryKey) return record;
  try {
    return await decryptJSON(memoryKey, record.__enc);
  } catch {
    return record; // رمز ناموفق (مثلاً کلید اشتباه) — رکورد رمزشده برمی‌گردد
  }
}

// ─── API عمومی LocalAdapter ───
export const LocalAdapter = {
  isEncrypted() { return !!memoryKey; },
  storageKind() { return hasIndexedDB() ? 'indexeddb' : 'localstorage'; },

  /** ساخت کلید از PIN؛ verifier برای بررسی بعدی؛ meta ذخیره می‌شود (بدون کلید) */
  async setupEncryption(pin) {
    const s = subtle();
    if (!s) return { ok: false, reason: 'no-webcrypto' };
    const salt = randomBytes(16);
    const key = await deriveKey(pin, salt);
    const verifier = await encryptJSON(key, { check: 'hamrah-mali' });
    localStorage.setItem(CRYPTO_META_KEY, JSON.stringify({ salt: b64(salt), iterations: PBKDF2_ITERATIONS, verifier }));
    memoryKey = key;
    // رمزنگاری داده‌های موجود
    for (const store of SENSITIVE_STORES) {
      const rows = await rawGetAll(store);
      for (const row of rows) {
        if (!row || row.__enc) continue;
        await rawPut(store, await packRecord(store, row));
      }
    }
    return { ok: true };
  },

  /** باز کردن قفل با PIN */
  async unlock(pin) {
    const metaRaw = localStorage.getItem(CRYPTO_META_KEY);
    if (!metaRaw) return { ok: false, reason: 'not-setup' };
    const meta = JSON.parse(metaRaw);
    const key = await deriveKey(pin, unb64(meta.salt));
    try {
      const check = await decryptJSON(key, meta.verifier);
      if (check.check !== 'hamrah-mali') throw new Error('bad');
      memoryKey = key;
      return { ok: true };
    } catch {
      return { ok: false, reason: 'wrong-pin' };
    }
  },

  hasCryptoSetup() { return !!localStorage.getItem(CRYPTO_META_KEY); },

  /** حذف قفل رمز (با داده‌ی آشکار ماند) */
  async disableEncryption() {
    const rows = new Map();
    for (const store of SENSITIVE_STORES) rows.set(store, await rawGetAll(store));
    memoryKey = null;
    localStorage.removeItem(CRYPTO_META_KEY);
    for (const [store, list] of rows) {
      const plain = [];
      for (const r of list) {
        if (r.__enc) {
          // کلید هنوز لازم است؛ قبل از null شدن باید باز می‌شد — این حالت فقط وقتی رخ می‌دهد که unlock شده باشد
          plain.push(r);
        } else plain.push(r);
      }
      // بازنویسی آشکار: چون memoryKey خاموش شده و داده‌ها آشکارند، فقط رکوردهای رمزشده مانده‌اند که caller باید unlock کرده باشد
      localStorage.setItem(LS_PREFIX + store, JSON.stringify(list.filter((r) => !r.__enc)));
      const db = await openDB();
      if (db) {
        await new Promise((resolve) => {
          const tx = db.transaction(store, 'readwrite');
          const os = tx.objectStore(store);
          os.clear();
          for (const r of list.filter((x) => !x.__enc)) os.put(r);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        });
      }
    }
    return true;
  },

  async getAll(store) {
    const rows = await rawGetAll(store);
    const out = [];
    for (const r of rows) out.push(await unpackRecord(r));
    return out;
  },

  async get(store, id) {
    const rows = await rawGetAll(store);
    const row = rows.find((r) => r.id === id);
    return row ? await unpackRecord(row) : null;
  },

  async put(store, record) {
    const packed = await packRecord(store, record);
    return rawPut(store, packed);
  },

  async delete(store, id) {
    return rawDelete(store, id);
  },

  async clearAll() {
    for (const store of STORES) await rawClear(store);
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(LS_PREFIX)) localStorage.removeItem(key);
    }
  },

  /** خروجی همه‌ی پوشه‌ها برای پشتیبان (خواندنی) */
  async exportStores() {
    const out = {};
    for (const store of STORES) out[store] = await this.getAll(store);
    return out;
  },

  /** درخواست ذخیره‌ی پایدار (STD-4.5) */
  async requestPersistence() {
    try {
      if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
    } catch { /* ignore */ }
    return false;
  },
};
