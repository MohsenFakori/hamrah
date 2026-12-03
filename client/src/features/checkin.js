// features/checkin.js — بررسی دوره‌ای (P6-US2) و ترجیح‌های پیامک (P6-US3/US4)
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Repo } from '../data/repository.js';
import { pageHead, refreshAll } from './core-pages.js';
import { Card, Badge, Button, MoneyInput, Sheet, Toast, Stepper, EmptyState, Toggle, Segmented } from '../ui/components.js';
import { formatIRR } from '../utils/money.js';
import { formatNumber } from '../utils/digits.js';
import { checkinPeriodDays } from '../domain/params.js';
import { uuidv7 } from '../utils/uuid.js';
import { todayISO } from '../utils/calendar.js';

const STEPS = [
  { key: 'income', labelKey: 'checkin.step.income' },
  { key: 'expense', labelKey: 'checkin.step.expense' },
  { key: 'installments', labelKey: 'checkin.step.installments' },
  { key: 'assets', labelKey: 'checkin.step.assets' },
];

export async function renderCheckin() {
  const root = h('div', {});
  root.appendChild(pageHead(t('checkin.title'), t('checkin.subtitle')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const period = s.settings.checkin_period || 'monthly';
  const last = (s.stores.checkins || []).filter((c) => c.status === 'completed').slice(-1)[0];

  // وضعیت موعد
  const periodDays = checkinPeriodDays(period);
  const daysSince = last && last.completed_at ? Math.round((Date.now() - Date.parse(last.completed_at)) / 86400000) : null;
  const due = daysSince === null || daysSince >= periodDays;
  body.appendChild(Card({ children: [
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
      h('p', { style: { margin: 0, fontSize: '12.5px', fontWeight: 700 } }, t('checkin.period') + ': ' + t('settings.period.' + period)),
      due ? Badge({ tone: 'success', icon: 'bell-ring', label: t('dash.checkinDue') }) : Badge({ tone: 'plain', label: t('checkin.nextDue', { date: last ? formatNumber(periodDays - daysSince) + ' ' + 'روز' : '—' }) }),
    ),
    h('p', { style: { margin: '6px 0 0', fontSize: '11px', color: 'var(--fg-muted)', lineHeight: 2 } }, t('checkin.staleWarning')),
    h('div', { style: { height: '12px' } }),
    due ? Button({ variant: 'cta', icon: 'refresh-cw', label: t('checkin.title'), block: true, onClick: () => startCheckinFlow() })
      : h('div', { style: { display: 'flex', gap: '10px' } },
        Button({ variant: 'ghost', label: t('checkin.remindLater'), onClick: () => Toast(t('checkin.remindLater') + ' ✓', 'info') }),
        Button({ variant: 'brand', label: t('checkin.title'), onClick: () => startCheckinFlow() })),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));

  // دوره‌ی بررسی (تنظیم کاربر — P6-US1)
  body.appendChild(Card({ title: t('settings.checkinPeriod'), children: [
    Segmented({
      options: [
        { value: 'weekly', labelKey: 'settings.period.weekly' },
        { value: 'monthly', labelKey: 'settings.period.monthly' },
        { value: 'quarterly', labelKey: 'settings.period.quarterly' },
      ],
      value: period,
      onChange: (v) => { Store.saveSettings({ checkin_period: v }); Toast(t('common.saved'), 'success'); },
    }),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(h('button', { style: { background: 'none', border: 'none', color: 'var(--brand)', fontFamily: 'inherit', fontSize: '12px', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: '6px' }, onclick: () => Router.navigate('/notifications') }, iconEl('bell', 15), t('notif.title')));
  return root;
}


// ═══════════ جریان بررسی (شیت تمام‌صفحه با گام‌ها) ═══════════
function startCheckinFlow() {
  const s = Store.state;
  const incomeItems = (s.stores.cashflow_items || []).filter((x) => x.kind === 'income' && !x.deleted_at && x.is_active !== false);
  const expenseItems = (s.stores.cashflow_items || []).filter((x) => x.kind === 'expense' && !x.deleted_at && x.is_active !== false);
  const debts = (s.stores.debts || []).filter((d) => !d.deleted_at && d.status === 'active');
  const assets = (s.stores.assets || []).filter((a) => !a.deleted_at && !a.is_archived);
  const lastCheckin = (s.stores.checkins || []).filter((c) => c.status === 'completed').slice(-1)[0];

  const results = { income: new Map(), expense: new Map(), installments: new Map(), assets: new Map() };
  let stepIdx = 0;
  let sheet = null;

  const stepLabel = h('p', { style: { margin: 0 } });
  const stepper = h('div', {});
  const content = h('div', {});

  function render() {
    const step = STEPS[stepIdx];
    stepper.innerHTML = '';
    stepper.appendChild(Stepper({ steps: STEPS.map((st) => t(st.labelKey)), current: stepIdx }));
    content.innerHTML = '';
    const rows = collectRows(step.key);
    if (rows.length === 0) {
      content.appendChild(EmptyState({ icon: 'inbox', title: t('common.empty'), body: '' }));
      content.appendChild(nextBtn());
      return;
    }
    for (const row of rows) {
      content.appendChild(checkRow(row, step.key));
    }
    content.appendChild(h('div', { style: { height: '12px' } }));
    content.appendChild(nextBtn());
  }

  function collectRows(stepKey) {
    if (stepKey === 'income') return incomeItems.map((item) => ({ id: item.id, label: item.name || t('cat.salary'), current: item.amount, map: 'income' }));
    if (stepKey === 'expense') return expenseItems.map((item) => ({ id: item.id, label: item.name || t('cat.shopping'), current: item.amount, nature: item.nature, map: 'expense' }));
    if (stepKey === 'installments') return debts.map((d) => ({ id: d.id, label: d.name || t('debts.title'), current: d.monthly_payment || 0, map: 'installments', debt: d }));
    return assets.map((a) => ({ id: a.id, label: a.name || t('assets.title'), current: a.last_value || 0, map: 'assets', asset: a }));
  }

  function checkRow(row, stepKey) {
    // پیشنهاد هوشمند از دوره‌ی قبل (D3)
    const suggest = suggestionFor(row, stepKey);
    const rowEl = h('div', { class: 'card pad-sm', style: { marginBottom: '8px' } },
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
        h('div', { style: { minWidth: 0 } },
          h('p', { style: { margin: 0, fontSize: '12.5px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', 'text-overflow': 'ellipsis' } }, row.label),
          h('p', { style: { margin: 0, fontSize: '10.5px', color: 'var(--fg-muted)' }, class: 'tabular-nums' }, formatIRR(row.current, Store.unit)),
        ),
        h('div', { style: { display: 'flex', gap: '6px', flexShrink: 0 } },
          Button({ variant: 'ghost', size: 'sm', label: t('checkin.same'), onClick: () => { results[row.map].set(row.id, { value: row.current, edited: false, row }); markSame(rowEl); } }),
          Button({ variant: 'brand', size: 'sm', label: t('checkin.edit'), onClick: () => openEdit(row, rowEl) }),
        ),
      ),
      suggest !== null ? h('p', { style: { margin: '4px 0 0', fontSize: '10px', color: 'var(--fg-subtle)' } }, t('checkin.suggest', { value: formatIRR(suggest, Store.unit) })) : null,
    );
    return rowEl;
  }

  function suggestionFor(row, stepKey) {
    if (!lastCheckin) return null;
    const snap = lastCheckin.snapshot || {};
    const list = snap[stepKey];
    if (!Array.isArray(list)) return null;
    const found = list.find((r) => r.id === row.id);
    return found ? found.value : null;
  }

  function markSame(rowEl) {
    rowEl.style.borderColor = 'var(--success)';
  }

  function openEdit(row, rowEl) {
    const money = MoneyInput({ unitKey: Store.unit, initialIRR: row.current });
    Sheet.open({
      title: row.label,
      children: [
        money.el,
        h('div', { style: { height: '10px' } }),
        Button({ variant: 'cta', icon: 'check', label: t('common.ok'), block: true, onClick: () => {
          if (money.irr === null) { Toast(t('err.amountRequired'), 'error'); return; }
          results[row.map].set(row.id, { value: money.irr, edited: true, row });
          rowEl.querySelector('.tabular-nums').textContent = formatIRR(money.irr, Store.unit);
          markSame(rowEl);
          document.querySelector('.sheet-root').classList.remove('open');
          document.querySelector('.sheet-root').innerHTML = '';
          document.body.style.overflow = '';
        } }),
      ],
    });
  }

  function nextBtn() {
    const isLast = stepIdx === STEPS.length - 1;
    return h('div', { style: { display: 'flex', gap: '10px' } },
      Button({ variant: 'text', label: t('checkin.skip'), onClick: () => finish(true) }),
      Button({ variant: 'cta', icon: isLast ? 'check' : 'chevron-left', label: isLast ? t('checkin.finish') : t('common.next'), block: true, onClick: () => {
        if (isLast) finish(false);
        else { stepIdx += 1; render(); }
      } }),
    );
  }

  async function finish(skipped) {
    const s2 = Store.state;
    const inputs = s2.coreInputs || {};
    const snapshot = {
      income: [...results.income.entries()].map(([id, r]) => ({ id, value: r.value })),
      expense: [...results.expense.entries()].map(([id, r]) => ({ id, value: r.value })),
      installments: [...results.installments.entries()].map(([id, r]) => ({ id, value: r.value })),
      assets: [...results.assets.entries()].map(([id, r]) => ({ id, value: r.value })),
    };
    // اعمال تغییرات ویرایش‌شده روی داده‌ها
    for (const [id, r] of results.expense.entries()) {
      if (!r.edited) continue;
      const item = (s2.stores.cashflow_items || []).find((x) => x.id === id);
      if (item) await Repo.put('cashflow_items', { ...item, amount: r.value });
    }
    for (const [id, r] of results.income.entries()) {
      if (!r.edited) continue;
      const item = (s2.stores.cashflow_items || []).find((x) => x.id === id);
      if (item) await Repo.put('cashflow_items', { ...item, amount: r.value });
    }
    for (const [id, r] of results.installments.entries()) {
      if (!r.edited) continue;
      const d = (s2.stores.debts || []).find((x) => x.id === id);
      if (d) await Repo.put('debts', { ...d, monthly_payment: r.value, remaining_installments: r.value > 0 ? Math.ceil((d.balance || 0) / r.value) : null });
    }
    for (const [id, r] of results.assets.entries()) {
      if (!r.edited) continue;
      const a = (s2.stores.assets || []).find((x) => x.id === id);
      if (a) {
        await Repo.put('assets', { ...a, last_value: r.value, last_valued_on: todayISO() });
        await Repo.put('asset_valuations', { entity_type: 'asset_valuations', asset_id: id, as_of: todayISO(), value: r.value, currency: 'IRR', quantity: a.quantity || null, unit_rate: null, rate_snapshot_id: null, method: 'manual', note: null });
      }
    }
    const edited = [...results.income.values(), ...results.expense.values(), ...results.installments.values(), ...results.assets.values()].some((r) => r.edited);
    // رکورد بررسی (append_only)
    const periodDays = checkinPeriodDays(s2.settings.checkin_period || 'monthly');
    const periodEnd = todayISO();
    const periodStart = new Date(Date.now() - periodDays * 86400000).toISOString().slice(0, 10);
    await Repo.put('checkins', {
      entity_type: 'checkins', period_type: s2.settings.checkin_period || 'monthly',
      period_start: periodStart, period_end: periodEnd, status: skipped ? 'skipped' : 'completed',
      income_monthly: inputs.income_m || 0, expense_monthly: inputs.expense_m || 0,
      expense_essential_monthly: inputs.expense_essential_m || 0, debt_payment_monthly: inputs.debt_service_m || 0,
      method: edited ? 'edited' : 'confirmed_same', snapshot, completed_at: new Date().toISOString(),
    });
    Sheet.close(sheet);
    await Store.reloadStore('checkins');
    Store.recompute();
    Toast(skipped ? t('checkin.skip') + ' ✓' : t('checkin.done'), 'success');
    refreshAll();
  }

  sheet = Sheet.open({
    title: t('checkin.title'),
    children: [stepper, content],
    onClose: null,
  });
  render();
}

// ═══════════ ترجیح‌های اعلان (P6-US3/US4) ═══════════
export async function renderNotifications() {
  const root = h('div', {});
  root.appendChild(pageHead(t('notif.title'), t('notif.subtitle')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const prefs = {};
  for (const p of s.stores.notification_preferences || []) prefs[p.type] = p.enabled !== false;

  const TYPES = [
    { type: 'checkin_due', key: 'notif.checkinDue' },
    { type: 'inactivity', key: 'notif.inactivity' },
    { type: 'milestone', key: 'notif.milestone' },
    { type: 'quarterly_review', key: 'notif.quarterly' },
  ];
  const card = Card({ title: t('notif.title') });
  for (const typ of TYPES) {
    const current = prefs[typ.type] !== false;
    card.appendChild(Toggle({
      checked: current, label: t(typ.key),
      onChange: async (next) => {
        const existing = (s.stores.notification_preferences || []).find((p) => p.type === typ.type);
        const fields = { entity_type: 'notification_preferences', type: typ.type, enabled: next };
        if (existing) await Repo.put('notification_preferences', { ...fields, id: existing.id });
        else await Repo.put('notification_preferences', fields);
        Toast(next ? '✓' : t('notif.disabled'), next ? 'success' : 'info');
      },
    }));
  }
  body.appendChild(card);
  body.appendChild(h('div', { style: { height: '12px' } }));
  // خلاصه‌ی «چه زمانی پیام می‌گیرم»
  const params = Store.params();
  const maxWeek = params.get('sms.max_per_week');
  const qh = params.get('sms.quiet_hours');
  body.appendChild(Card({ title: t('notif.summary'), children: [
    h('p', { style: { margin: 0, fontSize: '12px', color: 'var(--fg-muted)', lineHeight: 2.1 } },
      t('notif.summaryBody', { period: t('settings.period.' + (s.settings.checkin_period || 'monthly')), max: formatNumber(maxWeek), quiet: qh.start + '–' + qh.end })),
  ] }));
  return root;
}
