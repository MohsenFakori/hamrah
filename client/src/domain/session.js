// domain/session.js — نشست (فاز ۱/۳): TTL انتخابی ۱/۷/۳۰ روز یا بدون انقضا

/** صدور نشست؛ ttlDays=0 → بدون انقضا */
export function issueSession(ttlDays, now = Date.now()) {
  return {
    issued_at: now,
    expires_at: ttlDays > 0 ? now + ttlDays * 86400000 : null,
  };
}

/** اعتبار نشست هنگام باز شدن اپ (AC1.2) */
export function isSessionValid(session, now = Date.now()) {
  if (!session) return false;
  if (session.expires_at === null || session.expires_at === undefined) return true;
  return now < session.expires_at;
}

/** قفل خودکار اپ: timeout_s پس از رفتن به پس‌زمینه (P4-US5) */
export function isAppLocked({ pin_set, last_background_at, timeout_s }, now = Date.now()) {
  if (!pin_set) return false;
  if (!last_background_at) return false;
  return (now - last_background_at) / 1000 > timeout_s;
}

/** تأخیر فزاینده‌ی حدس رمز: ۵ تلاش ← ۳۰ ثانیه ← دوبرابر (STD-5.5) */
export function wrongAttemptDelay(failedAttempts) {
  if (failedAttempts < 5) return 0;
  return Math.min(300, 30 * Math.pow(2, failedAttempts - 5)); // سقف ۵ دقیقه
}
