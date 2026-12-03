// domain/shock.js — نردبان ضربه‌گیر (بخش ۵٫۴) — تابع خالص

export const LADDER_STAGES = [
  { stage: 1, days: 7, key: 'shock.stage1' },
  { stage: 2, days: 30, key: 'shock.stage2' },
  { stage: 3, days: 90, key: 'shock.stage3', required: true }, // حداقل الزامی
  { stage: 4, days: 180, key: 'shock.stage4' },
];

/**
 * نردبان با مبالغ؛ مبلغ هر مرحله = روز ÷ ۳۰ × essential_base_m
 */
export function shockLadder(essentialBaseIRR, params) {
  const completeMonths = params.get('shock.complete_months');
  return LADDER_STAGES.map((s) => ({
    ...s,
    months: s.days / 30,
    amount: Math.round((s.days / 30) * essentialBaseIRR),
    is_complete_stage: s.days >= completeMonths * 30,
  }));
}

/** وضعیت هر مرحله نسبت به مانده‌ی فعلی ضربه‌گیر */
export function ladderProgress(shockBalanceIRR, essentialBaseIRR, params) {
  const stages = shockLadder(essentialBaseIRR, params);
  return stages.map((s) => ({
    ...s,
    reached: shockBalanceIRR >= s.amount,
    progress: s.amount > 0 ? Math.min(1, shockBalanceIRR / s.amount) : 0,
  }));
}

/** مرحله‌ی هدف کاربر = کوچک‌ترین مرحله‌ی هنوز نرسیده (یا مرحله‌ی آخر اگر همه رسیده) */
export function currentTargetStage(shockBalanceIRR, essentialBaseIRR, params) {
  const progress = ladderProgress(shockBalanceIRR, essentialBaseIRR, params);
  const next = progress.find((s) => !s.reached);
  return next || progress[progress.length - 1];
}

/**
 * پیشنهاد هوشمند مرحله‌ی شروع (D3) بر اساس نسبت پس‌انداز فعلی به هزینه.
 * savingsRatio = جریان خالص ماهانه ÷ هزینه‌ی ماهانه.
 */
export function suggestStartStage(savingsRatio) {
  if (!Number.isFinite(savingsRatio) || savingsRatio <= 0) return 1; // ۷ روز — قدم کوچک
  if (savingsRatio >= 0.5) return 3; // پردرآمد/پس‌انداز قوی → شروع از حداقل الزامی (۹۰ روز)
  if (savingsRatio >= 0.2) return 2; // ۳۰ روز
  return 1;
}

/** پیام موفقیت مرحله بدون اغراق + قدم بعدی */
export function stageCompletedMessage(stageKey) {
  return { key: 'shock.stageDone', values: { stage: stageKey } };
}
