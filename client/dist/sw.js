// sw.js — سرویس‌ورکر «همراه مالی» (فاز ۱۶؛ فقط برای استقرار تحت HTTPS/هاست)
// استراتژی: پوسته‌ی اپ cache-first با کلید نسخه؛ محتوای زمان‌اجرای آفلاین stale-while-revalidate.
// هیچ داده‌ی خصوصی کاربر در کش پاسخ API ذخیره نمی‌شود (فقط IndexedDB رمزنگاری‌شده).
// kill-switch: اگر GET /sw-kill 200 برگرداند، سرویس‌ورکر خودش unregister می‌شود.

const CACHE_KEY = 'hamrah-shell-v1.0.0';
const SHELL = ['./', './index.html', './manifest.webmanifest', './sw.js', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_KEY).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_KEY).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function killSwitch() {
  try {
    const res = await fetch('/api/v1/sw-kill', { method: 'HEAD', cache: 'no-store' });
    // فقط پاسخ صریح 204 یا هدر نشانه؛ SPA-fallback با 200 را نگیر
    if (res && (res.status === 204 || res.headers.get('X-SW-Kill') === '1')) {
      await self.registration.unregister();
      const clients = await self.clients.matchAll();
      for (const c of clients) c.navigate(c.url);
      return true;
    }
  } catch { /* شبکه نیست — ادامه */ }
  return false;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return; // تغییرها هرگز کش نمی‌شوند
  const url = new URL(req.url);
  if (url.pathname.includes('/api/') || url.pathname.includes('/sync/')) return; // داده‌ی خصوصی هرگز کش نمی‌شود

  event.respondWith((async () => {
    if (await killSwitch()) return new Response('', { status: 503 });

    const cached = await caches.match(req);
    if (cached) {
      // stale-while-revalidate
      event.waitUntil(fetch(req).then((res) => res.ok && caches.open(CACHE_KEY).then((c) => c.put(req, res))).catch(() => {}));
      return cached;
    }
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        const cache = await caches.open(CACHE_KEY);
        cache.put(req, res.clone());
      }
      return res;
    } catch {
      return caches.match('./index.html');
    }
  })());
});

// به‌روزرسانی بدون از دست رفتن کار نیمه‌تمام (AC16.3): پیام به کلاینت، کلاینت تصمیم می‌گیرد
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
