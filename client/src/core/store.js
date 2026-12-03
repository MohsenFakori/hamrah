// core/store.js — وضعیت مرکزی اپ: تنظیمات، داده‌های کش‌شده، نتیجه‌ی موتورها (هرم/قدم بعدی/آزادی)
// UI فقط این را می‌خواند؛ تغییر از طریق Repository و رویدادها (STD-1.1).
import { Events, EV } from './events.js';
import { SettingsStore } from '../data/settings-store.js';
import { Repo } from '../data/repository.js';
import { makeParams, checkinPeriodDays, RULE_VERSION } from '../domain/params.js';
import { computeCoreInputs } from '../domain/cashflow.js';
import { evaluatePyramid, applyDropPolicy, PYRAMID_LEVELS, isLevelChange } from '../domain/pyramid.js';
import { nextStep, goalsMonthlyNeeded } from '../domain/nextstep.js';
import { freedomNumber } from '../domain/freedom.js';
import { isLeakAuditFresh } from '../domain/leak.js';
import { effectiveRate } from '../domain/rates.js';
import { uuidv7 } from '../utils/uuid.js';
import { daysBetween, todayISO } from '../utils/calendar.js';
import { FEATURES, TIPS, TRAININGS, LIBRARY } from '../data/content.js';

const state = {
  ready: false,
  settings: SettingsStore.getSettings(),
  profile: SettingsStore.getProfile(),
  auth: SettingsStore.getAuth(),
  params: makeParams(),
  rates: { USD_IRT: null, GOLD_18G_IRT: null },
  stores: {}, // کش همه‌ی پوشه‌ها
  coreInputs: null,
  pyramid: null,
  displayedLevel: null,
  consecutiveDrops: 0,
  freedom: null,
  next: null,
  edu: { completedLessons: new Set(), passedQuizzes: new Set(), unlockedFeatures: new Set(), entitlements: new Set(), lessonProgress: {} },
  assetDeclaredNone: false,
};

function lastCheckin() {
  const list = (state.stores.checkins || []).filter((c) => c.status === 'completed');
  return list.length ? list[list.length - 1] : null;
}

export const Store = {
  get state() { return state; },
  get settings() { return state.settings; },
  get profile() { return state.profile; },
  get auth() { return state.auth; },
  get unit() { return state.settings.display_unit || 'toman'; },
  get calendar() { return state.settings.calendar || 'jalali'; },
  params: () => state.params,

  /** بارگذاری اول و بازمحاسبه */
  async load() {
    state.settings = SettingsStore.getSettings();
    state.profile = SettingsStore.getProfile();
    state.auth = SettingsStore.getAuth();
    // پارامترها از «سرور» (config) — کش آفلاین
    let paramRows = [];
    try {
      const cfg = await Repo.server.call('GET', '/config', {});
      if (cfg.status === 200) paramRows = cfg.data.parameters || [];
    } catch { /* آفلاین: پیش‌فرض‌ها */ }
    state.params = makeParams(paramRows);
    state.rates = await Repo.getRates();
    // کش پوشه‌ها
    for (const store of ['cashflow_items', 'transactions', 'assets', 'debts', 'goals', 'checkins', 'shock_absorber_plans', 'pyramid_evaluations', 'next_step_states', 'user_lesson_progress', 'user_quiz_attempts', 'user_feature_unlocks', 'user_entitlements', 'beliefs', 'budgets', 'leak_audits', 'leak_findings', 'impulse_holds', 'joy_items', 'income_plans', 'income_plan_steps', 'readiness_items', 'portfolio_targets', 'investment_checklist_items', 'profit_rules', 'tool_runs', 'commitment_pledges', 'notification_preferences', 'kv']) {
      state.stores[store] = await Repo.local.getAll(store);
    }
    // اعلام «دارایی ندارم» (kv)
    const kvNone = (state.stores.kv || []).find((k) => k.id === 'asset_declared_none');
    state.assetDeclaredNone = !!(kvNone && kvNone.value);
    this.recomputeEdu();
    this.recompute();
    state.ready = true;
    Events.emit(EV.DATA_CHANGED, { store: '*', op: 'load' });
  },

  /** بازمحاسبه‌ی موتورها پس از هر تغییر (با debounce از فراخوان) */
  recompute() {
    const params = state.params;
    // اعلام «دارایی ندارم» از kv (با هر تغییر داده بازخوانی می‌شود)
    const kvNone = (state.stores.kv || []).find((k) => k.id === 'asset_declared_none' && !k.deleted_at);
    state.assetDeclaredNone = !!(kvNone && kvNone.value);
    const checkins = (state.stores.checkins || []).filter((c) => c.status === 'completed').sort((a, b) => String(a.completed_at).localeCompare(String(b.completed_at)));
    const usdRate = state.rates.USD_IRT ? state.rates.USD_IRT.value : null;
    const inputs = computeCoreInputs({
      cashflowItems: state.stores.cashflow_items || [],
      debts: (state.stores.debts || []).filter((d) => !d.deleted_at),
      assets: (state.stores.assets || []).filter((a) => !a.deleted_at && !a.is_archived),
      checkins,
      usdRate,
      params,
      assetDeclaredNone: state.assetDeclaredNone,
    });
    const freedom = freedomNumber({ expense_m: inputs.expense_m, debt_service_m: inputs.debt_service_m, investable_usd: inputs.investable_usd, usd_rate: usdRate }, params);
    const lc = lastCheckin();
    const periodDays = checkinPeriodDays(state.settings.checkin_period || params.get('checkin.default_period'));
    const daysSince = lc && lc.completed_at ? daysBetween(String(lc.completed_at).slice(0, 10), todayISO()) : null;
    const missionGoal = (state.stores.goals || []).find((g) => g.kind === 'mission' && g.status === 'active' && !g.deleted_at && (g.target_amount || 0) > 0);
    const pyramid = evaluatePyramid({ ...inputs, checkin_period_days: periodDays, days_since_checkin: daysSince, freedom, mission_goal_active: !!missionGoal }, params);
    // سیاست افت پله
    if (state.displayedLevel === null || state.displayedLevel === undefined) state.displayedLevel = pyramid.level;
    else if (pyramid.level !== null) {
      if (pyramid.level < state.displayedLevel) state.consecutiveDrops += 1;
      else state.consecutiveDrops = 0;
      state.displayedLevel = applyDropPolicy(state.displayedLevel, pyramid.level, state.consecutiveDrops, params, !!lc && daysSince !== null && daysSince <= 3);
    }
    // ثبت ارزیابی فقط هنگام تغییر پله (فاز ۵)
    const lastEval = (state.stores.pyramid_evaluations || []).slice(-1)[0];
    if (pyramid.level !== null && isLevelChange(lastEval ? lastEval.level : null, pyramid.level)) {
      const evalRec = {
        id: uuidv7(), entity_type: 'pyramid_evaluations',
        evaluated_at: new Date().toISOString(), level: pyramid.level, status: pyramid.status,
        reasons: pyramid.reasons, inputs: { income_m: inputs.income_m, expense_m: inputs.expense_m, expense_essential_m: inputs.expense_essential_m, debt_service_m: inputs.debt_service_m, shock_months: inputs.shock_months, investable_usd: inputs.investable_usd },
        rule_version: RULE_VERSION, rate_snapshot_id: state.rates.USD_IRT ? state.rates.USD_IRT.id : null,
      };
      state.stores.pyramid_evaluations.push(evalRec);
      Repo.put('pyramid_evaluations', evalRec, { noSync: false });
      if (pyramid.level > (lastEval ? lastEval.level : 0)) {
        Events.emit(EV.TOAST, { message: 'pyramid.levelUp', type: 'success', values: { level: PYRAMID_LEVELS[pyramid.level - 1].nameKey } });
      }
    }
    // قدم بعدی
    const leakAudit = (state.stores.leak_audits || []).filter((a) => a.status === 'completed').sort((a, b) => String(b.completed_at).localeCompare(String(a.completed_at)))[0];
    const budget = (state.stores.budgets || []).find((b) => b.status === 'active' && !b.deleted_at);
    const lastValued = inputs.last_valued_on;
    const assetsFresh = lastValued ? daysBetween(lastValued, todayISO()) <= params.get('chart.assets_fresh_days') : false;
    const hasAnyData = inputs.has_income_item || inputs.has_expense_item || inputs.active_asset_count > 0;
    // کاربر تازه بدون داده: نیازی به بررسی نیست (گره ۰ رد می‌شود تا داده ثبت شود)
    const checkinFresh = hasAnyData ? (daysSince !== null && daysSince <= periodDays) : true;
    const snoozed = {};
    for (const ns of state.stores.next_step_states || []) {
      if (ns.snoozed_until) snoozed[ns.node_code] = Date.parse(ns.snoozed_until);
    }
    const ns = nextStep({
      checkin_fresh: checkinFresh,
      has_income_and_expense: inputs.has_income_item && inputs.has_expense_item,
      has_asset_or_declared: inputs.active_asset_count > 0 || state.assetDeclaredNone,
      has_budget: !!budget,
      shock_months: inputs.shock_months,
      shock_min_months: params.get('shock.min_months'),
      leak_audit_fresh: isLeakAuditFresh(leakAudit, params, new Date().toISOString()),
      assets_fresh: assetsFresh || inputs.active_asset_count === 0,
      active_goal_count: (state.stores.goals || []).filter((g) => g.status === 'active' && !g.deleted_at).length,
      net_flow_m: inputs.net_flow_m,
      goals_monthly_needed: goalsMonthlyNeeded((state.stores.goals || []).filter((g) => !g.deleted_at)),
    }, params, { snoozed });

    state.coreInputs = inputs;
    state.freedom = freedom;
    state.pyramid = pyramid;
    state.next = ns;
  },

  recomputeEdu() {
    const completed = new Set();
    const progress = {};
    for (const p of state.stores.user_lesson_progress || []) {
      progress[p.lesson_id] = p;
      if (p.status === 'completed') completed.add(p.lesson_id);
    }
    const passed = new Set();
    for (const a of state.stores.user_quiz_attempts || []) {
      if (a.passed) passed.add(a.quiz_id);
    }
    const unlocked = new Set((state.stores.user_feature_unlocks || []).map((u) => u.feature_key));
    const entitlements = new Set();
    for (const e of state.stores.user_entitlements || []) {
      if (!e.expires_at || Date.parse(e.expires_at) + 7 * 86400000 > Date.now()) entitlements.add(e.entitlement_key);
    }
    state.edu = { completedLessons: completed, passedQuizzes: passed, unlockedFeatures: unlocked, entitlements, lessonProgress: progress };
  },

  featureStatus(featureKey) {
    const feature = FEATURES.find((f) => f.key === featureKey);
    if (!feature) return { status: 'unlocked', via: 'unknown' };
    const { evaluateFeature } = this._gate;
    return evaluateFeature(feature, { ...state.edu, pyramidLevel: state.displayedLevel });
  },

  tipFor(featureKey) {
    return TIPS.find((tip) => tip.feature_key === featureKey) || null;
  },

  trainingBySlug(slug) {
    return TRAININGS.find((tr) => tr.slug === slug) || LIBRARY.find((tr) => tr.slug === slug) || null;
  },

  saveSettings(patch) {
    state.settings = SettingsStore.saveSettings(patch);
    Events.emit(EV.SETTINGS, { patch });
    this.recompute();
  },

  async reloadStore(store) {
    state.stores[store] = await Repo.local.getAll(store);
  },
};

// import دیرهنگام برای جلوگیری از وابستگی دایره‌ای (featuregate ← domain خالص است؛ امن)
import { evaluateFeature } from '../domain/featuregate.js';
Store._gate = { evaluateFeature };

// تازه‌سازی نرخ‌ها در state پس از refresh (بدون نیاز به reload)
Events.on(EV.RATES, async () => {
  state.rates = await Repo.getRates();
  if (state.ready) Store.recompute();
});

// بازمحاسبه‌ی خودکار با رویدادها
let recomputeTimer = null;
Events.on(EV.DATA_CHANGED, async ({ store }) => {
  if (!state.ready) return;
  if (store && store !== '*') await Store.reloadStore(store);
  clearTimeout(recomputeTimer);
  recomputeTimer = setTimeout(() => { Store.recomputeEdu(); Store.recompute(); }, 120);
});
Events.on(EV.SETTINGS, () => { Store.recompute(); });
