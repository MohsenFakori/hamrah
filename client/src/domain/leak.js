// domain/leak.js — نشتی‌گیری (M3، فاز ۱۰) — توابع خالص

/** جمع صرفه‌جویی ماهانه‌ی برآوردی یافته‌ها با action ≠ keep */
export function monthlySavingEstimate(findings) {
  return (findings || [])
    .filter((f) => f.action === 'cancel' || f.action === 'reduce')
    .reduce((sum, f) => sum + (f.amount_monthly || 0), 0);
}

/** آیا جلسه‌ی نشتی‌گیری اخیر معتبر است (گره ۳ چارت)؟ */
export function isLeakAuditFresh(lastAudit, params, nowISO) {
  if (!lastAudit || lastAudit.status !== 'completed' || !lastAudit.completed_at) return false;
  const validDays = params.get('chart.leak_audit_valid_days');
  const elapsed = (Date.parse(nowISO || new Date().toISOString()) - Date.parse(lastAudit.completed_at)) / 86400000;
  return elapsed <= validDays;
}

/** فیلترهای پیشنهادی اولیه‌ی جریان نشتی‌گیری (P10-US3) */
export const LEAK_KINDS = [
  { kind: 'subscription', key: 'leak.kind.subscription' },
  { kind: 'useless_bill', key: 'leak.kind.uselessBill' },
  { kind: 'impulse', key: 'leak.kind.impulse' },
  { kind: 'lifestyle_inflation', key: 'leak.kind.lifestyle' },
  { kind: 'other', key: 'leak.kind.other' },
];

export const LEAK_ACTIONS = [
  { action: 'cancel', key: 'leak.action.cancel' },
  { action: 'reduce', key: 'leak.action.reduce' },
  { action: 'keep', key: 'leak.action.keep' },
];

/** وضعیت مهلت فهرست صبر (P10-US4) */
export function impulseHoldState(hold, now = Date.now()) {
  if (!hold || hold.decision !== 'pending') return 'decided';
  return hold.hold_until > now ? 'waiting' : 'ready';
}
