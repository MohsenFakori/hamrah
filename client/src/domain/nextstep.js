// domain/nextstep.js — موتور «قدم بعدی» بر پایه‌ی چارت رستگاری مالی (بخش ۵٫۳)
// اولین گره‌ای که «نه» باشد، کارت اصلی قدم بعدی را می‌سازد.
// گره‌ها با پرچم فاز فعال می‌شوند (تا ماژول مربوط ساخته نشده، گره رد می‌شود).

export const NODE_PHASES = { 0: 6, 1: 5, 2: 5, 3: 10, 4: 5, 5: 5, 6: 11 };

/** ساختار گره‌ها: code، شرط بله، عمل پیشنهادی (route + کلید عنوان/دلیل)، snooze مجاز؟ */
const NODES = [
  {
    code: 'checkin_due', order: 0,
    isYes: (s) => s.checkin_fresh,
    route: '/checkin', titleKey: 'next.checkin.title', reasonKey: 'next.checkin.reason',
    lessonRef: 'm1.redemption-chart', snoozeable: true,
  },
  {
    code: 'budget_and_assets', order: 1,
    isYes: (s) => s.has_income_and_expense && s.has_asset_or_declared && s.has_budget,
    route: '/quick-add', titleKey: 'next.node1.title', reasonKey: 'next.node1.reason',
    lessonRef: 'm1.redemption-chart', snoozeable: true,
  },
  {
    code: 'shock_absorber', order: 2,
    isYes: (s) => s.shock_months !== null && s.shock_months >= s.shock_min_months,
    route: '/shock', titleKey: 'next.node2.title', reasonKey: 'next.node2.reason',
    lessonRef: 'm1.why-shock', snoozeable: false, // گره‌ی ۲ قابل «بعداً» کردن دائمی نیست
  },
  {
    code: 'leak_audit', order: 3,
    isYes: (s) => s.leak_audit_fresh,
    route: '/tools/leak-audit', titleKey: 'next.node3.title', reasonKey: 'next.node3.reason',
    lessonRef: 'm3.leaks', snoozeable: true,
  },
  {
    code: 'assets_fresh', order: 4,
    isYes: (s) => s.assets_fresh,
    route: '/assets', titleKey: 'next.node4.title', reasonKey: 'next.node4.reason',
    snoozeable: true,
  },
  {
    code: 'goal_set', order: 5,
    isYes: (s) => s.active_goal_count > 0,
    route: '/goals', titleKey: 'next.node5.title', reasonKey: 'next.node5.reason',
    snoozeable: true,
  },
  {
    code: 'income_enough', order: 6,
    isYes: (s) => s.net_flow_m !== null && s.net_flow_m >= s.goals_monthly_needed,
    route: '/tools/income-plan', titleKey: 'next.node6.title', reasonKey: 'next.node6.reason',
    lessonRef: 'm4.intro', snoozeable: true,
  },
];

const ALL_DONE = {
  code: 'all_done', order: 99,
  route: '/pyramid', titleKey: 'next.done.title', reasonKey: 'next.done.reason',
  lessonRef: null, snoozeable: true,
};

/**
 * nextStep(state, params, opts)
 * state: {
 *   checkin_fresh, has_income_and_expense, node1_needs_assets, has_asset_or_declared,
 *   has_budget (فاز ۱۰+), shock_months, shock_min_months, leak_audit_fresh,
 *   assets_fresh, active_goal_count, net_flow_m, goals_monthly_needed
 * }
 * opts.activePhases: مجموعه‌ی فازهای فعال (پیش‌فرض همه — بیلد نهایی)؛ opts.snoozedUntil
 */
export function nextStep(state, params, opts = {}) {
  const activePhases = opts.activePhases || new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  const snoozed = opts.snoozed || {};
  const now = opts.now !== undefined ? opts.now : Date.now();

  for (const node of NODES) {
    const phase = NODE_PHASES[node.order];
    if (!activePhases.has(phase)) continue; // گره غیرفعال → رد می‌شود
    let yes;
    try { yes = node.isYes(state); } catch { yes = false; }
    if (yes) continue;
    // «بعداً»: کارتِ سپرده‌شده به بعد، فعلاً نمایش داده نمی‌شود؛ گره بعدی ارزیابی می‌شود
    if (node.snoozeable && snoozed[node.code] && now < snoozed[node.code]) continue;
    return { ...node, snoozed: false, cta: node.route };
  }
  return { ...ALL_DONE, snoozed: false, cta: ALL_DONE.route };
}

/** جمع پس‌انداز ماهانه‌ی لازم اهداف فعال (برای گره ۶) */
export function goalsMonthlyNeeded(goals, monthsLeft = null) {
  let total = 0;
  for (const g of goals || []) {
    if (g.status !== 'active') continue;
    if (g.monthly_plan_amount !== null && g.monthly_plan_amount !== undefined) {
      total += g.monthly_plan_amount;
    } else if (g.target_amount && g.target_date) {
      const months = Math.max(1, monthsLeft || 12);
      total += Math.ceil(g.target_amount / months);
    }
  }
  return total;
}
