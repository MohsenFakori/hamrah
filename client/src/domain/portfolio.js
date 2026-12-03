// domain/portfolio.js — سبد هدف سرمایه‌گذاری و انحراف (M5، فاز ۱۲) — توابع خالص

/** اعتبارسنجی مجموع درصدها ≤ ۱۰۰ (AC12.1) */
export function validateTargets(targets) {
  const total = (targets || []).reduce((s, t) => s + (t.target_pct || 0), 0);
  const errors = [];
  for (const t of targets || []) {
    if (t.target_pct < 0 || t.target_pct > 100) errors.push({ key: 'invest.targetRange', class: t.asset_class });
    if (t.tolerance_pct !== undefined && (t.tolerance_pct < 0 || t.tolerance_pct > 100)) {
      errors.push({ key: 'invest.toleranceRange', class: t.asset_class });
    }
  }
  if (total > 100) errors.push({ key: 'invest.sumOver100', values: { total } });
  return { total, valid: errors.length === 0 && total <= 100, errors };
}

/**
 * مقایسه‌ی سبد هدف با ترکیب واقعی (فقط دارایی‌های نقش سرمایه‌ای).
 * actual: [{asset_class, value}] — ارزش ریالی؛ خروجی انحراف هر کلاس.
 */
export function deviation(targets, actual) {
  const totalActual = (actual || []).reduce((s, a) => s + (a.value || 0), 0);
  const actualMap = new Map();
  for (const a of actual || []) actualMap.set(a.asset_class, (actualMap.get(a.asset_class) || 0) + (a.value || 0));
  return (targets || []).map((t) => {
    const value = actualMap.get(t.asset_class) || 0;
    const actualPct = totalActual > 0 ? Math.round((value / totalActual) * 1000) / 10 : 0; // گرد به ۰٫۱ برای پایداری عددی
    const diff = totalActual > 0 ? Math.round((actualPct - t.target_pct) * 10) / 10 : null;
    const tolerance = t.tolerance_pct ?? 5;
    return {
      asset_class: t.asset_class,
      target_pct: t.target_pct,
      actual_pct: actualPct,
      value,
      diff,
      out_of_range: diff !== null && Math.abs(diff) > tolerance + 1e-9,
    };
  });
}

/** چک‌لیست پیش از سرمایه‌گذاری — موارد خودکار از داده‌ی هسته (P12-US2) */
export function investmentChecklist(inputs, params) {
  const minMonths = params.get('shock.min_months');
  return [
    {
      item_key: 'shock_complete', mode: 'auto',
      ok: inputs.shock_months !== null && inputs.shock_months >= minMonths,
      reasonKey: 'invest.check.shock', values: { months: inputs.shock_months, min: minMonths },
    },
    {
      item_key: 'no_expensive_debt', mode: 'auto',
      ok: !inputs.has_high_cost_debt,
      reasonKey: 'invest.check.debt',
    },
    {
      item_key: 'goal_defined', mode: 'auto',
      ok: inputs.has_investment_goal,
      reasonKey: 'invest.check.goal',
    },
  ];
}

/** آستانه‌ی سیو سود فعال شده؟ (با به‌روزرسانی ارزش دارایی) */
export function profitRuleTriggered(rule, currentValue, basisValue) {
  if (!rule || !rule.is_active || !basisValue || basisValue <= 0) return false;
  const growthPct = ((currentValue - basisValue) / basisValue) * 100;
  return growthPct >= rule.trigger_pct;
}
