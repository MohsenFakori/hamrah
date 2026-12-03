// domain/merge.js — سیاست‌های ادغام همگام‌سازی (۷٫۳، STD-4.3) — توابع خالص
// append_only (تراکنش، ارزش‌گذاری، لاگ) | field_lww (بقیه) | critical (مبلغ دارایی/بدهی → تعارض)
// حذف در برابر ویرایش (DEC-03): حذف برنده + سطل بازیافت ۳۰ روزه.

import { hlcCompare } from '../utils/hlc.js';

export const ENTITY_POLICIES = {
  transactions: 'append_only',
  asset_valuations: 'append_only',
  debt_balance_snapshots: 'append_only',
  pyramid_evaluations: 'append_only',
  checkins: 'append_only',
  user_quiz_attempts: 'append_only',
  user_feature_unlocks: 'append_only',
  tool_runs: 'append_only',
  cashflow_items: 'field_lww',
  assets: 'critical',
  debts: 'critical',
  categories: 'field_lww',
  shock_absorber_plans: 'field_lww',
  goals: 'field_lww',
  next_step_states: 'field_lww',
  user_settings: 'field_lww',
  notification_preferences: 'field_lww',
  user_lesson_progress: 'field_lww',
  beliefs: 'field_lww',
  belief_actions: 'field_lww',
  budgets: 'field_lww',
  budget_lines: 'field_lww',
  leak_audits: 'field_lww',
  leak_findings: 'field_lww',
  impulse_holds: 'field_lww',
  joy_items: 'field_lww',
  income_plans: 'field_lww',
  income_plan_steps: 'field_lww',
  readiness_items: 'field_lww',
  portfolio_targets: 'field_lww',
  investment_checklist_items: 'field_lww',
  profit_rules: 'field_lww',
  user_entitlements: 'field_lww',
};

export const CRITICAL_FIELDS = {
  assets: ['last_value'],
  debts: ['balance', 'monthly_payment'],
};

/**
 * ادغام یک تغییر ورودی (push) با رکورد موجود سروری.
 * local: رکورد محلی ارسالی {fields, hlc, base_version}
 * remote: رکورد موجود سرور یا null
 * خروجی: {action: 'apply'|'conflict', merged, conflict?}
 */
export function mergeEntity(entityType, mutation, remote) {
  const policy = ENTITY_POLICIES[entityType] || 'field_lww';

  // حذف در برابر ویرایش (DEC-03): حذف برنده؛ در سطل بازیافت
  if (mutation.op === 'delete') {
    return { action: 'apply', merged: null, deleted: true, policy };
  }
  if (remote && remote.deleted_at) {
    return { action: 'apply', merged: null, deleted: true, alreadyDeleted: true, policy };
  }

  if (policy === 'append_only') {
    // افزوده‌ها هر دو حفظ می‌شوند؛ رکورد موجود فقط با همان id جایگزین می‌شود
    return { action: 'apply', merged: { ...remote, ...mutation.fields, version: (remote ? remote.version : 0) + 1 }, policy };
  }

  if (!remote) {
    return { action: 'apply', merged: { ...mutation.fields, version: 1 }, policy };
  }

  // فیلدهای بحرانی: اگر هر دو از base_version تغییر داده باشند → تعارض (AC4.3)
  const critical = CRITICAL_FIELDS[entityType] || [];
  if (critical.length && mutation.base_version < remote.version) {
    const changedRemotely = critical.filter((f) => mutation.fields[f] !== undefined && remote[f] !== mutation.fields[f] && remote[f] !== undefined);
    if (changedRemotely.length > 0) {
      return {
        action: 'conflict',
        policy,
        conflict: {
          entity_type: entityType,
          entity_id: mutation.entity_id,
          fields: changedRemotely,
          base_version: mutation.base_version,
          value_a: pickFields(mutation.fields, changedRemotely),
          value_b: pickFields(remote, changedRemotely),
        },
      };
    }
  }

  // field_lww: آخرین تغییر برنده (HLC)
  const newer = hlcCompare(mutation.hlc, remote.hlc) >= 0 ? mutation.fields : remote;
  const merged = { ...remote };
  for (const key of Object.keys(newer)) {
    if (newer[key] !== undefined) merged[key] = newer[key];
  }
  merged.version = remote.version + 1;
  return { action: 'apply', merged, policy, winner: hlcCompare(mutation.hlc, remote.hlc) >= 0 ? 'local' : 'remote' };
}

function pickFields(obj, fields) {
  const out = {};
  for (const f of fields) out[f] = obj[f];
  return out;
}

/** پنجره‌ی سطل بازیافت: ۳۰ روز (STD-2.8) */
export const RECYCLE_BIN_DAYS = 30;

export function recyclePurgeDate(deletedAt, now = Date.now()) {
  return Date.parse(deletedAt) + RECYCLE_BIN_DAYS * 86400000;
}

export function isRecyclable(deletedAt, now = Date.now()) {
  return now < recyclePurgeDate(deletedAt, now);
}
