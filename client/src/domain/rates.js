// domain/rates.js — منطق نرخ دلار/طلا (فاز ۱/۳): تازگی، بازنویسی دستی ادمین، نشان «قدیمی»

/**
 * انتخاب نرخ مؤثر: بازنویسی دستی ادمین (تا expires_at) اولویت دارد؛ بعد آخرین نرخ خودکار.
 * snapshots: [{code, value, source:'auto'|'manual', fetched_at, expires_at}] — به‌ترتیب زمان
 */
export function effectiveRate(snapshots, code) {
  const list = (snapshots || []).filter((s) => s.code === code).sort((a, b) => Date.parse(b.fetched_at) - Date.parse(a.fetched_at));
  const manual = list.find((s) => s.source === 'manual' && s.expires_at && Date.parse(s.expires_at) > Date.now());
  if (manual) return { ...manual, effective: 'manual' };
  const auto = list.find((s) => s.source === 'auto');
  if (auto) return { ...auto, effective: 'auto' };
  return null;
}

/** آیا نرخ «قدیمی» است؟ (بیش از refreshMinutes از آخرین واکشی موفق) */
export function isRateStale(rate, refreshMinutes, now = Date.now()) {
  if (!rate) return true;
  return now - Date.parse(rate.fetched_at) > refreshMinutes * 60000;
}

/** شمول نرخ در نتیجه‌ها: rate_snapshot_id برای بازتولیدپذیری (۵٫۵) */
export function rateRef(rate) {
  if (!rate) return null;
  return { rate_snapshot_id: rate.id, value: rate.value, fetched_at: rate.fetched_at, source: rate.source };
}
