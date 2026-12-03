// features/m5-sale-support.js — ماژول ۵ (سرمایه‌گذاری اصولی)، فروش/دسترسی (فاز ۱۴)، پشتیبانی (فاز ۸)
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Repo } from '../data/repository.js';
import { Events, EV } from '../core/events.js';
import { pageHead, refreshAll } from './core-pages.js';
import { Card, Badge, Button, Field, TextInput, TextArea, MoneyInput, Select, Sheet, Toast, EmptyState, ListRow, ListCard, Segmented, ProgressBar, ConfirmDialog, Dialog, safeDelete } from '../ui/components.js';
import { formatIRR, formatIRRShort } from '../utils/money.js';
import { formatNumber, formatDecimal, faDigits } from '../utils/digits.js';
import { todayISO, formatDateFa } from '../utils/calendar.js';
import { uuidv7 } from '../utils/uuid.js';
import { validateTargets, deviation, investmentChecklist, profitRuleTriggered } from '../domain/portfolio.js';
import { MARKET_CARDS } from '../data/schema.js';
import { PLANS } from '../data/content.js';

const parseNum = (v) => Number(String(v ?? '').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٫.]/, '.')) || 0;

// سلب مسئولیت یک‌باره (P12-US6)
let disclaimerAcceptedThis = false;

// ═══════════ M5: چک‌لیست پیش از سرمایه‌گذاری ═══════════
export async function renderInvestChecklist() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.invest-checklist')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  if (!disclaimerAcceptedThis && !localStorage.getItem('hm.invest.disclaimer')) {
    const dlg = Dialog({
      title: t('invest.disclaimer'),
      body: t('invest.disclaimer'),
      actions: [Button({ variant: 'brand', label: t('invest.disclaimerOk'), onClick: () => { dlg.close(); localStorage.setItem('hm.invest.disclaimer', '1'); disclaimerAcceptedThis = true; } })],
    });
  }
  const inputs = Store.state.coreInputs || {};
  const items = investmentChecklist({ shock_months: inputs.shock_months, has_high_cost_debt: false, has_investment_goal: (Store.state.stores.goals || []).some((g) => g.kind === 'investment' && g.status === 'active' && !g.deleted_at) }, Store.params());
  const manual = (Store.state.stores.investment_checklist_items || []).filter((x) => !x.deleted_at);

  body.appendChild(Card({ title: t('invest.checklist'), children: [
    ...items.map((item) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 0', borderBottom: '1px solid var(--line)' } },
      item.ok ? iconEl('check-circle', 16) : h('span', { class: 'radio-dot' }),
      h('span', { style: { fontSize: '12px', color: item.ok ? 'var(--fg)' : 'var(--fg-muted)' } }, t(item.reasonKey, item.values || {})),
    )),
    h('p', { style: { margin: '8px 0 4px', fontSize: '10.5px', color: 'var(--fg-subtle)' } }, t('invest.check.manual')),
    ...manual.map((m) => ListRow({ icon: 'check', tone: m.checked_at ? 'success' : 'brand', title: m.note || m.item_key, onClick: async () => { await Repo.put('investment_checklist_items', { ...m, checked_at: m.checked_at ? null : new Date().toISOString() }); refreshAll(); } })),
    Button({ variant: 'ghost', size: 'sm', icon: 'plus', label: t('common.add'), onClick: () => {
      const note = TextInput({ placeholder: t('common.note') });
      Sheet.open({ title: t('invest.check.manual'), children: [note.el, Button({ variant: 'brand', label: t('common.save'), block: true, onClick: async () => {
        await Repo.put('investment_checklist_items', { entity_type: 'investment_checklist_items', item_key: 'manual', mode: 'manual', checked_at: new Date().toISOString(), note: note.input.value.trim(), goal_id: null });
        closeSheet();
        refreshAll();
      } })] });
    } }),
  ] }));
  return root;
}

function closeSheet() {
  const sr = document.querySelector('.sheet-root');
  if (sr) { sr.classList.remove('open'); sr.innerHTML = ''; }
  document.body.style.overflow = '';
}

// ═══════════ M5: سبد هدف ═══════════
export async function renderPortfolio() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.portfolio'), '٪ ' + t('invest.targetPct')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const targets = (s.stores.portfolio_targets || []).filter((x) => !x.deleted_at);
  const CLASSES = [
    { key: 'gold', labelKey: 'invest.gold' }, { key: 'stock', labelKey: 'invest.stock' }, { key: 'cash', labelKey: 'invest.cash' },
    { key: 'realestate', labelKey: 'invest.realestate' }, { key: 'fx', labelKey: 'invest.fx' }, { key: 'crypto', labelKey: 'invest.crypto' }, { key: 'other', labelKey: 'invest.other' },
  ];

  // ترکیب واقعی (فقط نقش سرمایه‌ای)
  const investable = (s.stores.assets || []).filter((a) => !a.deleted_at && a.role === 'investable');
  const actual = investable.map((a) => ({ asset_class: mapClass(a.class), value: a.last_value || 0 }));
  const dev = targets.length ? deviation(targets, actual) : [];

  const validation = validateTargets(targets);
  const table = Card({ title: t('invest.portfolio') });
  for (const d of dev) {
    table.appendChild(h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', padding: '8px 0', borderBottom: '1px solid var(--line)' } },
      h('span', {}, t((CLASSES.find((c) => c.key === d.asset_class) || CLASSES[6]).labelKey)),
      h('span', { class: 'tabular-nums' }, faDigits(d.target_pct) + '٪ / ' + faDigits(d.actual_pct) + '٪'),
      h('span', { style: { color: d.out_of_range ? 'var(--warning)' : 'var(--fg-muted)', width: '66px', textAlign: 'end' }, class: 'tabular-nums' }, (d.diff > 0 ? '+' : '') + faDigits(Math.abs(d.diff || 0)) + '٪' + (d.out_of_range ? ' ⚠' : '')),
    ));
  }
  if (targets.length === 0) {
    table.appendChild(h('p', { style: { margin: 0, fontSize: '11.5px', color: 'var(--fg-muted)' } }, t('common.empty')));
  }
  if (!validation.valid) {
    table.appendChild(h('p', { style: { margin: '8px 0 0', fontSize: '11px', color: 'var(--danger)' } }, t('invest.sumError', { total: faDigits(validation.total) })));
  }
  body.appendChild(table);
  body.appendChild(h('div', { style: { height: '12px' } }));

  body.appendChild(Button({ variant: 'ghost', size: 'sm', icon: 'plus', label: t('invest.add'), onClick: () => {
    let cls = 'gold';
    const clsSel = Select({ value: cls, options: CLASSES.map((c) => ({ value: c.key, labelKey: c.labelKey })), onChange: (v) => { cls = v; } });
    const pct = h('input', { class: 'input num', inputMode: 'numeric', value: '25' });
    const tol = h('input', { class: 'input num', inputMode: 'numeric', value: '5' });
    Sheet.open({ title: t('invest.add'), children: [
      Field({ children: [clsSel] }),
      Field({ label: t('invest.targetPct'), children: [pct] }),
      Field({ label: t('invest.tolerance'), children: [tol] }),
      Button({ variant: 'cta', label: t('common.save'), block: true, onClick: async () => {
        const target = parseNum(pct.value);
        if (target < 0 || target > 100) { Toast(t('err.invalidInput'), 'error'); return; }
        await Repo.put('portfolio_targets', { entity_type: 'portfolio_targets', asset_class: cls, target_pct: target, tolerance_pct: parseNum(tol.value) });
        closeSheet(); refreshAll();
      } }),
    ] });
  } }));
  body.appendChild(h('p', { style: { fontSize: '10px', color: 'var(--fg-subtle)', margin: '10px 2px 0' } }, t('invest.disclaimer')));
  return root;
}

function mapClass(cls) {
  const map = { gold: 'gold', stock: 'stock', bank: 'cash', cash: 'cash', real_estate: 'realestate', currency: 'fx', crypto: 'crypto' };
  return map[cls] || 'other';
}

// ═══════════ M5: قواعد سیو سود ═══════════
export async function renderProfitRules() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.profit-rules')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const rules = (Store.state.stores.profit_rules || []).filter((r) => !r.deleted_at);
  // بررسی فعال شدن با به‌روزرسانی ارزش (P12-US5)
  const assets = (Store.state.stores.assets || []).filter((a) => !a.deleted_at);
  body.appendChild(Button({ variant: 'cta', icon: 'plus', label: t('profit.new'), block: true, onClick: () => {
    let target = null;
    const assetSel = Select({ value: '', options: [{ value: '', label: '—' }, ...assets.map((a) => ({ value: a.id, label: a.name || t('assets.title') }))], onChange: (v) => { target = v; } });
    const trigger = h('input', { class: 'input num', inputMode: 'decimal', value: '20' });
    const note = TextInput({ placeholder: t('profit.action') + '…' });
    Sheet.open({ title: t('profit.new'), children: [
      Field({ label: t('profit.for', { target: '' }), children: [assetSel] }),
      Field({ label: t('profit.trigger'), children: [trigger] }),
      Field({ children: [note.el] }),
      Button({ variant: 'cta', label: t('common.save'), block: true, onClick: async () => {
        await Repo.put('profit_rules', { entity_type: 'profit_rules', asset_id: target || null, goal_id: null, trigger_pct: parseNum(trigger.value), action_note: note.input.value.trim() || null, is_active: true, last_triggered_at: null, basis_value: (assets.find((a) => a.id === target) || {}).last_value || null });
        closeSheet(); refreshAll();
      } }),
    ] });
  } }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  if (rules.length === 0) {
    body.appendChild(EmptyState({ icon: 'trending-up', title: t('common.empty'), body: 'قاعده را قبل از اوج هیجان بنویس؛ تصمیم از پیش نوشته‌شده در لحظه اجرا می‌شود.' }));
    return root;
  }
  body.appendChild(ListCard({ rows: rules.map((r) => {
    const asset = assets.find((a) => a.id === r.asset_id);
    const triggered = asset && r.basis_value ? profitRuleTriggered(r, asset.last_value || 0, r.basis_value) : false;
    return ListRow({
      icon: 'trending-up', tone: triggered ? 'warning' : 'brand',
      title: t('profit.for', { target: asset ? (asset.name || t('assets.title')) : '—' }) + ' · ' + faDigits(r.trigger_pct) + '٪',
      sub: r.action_note || '',
      value: triggered ? t('profit.triggered', { rule: '' }) : '',
      valueTone: 'warning',
      onClick: async () => {
        await safeDelete({ onConfirm: () => Repo.softDelete('profit_rules', r.id), onRestore: () => Repo.restore(r.id) });
        refreshAll();
      },
    });
  }) }));
  return root;
}

// ═══════════ M5: معرفی بازارها (P12-US4) ═══════════
export async function renderMarkets() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.markets'), t('market.note')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  for (const market of MARKET_CARDS) {
    const riskKey = { low: 'low', medium: 'medium', high: 'high', very_high: 'very_high' }[market.risk];
    body.appendChild(Card({ children: [
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
        h('p', { style: { margin: 0, fontWeight: 700, fontSize: '13px' } }, t(market.labelKey)),
        Badge({ tone: market.risk === 'low' ? 'success' : market.risk === 'medium' ? 'warning' : 'danger', label: t('market.risk', { risk: t('market.risk.' + riskKey) }) }),
      ),
      h('p', { style: { margin: '6px 0 0', fontSize: '11.5px', color: 'var(--fg-muted)', lineHeight: 2.1 } }, t('market.body.' + market.key)),
    ] }));
    body.appendChild(h('div', { style: { height: '10px' } }));
  }
  body.appendChild(h('p', { style: { fontSize: '10px', color: 'var(--fg-subtle)', margin: '6px 2px' } }, t('invest.disclaimer') + ' — ' + t('market.note')));
  return root;
}

// ═══════════ گزارش پیشرفته (فاز ۱۴ — نمونه‌ی قابلیت پولی) ═══════════
export async function renderAdvancedReports() {
  const root = h('div', {});
  root.appendChild(pageHead(t('tool.advanced-reports')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const inputs = s.coreInputs || {};
  const evals = (s.stores.pyramid_evaluations || []).filter((e) => !e.deleted_at);
  body.appendChild(Card({ title: t('dash.monthlyFlow'), children: [
    h('p', { style: { margin: 0, fontSize: '12px' } }, t('dash.income') + ': ' + formatIRR(inputs.income_m || 0, Store.unit)),
    h('p', { style: { margin: 0, fontSize: '12px' } }, t('dash.expense') + ': ' + formatIRR(inputs.expense_m || 0, Store.unit)),
    h('p', { style: { margin: 0, fontSize: '12px' } }, t('dash.netFlow') + ': ' + formatIRR(inputs.net_flow_m || 0, Store.unit)),
    h('p', { style: { margin: 0, fontSize: '12px' } }, t('dash.shockMonths') + ': ' + formatNumber(Math.round((inputs.shock_months || 0) * 10) / 10)),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(Card({ title: 'pyramid_evaluations', children: [
    evals.length === 0 ? h('p', { style: { margin: 0, fontSize: '11.5px', color: 'var(--fg-muted)' } }, t('common.empty')) :
      ListCard({ rows: evals.slice(-8).reverse().map((e) => ListRow({ icon: 'chart-pie', tone: 'info', title: t('pyramid.youAre', { level: '' }) + ' ' + faDigits(e.level || '—'), sub: formatDateFa(String(e.evaluated_at).slice(0, 10), Store.calendar) })) }),
  ] }));
  return root;
}

// ═══════════ فروش و دسترسی (فاز ۱۴) ═══════════
export async function renderSale() {
  const root = h('div', {});
  root.appendChild(pageHead(t('sale.title'), t('sale.demoNote')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;
  const auth = s.auth;
  let entitlements = [];
  if (auth) {
    const res = await Repo.server.call('GET', '/me/entitlements', { user_id: auth.user_id });
    if (res.status === 200) entitlements = res.data.entitlements || [];
  }

  // دسترسی من
  body.appendChild(Card({ title: t('sale.myAccess'), children: [
    entitlements.length === 0 ? h('p', { style: { margin: 0, fontSize: '12px', color: 'var(--fg-muted)' } }, t('sale.none')) :
      entitlements.map((e) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 0', borderBottom: '1px solid var(--line)' } },
        iconEl(e.expires_at ? 'clock' : 'check-circle', 15),
        h('span', { style: { fontSize: '12px', flex: 1 } }, e.entitlement_key),
        Badge({ tone: e.source === 'code' ? 'info' : 'success', label: e.expires_at ? t('sale.expires', { date: formatDateFa(String(e.expires_at).slice(0, 10), Store.calendar) }) : t('sale.permanent') }),
      )),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));

  // پلن‌ها (P14-US1)
  body.appendChild(h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, t('sale.plans')));
  const plansRes = await Repo.server.call('GET', '/plans', {});
  const plans = plansRes.status === 200 ? plansRes.data.plans : PLANS;
  for (const plan of plans) {
    body.appendChild(Card({ children: [
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
        h('div', {},
          h('p', { style: { margin: 0, fontWeight: 700, fontSize: '13px' } }, plan.name),
          h('p', { style: { margin: 0, fontSize: '10.5px', color: 'var(--fg-muted)' } }, plan.entitlements.join(' · ') + (plan.duration_days ? ' · ' + faDigits(plan.duration_days) + ' روز' : ' · ' + t('sale.permanent'))),
        ),
        Button({ variant: 'cta', size: 'sm', icon: 'crown', label: t('sale.buy') + ' — ' + formatIRR(plan.price, Store.unit), onClick: async () => {
          if (!auth) { Router.navigate('/login'); return; }
          const res = await Repo.server.call('POST', '/orders', { user_id: auth.user_id, plan_key: plan.key });
          if (res.status === 200) {
            Toast(t('sale.bought'), 'success');
            Router.navigate('/sale');
          } else Toast(t(res.error.message_key), 'error');
        } }),
      ),
    ] }));
    body.appendChild(h('div', { style: { height: '10px' } }));
  }

  // کد دسترسی (P14-US3)
  const codeInput = TextInput({ placeholder: t('sale.codePlaceholder') });
  body.appendChild(Card({ title: t('sale.code'), children: [
    codeInput.el,
    h('div', { style: { height: '8px' } }),
    Button({ variant: 'brand', icon: 'key', label: t('sale.codeApply'), block: true, onClick: async () => {
      if (!auth) { Router.navigate('/login'); return; }
      const res = await Repo.server.call('POST', '/codes/redeem', { user_id: auth.user_id, code: codeInput.input.value.trim() });
      if (res.status === 200) Toast(t('sale.codeOk', { plan: res.data.plan || '' }), 'success');
      else Toast(t(res.error.message_key), 'error');
    } }),
  ] }));
  return root;
}

// ═══════════ پشتیبانی و تیکت (فاز ۸) ═══════════
export async function renderSupport() {
  const root = h('div', {});
  root.appendChild(pageHead(t('sup.title')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const auth = Store.auth;
  if (!auth) {
    body.appendChild(EmptyState({ icon: 'message-circle', title: t('auth.loginTitle'), body: '', actionLabel: t('auth.loginTitle'), onAction: () => Router.navigate('/login') }));
    return root;
  }
  let tickets = [];
  const res = await Repo.server.call('GET', '/tickets', { user_id: auth.user_id });
  if (res.status === 200) tickets = res.data.tickets || [];
  // پیش‌نویس آفلاین (STD-7.4)
  const draft = localStorage.getItem('hm.ticket.draft');

  body.appendChild(Button({ variant: 'cta', icon: 'plus', label: t('sup.new'), block: true, onClick: () => {
    const subject = TextInput({ placeholder: t('sup.subject') });
    const message = TextArea({ placeholder: t('sup.message'), value: draft || '' });
    let attachCount = 0;
    const attachBox = h('p', { style: { fontSize: '10px', color: 'var(--fg-subtle)', margin: '4px 0 0' } }, t('sup.attachLimit'));
    Sheet.open({ title: t('sup.new'), children: [
      Field({ label: t('sup.subject'), children: [subject.el] }),
      Field({ label: t('sup.message'), children: [message] }),
      Button({ variant: 'ghost', size: 'sm', icon: 'camera', label: t('sup.attach') + (attachCount ? ' (' + faDigits(attachCount) + ')' : ''), onClick: () => {
        if (attachCount >= 3) { Toast(t('sup.attachLimit'), 'warning'); return; }
        attachCount += 1;
        Toast('پیوست شبیه‌سازی شد (دمو)', 'info');
      } }),
      attachBox,
      h('div', { style: { height: '10px' } }),
      Button({ variant: 'cta', icon: 'send', label: t('common.save'), block: true, onClick: async () => {
        if (!Repo.isOnline()) { localStorage.setItem('hm.ticket.draft', message.value); Toast(t('sup.offlineDraft'), 'warning'); return; }
        if (!subject.input.value.trim() || !message.value.trim()) { Toast(t('err.invalidInput'), 'error'); return; }
        const r = await Repo.server.call('POST', '/tickets', { user_id: auth.user_id, subject: subject.input.value.trim(), message: message.value.trim() });
        if (r.status === 200) {
          localStorage.removeItem('hm.ticket.draft');
          Toast(t('sup.sent'), 'success');
          closeSheet();
          refreshAll();
        } else Toast(t(r.error.message_key), 'error');
      } }),
    ] });
  } }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  if (tickets.length === 0) {
    body.appendChild(EmptyState({ icon: 'inbox', title: t('common.empty'), body: '' }));
    return root;
  }
  body.appendChild(ListCard({ rows: tickets.map((tk) => {
    const tone = tk.status === 'open' ? 'warning' : tk.status === 'answered' ? 'info' : 'success';
    return ListRow({
      icon: 'message-circle', tone,
      title: tk.subject,
      sub: formatDateFa(String(tk.created_at).slice(0, 10), Store.calendar),
      end: Badge({ tone, label: t('sup.status.' + tk.status) }),
      onClick: () => Router.navigate('/support/' + tk.id),
    });
  }) }));
  return root;
}

export async function renderTicketChat(query) {
  const root = h('div', {});
  root.appendChild(pageHead(t('sup.title'), query.id));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const auth = Store.auth;
  if (!auth) return root;
  const res = await Repo.server.call('GET', '/tickets/' + query.id, {});
  if (res.status !== 200) {
    body.appendChild(EmptyState({ icon: 'x-circle', title: t('err.notFound'), body: '' }));
    return root;
  }
  const { ticket, messages } = res.data;
  const chat = h('div', {});
  for (const msg of messages) {
    if (msg.author_type === 'note') continue; // یادداشت داخلی هرگز برای کاربر (AC8.4)
    chat.appendChild(h('div', { class: 'chat-bubble ' + (msg.author_type === 'user' ? 'user' : 'admin') }, msg.body));
    chat.appendChild(h('p', { class: 'chat-time' }, formatDateFa(String(msg.created_at).slice(0, 10), Store.calendar)));
  }
  body.appendChild(chat);
  body.appendChild(h('div', { style: { height: '12px' } }));
  const reply = TextArea({ placeholder: t('sup.reply') });
  body.appendChild(reply);
  body.appendChild(h('div', { style: { height: '8px' } }));
  body.appendChild(h('div', { style: { display: 'flex', gap: '10px' } },
    Button({ variant: 'brand', icon: 'send', label: t('sup.reply'), onClick: async () => {
      if (!reply.value.trim()) return;
      await Repo.server.call('POST', `/tickets/${query.id}/messages`, { user_id: auth.user_id, message: reply.value.trim() });
      Toast(t('common.saved'), 'success');
      refreshAll();
    } }),
    ticket.status !== 'closed' ? Button({ variant: 'ghost', icon: 'x', label: t('sup.close'), onClick: async () => {
      await Repo.server.call('POST', `/tickets/${query.id}/close`, {});
      Toast('✓', 'info');
      refreshAll();
    } }) : null,
  ));
  return root;
}
