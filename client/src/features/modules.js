// features/modules.js — ماژول‌های آموزشی ۲ تا ۵:
// M2 دفتر باورها (BRAIN) · M3 بودجه/نشتی/صبر/خوشحالی · M4 برنامه درآمد/جتیزون/آمادگی · M5 سرمایه‌گذاری
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Repo } from '../data/repository.js';
import { pageHead, refreshAll } from './core-pages.js';
import { Card, Badge, Button, Field, TextInput, TextArea, MoneyInput, Select, Sheet, Toast, EmptyState, Stepper, ProgressBar, ListRow, ListCard, safeDelete, Segmented, Toggle, QuizOption, Checkbox, ConfirmDialog, Donut, Legend } from '../ui/components.js';
import { formatIRR, formatIRRShort } from '../utils/money.js';
import { formatNumber, formatDecimal, faDigits } from '../utils/digits.js';
import { todayISO, formatDateFa, daysBetween } from '../utils/calendar.js';
import { uuidv7 } from '../utils/uuid.js';
import { BRAIN_STAGES, BELIEF_CATEGORIES, nextStage, prevStage, stageDataComplete, beliefsOverview } from '../domain/beliefs.js';
import { buildBudgetLines, planVsActual, lifestyleInflation } from '../domain/budget.js';
import { monthlySavingEstimate, LEAK_KINDS, LEAK_ACTIONS, impulseHoldState } from '../domain/leak.js';
import { netHourValue, priceToHours, formatHours } from '../domain/hourvalue.js';
import { jitzon, worstCaseAlert } from '../domain/jitzon.js';
import { validateTargets, deviation, investmentChecklist, profitRuleTriggered } from '../domain/portfolio.js';
import { INCOME_TRACKS, BUSINESS_PREREQS, MARKET_CARDS, ASSET_CLASSES } from '../data/schema.js';

const num = (v) => Number(String(v ?? '').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٫.]/, '.')) || 0;

// ═══════════ M2: دفتر باورها (فاز ۹) ═══════════
export async function renderBeliefs() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.beliefs'), t('beliefs.private')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const beliefs = (Store.state.stores.beliefs || []).filter((b) => !b.deleted_at);
  const ov = beliefsOverview(beliefs);

  body.appendChild(Button({ variant: 'cta', icon: 'plus', label: t('beliefs.new'), block: true, onClick: () => openBeliefSheet() }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  if (beliefs.length === 0) {
    body.appendChild(EmptyState({ icon: 'brain', title: t('common.empty'), body: t('next.node1.reason') }));
    return root;
  }
  // نمای کلی (P9-US4)
  body.appendChild(Card({ padSm: true, children: [
    h('div', { style: { display: 'flex', gap: '10px', fontSize: '11px' } },
      Badge({ tone: 'warning', label: t('beliefs.active') + ': ' + faDigits(ov.active.length) }),
      Badge({ tone: 'success', label: t('beliefs.replaced') + ': ' + faDigits(ov.replaced.length) }),
    ),
  ] }));
  body.appendChild(h('div', { style: { height: '10px' } }));
  for (const b of beliefs) {
    const stageIdx = BRAIN_STAGES.findIndex((st) => st.stage === b.brain_stage);
    body.appendChild(Card({ children: [
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
        h('p', { style: { margin: 0, fontWeight: 700, fontSize: '12.5px' } }, b.text),
        b.status === 'replaced' ? Badge({ tone: 'success', icon: 'check-circle', label: t('beliefs.replaced') }) : Badge({ tone: 'warning', label: t('brain.stage.' + b.brain_stage) }),
      ),
      ProgressBar({ value: (stageIdx + 1) / 6, thin: true }),
      h('div', { style: { display: 'flex', gap: '8px', marginTop: '6px' } },
        Button({ variant: 'ghost', size: 'sm', label: t('common.edit'), onClick: () => openBeliefSheet(b) }),
        b.status === 'active' && stageIdx > 0 ? Button({ variant: 'text', size: 'sm', label: t('common.prev'), onClick: async () => {
          const prev = prevStage(b);
          await Repo.put('beliefs', { ...b, brain_stage: prev });
          refreshAll();
        } }) : null,
        b.status === 'active' && stageDataComplete(b, b.brain_stage) && stageIdx < 4 ? Button({ variant: 'brand', size: 'sm', label: t('common.next'), onClick: async () => {
          const nx = nextStage(b);
          await Repo.put('beliefs', { ...b, brain_stage: nx });
          refreshAll();
        } }) : null,
      ),
    ] }));
    body.appendChild(h('div', { style: { height: '10px' } }));
  }
  return root;
}

function openBeliefSheet(existing) {
  let belief = existing ? { ...existing } : {
    text: '', category: 'dont_want', origin_note: '', brain_stage: 'browse',
    evaluation: { evidence_for: [], evidence_against: [], cost: '' }, challenge_note: '', new_belief_text: '', actions: [], status: 'active',
  };
  const catSeg = Segmented({ options: BELIEF_CATEGORIES.map((c) => ({ value: c.category, labelKey: c.key })), value: belief.category, onChange: (v) => { belief.category = v; } });
  const textInput = TextArea({ placeholder: t('beliefs.promptPlaceholder'), value: belief.text });
  const stageIdx = BRAIN_STAGES.findIndex((st) => st.stage === belief.brain_stage);

  const stageHost = h('div', {});
  function renderStage() {
    stageHost.innerHTML = '';
    const stage = BRAIN_STAGES[stageIdx];
    stageHost.appendChild(h('p', { style: { margin: '0 0 8px', fontSize: '11px', color: 'var(--fg-muted)' } }, t('beliefs.stage', { num: faDigits(stageIdx + 1) }) + ' — ' + t(stage.key + '.help')));
    if (stage.stage === 'browse') {
      stageHost.appendChild(Field({ label: t('beliefs.prompt'), children: [textInput] }));
      stageHost.appendChild(Field({ label: t('cashflow.category'), children: [catSeg] }));
    } else if (stage.stage === 'reflect') {
      const forInput = TextArea({ value: (belief.evaluation.evidence_for || []).join('\n'), placeholder: '…' });
      const againstInput = TextArea({ value: (belief.evaluation.evidence_against || []).join('\n'), placeholder: '…' });
      const costInput = TextInput({ value: belief.evaluation.cost || '', placeholder: 'مثلاً: اضطراب، فرصت‌های از دست رفته' });
      stageHost.appendChild(Field({ label: t('beliefs.evidenceFor'), children: [forInput] }));
      stageHost.appendChild(Field({ label: t('beliefs.evidenceAgainst'), children: [againstInput] }));
      stageHost.appendChild(Field({ label: t('beliefs.cost'), children: [costInput] }));
      stageHost._collect = () => ({
        evidence_for: forInput.value.split('\n').filter(Boolean),
        evidence_against: againstInput.value.split('\n').filter(Boolean),
        cost: costInput.value,
      });
    } else if (stage.stage === 'attack') {
      const chInput = TextArea({ value: belief.challenge_note || '', placeholder: 'این باور از کجا آمد؟ کجایش رد است؟' });
      stageHost.appendChild(Field({ label: t('beliefs.challenge'), children: [chInput] }));
      stageHost._collect = () => ({ challenge_note: chInput.value });
    } else if (stage.stage === 'install') {
      const newInput = TextArea({ value: belief.new_belief_text || '', placeholder: 'مثلاً: من آدمی هستم که یاد می‌گیرم و بهتر می‌شود' });
      stageHost.appendChild(Field({ label: t('beliefs.newBelief'), children: [newInput] }));
      stageHost._collect = () => ({ new_belief_text: newInput.value });
    } else if (stage.stage === 'nurture') {
      const actTitle = TextInput({ placeholder: t('common.title') });
      const actNote = TextInput({ placeholder: t('beliefs.evidenceNote') });
      stageHost.appendChild(Field({ label: t('beliefs.addAction'), children: [actTitle] }));
      stageHost.appendChild(Field({ label: t('beliefs.evidenceNote') + ' (' + t('common.optional') + ')', children: [actNote] }));
      stageHost.appendChild(Button({ variant: 'ghost', size: 'sm', icon: 'plus', label: t('common.add'), onClick: () => {
        if (!actTitle.value.trim()) return;
        belief.actions = [...(belief.actions || []), { description: actTitle.value.trim(), due_on: todayISO(), done_at: null, evidence_note: actNote.value.trim() || null }];
        renderActionsList();
        actTitle.value = ''; actNote.value = '';
      } }));
      const actList = h('div', {});
      function renderActionsList() {
        actList.innerHTML = '';
        for (const [i, act] of (belief.actions || []).entries()) {
          actList.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 0', borderBottom: '1px solid var(--line)' } },
            Checkbox({ checked: !!act.done_at, label: act.description, onChange: async (v) => {
              belief.actions[i].done_at = v ? new Date().toISOString() : null;
              await Repo.put('beliefs', { ...belief, id: existing ? existing.id : belief.id });
              refreshAll();
            } }),
          ));
        }
      }
      stageHost.appendChild(actList);
      renderActionsList();
    }
  }
  renderStage();

  const sheet = Sheet.open({
    title: t('tool.beliefs'),
    children: [
      Stepper({ steps: BRAIN_STAGES.map((st) => t(st.key)), current: stageIdx }),
      stageHost,
      h('div', { style: { display: 'flex', gap: '8px', marginTop: '12px' } },
        stageIdx > 0 ? Button({ variant: 'ghost', label: t('common.prev'), onClick: () => { saveStage(); stageIdxSet(stageIdx - 1); } }) : null,
        stageIdx < 4 ? Button({ variant: 'cta', icon: 'chevron-left', label: t('common.next'), block: true, onClick: async () => { await saveStage(); stageIdxSet(stageIdx + 1); } }) : Button({ variant: 'cta', icon: 'check', label: t('common.done'), block: true, onClick: async () => {
          await saveStage();
          // جایگزینی باور (پایان مسیر)
          if (belief.new_belief_text) {
            await Repo.put('beliefs', { ...belief, status: 'replaced', replaced_at: new Date().toISOString(), id: existing ? existing.id : belief.id });
            Toast(t('beliefs.doneMessage'), 'success');
          }
          Sheet.close(sheet);
          refreshAll();
        } }),
      ),
    ],
  });

  let currentStageIdx = stageIdx;
  function stageIdxSet(v) { currentStageIdx = v; renderStage(); }

  async function saveStage() {
    const collected = stageHost._collect ? stageHost._collect() : {};
    if (currentStageIdx === 0) {
      belief.text = textInput.value.trim();
      if (!belief.text) { Toast(t('err.nameRequired'), 'error'); return; }
    } else {
      Object.assign(belief, collected);
    }
    const fields = { entity_type: 'beliefs', ...belief, brain_stage: BRAIN_STAGES[currentStageIdx].stage };
    if (existing) await Repo.put('beliefs', { ...fields, id: existing.id });
    else { belief.id = uuidv7(); await Repo.put('beliefs', { ...fields, id: belief.id }); existing = { id: belief.id }; }
    refreshAll();
  }
}

// ═══════════ M3: بودجه ۵۰/۳۰/۲۰ (فاز ۱۰) ═══════════
export async function renderBudget() {
  const root = h('div', {});
  root.appendChild(pageHead(t('budget.title'), '۵۰/۳۰/۲۰'));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const budgets = (s.stores.budgets || []).filter((b) => !b.deleted_at);
  const current = budgets.find((b) => b.status === 'active');
  const inputs = s.coreInputs;

  if (!current) {
    // ساخت با یک لمس از درآمد (AC10.1)
    const params = Store.params();
    const rule = params.get('budget.rule.default');
    body.appendChild(Card({ children: [
      h('p', { style: { margin: '0 0 10px', fontSize: '12px', color: 'var(--fg-muted)' } }, t('budget.rule') + ' — ' + faDigits(rule.need) + '/' + faDigits(rule.want) + '/' + faDigits(rule.save)),
      inputs && inputs.income_m ? Button({ variant: 'cta', icon: 'zap', label: t('budget.create') + ' (' + formatIRR(inputs.income_m, Store.unit) + ')', block: true, onClick: async () => {
        const lines = buildBudgetLines(inputs.income_m, rule);
        const budget = await Repo.put('budgets', { entity_type: 'budgets', month: todayISO().slice(0, 7), rule_code: '50_30_20', income_basis: inputs.income_m, status: 'active' });
        for (const line of lines.lines) {
          await Repo.put('budget_lines', { entity_type: 'budget_lines', budget_id: budget.id, nature: line.nature, planned_amount: line.planned, category_id: null });
        }
        Toast(t('budget.created'), 'success');
        refreshAll();
      } }) : EmptyState({ icon: 'percent', title: t('dash.empty.title'), body: t('dash.empty.body') }),
    ] }));
    return root;
  }

  // نمایش برنامه/واقعی با نمودار و جدول
  const rule = { need: 50, want: 30, save: 20 };
  const lines = (s.stores.budget_lines || []).filter((l) => l.budget_id === current.id && !l.deleted_at);
  const actual = { essential_m: inputs ? inputs.expense_essential_m || 0 : 0, want_m: 0, saving_m: 0, income_m: inputs ? inputs.income_m : 0 };
  for (const item of (s.stores.cashflow_items || []).filter((x) => !x.deleted_at && x.kind === 'expense' && x.is_active !== false)) {
    const monthly = item.amount || 0;
    if (item.nature === 'want') actual.want_m += monthly;
    if (item.nature === 'saving') actual.saving_m += monthly;
  }
  const vs = planVsActual(lines.map((l) => ({ nature: l.nature, planned: l.planned_amount })), actual);
  const segments = vs.map((l) => ({ value: l.actual || 0, label: t(l.nature === 'essential' ? 'budget.need' : l.nature === 'want' ? 'budget.want' : 'budget.save') }));
  body.appendChild(Card({ title: t('budget.title') + ' — ' + current.month, children: [
    Donut({ segments, centerLabel: t('budget.actual'), centerValue: formatIRRShort(vs.reduce((x, l) => x + (l.actual || 0), 0), Store.unit) }),
    Legend({ items: segments.map((seg, i) => ({ ...seg, pct: Math.round((seg.value / (seg.value + 1)) * 0) + null, value: formatIRR(vs[i].actual, Store.unit) })) }),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  const table = Card({ title: t('budget.plan') + ' / ' + t('budget.actual') });
  for (const l of vs) {
    table.appendChild(h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', padding: '8px 0', borderBottom: '1px solid var(--line)' } },
      h('span', {}, t(l.nature === 'essential' ? 'budget.need' : l.nature === 'want' ? 'budget.want' : 'budget.save')),
      h('span', { class: 'tabular-nums' }, formatIRR(l.planned, Store.unit) + ' / ' + formatIRR(l.actual, Store.unit)),
      h('span', { style: { color: l.diff > 0 ? 'var(--danger)' : 'var(--success)', width: '70px', textAlign: 'end' }, class: 'tabular-nums' }, (l.diff > 0 ? '+' : '') + formatIRRShort(l.diff, Store.unit)),
    ));
  }
  body.appendChild(table);

  // هشدار تورم سبک زندگی (P10-US6)
  const checkins = (s.stores.checkins || []).filter((c) => c.status === 'completed').slice(-2);
  if (checkins.length === 2) {
    const li = lifestyleInflation(checkins.map((c) => ({ income_m: c.income_monthly, expense_m: c.expense_monthly })));
    if (li.alert) {
      body.appendChild(h('div', { style: { height: '12px' } }));
      body.appendChild(h('div', { class: 'attention-bar', style: { borderRadius: '12px' } }, iconEl('alert-triangle', 15), h('span', {}, t('leak.lifestyleAlert', { eg: formatPercentFa(li.expenseGrowth), ig: formatPercentFa(li.incomeGrowth) }))));
    }
  }
  return root;
}

function formatPercentFa(v) { return v === null ? '—' : formatNumber(Math.round(v * 1000) / 10) + '٪'; }

// ═══════════ M3: ارزش ساعت (فاز ۱۰) ═══════════
export async function renderHourValue() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.hour-value'), '«این ۸ ساعت از عمر توست»'));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const unit = Store.unit;
  const income = MoneyInput({ unitKey: unit, initialIRR: Store.state.coreInputs ? Store.state.coreInputs.income_m : null, label: t('hourvalue.income') });
  const jobCost = MoneyInput({ unitKey: unit, label: t('hourvalue.jobCost') });
  const hours = h('input', { class: 'input num', inputMode: 'numeric', value: '176', 'aria-label': t('hourvalue.hours') });
  const result = Card({ title: t('hourvalue.result'), children: [h('p', { class: 'stat-num tabular-nums', style: { margin: 0 } }, '—')] });
  const price = MoneyInput({ unitKey: unit, label: t('hourvalue.price') });
  const priceResult = h('p', { style: { margin: 0, fontSize: '12.5px', fontWeight: 700, color: 'var(--cta)', minHeight: '20px' } });

  function calc() {
    const hv = netHourValue({ income_m: income.irr, job_essential_expense_m: jobCost.irr, work_hours_m: num(hours.value) });
    result.children[1].textContent = hv ? formatIRR(hv, unit) : '—';
    const hrs = priceToHours(price.irr || 0, hv);
    priceResult.textContent = hrs ? t('hourvalue.hoursEq', { hours: faDigits(formatHours(hrs)) }) : '';
  }
  for (const el of [income.input, jobCost.input, hours, price.input]) el.addEventListener('input', calc);

  body.appendChild(Card({ children: [
    Field({ label: t('hourvalue.income'), children: [income.el] }),
    Field({ label: t('hourvalue.jobCost'), children: [jobCost.el] }),
    Field({ label: t('hourvalue.hours'), children: [hours] }),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(result);
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(Card({ title: t('hourvalue.price') + ' → ' + t('common.time'), children: [price.el, h('div', { style: { height: '8px' } }), priceResult] }));
  calc();
  return root;
}

// ═══════════ M3: نشتی‌گیری (فاز ۱۰) ═══════════
export async function renderLeakAudit() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.leak-audit'), 'یک گفتگوی کوتاه'));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const audits = (Store.state.stores.leak_audits || []).filter((a) => !a.deleted_at).sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)));
  const active = audits.find((a) => a.status === 'in_progress');
  const lastCompleted = audits.find((a) => a.status === 'completed');

  body.appendChild(Button({ variant: 'cta', icon: 'search', label: active ? t('leak.start') + ' (' + t('edu.inProgress') + ')' : t('leak.start'), block: true, onClick: () => startLeakSession(active || { findings: [] }) }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  if (lastCompleted) {
    const findings = (Store.state.stores.leak_findings || []).filter((f) => f.audit_id === lastCompleted.id && !f.deleted_at);
    body.appendChild(Card({ title: t('leak.report'), children: [
      h('p', { style: { margin: '0 0 8px', fontSize: '12px', color: 'var(--success)' } }, t('leak.saving', { amount: formatIRR(monthlySavingEstimate(findings), Store.unit) })),
      ...findings.map((f) => h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '6px 0', borderBottom: '1px solid var(--line)' } },
        h('span', {}, f.title),
        h('span', { class: 'tabular-nums' }, formatIRRShort(f.amount_monthly || 0, Store.unit) + ' · ' + t('leak.action.' + f.action)),
      )),
    ] }));
  } else {
    body.appendChild(EmptyState({ icon: 'search', title: t('common.empty'), body: t('next.node3.reason') }));
  }
  return root;
}

function startLeakSession(audit) {
  let session = { ...audit, findings: [...(audit.findings || [])] };
  let step = 0; // ۰..۳ نوع نشتی
  const sheet = Sheet.open({ title: t('leak.title'), children: [] });
  const host = sheet.querySelector('.sheet-panel') || sheet;
  const content = h('div', {});
  host.appendChild(content);
  renderStep();

  function renderStep() {
    content.innerHTML = '';
    const kind = LEAK_KINDS[step];
    content.appendChild(h('p', { style: { fontWeight: 700, margin: '0 0 10px', fontSize: '13px' } }, faDigits(step + 1) + ' از ۴ — ' + t(kind.key)));
    // یافته‌های موجود این نوع
    const existing = session.findings.filter((f) => f.kind === kind.kind);
    for (const f of existing) {
      content.appendChild(h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', padding: '8px 0', borderBottom: '1px solid var(--line)' } },
        h('span', {}, f.title + ' — ' + formatIRRShort(f.amount_monthly || 0, Store.unit)),
        h('span', {}, t('leak.action.' + f.action)),
      ));
    }
    // افزودن یافته
    const titleInput = TextInput({ placeholder: t('common.title') });
    const amount = MoneyInput({ unitKey: Store.unit, label: t('leak.amount') });
    let action = 'cancel';
    const actionSeg = Segmented({ options: LEAK_ACTIONS.map((a) => ({ value: a.action, labelKey: a.key })), value: action, onChange: (v) => { action = v; } });
    content.appendChild(Card({ padSm: true, children: [
      Field({ children: [titleInput.el] }),
      Field({ children: [amount.el] }),
      actionSeg,
      h('div', { style: { height: '8px' } }),
      Button({ variant: 'brand', size: 'sm', icon: 'plus', label: t('common.add'), onClick: () => {
        if (!titleInput.input.value.trim() || !amount.irr) { Toast(t('err.invalidInput'), 'error'); return; }
        session.findings.push({ kind: kind.kind, title: titleInput.input.value.trim(), amount_monthly: amount.irr, action, status: 'open', decided_at: todayISO() });
        renderStep();
      } }),
    ] }));
    content.appendChild(h('div', { style: { height: '14px' } }));
    content.appendChild(Button({ variant: step < 3 ? 'cta' : 'success-soft', icon: step < 3 ? 'chevron-left' : 'check', label: step < 3 ? t('common.next') : t('leak.completed'), block: true, onClick: async () => {
      if (step < 3) { step += 1; renderStep(); return; }
      // پایان: ذخیره‌ی جلسه + یافته‌ها (گره ۳ سبز می‌شود)
      const est = monthlySavingEstimate(session.findings);
      let auditId = session.id;
      if (session.id) {
        await Repo.put('leak_audits', { ...session, entity_type: 'leak_audits', completed_at: new Date().toISOString(), status: 'completed', monthly_saving_est: est });
      } else {
        const rec = await Repo.put('leak_audits', { entity_type: 'leak_audits', started_at: new Date().toISOString(), status: 'completed', monthly_saving_est: est, completed_at: new Date().toISOString() });
        auditId = rec.id;
      }
      for (const f of session.findings) {
        await Repo.put('leak_findings', { entity_type: 'leak_findings', audit_id: auditId, ...f });
      }
      Sheet.close(sheet);
      Toast(t('leak.completed'), 'success');
      refreshAll();
    } }));
  }
}

// ═══════════ M3: فهرست صبر + خوشحالی‌های ارزان ═══════════
export async function renderImpulseHold() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.impulse-hold'), '۲۴ ساعت فاصله'));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const holds = (Store.state.stores.impulse_holds || []).filter((x) => !x.deleted_at);
  body.appendChild(Button({ variant: 'cta', icon: 'plus', label: t('impulse.new'), block: true, onClick: () => {
    const title = TextInput({ placeholder: t('common.title') });
    const price = MoneyInput({ unitKey: Store.unit, label: t('hourvalue.price') });
    Sheet.open({ title: t('impulse.new'), children: [
      Field({ children: [title.el] }), Field({ children: [price.el] }),
      Button({ variant: 'cta', icon: 'clock', label: t('common.save'), block: true, onClick: async () => {
        if (!title.input.value.trim()) { Toast(t('err.nameRequired'), 'error'); return; }
        const hours = Store.params().get('impulse.hold_hours');
        await Repo.put('impulse_holds', { entity_type: 'impulse_holds', title: title.input.value.trim(), price: price.irr || 0, currency: 'IRR', hold_until: new Date(Date.now() + hours * 3600000).toISOString(), decision: 'pending', decided_at: null });
        Toast('۲۴ ساعت صبر؛ بعد تصمیم', 'info');
        document.querySelector('.sheet-root').classList.remove('open');
        document.querySelector('.sheet-root').innerHTML = '';
        refreshAll();
      } }),
    ] });
  } }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  // فهرست خوشحالی‌های ارزان (P10-US5)
  const joys = (Store.state.stores.joy_items || []).filter((x) => !x.deleted_at);
  body.appendChild(Card({ title: t('joy.title'), children: [
    h('p', { style: { margin: '0 0 8px', fontSize: '11px', color: 'var(--fg-muted)' } }, t('joy.useInHold')),
    joys.length === 0 ? h('p', { style: { margin: 0, fontSize: '11px', color: 'var(--fg-subtle)' } }, t('joy.empty')) : ListCard({ rows: joys.map((j) => ListRow({ icon: 'lightbulb', tone: 'warning', title: j.title, sub: j.est_cost ? formatIRR(j.est_cost, Store.unit) : '' })) }),
    h('div', { style: { height: '8px' } }),
    Button({ variant: 'ghost', size: 'sm', icon: 'plus', label: t('joy.new'), onClick: () => {
      const title = TextInput({ placeholder: t('common.title') });
      const cost = MoneyInput({ unitKey: Store.unit, label: t('joy.estimate') });
      Sheet.open({ title: t('joy.new'), children: [
        Field({ children: [title.el] }), Field({ children: [cost.el] }),
        Button({ variant: 'brand', icon: 'check', label: t('common.save'), block: true, onClick: async () => {
          await Repo.put('joy_items', { entity_type: 'joy_items', title: title.input.value.trim(), est_cost: cost.irr || 0, note: null });
          document.querySelector('.sheet-root').classList.remove('open');
          document.querySelector('.sheet-root').innerHTML = '';
          refreshAll();
        } }),
      ] });
    } }),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  // آیتم‌های صبر
  if (holds.length) {
    const rows = holds.map((hold) => {
      const state = impulseHoldState(hold);
      const ready = state === 'ready';
      return ListRow({
        icon: ready ? 'alert-circle' : 'clock', tone: ready ? 'warning' : 'info',
        title: hold.title,
        sub: ready ? t('impulse.ready') : t('impulse.holdUntil', { time: formatDateFa(String(hold.hold_until).slice(0, 10), Store.calendar) }),
        value: hold.price ? formatIRR(hold.price, Store.unit) : '',
        end: ready ? h('div', { style: { display: 'flex', gap: '6px' } },
          Button({ variant: 'success-soft', size: 'sm', label: t('impulse.buy'), onClick: async () => { await Repo.put('impulse_holds', { ...hold, decision: 'buy', decided_at: new Date().toISOString() }); refreshAll(); } }),
          Button({ variant: 'ghost', size: 'sm', label: t('impulse.skip'), onClick: async () => { await Repo.put('impulse_holds', { ...hold, decision: 'skip', decided_at: new Date().toISOString() }); Toast(t('impulse.skipped', { hours: '۲۴' }), 'success'); refreshAll(); } }),
        ) : null,
      });
    });
    body.appendChild(ListCard({ rows }));
  }
  return root;
}

// ═══════════ M4: برنامه‌ی درآمد (فاز ۱۱) ═══════════
export async function renderIncomePlan() {
  const root = h('div', {});
  root.appendChild(pageHead(t('income.plan.title'), '۴ ' + t('income.track.target')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const plan = (Store.state.stores.income_plans || []).find((p) => !p.deleted_at);
  const steps = (Store.state.stores.income_plan_steps || []).filter((st) => !st.deleted_at);

  if (!plan) {
    // انتخاب مسیر فعلی/هدف + هدف درآمد + مهلت (P11-US1)
    let currentTrack = 'employee';
    let targetTrack = 'business';
    const curSeg = Segmented({ options: INCOME_TRACKS.map((tr) => ({ value: tr.key, labelKey: tr.labelKey })), value: currentTrack, onChange: (v) => { currentTrack = v; } });
    const tarSeg = Segmented({ options: INCOME_TRACKS.map((tr) => ({ value: tr.key, labelKey: tr.labelKey })), value: targetTrack, onChange: (v) => { targetTrack = v; } });
    const income = MoneyInput({ unitKey: Store.unit, initialIRR: Store.state.coreInputs ? Store.state.coreInputs.income_m : null, label: t('income.target') });
    const years = h('input', { class: 'input num', inputMode: 'numeric', value: '2' });
    body.appendChild(Card({ children: [
      Field({ label: t('income.track.current'), children: [curSeg] }),
      Field({ label: t('income.track.target'), children: [tarSeg] }),
      Field({ label: t('income.target'), children: [income.el] }),
      Field({ label: t('income.deadline') + ' (' + 'سال' + ')', children: [years] }),
      h('div', { style: { height: '4px' } }),
      Button({ variant: 'cta', icon: 'rocket', label: t('common.save'), block: true, onClick: async () => {
        const rec = await Repo.put('income_plans', { entity_type: 'income_plans', track_current: currentTrack, track_target: targetTrack, target_monthly_income: income.irr || 0, currency: 'IRR', target_date: new Date(Date.now() + num(years.value) * 365 * 86400000).toISOString().slice(0, 10), status: 'active' });
        // قدم‌های پیشنهادی اولیه بر اساس مسیر هدف (P11-US2)
        const suggests = suggestsForTrack(targetTrack);
        for (const sug of suggests) {
          await Repo.put('income_plan_steps', { entity_type: 'income_plan_steps', plan_id: rec.id, kind: sug.kind, title: sug.title, due_on: null, recurrence: sug.recurrence || 'none', done_at: null, note: null });
        }
        Toast(t('common.saved'), 'success');
        refreshAll();
      } }),
    ] }));
    return root;
  }

  const track = INCOME_TRACKS.find((tr) => tr.key === plan.track_target) || INCOME_TRACKS[0];
  body.appendChild(Card({ children: [
    h('p', { style: { margin: 0, fontSize: '12px' } }, t('income.track.current') + ': ' + t((INCOME_TRACKS.find((tr) => tr.key === plan.track_current) || INCOME_TRACKS[0]).labelKey) + ' ← ' + t('income.track.target') + ': ' + t(track.labelKey)),
    h('p', { style: { margin: '4px 0 0', fontSize: '12px', color: 'var(--fg-muted)' } }, t('income.target') + ': ' + formatIRR(plan.target_monthly_income, Store.unit) + ' · ' + t('income.deadline') + ': ' + formatDateFa(plan.target_date, Store.calendar)),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));

  // آزمون بدترین حالت (P11-US6)
  const alert = worstCaseAlert({ intends_to_quit: plan.track_current === 'employee' && plan.track_target !== 'employee', shock_months: Store.state.coreInputs ? Store.state.coreInputs.shock_months : null, min_months: Store.params().get('shock.min_months') });
  if (alert.alert) {
    body.appendChild(h('div', { class: 'attention-bar', style: { borderRadius: '12px', marginBottom: '12px' } }, iconEl('alert-triangle', 15), h('span', {}, t('income.worstCaseAlert', { months: formatNumber(Store.params().get('shock.min_months')) }))));
  }

  // قدم‌ها (P11-US2): انجام‌شد با یک لمس + تکرار
  body.appendChild(h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, t('income.steps')));
  body.appendChild(Button({ variant: 'ghost', size: 'sm', icon: 'plus', label: t('income.addStep'), onClick: () => openStepSheet(plan) }));
  body.appendChild(h('div', { style: { height: '8px' } }));
  if (steps.length === 0) {
    body.appendChild(EmptyState({ icon: 'briefcase', title: t('common.empty'), body: t('income.suggests', { track: t(track.labelKey) }) }));
  } else {
    body.appendChild(ListCard({ rows: steps.map((st) => ListRow({
      icon: st.done_at ? 'check-circle' : 'target', tone: st.done_at ? 'success' : 'brand',
      title: st.title,
      sub: t('income.recurrence.' + (st.recurrence || 'none')) + (st.due_on ? ' · ' + formatDateFa(st.due_on, Store.calendar) : ''),
      end: !st.done_at ? Button({ variant: 'success-soft', size: 'sm', label: t('income.done'), onClick: async () => {
        // تکرار هفتگی/ماهانه: قدم تکرارشونده پس از انجام، موعد بعدی می‌گیرد
        const nextDue = st.recurrence === 'weekly' ? new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10) : st.recurrence === 'monthly' ? new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) : null;
        await Repo.put('income_plan_steps', { ...st, done_at: new Date().toISOString(), due_on: nextDue || st.due_on });
        refreshAll();
      } }) : Badge({ tone: 'success', icon: 'check', label: t('income.done') }),
    })) }));
  }
  body.appendChild(h('div', { style: { height: '12px' } }));
  // چک‌لیست مصاحبه/مذاکره (P11-US3)
  body.appendChild(Card({ title: t('income.interviewChecklist'), children: [
    ['سؤالات متداول مصاحبه', 'معرفی ۹۰ ثانیه‌ای خودم', 'ایرادهای رزومه', 'شناخت مجموعه'].map((item) => Checkbox({ label: item, checked: false, onChange: async (v) => { Toast(v ? '✓' : '—', 'info'); } })).flat(),
  ] }));
  return root;
}

function suggestsForTrack(trackKey) {
  const common = [
    { kind: 'skill', title: 'یک مهارت کلیدی مسیر هدف را انتخاب و تمرین کن', recurrence: 'weekly' },
    { kind: 'network', title: 'هفته‌ای یک نفر از حوزه‌ی هدف را ببین/زنگ بزن', recurrence: 'weekly' },
  ];
  const specific = {
    employee: [{ kind: 'interview', title: 'رزومه را به‌روز کن و ۳ جا بفرست', recurrence: 'none' }, { kind: 'negotiation', title: 'برگه‌ی مذاکره: چه می‌دهم ⇄ چه می‌گیرم', recurrence: 'none' }],
    self_employed: [{ kind: 'side_income', title: 'اولین مشتری کوچک را بگیر', recurrence: 'none' }, { kind: 'skill', title: 'قیمت‌گذاری خدماتت را بنویس', recurrence: 'none' }],
    business: [{ kind: 'business_prereq', title: 'فلوچارت آمادگی کسب‌وکار را کامل کن', recurrence: 'none' }, { kind: 'business_prereq', title: 'مشتری اولیه را پیدا کن', recurrence: 'none' }],
    investor: [{ kind: 'skill', title: 'آموزش ماژول ۵ را کامل کن', recurrence: 'none' }, { kind: 'other', title: 'ماهی یک کتاب سرمایه‌گذاری', recurrence: 'monthly' }],
  };
  return [...common, ...(specific[trackKey] || [])];
}

function openStepSheet(plan) {
  const title = TextInput({ placeholder: t('common.title') });
  let kind = 'skill';
  const kindSeg = Segmented({ options: [
    { value: 'skill', labelKey: 'income.step.skill' }, { value: 'network', labelKey: 'income.step.network' },
    { value: 'interview', labelKey: 'income.step.interview' }, { value: 'negotiation', labelKey: 'income.step.negotiation' },
    { value: 'sideIncome', labelKey: 'income.step.sideIncome' }, { value: 'businessPrereq', labelKey: 'income.step.businessPrereq' },
  ], value: kind, onChange: (v) => { kind = v; } });
  let recurrence = 'none';
  const recSeg = Segmented({ options: [
    { value: 'none', labelKey: 'income.recurrence.none' }, { value: 'weekly', labelKey: 'income.recurrence.weekly' }, { value: 'monthly', labelKey: 'income.recurrence.monthly' },
  ], value: recurrence, onChange: (v) => { recurrence = v; } });
  Sheet.open({ title: t('income.addStep'), children: [
    Field({ children: [title.el] }), kindSeg, h('div', { style: { height: '10px' } }), recSeg,
    h('div', { style: { height: '14px' } }),
    Button({ variant: 'cta', icon: 'check', label: t('common.save'), block: true, onClick: async () => {
      if (!title.input.value.trim()) { Toast(t('err.nameRequired'), 'error'); return; }
      await Repo.put('income_plan_steps', { entity_type: 'income_plan_steps', plan_id: plan.id, kind, title: title.input.value.trim(), due_on: null, recurrence, done_at: null, note: null });
      document.querySelector('.sheet-root').classList.remove('open');
      document.querySelector('.sheet-root').innerHTML = '';
      refreshAll();
    } }),
  ] });
}

// ═══════════ M4: جتیزون ═══════════
export async function renderJitzon() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.jitzon'), 'N'));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const cur = MoneyInput({ unitKey: Store.unit, initialIRR: Store.state.coreInputs ? Store.state.coreInputs.income_m : null, label: t('jitzon.current') });
  const avg3 = MoneyInput({ unitKey: Store.unit, label: t('jitzon.newAvg') });
  const result = Card({ children: [h('p', { class: 'stat-num tabular-nums', style: { margin: '0 0 6px' } }, '—'), h('p', { style: { margin: 0, fontSize: '11.5px', color: 'var(--fg-muted)', lineHeight: 2 } }, '')] });
  function calc() {
    const r = jitzon({ current_income_m: cur.irr, new_income_3m_avg: avg3.irr });
    result.children[0].textContent = r.n !== null ? 'N = ' + formatDecimal(r.n, 2) : '—';
    result.children[1].textContent = r.band === 'high' ? t('jitzon.high') : r.band === 'low' ? t('jitzon.low') : '';
    const shock = Store.state.coreInputs ? Store.state.coreInputs.shock_months : null;
    result.children[1].textContent += shock !== null ? ' ' + t('jitzon.compare', { months: formatNumber(Math.round(shock * 10) / 10) }) : '';
  }
  cur.input.addEventListener('input', calc);
  avg3.input.addEventListener('input', calc);
  body.appendChild(Card({ children: [Field({ children: [cur.el] }), Field({ children: [avg3.el] })] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(result);
  calc();
  return root;
}

// ═══════════ M4: فلوچارت سقراطی آمادگی (۱۲ پیش‌نیاز) ═══════════
export async function renderReadiness() {
  const root = h('div', {});
  root.appendChild(pageHead(t('readiness.title'), '۱۲ ' + 'پیش‌نیاز'));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const items = (Store.state.stores.readiness_items || []).filter((x) => !x.deleted_at);
  const statusOf = (key) => items.find((i) => i.item_key === key);
  let idx = 0;

  const host = h('div', {});
  body.appendChild(host);
  renderCurrent();

  function renderCurrent() {
    host.innerHTML = '';
    host.appendChild(Stepper({ steps: BUSINESS_PREREQS.map((k) => faDigits(BUSINESS_PREREQS.indexOf(k) + 1)), current: idx }));
    const key = BUSINESS_PREREQS[idx];
    const existing = statusOf(key);
    const labels = { money: 'پول', idea: 'ایده', expertise: 'تخصص', first_customer: 'مشتری اولیه', time: 'زمان', partner: 'همکار', network: 'شبکه', office: 'دفتر/کارگاه', product: 'محصول', materials: 'مواد', tools: 'ابزار', license: 'مجوز' };
    const answers = [
      { status: 'have', labelKey: 'readiness.have' },
      { status: 'not_needed', labelKey: 'readiness.needed' },
      { status: 'can_borrow', labelKey: 'readiness.borrow' },
      { status: 'must_build', labelKey: 'readiness.build' },
    ];
    host.appendChild(Card({ children: [
      h('p', { style: { margin: '0 0 12px', fontWeight: 700, fontSize: '14px' } }, faDigits(idx + 1) + ' — ' + (labels[key] || key)),
      ...answers.map((a) => QuizOption({
        text: t(a.labelKey), selected: existing && existing.status === a.status,
        onClick: async () => {
          const fields = { entity_type: 'readiness_items', plan_id: null, item_key: key, status: a.status, note: null };
          const ex = statusOf(key);
          if (ex) await Repo.put('readiness_items', { ...fields, id: ex.id });
          else await Repo.put('readiness_items', fields);
          await Store.reloadStore('readiness_items');
          renderCurrent();
        },
      })),
      h('div', { style: { height: '12px' } }),
      idx < BUSINESS_PREREQS.length - 1 ? Button({ variant: 'cta', icon: 'chevron-left', label: t('common.next'), block: true, onClick: () => { idx += 1; renderCurrent(); } }) : summaryBtn(),
    ] }));
  }
  function summaryBtn() {
    return Button({ variant: 'success-soft', icon: 'check', label: t('readiness.result.start'), block: true, onClick: () => {
      const all = BUSINESS_PREREQS.map((k) => statusOf(k)).filter(Boolean);
      const mustBuild = all.filter((i) => i.status === 'must_build');
      Sheet.open({ title: mustBuild.length ? t('readiness.buildList') : t('readiness.result.start'), children: [
        mustBuild.length ? ListCard({ rows: mustBuild.map((i) => ListRow({ icon: 'pencil', tone: 'warning', title: i.item_key })) }) : h('p', { style: { fontSize: '12.5px', lineHeight: 2.2 } }, t('readiness.result.start')),
      ] });
    } });
  }
  return root;
}
