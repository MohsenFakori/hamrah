// domain/beliefs.js — دفتر باورها با ۵ مرحله‌ی B-R-A-I-N (M2، فاز ۹) — ماشین‌حالت خالص

export const BRAIN_STAGES = [
  { stage: 'browse', key: 'brain.stage.browse', num: 1 },
  { stage: 'reflect', key: 'brain.stage.reflect', num: 2 },
  { stage: 'attack', key: 'brain.stage.attack', num: 3 },
  { stage: 'install', key: 'brain.stage.install', num: 4 },
  { stage: 'nurture', key: 'brain.stage.nurture', num: 5 },
];

export const BELIEF_CATEGORIES = [
  { category: 'dont_want', key: 'belief.cat.dontWant' },
  { category: 'cant', key: 'belief.cat.cant' },
  { category: 'others', key: 'belief.cat.others' },
];

/** رفت به مرحله‌ی بعد — فقط اگر داده‌ی لازم همان مرحله کامل باشد */
export function nextStage(belief) {
  const order = BRAIN_STAGES.map((s) => s.stage);
  const idx = order.indexOf(belief.brain_stage);
  if (idx < 0 || idx === order.length - 1) return belief.brain_stage;
  const next = order[idx + 1];
  if (!stageDataComplete(belief, belief.brain_stage)) return belief.brain_stage; // مرحله‌ی فعلی ناقص
  return next;
}

/** برگشت به مرحله‌ی قبل بدون از دست رفتن متن (AC9.2) */
export function prevStage(belief) {
  const order = BRAIN_STAGES.map((s) => s.stage);
  const idx = order.indexOf(belief.brain_stage);
  if (idx <= 0) return belief.brain_stage;
  return order[idx - 1];
}

/** داده‌ی لازم هر مرحله */
export function stageDataComplete(belief, stage) {
  switch (stage) {
    case 'browse': return !!belief.text && !!belief.category;
    case 'reflect': return !!belief.evaluation && Array.isArray(belief.evaluation.evidence_against)
      && belief.evaluation.evidence_against.length > 0;
    case 'attack': return !!belief.challenge_note;
    case 'install': return !!belief.new_belief_text;
    case 'nurture': return Array.isArray(belief.actions) && belief.actions.length > 0;
    default: return false;
  }
}

/** درصد پیشرفت یک باور (برای نوار پیشرفت) */
export function beliefProgress(belief) {
  const order = BRAIN_STAGES.map((s) => s.stage);
  const idx = order.indexOf(belief.brain_stage);
  if (belief.status === 'replaced') return 1;
  if (idx < 0) return 0;
  return (idx + (stageDataComplete(belief, belief.brain_stage) ? 1 : 0)) / (order.length + 0);
}

/** نمای کلی: باورهای فعال/جایگزین‌شده (P9-US4) */
export function beliefsOverview(beliefs) {
  const active = (beliefs || []).filter((b) => b.status === 'active');
  const replaced = (beliefs || []).filter((b) => b.status === 'replaced');
  const archived = (beliefs || []).filter((b) => b.status === 'archived');
  const totalActions = active.reduce((s, b) => s + (b.actions || []).length, 0);
  const doneActions = active.reduce((s, b) => s + (b.actions || []).filter((a) => a.done_at).length, 0);
  return { active, replaced, archived, totalActions, doneActions };
}
