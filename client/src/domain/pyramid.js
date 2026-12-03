// domain/pyramid.js — موتور «هرم جایگاه مالی» (بخش ۵٫۲) — تابع خالص با تست طلایی (AC5.2)
// ارزیابی از پایین به بالا؛ اولین شرط برقرار جایگاه را تعیین می‌کند.

export const PYRAMID_LEVELS = [
  { level: 1, key: 'pyramid.level1', nameKey: 'pyramid.l1.name', descKey: 'pyramid.l1.desc' },
  { level: 2, key: 'pyramid.level2', nameKey: 'pyramid.l2.name', descKey: 'pyramid.l2.desc' },
  { level: 3, key: 'pyramid.level3', nameKey: 'pyramid.l3.name', descKey: 'pyramid.l3.desc' },
  { level: 4, key: 'pyramid.level4', nameKey: 'pyramid.l4.name', descKey: 'pyramid.l4.desc' },
  { level: 5, key: 'pyramid.level5', nameKey: 'pyramid.l5.name', descKey: 'pyramid.l5.desc' },
  { level: 6, key: 'pyramid.level6', nameKey: 'pyramid.l6.name', descKey: 'pyramid.l6.desc' },
  { level: 7, key: 'pyramid.level7', nameKey: 'pyramid.l7.name', descKey: 'pyramid.l7.desc' },
];

/**
 * evaluatePyramid(inputs, params)
 * inputs: خروجی computeCoreInputs + { days_since_checkin, checkin_period_days, freedom: نتیجه‌ی freedomNumber|null, mission_goal_active }
 * خروجی: { level: 1..7|null, status: 'determined'|'unknown'|'stale', reasons: [{key, values}], missing: [labelKey], checks: [...] }
 */
export function evaluatePyramid(inputs, params) {
  const minMonths = params.get('shock.min_months');
  const completeMonths = params.get('shock.complete_months');
  const missing = [];
  const reasons = [];

  // فهرست «داده‌ی کم» — پله حدس زده نمی‌شود (حالت ویژه ۵٫۲)
  if (inputs.income_m === null) missing.push('missing.income');
  if (inputs.expense_m === null) missing.push('missing.expense');
  if (inputs.expense_essential_m === null && inputs.income_m !== null) missing.push('missing.essential');
  if (inputs.debt_service_m === null) missing.push('missing.debtPayment');
  if (inputs.shock_months === null) {
    if (inputs.unvalued_asset_count > 0) missing.push('missing.assetValue');
    else if (inputs.active_asset_count === 0 && !inputs.asset_declared_none) missing.push('missing.assets');
    else if (inputs.essential_base_m === null || inputs.essential_base_m <= 0) missing.push('missing.essential');
    else missing.push('missing.assets');
  }
  if (inputs.investable_usd === null) missing.push('missing.usdRate');

  if (inputs.income_m === null || inputs.expense_m === null || inputs.expense_essential_m === null
    || inputs.debt_service_m === null || inputs.shock_months === null) {
    return {
      level: null, status: 'unknown', reasons: [{ key: 'pyramid.reason.unknown', values: {} }],
      missing, checks: [], inputs, rule_version: params.ruleVersion,
    };
  }

  const income = inputs.income_m;
  const net = inputs.net_flow_m;
  const shock = inputs.shock_months;
  // نرخ نبود → سرمایه‌گذاری ناشناخته؛ سقف پله ۵ (۵٫۲: پله ۵ معیار درونی خودش را دارد)
  const investable = inputs.investable_usd === null ? 0 : inputs.investable_usd;
  const freedomTarget = inputs.freedom && Number.isFinite(inputs.freedom.freedom_target_usd) && inputs.freedom.freedom_target_usd > 0
    ? inputs.freedom.freedom_target_usd : null;
  const missionActive = !!inputs.mission_goal_active;

  let level = null;
  if (income === 0) {
    level = 1;
    reasons.push({ key: 'pyramid.reason.l1', values: {} });
  } else if (net < 0) {
    level = 2;
    reasons.push({ key: 'pyramid.reason.l2', values: { deficit: -net } });
  } else if (shock < minMonths) {
    level = 3;
    reasons.push({ key: 'pyramid.reason.l3', values: { months: shock, min: minMonths } });
  } else if (shock < completeMonths) {
    level = 4;
    reasons.push({ key: 'pyramid.reason.l4', values: { months: shock, complete: completeMonths } });
  } else if (freedomTarget === null || investable < freedomTarget) {
    level = 5;
    reasons.push({ key: 'pyramid.reason.l5', values: {
      months: shock, investable, target: freedomTarget,
    } });
  } else if (!missionActive) {
    level = 6;
    reasons.push({ key: 'pyramid.reason.l6', values: { investable, target: freedomTarget } });
  } else {
    level = 7;
    reasons.push({ key: 'pyramid.reason.l7', values: {} });
  }

  // کهنگی: بیش از stale_factor × دوره از آخرین بررسی (نشان «نیاز به به‌روزرسانی»، نه قطعی)
  let status = 'determined';
  const staleFactor = params.get('checkin.stale_factor');
  const periodDays = inputs.checkin_period_days || 30;
  const daysSince = inputs.days_since_checkin;
  if (daysSince === null || daysSince === undefined) {
    status = 'stale'; // هیچ بررسی‌ای ثبت نشده → داده قطعی نیست
  } else if (daysSince > staleFactor * periodDays) {
    status = 'stale';
    reasons.push({ key: 'pyramid.reason.stale', values: { days: daysSince } });
  }

  return {
    level, status, reasons, missing,
    checks: buildChecks(inputs, params, level),
    inputs, rule_version: params.ruleVersion,
  };
}

/** چک‌لیست معیارهای هر پله برای صفحه‌ی هرم (P5-US8) */
export function buildChecks(inputs, params, currentLevel) {
  const minMonths = params.get('shock.min_months');
  const completeMonths = params.get('shock.complete_months');
  const investable = inputs.investable_usd === null ? null : inputs.investable_usd;
  const freedomTarget = inputs.freedom && Number.isFinite(inputs.freedom.freedom_target_usd) ? inputs.freedom.freedom_target_usd : null;
  return [
    { level: 1, key: 'pyramid.check.l1', ok: inputs.income_m === 0 },
    { level: 2, key: 'pyramid.check.l2', ok: inputs.income_m > 0 && inputs.net_flow_m >= 0 },
    { level: 3, key: 'pyramid.check.l3', ok: inputs.shock_months >= minMonths, values: { months: inputs.shock_months, min: minMonths } },
    { level: 4, key: 'pyramid.check.l4', ok: inputs.shock_months >= completeMonths, values: { months: inputs.shock_months, complete: completeMonths } },
    { level: 5, key: 'pyramid.check.l5', ok: freedomTarget !== null && investable !== null && investable >= freedomTarget, values: { investable, target: freedomTarget } },
    { level: 6, key: 'pyramid.check.l6', ok: !!inputs.mission_goal_active },
    { level: 7, key: 'pyramid.check.l7', ok: !!inputs.mission_goal_active },
  ];
}

/**
 * قاعده‌ی «افت پله» (۵٫۲): افت فقط پس از N ارزیابی متوالی یا بررسی تأییدشده؛ ارتقا فوری.
 * history: [{level, status}] قدیم → جدید. خروجی سطحِ قابل نمایش.
 */
export function applyDropPolicy(displayedLevel, evaluatedLevel, consecutiveDrops, params, checkinConfirmed = false) {
  const N = params.get('pyramid.drop_confirm_evaluations');
  if (evaluatedLevel === null || evaluatedLevel >= displayedLevel) return evaluatedLevel; // ارتقا یا بدون تغییر
  if (checkinConfirmed) return evaluatedLevel;
  if (consecutiveDrops >= N) return evaluatedLevel;
  return displayedLevel; // افت هنوز تأیید نشده
}

/** آیا تغییر پله رخ داده؟ (ثبت رخداد در pyramid_evaluations) */
export function isLevelChange(prev, next) {
  return prev !== null && next !== null && prev !== next;
}
