// features/core-pages.js — ماژول هسته (فاز ۵): درآمد/هزینه، دارایی، بدهی، ضربه‌گیر، هدف، هرم، ثبت سریع
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Repo } from '../data/repository.js';
import { Events, EV } from '../core/events.js';
import { Card, Badge, Button, Field, TextInput, MoneyInput, Select, Segmented, Sheet, Toast, EmptyState, ListRow, ListCard, Donut, Legend, safeDelete, TipButton, DateField, Accordion, ProgressBar, ConfirmDialog, PyramidStack } from '../ui/components.js';
import { formatIRR, formatIRRShort, unitInputToIRR } from '../utils/money.js';
import { formatNumber, formatDecimal } from '../utils/digits.js';
import { formatDateFa, todayISO, daysBetween } from '../utils/calendar.js';
import { SEED_CATEGORIES, ASSET_CLASSES, ASSET_ROLES, DEBT_KINDS, GOAL_KINDS } from '../data/schema.js';
import { PYRAMID_LEVELS } from '../domain/pyramid.js';
import { ladderProgress, currentTargetStage, suggestStartStage, shockLadder } from '../domain/shock.js';
import { uuidv7 } from '../utils/uuid.js';
import { SettingsStore } from '../data/settings-store.js';

export function pageHead(title, sub, extra) {
  return h('div', { class: 'page-head' },
    h('button', { class: 'icon-btn back', 'aria-label': t('common.back'), onclick: () => Router.back() }, iconEl('chevron-right', 20)),
    h('div', { style: { flex: '1' } },
      h('h2', { class: 'title' }, title),
      sub ? h('p', { class: 'sub' }, sub) : null),
    extra,
  );
}

// ═══════════ ثبت سریع (P5-US2): ورود از داشبورد ═══════════
export async function renderQuickAdd(query) {
  const root = h('div', {});
  const type = query.type || 'expense';
  setTimeout(() => {
    if (type === 'expense' || type === 'income') openCashflowItemSheet(type);
    else if (type === 'asset') openAssetSheet();
    else if (type === 'debt') openDebtSheet();
    else if (type === 'goal') openGoalSheet();
    Router.navigate('/dashboard', { replace: true });
  }, 50);
  return root;
}

// ═══════════ درآمد/هزینه (P5-US3) ═══════════
export async function renderCashflow() {
  const root = h('div', {});
  root.appendChild(pageHead(t('cashflow.title'), t('cashflow.items') + ' + ' + t('cashflow.transactions')));
  let tab = 'items';
  const body = h('div', { class: 'content-pad' });
  root.appendChild(h('div', { class: 'content-pad', style: { marginTop: '8px' } }, Segmented({
    options: [
      { value: 'items', labelKey: 'cashflow.items' },
      { value: 'transactions', labelKey: 'cashflow.transactions' },
    ],
    value: tab,
    onChange: (v) => { tab = v; renderTab(); },
  })));
  root.appendChild(body);

  function renderTab() {
    body.innerHTML = '';
    if (tab === 'items') body.appendChild(itemsView());
    else body.appendChild(transactionsView());
  }
  renderTab();
  return root;
}

function itemsView() {
  const wrap = h('div', {});
  const s = Store.state;
  const items = (s.stores.cashflow_items || []).filter((x) => !x.deleted_at);
  const agg = s.coreInputs || {};
  wrap.appendChild(Card({ title: t('cashflow.totalIncome'), sub: formatIRR(agg.income_m || 0, Store.unit), padSm: true, style: '' }));
  wrap.children[0].appendChild(h('p', { style: { margin: '4px 0 0', fontSize: '11px', color: 'var(--fg-muted)' } }, t('cashflow.totalExpense') + ': ' + formatIRR(agg.expense_m || 0, Store.unit)));

  wrap.appendChild(h('div', { style: { height: '10px' } }));
  wrap.appendChild(Button({ variant: 'cta', icon: 'plus', label: t('cashflow.newItem'), block: true, onClick: () => openCashflowItemSheet('expense') }));
  wrap.appendChild(h('div', { style: { height: '10px' } }));

  if (items.length === 0) {
    wrap.appendChild(EmptyState({ icon: 'arrow-right-left', title: t('common.empty'), body: t('cashflow.natureHelp'), actionLabel: t('cashflow.newItem'), onAction: () => openCashflowItemSheet('expense') }));
    return wrap;
  }
  const rows = items.map((item) => ListRow({
    icon: item.kind === 'income' ? 'arrow-down-left' : 'arrow-up-right',
    tone: item.kind === 'income' ? 'success' : item.nature === 'essential' ? 'warning' : 'danger',
    title: item.name || t('cashflow.newItem'),
    sub: t('cashflow.toMonthly', { amount: formatIRRShort(monthlyOf(item), Store.unit) }),
    value: formatIRR(item.amount || 0, Store.unit),
    valueTone: item.kind === 'income' ? 'success' : 'danger',
    onClick: () => openCashflowItemSheet(item.kind, item),
  }));
  wrap.appendChild(ListCard({ rows }));
  return wrap;
}

function monthlyOf(item) {
  const f = item.frequency || 'monthly';
  const mult = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 }[f] || 1;
  return Math.round((item.amount || 0) * mult);
}

export function openCashflowItemSheet(kind, existing) {
  const unit = Store.unit;
  let data = {
    id: existing ? existing.id : null,
    kind: existing ? existing.kind : kind,
    name: existing ? existing.name : '',
    category_key: existing ? existing.category_key : null,
    amount: existing ? existing.amount : null,
    frequency: existing ? existing.frequency : 'monthly',
    nature: existing ? (existing.nature || null) : (kind === 'expense' ? 'essential' : null),
    note: existing ? existing.note : null,
  };
  const title = t(existing ? 'common.edit' : (data.kind === 'income' ? 'quick.income' : 'quick.expense'));
  const nameInput = TextInput({ placeholder: t('cashflow.name'), value: data.name });
  const money = MoneyInput({ unitKey: unit, initialIRR: data.amount, label: t('common.amount') });
  const catSelect = Select({
    value: data.category_key,
    options: SEED_CATEGORIES.filter((c) => c.kind === data.kind).map((c) => ({ value: c.key, labelKey: c.key })),
    onChange: (v) => { data.category_key = v; },
  });
  const freqSelect = Select({
    value: data.frequency,
    options: [
      { value: 'weekly', labelKey: 'common.weekly' },
      { value: 'monthly', labelKey: 'common.monthly' },
      { value: 'quarterly', labelKey: 'common.quarterly' },
      { value: 'yearly', labelKey: 'common.yearly' },
    ],
    onChange: (v) => { data.frequency = v; },
  });
  let nature = data.nature;
  const natureSeg = data.kind === 'expense' ? Segmented({
    options: [
      { value: 'essential', labelKey: 'cashflow.nature.essential' },
      { value: 'want', labelKey: 'cashflow.nature.want' },
      { value: 'saving', labelKey: 'cashflow.nature.saving' },
    ],
    value: nature || 'essential',
    onChange: (v) => { nature = v; },
  }) : null;

  const debtWarning = data.kind === 'expense' ? h('p', { style: { fontSize: '10.5px', color: 'var(--warning)', display: 'flex', gap: '6px', alignItems: 'center', background: 'var(--warning-soft)', padding: '8px 10px', borderRadius: '10px', lineHeight: 1.8 } }, iconEl('alert-triangle', 14), t('cashflow.debtWarning')) : null;

  const sheet = Sheet.open({
    title,
    children: [
      Segmented({
        options: [{ value: 'income', labelKey: 'cashflow.filterIncome' }, { value: 'expense', labelKey: 'cashflow.filterExpense' }],
        value: data.kind,
        onChange: (v) => { data.kind = v; Toast('نوع تغییر کرد؛ برای دسته‌ها دوباره انتخاب کن', 'info'); },
      }),
      h('div', { style: { height: '12px' } }),
      Field({ label: t('cashflow.name'), children: [nameInput.el] }),
      Field({ label: t('common.amount'), hint: t('cashflow.natureHelp'), children: [money.el] }),
      Field({ label: t('cashflow.category'), children: [catSelect] }),
      Field({ label: t('cashflow.frequency'), children: [freqSelect] }),
      natureSeg ? Field({ label: t('cashflow.nature'), children: [natureSeg] }) : null,
      h('div', { style: { height: '4px' } }),
      debtWarning,
      h('div', { style: { display: 'flex', gap: '10px', marginTop: '12px' } },
        existing ? Button({ variant: 'danger-soft', icon: 'trash-2', label: t('common.delete'), onClick: async () => {
          await safeDelete({
            onConfirm: () => Repo.softDelete('cashflow_items', existing.id),
            onRestore: () => Repo.restore(existing.id),
          });
          Sheet.close(sheet);
          refreshAll();
        } }) : null,
        Button({ variant: 'cta', icon: 'check', label: t('common.save'), block: !existing, onClick: async () => {
          const amount = money.irr;
          if (amount === null || amount <= 0) { Toast(t('err.amountRequired'), 'error'); return; }
          if (!nameInput.input.value.trim()) { Toast(t('err.nameRequired'), 'error'); return; }
          const fields = {
            entity_type: 'cashflow_items', kind: data.kind, name: nameInput.input.value.trim(),
            category_key: data.category_key, amount, currency: 'IRR', frequency: data.frequency,
            nature: data.kind === 'expense' ? nature : null, is_active: true, note: null,
          };
          if (existing) await Repo.put('cashflow_items', { ...fields, id: existing.id });
          else await Repo.put('cashflow_items', fields);
          Toast(t('cashflow.saved'), 'success');
          Sheet.close(sheet);
          refreshAll();
        } }),
      ),
    ],
  });
}

function transactionsView() {
  const wrap = h('div', {});
  const txs = (Store.state.stores.transactions || []).filter((x) => !x.deleted_at).sort((a, b) => (String(b.occurred_on).localeCompare(String(a.occurred_on))));
  wrap.appendChild(Button({ variant: 'brand', icon: 'plus', label: t('cashflow.addTransaction'), block: true, onClick: () => openTransactionSheet() }));
  wrap.appendChild(h('div', { style: { height: '10px' } }));
  if (txs.length === 0) {
    wrap.appendChild(EmptyState({ icon: 'receipt', title: t('common.empty'), body: t('dash.empty.body') }));
    return wrap;
  }
  // گروه‌بندی بر اساس تاریخ (الگوی صفحه‌ی Transactions کیت)
  const groups = new Map();
  for (const tx of txs) {
    if (!groups.has(tx.occurred_on)) groups.set(tx.occurred_on, []);
    groups.get(tx.occurred_on).push(tx);
  }
  for (const [date, list] of groups) {
    wrap.appendChild(h('p', { style: { fontSize: '10.5px', color: 'var(--fg-muted)', margin: '10px 2px 6px' } }, formatDateFa(date, Store.calendar)));
    wrap.appendChild(ListCard({ rows: list.map((tx) => ListRow({
      icon: tx.kind === 'income' ? 'arrow-down-left' : 'arrow-up-right',
      tone: tx.kind === 'income' ? 'success' : 'danger',
      title: tx.note || t(tx.kind === 'income' ? 'cashflow.filterIncome' : 'cashflow.filterExpense'),
      sub: (tx.source === 'checkin' ? t('checkin.title') + ' · ' : ''),
      value: (tx.kind === 'income' ? '+' : '−') + ' ' + formatIRR(tx.amount, Store.unit),
      valueTone: tx.kind === 'income' ? 'success' : 'danger',
      onClick: () => openTransactionSheet(tx),
    })) }));
  }
  return wrap;
}

function openTransactionSheet(existing) {
  const unit = Store.unit;
  let kind = existing ? existing.kind : 'expense';
  const money = MoneyInput({ unitKey: unit, initialIRR: existing ? existing.amount : null });
  const noteInput = TextInput({ placeholder: 'مثلاً: خرید هفتگی', value: existing ? existing.note : '' });
  let occurredOn = existing ? existing.occurred_on : todayISO();
  const dateField = DateField({ calendar: Store.calendar, value: occurredOn, onChange: (v) => { occurredOn = v; } });
  const kindSeg = Segmented({
    options: [{ value: 'expense', labelKey: 'cashflow.filterExpense' }, { value: 'income', labelKey: 'cashflow.filterIncome' }],
    value: kind, onChange: (v) => { kind = v; },
  });
  const sheet = Sheet.open({
    title: t(existing ? 'common.edit' : 'cashflow.addTransaction'),
    children: [
      kindSeg,
      h('div', { style: { height: '12px' } }),
      Field({ label: t('common.amount'), children: [money.el] }),
      Field({ label: t('common.note') + ' (' + t('common.optional') + ')', children: [noteInput.el] }),
      Field({ label: t('cashflow.occurredOn'), children: [dateField] }),
      h('div', { style: { display: 'flex', gap: '10px', marginTop: '12px' } },
        existing ? Button({ variant: 'danger-soft', icon: 'trash-2', label: t('common.delete'), onClick: async () => {
          await safeDelete({ onConfirm: () => Repo.softDelete('transactions', existing.id), onRestore: () => Repo.restore(existing.id) });
          Sheet.close(sheet); refreshAll();
        } }) : null,
        Button({ variant: 'cta', icon: 'check', label: t('common.save'), block: !existing, onClick: async () => {
          if (money.irr === null || money.irr <= 0) { Toast(t('err.amountRequired'), 'error'); return; }
          const fields = { entity_type: 'transactions', kind, amount: money.irr, currency: 'IRR', category_key: null, occurred_on: occurredOn, nature: null, note: noteInput.input.value.trim() || null, cashflow_item_id: null, source: 'manual' };
          if (existing) await Repo.put('transactions', { ...fields, id: existing.id });
          else await Repo.put('transactions', fields);
          Toast(t('cashflow.saved'), 'success');
          Sheet.close(sheet); refreshAll();
        } }),
      ),
    ],
  });
}

// ═══════════ دارایی‌ها (P5-US4) ═══════════
export async function renderAssets() {
  const root = h('div', {});
  root.appendChild(pageHead(t('assets.title'), t('assets.total')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const assets = (s.stores.assets || []).filter((a) => !a.deleted_at && !a.is_archived);
  const total = assets.reduce((sum, a) => sum + (a.last_value || 0), 0);
  body.appendChild(GradientCard({ label: t('assets.total'), value: formatIRR(total, Store.unit) }));
  body.appendChild(h('div', { style: { height: '12px' } }));

  // ترکیب دارایی (دونات + معادل متنی — STD-6.8)
  if (assets.length > 0) {
    const byRole = new Map();
    for (const a of assets) {
      const role = a.role || 'other';
      byRole.set(role, (byRole.get(role) || 0) + (a.last_value || 0));
    }
    const segments = [...byRole.entries()].map(([role, value]) => ({ value, label: t(`assets.role.${role === 'shock_absorber' ? 'shock' : role === 'personal_use' ? 'personal' : role}`) }));
    const donut = Donut({ segments, centerLabel: t('assets.composition'), centerValue: formatIRRShort(total, Store.unit) });
    body.appendChild(Card({ title: t('assets.composition'), children: [donut, Legend({ items: segments.map((seg) => ({ ...seg, pct: Math.round((seg.value / (total || 1)) * 100) })) })] }));
    body.appendChild(h('div', { style: { height: '12px' } }));
  }

  body.appendChild(h('div', { style: { display: 'flex', gap: '10px' } },
    Button({ variant: 'cta', icon: 'plus', label: t('assets.new'), onClick: () => openAssetSheet() }),
    s.assetDeclaredNone
      ? Badge({ tone: 'info', label: t('assets.declaredNone') })
      : Button({ variant: 'ghost', icon: 'eye-off', label: t('assets.declareNone'), onClick: () => declareNoAssets() }),
  ));
  body.appendChild(h('div', { style: { height: '10px' } }));

  if (assets.length === 0) {
    body.appendChild(EmptyState({ icon: 'wallet', title: t('common.empty'), body: t('dash.empty.body') }));
    return root;
  }

  const rows = assets.map((a) => {
    const cls = ASSET_CLASSES.find((c) => c.key === a.class) || ASSET_CLASSES[9];
    const roleKey = { shock_absorber: 'shock', investable: 'investable', personal_use: 'personal', other: 'other' }[a.role] || 'other';
    return ListRow({
      icon: cls.icon, tone: a.role === 'shock_absorber' ? 'success' : a.role === 'investable' ? 'brand' : 'info',
      title: a.name || t(cls.labelKey),
      sub: t('assets.role.' + roleKey) + (a.last_valued_on ? ' · ' + t('assets.lastValued', { date: formatDateFa(a.last_valued_on, Store.calendar) }) : ''),
      value: formatIRR(a.last_value || 0, Store.unit),
      onClick: () => openAssetSheet(a),
    });
  });
  body.appendChild(ListCard({ rows }));
  body.appendChild(h('p', { style: { fontSize: '10px', color: 'var(--fg-subtle)', margin: '10px 2px 0' } }, t('assets.personalUseWarning')));
  return root;
}

async function declareNoAssets() {
  await Repo.put('kv', { id: 'asset_declared_none', entity_type: 'kv', value: true });
  Toast(t('assets.declaredNone'), 'info');
  refreshAll();
}

export function openAssetSheet(existing) {
  const unit = Store.unit;
  const goldRate = Store.state.rates.GOLD_18G_IRT ? Store.state.rates.GOLD_18G_IRT.value : null;
  const usdRate = Store.state.rates.USD_IRT ? Store.state.rates.USD_IRT.value : null;
  let data = {
    id: existing ? existing.id : null,
    name: existing ? existing.name : '',
    class: existing ? existing.class : 'cash',
    role: existing ? existing.role : 'shock_absorber',
    amount: existing ? existing.last_value : null,
    quantity: existing ? existing.quantity : null,
  };
  const nameInput = TextInput({ placeholder: t('assets.name'), value: data.name });
  const classSelect = Select({
    value: data.class, options: ASSET_CLASSES.map((c) => ({ value: c.key, labelKey: c.labelKey })),
    onChange: (v) => {
      data.class = v;
      const cls = ASSET_CLASSES.find((c) => c.key === v);
      if (cls.defaultRole) { data.role = cls.defaultRole; roleSelect.value = cls.defaultRole; }
      quantityBox.style.display = (v === 'gold' || v === 'currency') ? 'block' : 'none';
      valueHint.textContent = valueHintFor(v);
    },
  });
  const roleSelect = Select({
    value: data.role, options: ASSET_ROLES.map((r) => ({ value: r.key, labelKey: r.labelKey })),
    onChange: (v) => {
      data.role = v;
      warningBox.style.display = v === 'personal_use' ? 'flex' : 'none';
    },
  });
  const money = MoneyInput({ unitKey: unit, initialIRR: data.amount, label: t('assets.value') });
  const qtyInput = TextInput({ placeholder: '۰', inputMode: 'decimal', value: data.quantity != null ? String(data.quantity) : '' });
  const quantityBox = h('div', { style: { display: (data.class === 'gold' || data.class === 'currency') ? 'block' : 'none' } },
    Field({ label: t('assets.quantity') + ' (' + (data.class === 'currency' ? t('assets.usd') : t('assets.gram')) + ')', children: [qtyInput.el] }),
  );
  function valueHintFor(cls) {
    if (cls === 'gold' && goldRate) return t('assets.goldUsdNote', { rate: formatIRR(goldRate, unit === 'rial' ? 'hezar_rial' : 'toman') });
    if (cls === 'currency' && usdRate) return t('assets.goldUsdNote', { rate: formatIRR(usdRate, unit === 'rial' ? 'hezar_rial' : 'toman') });
    return '';
  }
  const valueHint = h('p', { style: { fontSize: '10.5px', color: 'var(--fg-subtle)', margin: '4px 0 0' } }, valueHintFor(data.class));
  const warningBox = h('p', { style: { display: data.role === 'personal_use' ? 'flex' : 'none', gap: '6px', alignItems: 'center', fontSize: '10.5px', color: 'var(--warning)', background: 'var(--warning-soft)', padding: '8px 10px', borderRadius: '10px', lineHeight: 1.8 } }, iconEl('alert-triangle', 14), t('assets.personalUseWarning'));

  const sheet = Sheet.open({
    title: t(existing ? 'common.edit' : 'assets.new'),
    children: [
      Field({ label: t('assets.name'), children: [nameInput.el] }),
      Field({ label: t('assets.class'), children: [classSelect] }),
      Field({ label: t('assets.role'), hint: t('assets.roleHint.' + (data.role === 'shock_absorber' ? 'shock' : data.role === 'personal_use' ? 'personal' : data.role === 'investable' ? 'investable' : 'other')), children: [roleSelect] }),
      warningBox,
      h('div', { style: { height: '4px' } }),
      Field({ label: t('assets.value'), children: [money.el] }),
      valueHint,
      quantityBox,
      h('div', { style: { display: 'flex', gap: '10px', marginTop: '14px' } },
        existing ? Button({ variant: 'danger-soft', icon: 'trash-2', label: t('common.delete'), onClick: async () => {
          await safeDelete({ onConfirm: () => Repo.softDelete('assets', existing.id), onRestore: () => Repo.restore(existing.id) });
          Sheet.close(sheet); refreshAll();
        } }) : null,
        Button({ variant: 'cta', icon: 'check', label: t('common.save'), block: !existing, onClick: async () => {
          let value = money.irr;
          const qty = qtyInput.input.value ? Number(String(qtyInput.input.value).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))) : null;
          if ((data.class === 'gold' || data.class === 'currency') && qty !== null && qty > 0) {
            const rate = data.class === 'gold' ? goldRate : usdRate;
            if (rate) {
              value = Math.round(qty * rate);
              Toast('ارزش = مقدار × نرخ امروز', 'info');
            }
          }
          if (value === null || value < 0) { Toast(t('err.amountRequired'), 'error'); return; }
          const fields = {
            entity_type: 'assets', name: nameInput.input.value.trim() || null, class: data.class, role: data.role,
            currency: 'IRR', quantity: qty, unit: data.class === 'gold' ? 'gram' : data.class === 'currency' ? 'usd' : null,
            last_value: value, last_valued_on: todayISO(), is_archived: false, note: null,
          };
          if (existing) {
            await Repo.put('assets', { ...fields, id: existing.id });
            // ارزش‌گذاری جدید (append_only asset_valuations)
            await Repo.put('asset_valuations', { entity_type: 'asset_valuations', asset_id: existing.id, as_of: todayISO(), value, currency: 'IRR', quantity: qty, unit_rate: (data.class === 'gold' ? goldRate : usdRate) || null, rate_snapshot_id: Store.state.rates.USD_IRT ? Store.state.rates.USD_IRT.id : null, method: (data.class === 'gold' || data.class === 'currency') && qty ? 'quantity_rate' : 'manual', note: null });
          } else {
            const asset = await Repo.put('assets', fields);
            await Repo.put('asset_valuations', { entity_type: 'asset_valuations', asset_id: asset.id, as_of: todayISO(), value, currency: 'IRR', quantity: qty, unit_rate: (data.class === 'gold' ? goldRate : usdRate) || null, rate_snapshot_id: Store.state.rates.USD_IRT ? Store.state.rates.USD_IRT.id : null, method: 'manual', note: null });
          }
          Toast(t('cashflow.saved'), 'success');
          Sheet.close(sheet); refreshAll();
        } }),
      ),
    ],
  });
}

// ═══════════ بدهی‌ها (P5-US5) ═══════════
export async function renderDebts() {
  const root = h('div', {});
  const s = Store.state;
  const debts = (s.stores.debts || []).filter((d) => !d.deleted_at && d.status !== 'paid_off');
  root.appendChild(pageHead(t('debts.title'), debts.length ? t('debts.total') + ': ' + formatIRR(debts.reduce((x, d) => x + (d.balance || 0), 0), Store.unit) : t('debts.empty')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  body.appendChild(Button({ variant: 'cta', icon: 'plus', label: t('debts.new'), block: true, onClick: () => openDebtSheet() }));
  body.appendChild(h('div', { style: { height: '10px' } }));
  if (debts.length === 0) {
    body.appendChild(EmptyState({ icon: 'shield-check', title: t('debts.empty'), body: t('pyramid.l3.desc') }));
    return root;
  }
  body.appendChild(Card({ padSm: true, children: [
    h('p', { style: { margin: 0, fontSize: '11px', color: 'var(--fg-muted)' } }, t('debts.serviceTotal')),
    h('p', { class: 'stat-num tabular-nums', style: { margin: 0 } }, formatIRR(s.coreInputs ? s.coreInputs.debt_service_m || 0 : 0, Store.unit)),
  ] }));
  body.appendChild(h('div', { style: { height: '10px' } }));
  const rows = debts.map((d) => {
    const kind = DEBT_KINDS.find((k) => k.key === d.kind) || DEBT_KINDS[4];
    const remaining = d.remaining_installments || (d.monthly_payment ? Math.ceil(d.balance / d.monthly_payment) : null);
    return ListRow({
      icon: 'credit-card', tone: 'warning',
      title: d.name || t(kind.labelKey),
      sub: t('debts.monthly') + ': ' + formatIRR(d.monthly_payment || 0, Store.unit) + (remaining ? ' · ' + remaining + ' ' + t('debts.remaining') : ''),
      value: formatIRR(d.balance || 0, Store.unit),
      valueTone: 'warning',
      onClick: () => openDebtSheet(d),
    });
  });
  body.appendChild(ListCard({ rows }));
  return root;
}

export function openDebtSheet(existing) {
  const unit = Store.unit;
  const nameInput = TextInput({ placeholder: t('debts.name'), value: existing ? existing.name : '' });
  const creditorInput = TextInput({ placeholder: t('debts.creditor'), value: existing ? existing.creditor : '' });
  const balanceMoney = MoneyInput({ unitKey: unit, initialIRR: existing ? existing.balance : null, label: t('debts.balance') });
  const monthlyMoney = MoneyInput({ unitKey: unit, initialIRR: existing ? existing.monthly_payment : null, label: t('debts.monthly') });
  const kindSelect = Select({ value: existing ? existing.kind : 'loan', options: DEBT_KINDS.map((k) => ({ value: k.key, labelKey: k.labelKey })), onChange: () => {} });
  let nextDue = existing ? existing.next_due_on : todayISO();
  const dateField = DateField({ calendar: Store.calendar, value: nextDue, onChange: (v) => { nextDue = v; } });
  const sheet = Sheet.open({
    title: t(existing ? 'common.edit' : 'debts.new'),
    children: [
      Field({ label: t('debts.name'), children: [nameInput.el] }),
      Field({ label: t('debts.kind'), children: [kindSelect] }),
      Field({ label: t('debts.creditor') + ' (' + t('common.optional') + ')', children: [creditorInput.el] }),
      Field({ label: t('debts.balance'), children: [balanceMoney.el] }),
      Field({ label: t('debts.monthly'), children: [monthlyMoney.el] }),
      Field({ label: t('debts.nextDue'), children: [dateField] }),
      h('div', { style: { display: 'flex', gap: '10px', marginTop: '12px' } },
        existing ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' } },
          Button({ variant: 'success-soft', icon: 'check-circle', label: t('debts.payInstallment'), block: true, onClick: async () => {
            const pay = existing.monthly_payment || 0;
            if (pay <= 0) { Toast(t('err.amountRequired'), 'error'); return; }
            const newBalance = Math.max(0, (existing.balance || 0) - pay);
            await Repo.put('debts', { ...existing, balance: newBalance, remaining_installments: Math.max(0, (existing.remaining_installments || 0) - 1), status: newBalance === 0 ? 'paid_off' : 'active' });
            await Repo.put('debt_balance_snapshots', { entity_type: 'debt_balance_snapshots', debt_id: existing.id, as_of: todayISO(), balance: newBalance });
            Toast(newBalance === 0 ? t('debts.paidOff') : t('cashflow.saved'), newBalance === 0 ? 'success' : 'info');
            Sheet.close(sheet); refreshAll();
          } }),
          Button({ variant: 'ghost', icon: 'trash-2', label: t('common.delete'), block: true, onClick: async () => {
            await safeDelete({ onConfirm: () => Repo.softDelete('debts', existing.id), onRestore: () => Repo.restore(existing.id) });
            Sheet.close(sheet); refreshAll();
          } }),
        ) : null,
        !existing ? Button({ variant: 'cta', icon: 'check', label: t('common.save'), block: true, onClick: async () => {
          if (balanceMoney.irr === null || balanceMoney.irr <= 0) { Toast(t('err.amountRequired'), 'error'); return; }
          const fields = {
            entity_type: 'debts', name: nameInput.input.value.trim() || null, kind: kindSelect.value, creditor: creditorInput.input.value.trim() || null,
            original_amount: balanceMoney.irr, balance: balanceMoney.irr, currency: 'IRR',
            interest_rate_bp: null, monthly_payment: monthlyMoney.irr || 0, next_due_on: nextDue,
            remaining_installments: monthlyMoney.irr ? Math.ceil(balanceMoney.irr / monthlyMoney.irr) : null, status: 'active', note: null,
          };
          await Repo.put('debts', fields);
          Toast(t('cashflow.saved'), 'success');
          Sheet.close(sheet); refreshAll();
        } }) : null,
      ),
    ],
  });
}

// ═══════════ ضربه‌گیر (P5-US6) ═══════════
export async function renderShock() {
  const root = h('div', {});
  root.appendChild(pageHead(t('shock.title'), t('shock.subtitle')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const inputs = s.coreInputs;
  const params = Store.params();

  if (!inputs || inputs.essential_base_m === null) {
    body.appendChild(EmptyState({ icon: 'piggy-bank', title: t('dash.empty.title'), body: t('missing.title') + ': ' + (inputs ? (inputs.missing || []).map((m) => t(m)).join('، ') : '') }));
    return root;
  }
  const balance = inputs.shock_balance || 0;
  const base = inputs.essential_base_m;
  const stages = ladderProgress(balance, base, params);
  const target = currentTargetStage(balance, base, params);
  const plan = (s.stores.shock_absorber_plans || []).find((p) => !p.deleted_at);
  const suggested = suggestStartStage(inputs.expense_m && inputs.expense_m > 0 ? Math.max(0, inputs.net_flow_m || 0) / inputs.expense_m : 0);
  const suggestedStage = stages.find((st) => st.stage === suggested);

  body.appendChild(GradientCard({ label: t('shock.balance'), value: formatIRR(balance, Store.unit), badge: Badge({ tone: inputs.shock_months >= params.get('shock.min_months') ? 'success' : 'warning', label: t('shock.months', { months: formatNumber(Math.round(inputs.shock_months * 10) / 10) }) }) }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(Card({ title: t('shock.essentialBase'), padSm: true, children: [
    h('p', { class: 'stat-num tabular-nums', style: { margin: 0 } }, formatIRR(base, Store.unit)),
    h('p', { style: { margin: '4px 0 0', fontSize: '10.5px', color: 'var(--fg-subtle)' } }, t('shock.minMonths', { months: formatNumber(params.get('shock.min_months')) }) + ' · ' + t('shock.completeMonths', { months: formatNumber(params.get('shock.complete_months')) })),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));

  // نردبان
  const ladder = LadderBar({ stages: stages.map((st) => ({ ...st, is_current: st.stage === target.stage })) });
  const ladderCard = Card({ title: t('shock.ladder'), children: [ladder] });
  for (const st of stages) {
    ladderCard.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', padding: '6px 0', borderBottom: '1px solid var(--line)' } },
      h('span', { style: { display: 'flex', alignItems: 'center', gap: '6px' } }, st.reached ? iconEl('check-circle', 14) : iconEl('circle-dot', 14), t(st.key)),
      h('span', { class: 'tabular-nums', style: { color: st.reached ? 'var(--success)' : 'var(--fg-muted)' } }, st.reached ? t('shock.reached') : t('shock.stageAmount', { amount: formatIRRShort(st.amount, Store.unit) })),
    ));
  }
  body.appendChild(ladderCard);
  body.appendChild(h('div', { style: { height: '12px' } }));

  // انتخاب هدف + پیشنهاد هوشمند (D3)
  const targetBox = Card({ title: t('shock.chooseTarget'), children: [
    h('p', { style: { fontSize: '11px', color: 'var(--fg-muted)', margin: '0 0 10px' } }, t('shock.suggest') + ': ' + t(suggestedStage.key) + ' — ' + t('shock.suggestWhy', { ratio: formatNumber(Math.round((inputs.expense_m ? Math.max(0, inputs.net_flow_m || 0) / inputs.expense_m : 0) * 100)) + '٪' })),
    h('div', { style: { display: 'flex', gap: '8px' } }, stages.map((st) => Button({
      variant: plan && plan.target_months * 30 === st.days ? 'brand' : 'ghost', size: 'sm',
      label: t(st.key), onClick: async () => {
        const fields = { entity_type: 'shock_absorber_plans', target_months: st.days / 30, essential_method: 'avg', manual_essential_amount: null, started_on: todayISO(), status: 'active' };
        const existing = (Store.state.stores.shock_absorber_plans || []).find((p) => !p.deleted_at);
        if (existing) await Repo.put('shock_absorber_plans', { ...fields, id: existing.id });
        else await Repo.put('shock_absorber_plans', fields);
        Toast(t('shock.targetSaved'), 'success');
        refreshAll();
      },
    }))),
  ] });
  body.appendChild(targetBox);
  body.appendChild(h('p', { style: { fontSize: '10px', color: 'var(--fg-subtle)', margin: '10px 2px 0' } }, t('shock.personalUseNote')));
  return root;
}

// ═══════════ اهداف (P5-US7) ═══════════
export async function renderGoals() {
  const root = h('div', {});
  const goals = (Store.state.stores.goals || []).filter((g) => !g.deleted_at);
  root.appendChild(pageHead(t('goals.title'), t('goals.new')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  body.appendChild(Button({ variant: 'cta', icon: 'plus', label: t('goals.new'), block: true, onClick: () => openGoalSheet() }));
  body.appendChild(h('div', { style: { height: '10px' } }));
  if (goals.length === 0) {
    body.appendChild(EmptyState({ icon: 'flag', title: t('goals.empty'), body: t('next.node5.reason'), actionLabel: t('goals.new'), onAction: () => openGoalSheet() }));
    return root;
  }
  for (const g of goals) {
    const kind = GOAL_KINDS.find((k) => k.key === g.kind) || GOAL_KINDS[7];
    const current = g.current_amount || 0;
    const pct = g.target_amount ? Math.min(1, current / g.target_amount) : 0;
    const statusBadge = g.status === 'achieved' ? Badge({ tone: 'success', icon: 'check-circle', label: t('goals.status.achieved') }) : g.status === 'paused' ? Badge({ tone: 'plain', label: t('goals.status.paused') }) : Badge({ tone: 'info', label: t('goals.status.active') });
    body.appendChild(Card({ children: [
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
        h('span', { class: 'row-icon brand' }, iconEl(kind.icon, 18)),
        h('div', { style: { flex: 1 } },
          h('p', { style: { margin: 0, fontWeight: 700, fontSize: '13px' } }, g.title || t(kind.labelKey)),
          h('p', { style: { margin: 0, fontSize: '10.5px', color: 'var(--fg-muted)' } }, t('goals.targetAmount') + ': ' + formatIRR(g.target_amount || 0, Store.unit) + (g.target_date ? ' · ' + formatDateFa(g.target_date, Store.calendar) : '')),
        ),
        statusBadge,
      ),
      ProgressBar({ value: pct, label: t('goals.progress', { current: formatIRRShort(current, Store.unit), target: formatIRRShort(g.target_amount || 0, Store.unit) }) }),
      g.kind === 'mission' ? h('p', { style: { fontSize: '10px', color: 'var(--cta)', margin: '6px 0 0' } }, t('goals.missionNote')) : null,
      h('button', { style: { background: 'none', border: 'none', color: 'var(--brand)', fontFamily: 'inherit', fontSize: '11px', cursor: 'pointer', padding: 0, marginTop: '4px' }, onclick: () => openGoalSheet(g) }, t('common.edit')),
    ] }));
    body.appendChild(h('div', { style: { height: '10px' } }));
  }
  return root;
}

export function openGoalSheet(existing) {
  const unit = Store.unit;
  const titleInput = TextInput({ placeholder: t('common.title'), value: existing ? existing.title : '' });
  let kind = existing ? existing.kind : 'custom';
  const kindSelect = Select({ value: kind, options: GOAL_KINDS.map((k) => ({ value: k.key, labelKey: k.labelKey })), onChange: (v) => { kind = v; advisorBox.innerHTML = ''; buildAdvisor(); } });
  const targetMoney = MoneyInput({ unitKey: unit, initialIRR: existing ? existing.target_amount : null, label: t('goals.targetAmount') });
  const monthlyMoney = MoneyInput({ unitKey: unit, initialIRR: existing ? existing.monthly_plan_amount : null, label: t('goals.monthlyPlan') });
  let targetDate = existing ? existing.target_date : null;
  const dateField = DateField({ calendar: Store.calendar, value: targetDate, onChange: (v) => { targetDate = v; } });

  // مشاوره‌ی کوتاه (۳-۴ سؤال — P5-US7)
  const advisorBox = h('div', {});
  function buildAdvisor() {
    advisorBox.innerHTML = '';
    const kindDef = GOAL_KINDS.find((k) => k.key === kind);
    if (!kindDef || !kindDef.advisor) return;
    const q1 = MoneyInput({ unitKey: unit, label: kind === 'house' ? t('goals.advisorHousePrice') : kind === 'car' ? t('goals.advisorCar') : t('goals.advisorRetire') });
    const q2 = TextInput({ placeholder: kind === 'house' ? '۱۲۰' : '۵', inputMode: 'numeric' });
    advisorBox.appendChild(Card({ padSm: true, children: [
      h('p', { class: 'card-title', style: { margin: 0 } }, t('goals.advisor')),
      Field({ label: kind === 'house' ? t('goals.advisorHouse') : kind === 'retirement' ? t('goals.advisorRetireYears') : t('goals.advisorCarYears'), children: [q2.el] }),
      Field({ children: [q1.el] }),
      Button({ variant: 'ghost', size: 'sm', label: t('common.ok'), onClick: () => {
        const q2v = Number(String(q2.input.value).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))) || 0;
        const q1v = q1.irr || 0;
        let amount = 0;
        if (kind === 'house') amount = q2v * q1v;
        else if (kind === 'car') amount = q1v;
        else if (kind === 'retirement') amount = q1v * 12 * 25;
        if (amount > 0) {
          targetMoney.setIRR(amount);
          Toast(t('goals.advisorDone', { amount: formatIRR(amount, unit) }), 'info');
        }
      } }),
    ] }));
  }
  buildAdvisor();

  const sheet = Sheet.open({
    title: t(existing ? 'common.edit' : 'goals.new'),
    children: [
      Field({ label: t('goals.kind'), children: [kindSelect] }),
      Field({ label: t('common.title'), children: [titleInput.el] }),
      advisorBox,
      h('div', { style: { height: '4px' } }),
      Field({ label: t('goals.targetAmount') + ' — ' + t('goals.advisorDone', { amount: '' }), children: [targetMoney.el] }),
      Field({ label: t('goals.monthlyPlan'), children: [monthlyMoney.el] }),
      Field({ label: t('goals.targetDate') + ' (' + t('common.optional') + ')', children: [dateField] }),
      h('div', { style: { display: 'flex', gap: '10px', marginTop: '12px' } },
        existing ? Button({ variant: 'danger-soft', icon: 'trash-2', label: t('common.delete'), onClick: async () => {
          await safeDelete({ onConfirm: () => Repo.softDelete('goals', existing.id), onRestore: () => Repo.restore(existing.id) });
          Sheet.close(sheet); refreshAll();
        } }) : null,
        Button({ variant: 'cta', icon: 'check', label: t('common.save'), block: !existing, onClick: async () => {
          if (targetMoney.irr === null || targetMoney.irr <= 0) { Toast(t('err.amountRequired'), 'error'); return; }
          const fields = {
            entity_type: 'goals', kind, title: titleInput.input.value.trim() || null, target_amount: targetMoney.irr,
            currency: 'IRR', target_date: targetDate, linked_asset_id: null, current_amount: existing ? existing.current_amount || 0 : 0,
            monthly_plan_amount: monthlyMoney.irr || null, priority: existing ? existing.priority : 1,
            status: 'active', is_wealth_milestone: !!GOAL_KINDS.find((k) => k.key === kind && k.milestone), achieved_on: null,
          };
          if (existing) await Repo.put('goals', { ...fields, id: existing.id });
          else await Repo.put('goals', fields);
          Toast(t('cashflow.saved'), 'success');
          Sheet.close(sheet); refreshAll();
        } }),
      ),
    ],
  });
}

// ═══════════ صفحه‌ی هرم (P5-US8) ═══════════
export async function renderPyramid() {
  const root = h('div', {});
  root.appendChild(pageHead(t('pyramid.title'), t('pyramid.youAre', { level: Store.state.displayedLevel ? t(PYRAMID_LEVELS[Store.state.displayedLevel - 1].nameKey) : t('dash.positionUnknown') })));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const pyr = s.pyramid;

  const stack = PyramidStack({ levels: PYRAMID_LEVELS, current: s.displayedLevel, onSelect: () => {} });
  body.appendChild(stack);
  body.appendChild(h('div', { style: { height: '12px' } }));

  if (pyr.status === 'stale') {
    body.appendChild(h('div', { class: 'attention-bar', style: { borderRadius: '12px', marginBottom: '12px' } }, iconEl('clock', 15), h('span', {}, t('pyramid.reason.stale', { days: formatNumber(pyr.inputs && pyr.inputs.days_since_checkin || '—') })), Button({ variant: 'ghost', size: 'sm', label: t('pyramid.goToCheckin'), onClick: () => Router.navigate('/checkin') })));
  }
  // چک‌لیست معیارها
  const checksCard = Card({ title: t('pyramid.checklist') });
  for (const check of (pyr.checks || [])) {
    const values = { ...(check.values || {}) };
    for (const [k, v] of Object.entries(values)) {
      if (typeof v === 'number') values[k] = v % 1 === 0 ? formatNumber(v) : formatNumber(Math.round(v * 10) / 10);
    }
    checksCard.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 0', fontSize: '11.5px' } },
      check.ok ? iconEl('check-circle', 15) : h('span', { class: 'radio-dot' }),
      h('span', { style: { color: check.ok ? 'var(--fg)' : 'var(--fg-muted)' } }, t(check.key, values)),
    ));
  }
  body.appendChild(checksCard);
  body.appendChild(h('div', { style: { height: '12px' } }));

  // توضیح هر پله (آکاردئون)
  for (const lv of PYRAMID_LEVELS) {
    body.appendChild(Accordion({ title: formatNumber(lv.level) + ' · ' + t(lv.nameKey), open: pyr.level === lv.level, children: [t(lv.descKey)] }));
  }

  function showLevelDetails(lv) { /* با کلیک روی پله، آکاردئون همان پله باز می‌شود */ }
  return root;
}


// ═══════════ پروفایل ═══════════
export async function renderProfile() {
  const root = h('div', {});
  root.appendChild(pageHead(t('menu.profile')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const p = Store.profile;
  const nameInput = TextInput({ placeholder: t('settings.displayName'), value: p.display_name || '' });
  const usernameInput = TextInput({ placeholder: t('settings.username'), value: p.username || '' });
  const emailInput = TextInput({ placeholder: t('settings.email'), value: p.email || '', type: 'email' });
  body.appendChild(Card({ children: [
    h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', marginBottom: '16px' } },
      h('span', { class: 'app-avatar', style: { width: '72px', height: '72px', fontSize: '26px' } }, (p.username || 'م').charAt(0)),
      h('p', { style: { margin: 0, fontWeight: 700 } }, p.display_name || p.username || '—'),
    ),
    Field({ label: t('settings.displayName'), children: [nameInput.el] }),
    Field({ label: t('settings.username'), hint: Store.auth ? '09**' + (Store.auth.user_id || '').slice(-3) : '', children: [usernameInput.el] }),
    Field({ label: t('settings.email'), children: [emailInput.el] }),
    Button({ variant: 'brand', icon: 'save', label: t('common.save'), block: true, onClick: async () => {
      SettingsStore.saveProfile({ display_name: nameInput.input.value.trim() || null, username: usernameInput.input.value.trim() || null, email: emailInput.input.value.trim() || null });
      if (Store.auth) await Repo.server.call('PATCH', '/me', { user_id: Store.auth.user_id, fields: { username: usernameInput.input.value.trim() || null, display_name: nameInput.input.value.trim() || null, email: emailInput.input.value.trim() || null } });
      Toast(t('common.saved'), 'success');
      Router.navigate('/profile');
    } }),
  ] }));
  // آمار
  const stats = [
    { label: t('nav.assets'), value: formatNumber((Store.state.stores.assets || []).filter((a) => !a.deleted_at).length) },
    { label: t('cashflow.items'), value: formatNumber((Store.state.stores.cashflow_items || []).filter((i) => !i.deleted_at).length) },
    { label: t('edu.completed'), value: formatNumber(Store.state.edu.completedLessons.size) },
  ];
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' } }, stats.map((st) => Card({ padSm: true, children: [
    h('p', { class: 'stat-num tabular-nums', style: { margin: 0, textAlign: 'center' } }, st.value),
    h('p', { style: { margin: 0, fontSize: '10px', color: 'var(--fg-muted)', textAlign: 'center' } }, st.label),
  ] }))));
  return root;
}

// بازخوانی همه‌ی صفحه‌ها پس از تغییر داده
export function refreshAll() {
  Events.emit(EV.DATA_CHANGED, { store: '*', op: 'refresh' });
  Router.resolve();
}
