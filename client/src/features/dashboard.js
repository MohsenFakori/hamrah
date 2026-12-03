// features/dashboard.js — داشبورد (P5-US1): تاریخ امروز، نرخ‌ها، کارت «جایگاه تو» با چرا،
// کارت «قدم بعدی» با یک CTA، نردبان ضربه‌گیر، جریان ماهانه، پیشرفت آزادی، تراکنش‌های اخیر
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Events, EV } from '../core/events.js';
import { Repo } from '../data/repository.js';
import { Card, GradientCard, Badge, Button, Skeleton, EmptyState, Toast, LadderBar, ProgressBar, Accordion, TipButton, ListRow, ListCard } from '../ui/components.js';
import { formatIRR, formatIRRShort } from '../utils/money.js';
import { formatNumber, formatPercent } from '../utils/digits.js';
import { formatDateFa, timeAgoFa } from '../utils/calendar.js';
import { PYRAMID_LEVELS } from '../domain/pyramid.js';
import { ladderProgress, currentTargetStage } from '../domain/shock.js';
import { makeMockPersonas, SEED_CATEGORIES } from '../data/schema.js';
import { uuidv7 } from '../utils/uuid.js';
import { SettingsStore } from '../data/settings-store.js';
import { openQuickAdd } from './shell.js';

export async function renderDashboard() {
  const root = h('div', { class: 'page-grid' });
  const s = Store.state;

  // ── سربرگ: سلام + تاریخ امروز (STD-6.5) ──
  root.appendChild(h('div', { class: 'span-2', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 6px' } },
    h('div', {},
      h('p', { style: { margin: 0, fontSize: '11px', color: 'var(--fg-muted)' } }, t('dash.today') + ' · ' + formatDateFa(new Date().toISOString().slice(0, 10), Store.calendar, { weekday: true })),
      h('h1', { style: { margin: '2px 0 0', fontSize: '17px', fontWeight: 800 } }, t('dash.greeting', { name: Store.profile.display_name || Store.profile.username || '' })),
    ),
    h('button', { class: 'app-avatar', style: { cursor: 'pointer' }, onclick: () => Router.navigate('/profile') }, (Store.profile.username || 'م').charAt(0)),
  ));

  // ── نرخ‌ها (P1-US6 / P3-US6) ──
  root.appendChild(rateCard('USD_IRT', 'dash.rateUsd', 'dollar-sign'));
  root.appendChild(rateCard('GOLD_18G_IRT', 'dash.rateGold', 'circle-dot'));

  const hasData = s.coreInputs && (s.coreInputs.has_income_item || s.coreInputs.active_asset_count > 0);

  if (!hasData) {
    // روز اول: جایگاه «نامشخص» با دلیل + شروع سریع (STD-10.6 داده ماک)
    root.appendChild(positionCard());
    const nsCard = nextStepCard();
    if (nsCard) root.appendChild(nsCard);
    root.appendChild(EmptyState({
      icon: 'sparkles', title: t('dash.empty.title'), body: t('dash.empty.body'),
      actionLabel: t('quick.title'), onAction: () => openQuickAdd(),
    }));
    root.appendChild(personaPicker());
    root.appendChild(monthlyFlowCard());
    return root;
  }

  root.appendChild(positionCard());
  const nsCard = nextStepCard();
  if (nsCard) root.appendChild(nsCard);
  for (const section of [ladderCard(), monthlyFlowCard(), freedomCard(), recentTransactions()]) {
    if (section) root.appendChild(section); // اجزای اختیاری ممکن است null باشند
  }
  return root;
}

// ── کارت جایگاه (با «چرا؟» بازشونده — D4) ──
function positionCard() {
  const s = Store.state;
  // گارد حالت بارگذاری (STD-7.4): رندر قبل از آماده شدن Store
  const pyr = s.pyramid || { status: 'unknown', reasons: [], missing: [], checks: [], level: null };
  const card = h('div', { class: 'card-gradient', style: { margin: '0 16px 12px' } });
  if (Store.state.displayedLevel) card.classList.add('card-gradient');
  let levelName;
  if (pyr.status === 'unknown' || s.displayedLevel === null) levelName = t('dash.positionUnknown');
  else levelName = t(PYRAMID_LEVELS[s.displayedLevel - 1].nameKey);

  const header = h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
    h('span', { style: { fontSize: '11px', opacity: '0.75' } }, t('dash.positionCard')),
  );
  if (pyr.status === 'stale') header.appendChild(Badge({ tone: 'warning', icon: 'clock', label: t('dash.positionNeedRefresh') }));
  card.appendChild(header);
  card.appendChild(h('h2', { style: { margin: '4px 0 2px', fontSize: '22px', fontWeight: 800 } }, levelName));
  if (pyr.status !== 'unknown' && s.displayedLevel) {
    card.appendChild(h('p', { style: { margin: '0 0 8px', fontSize: '11px', opacity: '0.8' } }, t(PYRAMID_LEVELS[s.displayedLevel - 1].descKey)));
  }
  // چرا؟ — دلایل با مقدارهای واقعی
  const why = h('details', { style: { marginTop: '6px' } });
  const whyBody = h('div', { style: { fontSize: '11px', lineHeight: 2, opacity: '0.9' } });
  for (const r of (pyr.reasons || []).slice(0, 2)) {
    whyBody.appendChild(h('p', { style: { margin: '4px 0' } }, formatReason(r)));
  }
  if (pyr.status === 'unknown' && pyr.missing && pyr.missing.length) {
    whyBody.appendChild(h('p', { style: { margin: '4px 0 8px' } }, t('missing.title') + ' ' + pyr.missing.map((m) => t(m)).join('، ')));
  }
  why.appendChild(h('summary', { style: { cursor: 'pointer', fontSize: '11.5px', listStyle: 'none', display: 'flex', alignItems: 'center', gap: '6px', opacity: '0.9' } }, t('common.why'), iconEl('chevron-down', 14)));
  why.appendChild(whyBody);
  card.appendChild(why);
  card.appendChild(h('button', {
    style: { marginTop: '10px', background: 'rgba(255,255,255,0.18)', border: 'none', color: '#fff', padding: '8px 14px', borderRadius: '10px', fontFamily: 'inherit', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' },
    onclick: () => Router.navigate('/pyramid'),
  }, iconEl('chart-pie', 14), t('pyramid.title')));
  return h('div', { class: 'span-2', style: { margin: '0 -16px' } }, card);
}

function formatReason(reason) {
  const values = { ...(reason.values || {}) };
  for (const [k, v] of Object.entries(values)) {
    if (typeof v === 'number' && (k.includes('deficit') || k.includes('amount') || k.includes('investable') || k === 'target')) values[k] = formatIRRShort(v, Store.unit);
    else if (typeof v === 'number') values[k] = formatNumber(Math.round(v * 10) / 10);
  }
  return t(reason.key, values);
}

// ── کارت قدم بعدی (یک CTA — D1/D2) ──
function nextStepCard() {
  const s = Store.state;
  const ns = s.next;
  if (!ns) return null;
  const values = {};
  if (ns.code === 'next.node2.reason') {
    const target = currentTargetStage(s.coreInputs ? s.coreInputs.shock_balance || 0 : 0, s.coreInputs ? s.coreInputs.essential_base_m || 0 : 0, Store.params());
    values.stage = target ? faDays(target.days) : '';
  }
  if (ns.code === 'income_enough') {
    values.gap = formatIRRShort(Math.max(0, (s.coreInputs ? s.coreInputs.net_flow_m : 0) - 0), Store.unit);
  }
  if (ns.code === 'node4') values.days = '۴۵';
  if (ns.reasonKey === 'next.done.reason') values.days = formatNumber(Store.params().get('chart.review_days'));

  const card = h('div', { class: 'card', style: { margin: '0 16px 12px', border: '1px solid rgba(255,127,0,0.35)', background: 'linear-gradient(135deg, rgba(255,127,0,0.12), rgba(20,37,64,0.9))' } },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' } },
      iconEl('rocket', 18),
      h('p', { style: { margin: 0, fontSize: '10px', color: 'var(--cta)', fontWeight: 700 } }, t('dash.nextStep')),
    ),
    h('h3', { style: { margin: '0 0 4px', fontSize: '15px', fontWeight: 700 } }, t(ns.titleKey)),
    h('p', { style: { margin: '0 0 12px', fontSize: '11.5px', color: 'var(--fg-muted)' } }, reasonText(ns)),
    h('div', { style: { display: 'flex', gap: '8px' } },
      Button({ variant: 'cta', icon: 'play', label: t('next.action'), onClick: () => Router.navigate(ns.cta) }),
      ns.snoozeable ? Button({ variant: 'text', size: 'sm', label: t('common.later'), onClick: () => snoozeNode(ns) }) : h('span', { style: { fontSize: '9.5px', color: 'var(--fg-subtle)', alignSelf: 'center' } }, t('next.cantSnooze')),
    ),
  );
  return h('div', { class: 'span-2', style: { margin: '0 -16px' } }, card);
}

function reasonText(ns) {
  const values = {};
  const s = Store.state;
  if (ns.code === 'shock_absorber' && s.coreInputs) {
    values.months = s.coreInputs.shock_months !== null ? formatNumber(Math.round(s.coreInputs.shock_months * 10) / 10) : '—';
  }
  if (ns.code === 'income_enough') {
    values.gap = formatIRRShort(1000000, Store.unit); // مقدار دقیق در متن reason محاسبه شده
  }
  return t(ns.reasonKey, values);
}

function faDays(days) { return formatNumber(days); }

async function snoozeNode(ns) {
  // next_step_states.snoozed_until (فاز ۵) — به‌جز گره ۲ که در موتور غیرقابل snooze است
  const snoozedUntil = new Date(Date.now() + 7 * 86400000).toISOString();
  const existing = (Store.state.stores.next_step_states || []).find((x) => x.node_code === ns.code);
  await Repo.put('next_step_states', existing ? { ...existing, snoozed_until } : { id: uuidv7(), entity_type: 'next_step_states', node_code: ns.code, snoozed_until, last_shown_at: new Date().toISOString() });
  Toast(t('next.snoozed'), 'info');
  Store.recompute();
  Events.emit(EV.DATA_CHANGED, { store: '*', op: 'snooze' });
}

// ── نرخ‌ها ──
function rateCard(code, labelKey, ic) {
  const s = Store.state;
  const rate = s.rates[code];
  const stale = rate ? Date.now() - Date.parse(rate.fetched_at) > Store.params().get('rates.refresh_minutes') * 60000 : true;
  const card = h('div', { class: 'card pad-sm' },
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h('span', { class: 'row-icon brand' }, iconEl(ic, 16)),
        h('p', { style: { margin: 0, fontSize: '11px', color: 'var(--fg-muted)' } }, t(labelKey))),
      stale ? Badge({ tone: 'warning', icon: 'clock', label: t('dash.rateStale') }) : null,
    ),
    h('p', { class: 'stat-num tabular-nums', style: { margin: 0 } }, rate ? formatIRR(rate.value, Store.unit === 'rial' ? 'hezar_rial' : 'toman', { }) : '—'),
    h('p', { style: { margin: '2px 0 0', fontSize: '10px', color: 'var(--fg-subtle)' } },
      code === 'GOLD_18G_IRT' ? t('dash.ratePerGram') + ' · ' : '',
      rate ? t('dash.rateUpdated', { time: timeAgoFa(Date.parse(rate.fetched_at)) }) : t('common.loading')),
  );
  return card;
}

// ── نردبان ضربه‌گیر ──
function ladderCard() {
  const s = Store.state;
  const inputs = s.coreInputs;
  if (!inputs || inputs.shock_months === null) return null;
  const stages = ladderProgress(inputs.shock_balance || 0, inputs.essential_base_m || 0, Store.params());
  const target = currentTargetStage(inputs.shock_balance || 0, inputs.essential_base_m || 0, Store.params());
  const current = stages.find((st) => st.stage === target.stage);
  const ladder = LadderBar({ stages: stages.map((st) => ({ ...st, is_current: st.stage === target.stage })), daysLabel: t('dash.ladder') });
  const card = h('div', { class: 'card', style: { margin: '0 16px 12px' } },
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
      h('p', { class: 'card-title', style: { display: 'flex', alignItems: 'center', gap: '6px' } }, t('dash.ladder'), TipButton({ text: t('shock.subtitle'), onLesson: () => Router.navigate('/edu/lesson/m1-neuro') })),
      Badge({ tone: 'info', label: t('shock.months', { months: formatNumber(Math.round(inputs.shock_months * 10) / 10) }) }),
    ),
    ladder,
    h('p', { style: { margin: '10px 0 0', fontSize: '11px', color: 'var(--fg-muted)' } },
      t('shock.nextStage', { stage: t(current.key) }) + ' · ' + t('shock.stageAmount', { amount: formatIRR(current.amount, Store.unit) })),
    h('button', { style: { marginTop: '8px', background: 'none', border: 'none', color: 'var(--brand)', fontFamily: 'inherit', fontSize: '11px', cursor: 'pointer', padding: 0 }, onclick: () => Router.navigate('/shock') }, t('common.showMore') + ' ←'),
  );
  return h('div', { class: 'span-2', style: { margin: '0 -16px' } }, card);
}

// ── جریان ماهانه ──
function monthlyFlowCard() {
  const s = Store.state;
  const inputs = s.coreInputs;
  const rows = [
    { label: t('dash.income'), value: inputs && inputs.income_m, tone: 'success', icon: 'arrow-down-left' },
    { label: t('dash.expense'), value: inputs && inputs.expense_m, tone: 'danger', icon: 'arrow-up-right' },
    { label: t('dash.debtService'), value: inputs && inputs.debt_service_m, tone: 'warning', icon: 'credit-card' },
  ];
  const net = inputs && inputs.net_flow_m;
  const card = h('div', { class: 'card', style: { margin: '0 16px 12px' } },
    h('p', { class: 'card-title' }, t('dash.monthlyFlow')),
    ListCard({ rows: rows.map((r) => ListRow({
      icon: r.icon, tone: r.tone, title: r.label,
      value: r.value !== null && r.value !== undefined ? formatIRR(r.value, Store.unit) : '—',
      valueTone: r.tone,
    })) }),
    net !== null && net !== undefined ? h('p', { style: { margin: '10px 0 0', fontSize: '12px', fontWeight: 700 }, class: 'tabular-nums' },
      t('dash.netFlow') + ': ',
      h('span', { style: { color: net >= 0 ? 'var(--success)' : 'var(--danger)' } }, formatIRR(net, Store.unit)),
    ) : null,
  );
  return h('div', { class: 'span-2', style: { margin: '0 -16px' } }, card);
}

// ── پیشرفت آزادی مالی ──
function freedomCard() {
  const s = Store.state;
  const f = s.freedom;
  if (!f || f.freedom_target_usd === null) return null;
  const progress = f.freedom_progress !== null ? Math.min(1, f.freedom_progress) : 0;
  return h('div', { class: 'card', style: { margin: '0 16px 12px' } },
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
      h('p', { class: 'card-title', style: { display: 'flex', alignItems: 'center', gap: '6px' } }, t('dash.freedomProgress'), TipButton({ text: t('tool.freedom-sim.body') || '', onLesson: () => Router.navigate('/edu/lesson/m1-chart') })),
      f.coverage_ratio !== null ? Badge({ tone: f.coverage_ratio >= 1.25 ? 'success' : 'info', label: t('dash.coverage') + ' ' + formatPercent(f.coverage_ratio * 100, 0) }) : null,
    ),
    ProgressBar({ value: progress, label: t('dash.investable') + ' / ' + t('dash.freedomTarget') }),
    h('p', { style: { margin: '8px 0 0', fontSize: '10.5px', color: 'var(--fg-subtle)' } },
      t('dash.freedomTarget') + ': ~' + formatNumber(Math.round(f.freedom_target_usd)) + ' $ · ' + t('tool.freedom-sim.base') + ' ×' + formatNumber(Store.params().get('freedom.multiplier')),
    ),
  );
}

// ── تراکنش‌های اخیر ──
function recentTransactions() {
  const txs = (Store.state.stores.transactions || []).filter((x) => !x.deleted_at).sort((a, b) => String(b.occurred_on).localeCompare(String(a.occurred_on))).slice(0, 5);
  if (txs.length === 0) return null;
  const card = h('div', { class: 'card', style: { margin: '0 16px 12px' } },
    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } },
      h('p', { class: 'card-title' }, t('dash.recentTransactions')),
      h('button', { style: { background: 'none', border: 'none', color: 'var(--brand)', fontFamily: 'inherit', fontSize: '11px', cursor: 'pointer' }, onclick: () => Router.navigate('/cashflow') }, t('common.seeAll')),
    ),
    ListCard({ rows: txs.map((tx) => ListRow({
      icon: tx.kind === 'income' ? 'arrow-down-left' : 'arrow-up-right',
      tone: tx.kind === 'income' ? 'success' : 'danger',
      title: tx.note || t(tx.kind === 'income' ? 'cashflow.filterIncome' : 'cashflow.filterExpense'),
      sub: formatDateFa(tx.occurred_on, Store.calendar),
      value: (tx.kind === 'income' ? '+' : '−') + ' ' + formatIRR(tx.amount, Store.unit),
      valueTone: tx.kind === 'income' ? 'success' : 'danger',
    })) }),
  );
  return h('div', { class: 'span-2', style: { margin: '0 -16px' } }, card);
}

// ── انتخاب سناریوی نمونه (STD-10.6 داده ماک سارا/علی/مریم) ──
function personaPicker() {
  const personas = makeMockPersonas();
  const card = h('div', { class: 'card', style: { margin: '0 16px 12px' } },
    h('p', { class: 'card-title' }, t('dash.personaPick')),
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      ...Object.entries(personas).map(([key, p]) => h('button', {
        class: 'chip',
        onclick: async () => { await seedPersona(p); Toast('نمونه‌ی «' + (p.profile.username) + '» بارگذاری شد', 'success'); location.reload(); },
      }, p.profile.username)),
    ),
  );
  return h('div', { class: 'span-2', style: { margin: '0 -16px' } }, card);
}

async function seedPersona(persona) {
  const dev = Repo.deviceId();
  // دسته‌های سیستمی
  for (const cat of SEED_CATEGORIES) {
    await Repo.put('categories', { id: uuidv7(), entity_type: 'categories', user_id: null, ...cat, is_archived: false });
  }
  Store.saveSettings({}); // settings بدون تغییر
  SettingsStore.saveProfile({ username: persona.profile.username, display_name: persona.profile.display_name, first_login_done: true, created_at: new Date().toISOString() });
  for (const item of persona.cashflow_items) {
    const { name_key, ...rest } = item;
    await Repo.put('cashflow_items', { id: uuidv7(), entity_type: 'cashflow_items', ...rest, name: t(name_key), category_id: null, currency: 'IRR', note: null });
  }
  for (const a of persona.assets || []) {
    const { name_key, ...restA } = a;
    await Repo.put('assets', { id: uuidv7(), entity_type: 'assets', ...restA, name: t(name_key), last_valued_on: new Date().toISOString().slice(0, 10), currency: 'IRR', quantity: a.quantity || null, unit: a.unit || null, is_archived: false });
  }
  for (const d of persona.debts || []) {
    const { name_key, ...restD } = d;
    await Repo.put('debts', { id: uuidv7(), entity_type: 'debts', ...restD, name: t(name_key), creditor: null, currency: 'IRR', original_amount: d.balance, interest_rate_bp: null, next_due_on: null, status: 'active', note: null });
  }
  await Repo.refreshRates();
}
