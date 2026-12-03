// domain/freedom.js — «عدد آزادی مالی» (بخش ۵٫۵) — تابع خالص
// annual_expense_usd = (expense_m + debt_service_m) × 12 ÷ usd_rate
// freedom_target_usd = annual × multiplier (پیش‌فرض ۲۵)
// passive_income_usd = investable × yield_pct/100 (پیش‌فرض ۵٪)
// coverage_ratio = passive ÷ annual (در هدف = ۱٫۲۵)

/**
 * freedomNumber({ expense_m, debt_service_m, investable_usd, usd_rate }, params)
 * همه‌ی مبالغ ریال/دلار. خروجی null-safe: اگر ورودی لازم نبود مقادیر null.
 */
export function freedomNumber({ expense_m, debt_service_m, investable_usd, usd_rate }, params) {
  const multiplier = params.get('freedom.multiplier');
  const yieldPct = params.get('freedom.yield_pct');
  const out = {
    annual_expense_usd: null,
    freedom_target_usd: null,
    passive_income_usd: null,
    coverage_ratio: null,
    freedom_progress: null,
    multiplier, yield_pct: yieldPct,
  };
  if (expense_m === null || expense_m === undefined || debt_service_m === null || debt_service_m === undefined) return out;
  if (!usd_rate || usd_rate <= 0) return out;
  const annual = ((expense_m + debt_service_m) * 12) / usd_rate;
  out.annual_expense_usd = annual;
  out.freedom_target_usd = annual * multiplier;
  if (investable_usd !== null && investable_usd !== undefined) {
    out.passive_income_usd = (investable_usd * yieldPct) / 100;
    out.coverage_ratio = annual > 0 ? out.passive_income_usd / annual : null;
    out.freedom_progress = out.freedom_target_usd > 0 ? investable_usd / out.freedom_target_usd : null;
  }
  return out;
}

/** شبیه‌ساز «چه می‌شود اگر»: تغییر هزینه‌ی ماهانه ± درصد (P7-US5-ه) */
export function freedomWhatIf({ expense_m, debt_service_m, investable_usd, usd_rate }, expenseDeltaPct, params) {
  const scaled = expense_m * (1 + expenseDeltaPct / 100);
  return freedomNumber({ expense_m: scaled, debt_service_m, investable_usd, usd_rate }, params);
}
