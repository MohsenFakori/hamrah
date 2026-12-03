// domain/params.js — جدول پارامترها (بخش ۵٫۸)؛ مقدار عددی قواعد فقط از این‌جا (STD-1.3).
// پارامترها تاریخ‌دارند (effective_from/to) و قابل ویرایش توسط ادمین بدون انتشار نسخه.

export const RULE_VERSION = '1.0.0';

/** پیش‌فرض‌های پیشنهادی ۵٫۸ — مقدار اولیه seed جدول parameters */
export const PARAM_DEFAULTS = {
  'shock.min_months': 3,
  'shock.complete_months': 6,
  'shock.essential_avg_periods': 3,
  'freedom.multiplier': 25,
  'freedom.yield_pct': 5,
  'budget.rule.default': { need: 50, want: 30, save: 20 },
  'checkin.default_period': 'monthly',
  'checkin.stale_factor': 2,
  'chart.review_days': 90,
  'chart.leak_audit_valid_days': 90,
  'chart.assets_fresh_days': 45,
  'pyramid.drop_confirm_evaluations': 2,
  'quiz.pass_score_pct': 70,
  'rates.refresh_minutes': 30,
  'sms.max_per_week': 2,
  'sms.quiet_hours': { start: '21:00', end: '09:00' },
  'sms.inactivity_days': [7, 21, 60],
  'otp.length': 6,
  'otp.ttl': 120,
  'otp.attempts': 5,
  'otp.cooldown': 60,
  'session.ttl_options': [1, 7, 30, 0],
  'sync.push_batch_max': 100,
  'income.benchmark.family3_monthly_irt': 65000000000, // ریال (۶۵٬۰۰۰٬۰۰۰ تومان سال ۱۴۰۴) — تاریخ اعتبار در seed
  'app_lock.timeout_s': 60,
  'impulse.hold_hours': 24,
  'entitlement.offline_grace_days': 7,
};

/** واحد دوره‌ی بررسی به روز */
export function checkinPeriodDays(periodKey) {
  switch (periodKey) {
    case 'weekly': return 7;
    case 'monthly': return 30;
    case 'quarterly': return 90;
    default: return 30;
  }
}

/** ساعت سکوت به دقیقه از نیمه‌شب: {start:'21:00', end:'09:00'} */
export function quietHoursMinutes(qh) {
  const toMin = (hhmm) => {
    const [h, m] = String(hhmm).split(':').map(Number);
    return h * 60 + (m || 0);
  };
  return { start: toMin(qh.start), end: toMin(qh.end) };
}

/**
 * منبع خوانش پارامتر: اول مقدار تاریخ‌دارِ فعال از overrides (ادمین)، بعد پیش‌فرض.
 * overrides: [{key, value, effective_from, effective_to}]
 */
export function makeParams(overrides = [], nowISO = null) {
  const now = nowISO ? Date.parse(nowISO) : Date.now();
  const effective = new Map();
  for (const o of overrides) {
    if (o.effective_from && Date.parse(o.effective_from) > now) continue;
    if (o.effective_to && Date.parse(o.effective_to) < now) continue;
    effective.set(o.key, o.value); // آخرین مقدار فعال برنده
  }
  return {
    get(key) {
      if (effective.has(key)) return effective.get(key);
      if (key in PARAM_DEFAULTS) return PARAM_DEFAULTS[key];
      throw new Error('Unknown parameter: ' + key);
    },
    ruleVersion: RULE_VERSION,
  };
}
