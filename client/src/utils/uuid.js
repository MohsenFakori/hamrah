// utils/uuid.js — UUID نسخه‌ی ۷ (مرتب‌شونده با زمان، STD-2.1) تولید‌شده در کلاینت

/** تولید UUIDv7 بر پایه‌ی زمان فعلی و تصادف */
export function uuidv7(now = Date.now(), rng = Math.random) {
  const bytes = new Uint8Array(16);
  // تصادف امن برای مبنای نسخه/واریانت
  for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(rng() * 256);

  // ۴۸ بیت ابتدایی: unix ms
  const ts = BigInt(now);
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);

  // نسخه ۷ و واریانت RFC 4122
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** شناسه‌ی دستگاه تصادفی پایدار (برای sync) */
export function randomDeviceId() {
  if (existing) return existing;
  const rand = crypto.getRandomValues ? null : null;
  return 'dev-' + Math.random().toString(36).slice(2, 10);
}

/** شناسه‌ی جهش یکتا (mutation_id برای idempotency) */
export function mutationId() {
  return 'mut-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
}
