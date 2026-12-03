// features/tools.js — هاب ابزارها (فاز ۷): هسته (همیشه آزاد) + M1-M5 (قفل نرم) + حرفه‌ای (پولی)
// ابزارهای ماژول ۱ (P7-US5): پیمان، مدل عملکرد، ماتریس ثروت، سود مرکب، شبیه‌ساز آزادی
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Repo } from '../data/repository.js';
import { pageHead, refreshAll } from './core-pages.js';
import { Card, Badge, Button, Toast, EmptyState, TipButton, MoneyInput, Field, ProgressBar, Sheet, safeDelete, ListRow, ListCard, Donut, Legend, Stepper } from '../ui/components.js';
import { FEATURES, TIPS, TRAININGS } from '../data/content.js';
import { compoundLumpSum, compoundWithMonthly, compoundSchedule } from '../domain/compound.js';
import { freedomWhatIf } from '../domain/freedom.js';
import { formatIRR, formatIRRShort } from '../utils/money.js';
import { formatNumber, formatDecimal, faDigits } from '../utils/digits.js';
import { formatDateFa, todayISO } from '../utils/calendar.js';
import { uuidv7 } from '../utils/uuid.js';

// متادیتای نمایش ابزارها (نام/آیکون/گروه)
const TOOL_META = {
  'tool.cashflow': { icon: 'arrow-right-left', route: '/cashflow' },
  'tool.assets': { icon: 'wallet', route: '/assets' },
  'tool.debts': { icon: 'credit-card', route: '/debts' },
  'tool.shock': { icon: 'piggy-bank', route: '/shock' },
  'tool.goals': { icon: 'flag', route: '/goals' },
  'tool.pyramid': { icon: 'chart-pie', route: '/pyramid' },
  'tool.pledge': { icon: 'heart', route: '/tools/pledge' },
  'tool.fpm': { icon: 'scale', route: '/tools/fpm' },
  'tool.wealth-matrix': { icon: 'chart-pie', route: '/tools/wealth-matrix' },
  'tool.compound': { icon: 'calculator', route: '/tools/compound' },
  'tool.freedom-sim': { icon: 'rocket', route: '/tools/freedom-sim' },
  'tool.beliefs': { icon: 'brain', route: '/tools/beliefs' },
  'tool.budget': { icon: 'percent', route: '/tools/budget' },
  'tool.hour-value': { icon: 'clock', route: '/tools/hour-value' },
  'tool.leak-audit': { icon: 'search', route: '/tools/leak-audit' },
  'tool.impulse-hold': { icon: 'pause', route: '/tools/impulse-hold' },
  'tool.joy-list': { icon: 'lightbulb', route: '/tools/joy-list' },
  'tool.income-plan': { icon: 'briefcase', route: '/tools/income-plan' },
  'tool.jitzon': { icon: 'scale', route: '/tools/jitzon' },
  'tool.readiness': { icon: 'rocket', route: '/tools/readiness' },
  'tool.portfolio': { icon: 'chart-pie', route: '/tools/portfolio' },
  'tool.invest-checklist': { icon: 'check-circle', route: '/tools/invest-checklist' },
  'tool.profit-rules': { icon: 'trending-up', route: '/tools/profit-rules' },
  'tool.markets': { icon: 'globe', route: '/tools/markets' },
  'tool.advanced-reports': { icon: 'file-text', route: '/tools/advanced-reports' },
};

const GROUPS = [
  { code: 'CORE', labelKey: 'tools.core' },
  { code: 'M1', labelKey: 'tools.m1' },
  { code: 'M2', labelKey: 'tools.m2' },
  { code: 'M3', labelKey: 'tools.m3' },
  { code: 'M4', labelKey: 'tools.m4' },
  { code: 'M5', labelKey: 'tools.m5' },
  { code: 'PRO', labelKey: 'tools.pro' },
];

export async function renderTools() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tools.title'), t('tools.subtitle')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);

  for (const group of GROUPS) {
    const feats = FEATURES.filter((f) => f.module_code === group.code && f.is_active);
    if (feats.length === 0) continue;
    body.appendChild(h('p', { class: 'section-label', style: { margin: '14px 0 8px' } }, t(group.labelKey)));
    const rows = feats.map((f) => {
      const meta = TOOL_META[f.key] || { icon: 'package', route: '/tools' };
      const status = Store.featureStatus(f.key).status;
      const tip = Store.tipFor(f.key);
      const nameEl = h('span', { style: { display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 } },
        h('span', {}, t(f.key)),
        tip ? TipButton({ text: tip.text, onLesson: () => Router.navigate('/edu/lesson/' + tip.lesson_slug) }) : null,
      );
      let end = null;
      if (status === 'locked_soft') end = Badge({ tone: 'warning', icon: 'lock', label: t('tools.lockedSoft') });
      else if (status === 'locked_paid') end = Badge({ tone: 'info', icon: 'crown', label: t('tools.lockedPaid') });
      else end = Badge({ tone: 'success', icon: 'check-circle', label: '' });
      if (status === 'unlocked') end = iconEl('chevron-left', 16);
      return ListRow({
        icon: meta.icon, tone: group.code === 'CORE' ? 'success' : 'brand',
        title: '', sub: status === 'unlocked' ? '' : '',
        end,
        onClick: () => {
          if (status === 'unlocked') Router.navigate(meta.route);
          else openLockedFeature(f, status, meta);
        },
        title: nameEl,
      });
    });
    body.appendChild(ListCard({ rows }));
  }
  return root;
}

/** کارت ابزار قفل‌شده با پیش‌نمایش + «درس را ببین» + «قبلاً بلدم» (P7-US3) */
function openLockedFeature(feature, status, meta) {
  const introLesson = feature.intro_lesson;
  const { openAlreadyKnow } = educationRef();
  Sheet.open({
    title: t(feature.key),
    children: [
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' } },
        h('span', { class: 'row-icon warning' }, iconEl(meta.icon, 18)),
        h('span', { style: { fontSize: '12px', color: 'var(--fg-muted)' } }, status === 'locked_paid' ? t('sale.upgradeHint') : t('edu.unlockHint', { lesson: introLesson ? lessonTitle(introLesson) : '—' })),
      ),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
        status === 'locked_soft' && introLesson ? Button({ variant: 'brand', icon: 'play', label: t('edu.watchLesson'), block: true, onClick: () => Router.navigate('/edu/lesson/' + introLesson) }) : null,
        status === 'locked_soft' ? Button({ variant: 'ghost', icon: 'graduation-cap', label: t('edu.alreadyKnow'), block: true, onClick: () => { const { openAlreadyKnow } = educationRef(); openAlreadyKnow(feature.key); } }) : null,
        status === 'locked_paid' ? Button({ variant: 'cta', icon: 'crown', label: t('tools.buy'), block: true, onClick: () => Router.navigate('/sale') }) : null,
      ),
    ],
  });
}

function lessonTitle(slug) {
  for (const tr of (educationRef().TRAININGS || [])) {
    const l = (tr.lessons || []).find((x) => x.slug === slug);
    if (l) return t('edu.' + tr.slug);
  }
  return slug;
}

import { openAlreadyKnow } from './education.js';
function educationRef() { return { openAlreadyKnow, TRAININGS: FEATURES }; }

// ═══════════ M1-۱: پیمان رشد مالی (با امضای دیجیتال) ═══════════
export async function renderPledge() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.pledge'), t('tool.pledge.body')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const pledges = (Store.state.stores.commitment_pledges || []).filter((p) => !p.deleted_at);
  const signed = pledges[pledges.length - 1];
  const name = Store.profile.display_name || Store.profile.username || '';
  const text = t('tool.pledge.text', { name });
  body.appendChild(Card({ children: [
    h('p', { style: { margin: 0, fontSize: '13px', lineHeight: 2.4 } }, text),
    h('div', { style: { height: '10px' } }),
    signed ? h('p', { style: { margin: 0, fontSize: '11px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '6px' } }, iconEl('check-circle', 14), t('tool.pledge.signed', { date: formatDateFa(String(signed.signed_at).slice(0, 10), Store.calendar) })) : null,
    h('div', { style: { height: '12px' } }),
    signed && signed.clauses ? ListCard({ rows: signed.clauses.map((c) => ListRow({ icon: 'check', tone: 'success', title: c.text })) }) : null,
    h('div', { style: { height: '12px' } }),
    Button({ variant: signed ? 'ghost' : 'cta', icon: 'pencil', label: signed ? t('tool.pledge.resign') : t('tool.pledge.sign'), block: true, onClick: async () => {
      const id = uuidv7();
      await Repo.put('commitment_pledges', {
        entity_type: 'commitment_pledges', version: (pledges.length + 1),
        clauses: [
          { key: 'no-shame', text: 'بدون شرم از گذشته‌ی مالی' },
          { key: 'no-blame', text: 'بدون سرزنش خود و دیگران' },
          { key: 'step-by-step', text: 'قدم‌به‌قدم و با صداقت' },
          { key: 'why', text: 'هر عدد را با دلیل می‌بینم' },
        ],
        signed_at: new Date().toISOString(),
      });
      Toast(t('tool.pledge.signed', { date: formatDateFa(todayISO(), Store.calendar) }), 'success');
      refreshAll();
    } }),
  ] }));
  return root;
}

// ═══════════ M1-۲: مدل عملکرد مالی (از داده‌ی هسته) ═══════════
export async function renderFPM() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.fpm')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const inputs = s.coreInputs;
  if (!inputs || inputs.income_m === null) {
    body.appendChild(EmptyState({ icon: 'scale', title: t('dash.empty.title'), body: t('dash.empty.body'), actionLabel: t('quick.title'), onAction: () => Router.navigate('/quick-add?type=income') }));
    return root;
  }
  const cols = [
    { label: t('tool.fpm.income'), value: inputs.income_m, icon: 'arrow-down-left', tone: 'success' },
    { label: t('tool.fpm.expense'), value: (inputs.expense_m || 0) + (inputs.debt_service_m || 0), icon: 'arrow-up-right', tone: 'danger' },
    { label: t('tool.fpm.assets'), value: (s.stores.assets || []).filter((a) => !a.deleted_at).reduce((x, a) => x + (a.last_value || 0), 0), icon: 'wallet', tone: 'brand' },
  ];
  body.appendChild(h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' } }, cols.map((c) => Card({ padSm: true, children: [
    h('div', { style: { textAlign: 'center' } },
      h('span', { class: `row-icon ${c.tone}`, style: { margin: '0 auto 6px' } }, iconEl(c.icon, 16)),
      h('p', { style: { margin: 0, fontSize: '9.5px', color: 'var(--fg-muted)' } }, c.label),
      h('p', { class: 'tabular-nums', style: { margin: 0, fontWeight: 700, fontSize: '12px' } }, formatIRRShort(c.value, Store.unit)),
    ),
  ] }))));
  body.appendChild(h('div', { style: { height: '12px' } }));
  // ترکیب سه‌ضلعی با دونات
  const total = cols[2].value;
  const assets = (s.stores.assets || []).filter((a) => !a.deleted_at);
  const byRole = new Map();
  for (const a of assets) byRole.set(a.role || 'other', (byRole.get(a.role || 'other') || 0) + (a.last_value || 0));
  const segments = [...byRole.entries()].map(([role, value]) => ({ value, label: t('assets.role.' + (role === 'shock_absorber' ? 'shock' : role === 'personal_use' ? 'personal' : role)) }));
  if (assets.length) {
    body.appendChild(Card({ title: t('tool.fpm.assets'), children: [
      Donut({ segments, centerLabel: t('assets.total'), centerValue: formatIRRShort(total, Store.unit) }),
      Legend({ items: segments.map((seg) => ({ ...seg, pct: Math.round((seg.value / (total || 1)) * 100) })) }),
    ] }));
  }
  return root;
}

// ═══════════ M1-۳: ماتریس ثروت ═══════════
export async function renderWealthMatrix() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.wealth-matrix'), t('tool.wealth-matrix.cashflow') + ' × ' + t('tool.wealth-matrix.assets')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const inputs = s.coreInputs;
  const net = inputs ? inputs.net_flow_m : null;
  const assetsValue = (s.stores.assets || []).filter((a) => !a.deleted_at).reduce((x, a) => x + (a.last_value || 0), 0);
  // آستانه «دارایی زیاد» = ۶ ماه هزینه ضروری (ساده و قابل‌فهم)
  const base = inputs ? (inputs.essential_base_m || 0) : 0;
  const rich = base > 0 ? assetsValue >= base * 6 : assetsValue > 0;
  const positive = net !== null && net >= 0;
  const strategyKey = positive ? (rich ? 'tool.wealth-matrix.strategy.posHigh' : 'tool.wealth-matrix.strategy.posLow') : (rich ? 'tool.wealth-matrix.strategy.negHigh' : 'tool.wealth-matrix.strategy.negLow');

  const cell = (labelKey, isYou) => h('div', { style: {
    padding: '18px 10px', borderRadius: '12px', textAlign: 'center',
    background: isYou ? 'linear-gradient(135deg, var(--brand), var(--brand-dark))' : 'rgba(255,255,255,0.04)',
    border: '1px solid ' + (isYou ? 'transparent' : 'var(--line)'),
    color: isYou ? '#fff' : 'var(--fg-muted)', fontSize: '11px', position: 'relative',
  } }, t(labelKey), isYou ? h('p', { style: { margin: '4px 0 0', fontSize: '9.5px', fontWeight: 700 } }, '◄ ' + t('tool.wealth-matrix.you')) : null);

  const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'auto 1fr 1fr', gap: '6px', alignItems: 'stretch' } },
    h('span', {}),
    h('span', { style: { textAlign: 'center', fontSize: '10px', color: 'var(--fg-subtle)' } }, t('tool.wealth-matrix.assets') + ' ' + t('tool.wealth-matrix.low')),
    h('span', { style: { textAlign: 'center', fontSize: '10px', color: 'var(--fg-subtle)' } }, t('tool.wealth-matrix.assets') + ' ' + t('tool.wealth-matrix.high')),
    h('span', { style: { writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontSize: '10px', color: 'var(--fg-subtle)', textAlign: 'center' } }, t('tool.wealth-matrix.cashflow') + ' ' + t('tool.wealth-matrix.negative')),
    cell('tool.wealth-matrix.strategy.negLow', !positive && !rich),
    cell('tool.wealth-matrix.strategy.negHigh', !positive && rich),
    h('span', { style: { writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontSize: '10px', color: 'var(--fg-subtle)', textAlign: 'center' } }, t('tool.wealth-matrix.cashflow') + ' ' + t('tool.wealth-matrix.positive')),
    cell('tool.wealth-matrix.strategy.posLow', positive && !rich),
    cell('tool.wealth-matrix.strategy.posHigh', positive && rich),
  );
  body.appendChild(Card({ children: [grid] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(Card({ title: t('pyramid.forNext'), children: [h('p', { style: { margin: 0, fontSize: '12px', lineHeight: 2.2 } }, t(strategyKey))] }));
  return root;
}

// ═══════════ M1-۴: ماشین‌حساب سود مرکب ═══════════
export async function renderCompound() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.compound')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const unit = Store.unit;
  const initial = MoneyInput({ unitKey: unit, label: t('tool.compound.initial') });
  const monthly = MoneyInput({ unitKey: unit, label: t('tool.compound.monthly') });
  const rateInput = h('input', { class: 'input num', inputMode: 'decimal', value: '25', 'aria-label': t('tool.compound.rate') });
  const yearsInput = h('input', { class: 'input num', inputMode: 'numeric', value: '10', 'aria-label': t('tool.compound.years') });
  const resultCard = Card({ title: t('tool.compound.result'), children: [h('p', { class: 'stat-num tabular-nums', style: { margin: 0 } }, '—')] });
  const scheduleHost = h('div', {});

  function calc() {
    const p = initial.irr || 0;
    const m = monthly.irr || 0;
    const r = Number(String(rateInput.value).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))) || 0;
    const y = Number(String(yearsInput.value).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))) || 0;
    if (y <= 0 || y > 50) { resultCard.children[1].textContent = '—'; return; }
    const v = compoundWithMonthly(p, m, r, y);
    resultCard.children[1].textContent = formatIRR(v, unit);
    // جدول رشد سالانه (معادل متنی نمودار — STD-6.8)
    scheduleHost.innerHTML = '';
    const rows = compoundSchedule(p, m, r, y).filter((row) => row.year % Math.max(1, Math.ceil(y / 5)) === 0 || row.year === y);
    for (const row of rows) {
      scheduleHost.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', fontSize: '11px', padding: '5px 0' } },
        h('span', { style: { width: '52px', color: 'var(--fg-subtle)' } }, t('edu.min', { min: '' }) === '' ? '' : 'سال ' + faDigits(row.year)),
        ProgressBar({ value: v > 0 ? row.balance / v : 0, thin: true }),
        h('span', { class: 'tabular-nums', style: { width: '88px', textAlign: 'end' } }, formatIRRShort(row.balance, unit)),
      ));
    }
  }
  for (const input of [initial.input, monthly.input, rateInput, yearsInput]) input.addEventListener('input', calc);

  body.appendChild(Card({ children: [
    Field({ label: t('tool.compound.initial'), children: [initial.el] }),
    Field({ label: t('tool.compound.monthly'), children: [monthly.el] }),
    Field({ label: t('tool.compound.rate'), children: [rateInput] }),
    Field({ label: t('tool.compound.years'), children: [yearsInput] }),
    h('div', { style: { height: '4px' } }),
    Button({ variant: 'cta', icon: 'calculator', label: t('common.ok'), block: true, onClick: async () => {
      calc();
      await Repo.put('tool_runs', {
        entity_type: 'tool_runs', tool_key: 'tool.compound',
        inputs: { initial: initial.irr, monthly: monthly.irr, rate: rateInput.value, years: yearsInput.value },
        outputs: { result: 0 }, rate_snapshot_id: Store.state.rates.USD_IRT ? Store.state.rates.USD_IRT.id : null,
        created_at: new Date().toISOString(),
      });
      Toast(t('tool.compound.save'), 'success');
    } }),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(resultCard);
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(Card({ title: t('tool.compound.schedule'), children: [scheduleHost] }));
  calc();
  return root;
}

// ═══════════ M1-۵: شبیه‌ساز عدد آزادی (چه‌می‌شود اگر…) ═══════════
export async function renderFreedomSim() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.freedom-sim'), '±۱۰٪ ' + t('common.amount')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const inputs = s.coreInputs;
  const params = Store.params();
  const base = { expense_m: inputs ? inputs.expense_m : null, debt_service_m: inputs ? inputs.debt_service_m : 0, investable_usd: inputs ? inputs.investable_usd : 0, usd_rate: s.rates.USD_IRT ? s.rates.USD_IRT.value : null };
  if (base.expense_m === null) {
    body.appendChild(EmptyState({ icon: 'rocket', title: t('dash.empty.title'), body: t('dash.empty.body') }));
    return root;
  }
  const current = s.freedom;
  const less = freedomWhatIf(base, -10, params);
  const more = freedomWhatIf(base, 10, params);
  const row = (labelKey, f) => Card({ padSm: true, children: [
    h('p', { style: { margin: 0, fontSize: '10.5px', color: 'var(--fg-muted)' } }, labelKey),
    h('p', { class: 'tabular-nums', style: { margin: 0, fontWeight: 700 } }, f && f.freedom_target_usd !== null ? '~' + formatNumber(Math.round(f.freedom_target_usd)) + ' $' : '—'),
    f && f.freedom_progress !== null ? ProgressBar({ value: Math.min(1, f.freedom_progress), thin: true }) : null,
  ] });
  body.appendChild(h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' } },
    row(t('tool.freedom-sim.base'), current),
    row(t('tool.freedom-sim.scenario', { dir: t('tool.freedom-sim.less') }), less),
    row(t('tool.freedom-sim.scenario', { dir: t('tool.freedom-sim.more') }), more),
  ));
  body.appendChild(h('div', { style: { height: '12px' } }));
  // سال‌ها تا هدف با پس‌انداز فعلی
  const saving = inputs.net_flow_m || 0;
  if (saving > 0 && current && current.freedom_target_usd) {
    const needUsd = current.freedom_target_usd - (inputs.investable_usd || 0);
    const usdRate = base.usd_rate || 1;
    const years = Math.max(0.1, (needUsd * usdRate) / (saving * 12));
    body.appendChild(Card({ children: [h('p', { style: { margin: 0, fontSize: '12px', lineHeight: 2.2 } }, t('tool.freedom-sim.yearsAtSave', { amount: formatIRR(saving, Store.unit), years: formatDecimal(years, 1) }))] }));
  }
  return root;
}
