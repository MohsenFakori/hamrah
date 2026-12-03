// domain/smsengine.js — قواعد ارسال پیامک (فاز ۶) — توابع خالص با ساعت جعلی
// هر پیامک یک رویداد با کلید یکتا (dedupe_key) و علت دارد.
// اولویت: نقطه‌عطف > دوره‌ی بررسی > مرور سه‌ماهه > بازگشت؛ فقط یک پیامک در روز.
// سقف sms.max_per_week؛ ساعت سکوت → انتقال به اولین زمان مجاز.

export const NOTIFICATION_TYPES = [
  { type: 'checkin_due', priority: 2, key: 'notif.checkinDue' },
  { type: 'inactivity', priority: 4, key: 'notif.inactivity' },
  { type: 'milestone', priority: 1, key: 'notif.milestone' },
  { type: 'quarterly_review', priority: 3, key: 'notif.quarterly' },
];

/** انتقال به اولین زمان مجاز اگر در ساعت سکوت باشد (AC6.3) */
export function applyQuietHours(scheduledFor, quietMinutes, now) {
  const d = new Date(scheduledFor);
  const minutes = d.getHours() * 60 + d.getMinutes();
  const { start, end } = quietMinutes;
  const inQuiet = start <= end
    ? (minutes >= start && minutes < end)
    : (minutes >= start || minutes < end); // سکوت از شب تا صبح
  if (!inQuiet) return scheduledFor;
  const shifted = new Date(d);
  shifted.setHours(Math.floor(end / 60), end % 60, 0, 0);
  if (shifted <= d) shifted.setDate(shifted.getDate() + 1); // اگر زمان مجاز امروز گذشته → فردا
  return shifted.toISOString();
}

/** روزِ هفته (شنبه=۰) */
function weekKey(date) {
  const d = new Date(date);
  const satOffset = (d.getDay() + 1) % 7;
  const saturday = new Date(d);
  saturday.setDate(d.getDate() - satOffset);
  return saturday.toISOString().slice(0, 10);
}

/**
 * انتخاب رویدادهای یک روز با اولویت و سقف هفتگی (AC6.2).
 * events: [{type, scheduled_for, dedupe_key}] — pending
 * sentThisWeek: تعداد پیامک‌های ارسال‌شده در هفته‌ی جاری
 * prefs: {checkin_due:bool, inactivity:bool, milestone:bool, quarterly_review:bool}
 */
export function planDailySends(events, { sentThisWeek = 0, prefs = {}, now = Date.now(), maxPerWeek = 2 } = {}) {
  const day = new Date(now);
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const dayEnd = dayStart + 86400000;
  const todays = (events || []).filter((e) => {
    const t = Date.parse(e.scheduled_for);
    return t >= dayStart && t < dayEnd;
  });
  // فیلتر ترجیح کاربر + dedupe
  const seen = new Set();
  const eligible = todays
    .filter((e) => prefs[e.type] !== false)
    .filter((e) => {
      if (seen.has(e.dedupe_key)) return false;
      seen.add(e.dedupe_key);
      return true;
    })
    .sort((a, b) => priorityOf(a.type) - priorityOf(b.type));

  const results = [];
  let sent = sentThisWeek;
  for (const e of eligible) {
    if (results.length >= 1) {
      results.push({ ...e, status: 'skipped', reason: 'one_per_day' });
      continue;
    }
    if (sent >= maxPerWeek) {
      results.push({ ...e, status: 'skipped', reason: 'weekly_cap' });
      continue;
    }
    results.push({ ...e, status: 'send' });
    sent += 1;
  }
  return results;
}

function priorityOf(type) {
  const t = NOTIFICATION_TYPES.find((n) => n.type === type);
  return t ? t.priority : 99;
}

/** نردبان بازگشت: فواصل sms.inactivity_days (۷، ۲۱، ۶۰) و سپس توقف (AC6.5) */
export function inactivityStep(lastLoginAt, now, days = [7, 21, 60], alreadySent = 0) {
  const elapsedDays = (now - lastLoginAt) / 86400000;
  if (alreadySent >= days.length) return null; // توقف دائمی
  const threshold = days[alreadySent];
  if (elapsedDays >= threshold) return { send: true, step: alreadySent + 1, threshold };
  return { send: false, next_in_days: Math.ceil(threshold - elapsedDays) };
}

/** ورود دوباره → شمارنده صفر (AC6.5) */
export function resetInactivityCounter(lastLoginAt, now, alreadySent) {
  const nowMs = typeof now === 'string' ? Date.parse(now) : now;
  const lastMs = typeof lastLoginAt === 'string' ? Date.parse(lastLoginAt) : lastLoginAt;
  return nowMs > lastMs ? 0 : alreadySent;
}

/** طول متن پیامک: تعداد بخش یونیکد (۷۰ + ۶۷…) — ≤ ۲ بخش (STD-6.12) */
export function smsSegments(body) {
  const len = [...body].length;
  if (len <= 70) return 1;
  return Math.ceil(len / 67);
}
