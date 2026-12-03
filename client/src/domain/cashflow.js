// domain/cashflow.js — تجمیع درآمد/هزینه/بدهی و نرمال‌سازی ماهانه (بخش ۵٫۱)
// همه‌ی مبالغ ریال صحیح (STD-2.2). توابع خالص.

/** نرمال‌سازی مبلغ دوره‌ای به ماه (weekly: ×52/12، quarterly: ÷3، yearly: ÷12) */
export function normalizeToMonthly(amountIRR, frequency) {
  switch (frequency) {
    case 'weekly': return Math.round((amountIRR * 52) / 12);
    case 'monthly': return Math.round(amountIRR);
    case 'quarterly': return Math.round(amountIRR / 3);
    case 'yearly': return Math.round(amountIRR / 12);
    default: return Math.round(amountIRR);
  }
}

/**
 * جمع آیتم‌های فعال cashflow به ماه با تفکیک kind و nature.
 * items: [{kind:'income'|'expense', amount, currency, frequency, nature, is_active, cashflow currency}]
 * خروجی: { income_m, expense_m, essential_m, want_m, saving_m } (ریال)
 * اقساط بدهی در expense نمی‌آید (قاعده‌ی داده ۵٫۱).
 */
export function aggregateCashflow(items) {
  const acc = { income_m: 0, expense_m: 0, essential_m: 0, want_m: 0, saving_m: 0, has_income_item: false, has_expense_item: false, has_essential: false };
  for (const it of items || []) {
    if (it.is_active === false) continue;
    const m = normalizeToMonthly(it.amount || 0, it.frequency || 'monthly');
    if (it.kind === 'income') {
      acc.income_m += m;
      acc.has_income_item = true;
    } else {
      acc.expense_m += m;
      acc.has_expense_item = true;
      if (it.nature === 'essential') { acc.essential_m += m; acc.has_essential = true; }
      else if (it.nature === 'want') acc.want_m += m;
      else if (it.nature === 'saving') acc.saving_m += m;
    }
  }
  return acc;
}

/** جمع قسط ماهانه‌ی بدهی‌های فعال؛ null اگر بدهی فعال بدون قسط تعریف‌شده باشد (ورودی ناقص) */
export function aggregateDebtService(debts) {
  let total = 0;
  let hasActive = false;
  let missing = false;
  for (const d of debts || []) {
    if (d.status === 'paid_off' || d.is_deleted) continue;
    hasActive = true;
    const p = d.monthly_payment;
    if (p === null || p === undefined) { missing = true; continue; }
    total += p;
  }
  if (hasActive && missing) return null;
  return total; // بدون بدهی فعال = 0
}

/**
 * هزینه‌ی ضروری «پایدار»: میانگین essential_avg_periods دوره‌ی اخیر از بررسی‌ها؛
 * اگر بررسی‌ای نیست، مقدار جاری آیتم‌ها. مقدار null قابل قبول (نامشخص).
 */
export function essentialStable(currentEssential, checkinHistory, avgPeriods = 3) {
  const history = (checkinHistory || [])
    .filter((c) => c.status === 'completed' && Number.isFinite(c.expense_essential_monthly))
    .slice(-avgPeriods)
    .map((c) => c.expense_essential_monthly);
  if (history.length === 0) return currentEssential;
  const sum = history.reduce((a, b) => a + b, 0);
  return Math.round(sum / history.length);
}

/** ورودی‌های محاسبه‌ی هرم از داده‌ی خام (۵٫۱) — ریال */
export function computeCoreInputs({ cashflowItems, debts, assets, checkins, usdRate, params, assetDeclaredNone = false }) {
  const cf = aggregateCashflow(cashflowItems);
  const debt_service_m = aggregateDebtService(debts);
  const essential_current = cf.has_essential ? cf.essential_m : null;
  const essential_m = essentialStable(essential_current, checkins, params.get('shock.essential_avg_periods'));
  const income_m = cf.has_income_item ? cf.income_m : null;
  const expense_m = cf.has_expense_item ? cf.expense_m : null;

  // دارایی‌ها: آخرین ارزش هر دارایی — داراییِ ثبت‌شده بدون ارزش = داده‌ی ناقص
  const activeAssets = (assets || []).filter((a) => !a.is_archived && !a.is_deleted);
  const valuedAssets = activeAssets.filter((a) => a.last_value !== null && a.last_value !== undefined);
  const allValued = activeAssets.length > 0 && valuedAssets.length === activeAssets.length;
  let shock_balance = 0;
  let investable_usd = null;
  let has_shock_asset = false;
  let has_investable_asset = false;
  let last_valued_on = null;
  for (const a of valuedAssets) {
    if (a.last_valued_on && (!last_valued_on || a.last_valued_on > last_valued_on)) last_valued_on = a.last_valued_on;
    if (a.role === 'shock_absorber') { shock_balance += a.last_value; has_shock_asset = true; }
    if (a.role === 'investable') has_investable_asset = true;
  }
  // ارزش دلاری دارایی‌های سرمایه‌ای (نیازمند نرخ)
  if (usdRate) {
    investable_usd = 0;
    for (const a of valuedAssets) {
      if (a.role !== 'investable') continue;
      investable_usd += a.currency === 'USD' ? a.last_value : a.last_value / usdRate;
    }
  } else if (has_investable_asset) {
    investable_usd = null; // نرخ نیست؛ در هرم به‌صورت ناشناخته رفتار می‌کند (سقف پله ۵)
  }

  const net_flow_m = income_m !== null && expense_m !== null && debt_service_m !== null
    ? income_m - expense_m - debt_service_m
    : null;
  const essential_base_m = essential_m !== null && debt_service_m !== null
    ? essential_m + debt_service_m
    : null;

  // ضربه‌گیر: داده کامل = همه‌ی دارایی‌ها ارزش‌گذاری شده (یا اعلام «دارایی ندارم»)
  const shockDataKnown = (allValued || (activeAssets.length === 0 && assetDeclaredNone));
  const shock_months = essential_base_m !== null && essential_base_m > 0 && shockDataKnown
    ? shock_balance / essential_base_m
    : null;

  return {
    income_m, expense_m, expense_essential_m: essential_m, debt_service_m, net_flow_m,
    essential_base_m, shock_balance, shock_months,
    investable_usd, usd_rate: usdRate || null,
    has_income_item: cf.has_income_item, has_expense_item: cf.has_expense_item,
    has_essential: cf.has_essential, active_asset_count: activeAssets.length,
    unvalued_asset_count: activeAssets.length - valuedAssets.length,
    has_shock_asset, has_investable_asset, asset_declared_none: assetDeclaredNone,
    last_valued_on, rule_version: params.ruleVersion,
  };
}
