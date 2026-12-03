// data/remote.js — RemoteAdapter واقعی HTTP روی قرارداد OpenAPI (download/docs/openapi.yaml)
// آفلاین‌اول (STD-1.2): اگر سرور در دسترس نبود، خودکار به MockServer برمی‌گردد تا دمو بدون هاست هم کامل باشد.
import { MockServer } from './mock-server.js';

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE) || '/api/v1';

let mode = 'probe'; // 'http' | 'mock' | 'probe'
let authHeader = null;

async function httpCall(method, path, body) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(authHeader ? { Authorization: 'Bearer ' + authHeader } : {}),
      ...(body && body.__idempotency_key ? { 'Idempotency-Key': body.__idempotency_key } : {}),
    },
    body: method === 'GET' || method === 'HEAD' || !body ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data: data.data !== undefined ? data.data : data, error: data.error || null };
}

export const Server = {
  kind: () => (mode === 'http' ? 'http' : mode === 'mock' ? 'mock' : 'auto'),

  setToken(token) { authHeader = token; },

  /** فراخوانی یکسان با MockServer: Server.call(method, path, body) */
  async call(method, path, body = {}) {
    const { __idempotency_key, ...payload } = body || {};
    if (mode === 'mock') return MockServer.call(method, path, payload);
    if (mode === 'http') {
      try {
        return await httpCall(method, path, payload);
      } catch {
        // قطع شبکه وسط کار → سقوط به ماک (داده‌ی محلی از قبل ذخیره شده)
        mode = 'mock';
        return MockServer.call(method, path, payload);
      }
    }
    // probe: اول HTTP واقعی را امتحان کن (فقط اگر هاست/پروکسی باشد)
    if (typeof fetch === 'function' && API_BASE.startsWith('http')) {
      try {
        const out = await httpCall(method, path, payload);
        mode = 'http';
        return out;
      } catch { mode = 'mock'; }
    } else {
      // در توسعه با پروکسی Vite: یکبار GET /config می‌زنیم
      try {
        const out = await httpCall('GET', '/config', {});
        if (out.status === 200) { mode = 'http'; return out; }
        mode = 'mock';
      } catch { mode = 'mock'; }
    }
    return MockServer.call(method, path, payload);
  },

  state() { return MockServer.state(); },
  reset() { mode = 'probe'; return MockServer.reset(); },
  seedCategories: MockServer.seedCategories,
};
