// domain/jitzon.js — ماشین‌حساب جتیزون (۵٫۶، M4): N = درآمد فعلی ÷ میانگین درآمد ۳ ماه کار جدید

/**
 * N > 1 ← نیاز به تاب‌آوری و ریسک‌پذیری بالا؛ N ≤ 1 ← ریسک کم
 * خروجی: { n, band: 'high'|'low'|'equal', compare_months }
 */
export function jitzon({ current_income_m, new_income_3m_avg, months = 3 }) {
  if (!new_income_3m_avg || new_income_3m_avg <= 0 || current_income_m === null || current_income_m === undefined) {
    return { n: null, band: null, months };
  }
  const n = current_income_m / new_income_3m_avg;
  return {
    n,
    band: n > 1.000001 ? 'high' : n < 0.999999 ? 'low' : 'equal',
    months,
  };
}

/** هشدار بدترین حالت (P11-US6): قصد رها کردن شغل + ضربه‌گیر < حداقل الزامی */
export function worstCaseAlert({ intends_to_quit, shock_months, min_months }) {
  return {
    alert: !!intends_to_quit && (shock_months === null || shock_months < min_months),
    shock_months, min_months,
  };
}
