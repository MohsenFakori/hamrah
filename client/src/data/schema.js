// data/schema.js — تعریف موجودیت‌های محلی (فاز ۲ «فهرست جامع موجودیت‌ها»)، دسته‌های سیستمی و داده‌ی ماک
import { uuidv7 } from '../utils/uuid.js';

export const SCHEMA_VERSION = 1;

/** پوشه‌های داده‌ی IndexedDB (policy همگام از domain/merge.js) */
export const STORES = [
  'cashflow_items', 'transactions', 'assets', 'asset_valuations', 'debts', 'debt_balance_snapshots',
  'categories', 'shock_absorber_plans', 'goals', 'pyramid_evaluations', 'next_step_states',
  'checkins', 'notification_preferences', 'user_lesson_progress', 'user_quiz_attempts',
  'user_feature_unlocks', 'commitment_pledges', 'tool_runs', 'beliefs', 'belief_actions',
  'budgets', 'budget_lines', 'leak_audits', 'leak_findings', 'impulse_holds', 'joy_items',
  'income_plans', 'income_plan_steps', 'readiness_items', 'portfolio_targets',
  'investment_checklist_items', 'profit_rules', 'user_entitlements', 'rates', 'kv', 'outbox', 'sync_meta', 'recycle_bin',
];

/** ستون‌های مشترک موجودیت‌های همگام (STD-2.5) */
export function newSyncEntity(entityType, fields, deviceId) {
  const now = new Date().toISOString();
  return {
    id: uuidv7(),
    entity_type: entityType,
    ...fields,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    version: 1,
    last_device_id: deviceId,
  };
}

/** دسته‌های از پیش ساخته‌شده (P5-US3) — labelKey ها از labels */
export const SEED_CATEGORIES = [
  { key: 'cat.salary', kind: 'income', nature: null, icon: 'briefcase', isSystem: true },
  { key: 'cat.freelance', kind: 'income', nature: null, icon: 'laptop', isSystem: true },
  { key: 'cat.business', kind: 'income', nature: null, icon: 'store', isSystem: true },
  { key: 'cat.rent-income', kind: 'income', nature: null, icon: 'home', isSystem: true },
  { key: 'cat.other-income', kind: 'income', nature: null, icon: 'plus-circle', isSystem: true },
  { key: 'cat.housing', kind: 'expense', nature: 'essential', icon: 'home', isSystem: true },
  { key: 'cat.utilities', kind: 'expense', nature: 'essential', icon: 'zap', isSystem: true },
  { key: 'cat.groceries', kind: 'expense', nature: 'essential', icon: 'shopping-basket', isSystem: true },
  { key: 'cat.transport', kind: 'expense', nature: 'essential', icon: 'car', isSystem: true },
  { key: 'cat.health', kind: 'expense', nature: 'essential', icon: 'heart-pulse', isSystem: true },
  { key: 'cat.debt-payment', kind: 'expense', nature: 'essential', icon: 'credit-card', isSystem: true },
  { key: 'cat.phone', kind: 'expense', nature: 'essential', icon: 'smartphone', isSystem: true },
  { key: 'cat.dining', kind: 'expense', nature: 'want', icon: 'utensils', isSystem: true },
  { key: 'cat.entertainment', kind: 'expense', nature: 'want', icon: 'clapperboard', isSystem: true },
  { key: 'cat.shopping', kind: 'expense', nature: 'want', icon: 'shopping-bag', isSystem: true },
  { key: 'cat.travel', kind: 'expense', nature: 'want', icon: 'plane', isSystem: true },
  { key: 'cat.education', kind: 'expense', nature: 'want', icon: 'graduation-cap', isSystem: true },
  { key: 'cat.subscription', kind: 'expense', nature: 'want', icon: 'repeat', isSystem: true },
  { key: 'cat.saving', kind: 'expense', nature: 'saving', icon: 'piggy-bank', isSystem: true },
  { key: 'cat.invest', kind: 'expense', nature: 'saving', icon: 'trending-up', isSystem: true },
];

/** کلاس‌ها و نقش‌های دارایی (P5-US4) */
export const ASSET_CLASSES = [
  { key: 'cash', labelKey: 'asset.class.cash', icon: 'banknote' },
  { key: 'bank', labelKey: 'asset.class.bank', icon: 'landmark' },
  { key: 'gold', labelKey: 'asset.class.gold', icon: 'circle-dot', hasQuantity: true },
  { key: 'currency', labelKey: 'asset.class.currency', icon: 'dollar-sign', hasQuantity: true },
  { key: 'stock', labelKey: 'asset.class.stock', icon: 'chart-pie' },
  { key: 'crypto', labelKey: 'asset.class.crypto', icon: 'bitcoin' },
  { key: 'real_estate', labelKey: 'asset.class.realestate', icon: 'building', defaultRole: 'investable' },
  { key: 'vehicle', labelKey: 'asset.class.vehicle', icon: 'car', defaultRole: 'personal_use' },
  { key: 'business', labelKey: 'asset.class.business', icon: 'store', defaultRole: 'investable' },
  { key: 'other', labelKey: 'asset.class.other', icon: 'package' },
];

export const ASSET_ROLES = [
  { key: 'shock_absorber', labelKey: 'asset.role.shock' },
  { key: 'investable', labelKey: 'asset.role.investable' },
  { key: 'personal_use', labelKey: 'asset.role.personal' },
  { key: 'other', labelKey: 'asset.role.other' },
];

export const DEBT_KINDS = [
  { key: 'loan', labelKey: 'debt.kind.loan' },
  { key: 'credit_card', labelKey: 'debt.kind.creditcard' },
  { key: 'installment', labelKey: 'debt.kind.installment' },
  { key: 'personal', labelKey: 'debt.kind.personal' },
  { key: 'other', labelKey: 'debt.kind.other' },
];

export const GOAL_KINDS = [
  { key: 'house', labelKey: 'goal.kind.house', icon: 'home', milestone: true, advisor: true },
  { key: 'car', labelKey: 'goal.kind.car', icon: 'car', milestone: true, advisor: true },
  { key: 'retirement', labelKey: 'goal.kind.retirement', icon: 'armchair', milestone: true, advisor: true },
  { key: 'education', labelKey: 'goal.kind.education', icon: 'graduation-cap' },
  { key: 'travel', labelKey: 'goal.kind.travel', icon: 'plane' },
  { key: 'investment', labelKey: 'goal.kind.investment', icon: 'trending-up' },
  { key: 'mission', labelKey: 'goal.kind.mission', icon: 'heart-handshake' },
  { key: 'custom', labelKey: 'goal.kind.custom', icon: 'flag' },
];

/** مسیرهای ۴گانه‌ی درآمد (M4) */
export const INCOME_TRACKS = [
  { key: 'employee', labelKey: 'track.employee', icon: 'briefcase' },
  { key: 'self_employed', labelKey: 'track.selfEmployed', icon: 'laptop' },
  { key: 'business', labelKey: 'track.business', icon: 'store' },
  { key: 'investor', labelKey: 'track.investor', icon: 'trending-up' },
];

/** ۱۲ پیش‌نیاز کسب‌وکار برای فلوچارت سقراطی (P11-US5) */
export const BUSINESS_PREREQS = [
  'money', 'idea', 'expertise', 'first_customer', 'time', 'partner', 'network', 'office', 'product', 'materials', 'tools', 'license',
];

/** بازارها برای معرفی (P12-US4) */
export const MARKET_CARDS = [
  { key: 'bourse', labelKey: 'market.bourse', risk: 'high' },
  { key: 'realestate', labelKey: 'market.realestate', risk: 'medium' },
  { key: 'gold', labelKey: 'market.gold', risk: 'low' },
  { key: 'vehicle', labelKey: 'market.vehicle', risk: 'medium' },
  { key: 'crypto', labelKey: 'market.crypto', risk: 'very_high' },
  { key: 'forex', labelKey: 'market.forex', risk: 'very_high' },
];

/** داده‌ی ماک واقع‌نما (STD-10.6): سناریوهای سارا/علی/مریم برای تست و دمو */
export function makeMockPersonas(M = 10_000_000) {
  return {
    // سارا: تازه‌شروع‌کننده — درآمد = هزینه
    sara: {
      profile: { username: 'سارا', display_name: 'سارا محمدی' },
      cashflow_items: [
        { kind: 'income', name_key: 'mock.saraSalary', amount: 25 * M, frequency: 'monthly', nature: null, is_active: true },
        { kind: 'expense', name_key: 'mock.saraRent', amount: 9 * M, frequency: 'monthly', nature: 'essential', is_active: true },
        { kind: 'expense', name_key: 'mock.saraFood', amount: 6 * M, frequency: 'monthly', nature: 'essential', is_active: true },
        { kind: 'expense', name_key: 'mock.saraTransport', amount: 2 * M, frequency: 'monthly', nature: 'essential', is_active: true },
        { kind: 'expense', name_key: 'mock.saraFun', amount: 8 * M, frequency: 'monthly', nature: 'want', is_active: true },
      ],
      assets: [],
      debts: [],
    },
    // علی: بدهکار تحت فشار
    ali: {
      profile: { username: 'علی', display_name: 'علی رضایی' },
      cashflow_items: [
        { kind: 'income', name_key: 'mock.aliSalary', amount: 20 * M, frequency: 'monthly', nature: null, is_active: true },
        { kind: 'expense', name_key: 'mock.aliEssential', amount: 16 * M, frequency: 'monthly', nature: 'essential', is_active: true },
        { kind: 'expense', name_key: 'mock.aliWant', amount: 6 * M, frequency: 'monthly', nature: 'want', is_active: true },
      ],
      assets: [{ name_key: 'mock.aliCash', class: 'cash', role: 'shock_absorber', last_value: 5 * M, currency: 'IRR' }],
      debts: [
        { name_key: 'mock.aliLoan', kind: 'loan', balance: 60 * M, monthly_payment: 3 * M, remaining_installments: 20 },
        { name_key: 'mock.aliCard', kind: 'credit_card', balance: 8 * M, monthly_payment: 1 * M, remaining_installments: 8 },
      ],
    },
    // مریم: پس‌اندازکننده
    maryam: {
      profile: { username: 'مریم', display_name: 'مریم احمدی' },
      cashflow_items: [
        { kind: 'income', name_key: 'mock.maryamSalary', amount: 35 * M, frequency: 'monthly', nature: null, is_active: true },
        { kind: 'expense', name_key: 'mock.maryamEssential', amount: 18 * M, frequency: 'monthly', nature: 'essential', is_active: true },
        { kind: 'expense', name_key: 'mock.maryamWant', amount: 7 * M, frequency: 'monthly', nature: 'want', is_active: true },
      ],
      assets: [
        { name_key: 'mock.maryamBank', class: 'bank', role: 'shock_absorber', last_value: 60 * M, currency: 'IRR' },
        { name_key: 'mock.maryamGold', class: 'gold', role: 'investable', quantity: 50, unit: 'gram', last_value: 40 * M, currency: 'IRR' },
        { name_key: 'mock.maryamStock', class: 'stock', role: 'investable', last_value: 30 * M, currency: 'IRR' },
      ],
      debts: [],
    },
  };
}
