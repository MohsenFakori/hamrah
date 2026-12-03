// domain/featuregate.js — قفل نرم و باز شدن امکانات (۵٫۷، فاز ۷)
// هر feature یک سیاست دارد: core (همیشه آزاد)، soft_lock، paid.
// شرط باز شدن: ترکیب قاعده‌ها با منطق all/any: lesson_completed، quiz_passed، level_reached، entitlement.
// قاعده‌ی «بدون پس‌گرفتن»: ابزار بازشده هرگز بسته نمی‌شود (مگر انقضای دسترسی پولی).

/**
 * evaluateFeature({key, policy, unlock_rules}, progress, opts)
 * progress: { completedLessons:Set, passedQuizzes:Set, pyramidLevel, entitlements:Set, unlockedFeatures:Set }
 * خروجی: { status: 'unlocked'|'locked_soft'|'locked_paid', via }
 */
export function evaluateFeature(feature, progress, opts = {}) {
  if (!feature || !feature.is_active === false) {
    // feature ناکارآمد/غیرفعال → قفل نرم (قابل تعریف ادمین)
  }
  // ۱) سیاست core: همیشه آزاد؛ ادمین نمی‌تواند قفل کند (AC7.3)
  if (feature && feature.policy === 'core') return { status: 'unlocked', via: 'core' };

  // ۲) قاعده‌ی «بدون پس‌گرفتن» (۵٫۷)
  if (progress.unlockedFeatures && progress.unlockedFeatures.has(feature.key)) {
    return { status: 'unlocked', via: 'sticky' };
  }

  // ۳) دسترسی پولی: paid → قفل پولی (محور دسترسی، جدا از پیشرفت)
  const needsPaid = feature && feature.policy === 'paid';
  const hasEntitlement = !progress.entitlements || progress.entitlements.has('all')
    || progress.entitlements.has(feature.module_code ? 'module:' + feature.module_code : feature.key)
    || progress.entitlements.has('feature:' + feature.key);

  // ۴) شرط‌های قفل نرم (محور پیشرفت)
  const softOk = evaluateRules(feature && feature.unlock_rules, progress);

  if (needsPaid && !hasEntitlement) return { status: 'locked_paid', via: 'entitlement' };
  if (softOk) return { status: 'unlocked', via: 'rules' };
  return { status: 'locked_soft', via: 'rules' };
}

function evaluateRules(rules, progress) {
  if (!rules || rules.length === 0) return true; // بدون قاعده = باز
  const logic = rules[0].logic === 'any' ? 'any' : 'all'; // منطق از قاعده‌ی اول
  const results = rules.map((r) => evaluateRule(r, progress));
  return logic === 'any' ? results.some(Boolean) : results.every(Boolean);
}

function evaluateRule(rule, progress) {
  switch (rule.rule_type) {
    case 'lesson_completed':
      return progress.completedLessons && progress.completedLessons.has(rule.ref_id);
    case 'quiz_passed':
      return progress.passedQuizzes && progress.passedQuizzes.has(rule.ref_id);
    case 'level_reached':
      return progress.pyramidLevel !== null && progress.pyramidLevel >= (rule.params && rule.params.level || rule.ref_id);
    case 'entitlement':
      return progress.entitlements && (progress.entitlements.has('all') || progress.entitlements.has(rule.ref_id));
    default:
      return false;
  }
}

/** نمره‌ی آزمون «قبلاً بلدم»: score ≥ quiz.pass_score_pct (پیش‌فرض ۷۰) */
export function quizPassed(correct, total, passPct = 70) {
  if (!total) return false;
  return (correct / total) * 100 >= passPct;
}

/** ماتریس «پیشرفت × دسترسی» (AC14.1): ۴ حالت — باز/قفل‌نرم/پولی/هر دو */
export function accessMatrix({ policy, hasRules = false, rulesOk = true, entitlementOk = true }) {
  if (policy === 'core') return 'open';
  const softOk = !hasRules || rulesOk; // محور پیشرفت
  const paidOk = policy !== 'paid' || entitlementOk; // محور دسترسی
  if (softOk && paidOk) return 'open';
  if (!softOk && !paidOk) return 'both_locked';
  if (!softOk) return 'soft_locked';
  return 'paid_locked';
}
