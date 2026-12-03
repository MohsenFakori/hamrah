// features/admin.js — پنل مدیریت (فاز ۳ به بعد): داشبورد، کاربران، نقش‌ها، پارامترها، برچسب‌ها،
// نرخ‌ها، پیامک، CMS محتوا، تیکت‌ها، فروش. همان توکن‌های کیت؛ ریسپانسیو کامل (AC3.7).
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Repo } from '../data/repository.js';
import { Button, Card, Badge, TextInput, Field, Toast, EmptyState, Segmented, ConfirmDialog, ListRow, ListCard, Dialog, Accordion } from '../ui/components.js';
import * as Router from '../core/router.js';
import { formatIRR } from '../utils/money.js';
import { formatNumber, faDigits } from '../utils/digits.js';
import { timeAgoFa, formatDateFa } from '../utils/calendar.js';
import { TRAININGS, LIBRARY, FEATURES, PLANS, SMS_TEMPLATES } from '../data/content.js';
import { labelEntries } from '../core/labels.js';
import { PARAM_DEFAULTS } from '../domain/params.js';

let adminSession = null; // {name, role}
const PERMISSIONS = ['users.view', 'users.suspend', 'admins.manage', 'roles.manage', 'params.edit', 'labels.edit', 'rates.override', 'sms.view', 'sms.templates', 'tickets.view', 'tickets.reply', 'content.edit', 'plans.manage', 'audit.view'];

function can(perm) {
  if (!adminSession || adminSession.role !== 'super_admin') return false;
  return true; // دمو: نقش‌های دیگر را در ماتریس می‌بینیم
}

// ═══════════ ورود ادمین (P3-ADM1) ═══════════
export async function renderAdmin() {
  if (adminSession) return renderAdminHome();
  const root = h('div', { class: 'admin-shell' });
  root.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' } },
    h('span', { class: 'app-avatar' }, 'ه'),
    h('div', {}, h('h1', { style: { margin: 0, fontSize: '18px' } }, t('admin.title')), h('p', { style: { margin: 0, fontSize: '11px', color: 'var(--fg-muted)' } }, 'Argon2id + TOTP (دمو)')),
  ));
  const email = TextInput({ placeholder: 'owner@hamrah-mali.ir', value: 'owner@hamrah-mali.ir' });
  const password = TextInput({ placeholder: t('admin.password'), type: 'password' });
  const totp = TextInput({ placeholder: '۱۲۳۴۵۶', inputMode: 'numeric' });
  root.appendChild(Card({ style: '', children: [
    Field({ label: t('admin.email'), children: [email.el] }),
    Field({ label: t('admin.password'), children: [password.el] }),
    Field({ label: t('admin.totp'), hint: t('admin.totpHint'), children: [totp.el] }),
    Button({ variant: 'cta', icon: 'log-in', label: t('admin.login'), block: true, onClick: async () => {
      const res = await Repo.server.call('POST', '/admin/login', { email: email.input.value.trim(), password: password.input.value, totp: totp.input.value });
      if (res.status === 200) { adminSession = res.data.admin; Toast('خوش آمدی ' + adminSession.name, 'success'); renderRoute(); }
      else Toast(t(res.error.message_key), 'error');
    } }),
    h('p', { style: { fontSize: '10px', color: 'var(--fg-subtle)', margin: '10px 0 0', textAlign: 'center' } }, t('admin.demoHint')),
  ] }));
  return root;
}

// ═══════════ خانه‌ی ادمین با تب‌ها ═══════════
let adminTab = 'dashboard';
function renderAdminHome() {
  const root = h('div', { class: 'admin-shell' });
  root.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' } },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
      h('span', { class: 'app-avatar sm' }, adminSession.name.charAt(0)),
      h('div', {}, h('h1', { style: { margin: 0, fontSize: '16px' } }, t('admin.title')), h('p', { style: { margin: 0, fontSize: '10.5px', color: 'var(--fg-muted)' } }, adminSession.name + ' · ' + adminSession.role)),
    ),
    h('button', { class: 'icon-btn', onclick: () => { adminSession = null; renderRoute(); }, 'aria-label': t('menu.logout') }, iconEl('log-out', 18)),
  ));
  const tabs = [
    { key: 'dashboard', labelKey: 'admin.dashboard' }, { key: 'users', labelKey: 'admin.users' },
    { key: 'roles', labelKey: 'admin.admins' }, { key: 'params', labelKey: 'admin.params' },
    { key: 'labels', labelKey: 'admin.labels' }, { key: 'rates', labelKey: 'admin.rates' },
    { key: 'sms', labelKey: 'admin.sms' }, { key: 'cms', labelKey: 'admin.cms' },
    { key: 'tickets', labelKey: 'admin.tickets' }, { key: 'sales', labelKey: 'admin.sales' },
    { key: 'audit', labelKey: 'admin.audit' },
  ];
  const tabsRow = h('div', { class: 'admin-tabs no-scrollbar' });
  for (const tab of tabs) {
    tabsRow.appendChild(h('button', { class: `chip${adminTab === tab.key ? ' active' : ''}`, onclick: () => { adminTab = tab.key; renderRoute(); } }, t(tab.labelKey)));
  }
  root.appendChild(tabsRow);
  const page = h('div', { id: 'admin-page' });
  root.appendChild(page);
  setTimeout(() => fillPage(page), 0);
  return root;
}

async function fillPage(page) {
  page.innerHTML = '';
  const s = Repo.server;
  try {
    if (adminTab === 'dashboard') {
      const res = await s.call('GET', '/admin/overview', {});
      const d = res.data;
      page.appendChild(h('div', { class: 'admin-stat-grid' },
        statBox(t('admin.usersTotal'), faDigits(d.users_total), 'users'),
        statBox(t('admin.usersActive'), faDigits(d.users_active), 'check-circle'),
        statBox(t('admin.smsCost'), formatIRR(d.sms_cost_monthly, 'toman'), 'message-circle'),
        statBox(t('admin.openTickets'), faDigits(d.open_tickets), 'inbox'),
        statBox(t('admin.ordersTotal'), faDigits(d.orders_total), 'crown'),
        statBox(t('admin.ordersAmount'), formatIRR(d.orders_amount, 'toman'), 'banknote'),
      ));
    } else if (adminTab === 'users') {
      const res = await s.call('GET', '/admin/users', {});
      page.appendChild(table(h('tr', {}, h('th', {}, 'mobile'), h('th', {}, 'username'), h('th', {}, 'status'), h('th', {}, 'last_login')),
        res.data.users.map((u) => h('tr', {},
          h('td', { class: 'tabular-nums' }, '09**' + String(u.mobile || '').slice(-3)),
          h('td', {}, u.username || '—'),
          h('td', {}, u.status === 'active' ? Badge({ tone: 'success', label: 'active' }) : Badge({ tone: 'danger', label: u.status })),
          h('td', {}, u.last_login_at ? timeAgoFa(Date.parse(u.last_login_at)) : '—'),
        ))));
    } else if (adminTab === 'roles') {
      const st = s.state();
      // ماتریس دسترسی (P3-ADM2): مالک تیک می‌زند
      const roles = st.roles;
      const matrix = Card({ title: t('admin.rolesMatrix') });
      const header = h('tr', {}, h('th', {}, 'role'), ...PERMISSIONS.map((p) => h('th', { style: { fontSize: '9px' } }, p)));
      matrix.appendChild(table(header, roles.map((role) => h('tr', {},
        h('td', {}, role.name),
        ...PERMISSIONS.map((p) => h('td', { style: { textAlign: 'center' } },
          h('input', { type: 'checkbox', checked: role.permissions.includes(p) ? true : undefined, onchange: (e) => {
            if (e.target.checked) role.permissions.push(p); else role.permissions = role.permissions.filter((x) => x !== p);
            Toast(t('admin.saveRole') + ' ✓', 'success');
          } }),
        )),
      ))));
      page.appendChild(matrix);
    } else if (adminTab === 'params') {
      const res = await s.call('GET', '/admin/params', {});
      const params = res.data.parameters;
      const editKey = h('select', { class: 'select' });
      for (const p of [...new Set(params.map((x) => x.key))].sort()) {
        editKey.appendChild(h('option', { value: p }, p));
      }
      const valueInput = TextInput({ placeholder: 'value (JSON/عدد)' });
      const fromInput = TextInput({ placeholder: '2026-12-01', value: new Date().toISOString().slice(0, 10) });
      page.appendChild(Card({ title: t('admin.params'), children: [
        table(h('tr', {}, h('th', {}, t('admin.paramKey')), h('th', {}, t('admin.paramValue')), h('th', {}, t('admin.paramFrom'))),
          params.map((p) => h('tr', {},
            h('td', { style: { fontFamily: 'monospace', fontSize: '10.5px' } }, p.key),
            h('td', {}, JSON.stringify(p.value)),
            h('td', { class: 'tabular-nums' }, p.effective_from || '—'),
          ))),
        h('div', { style: { height: '12px' } }),
        Field({ label: t('admin.paramKey'), children: [editKey] }),
        Field({ label: t('admin.paramValue'), children: [valueInput.el] }),
        Field({ label: t('admin.paramFrom'), children: [fromInput.el] }),
        Button({ variant: 'cta', icon: 'save', label: t('common.save'), onClick: async () => {
          let value = valueInput.input.value;
          try { value = JSON.parse(value); } catch { /* رشته */ }
          const res2 = await s.call('PUT', '/admin/params', { key: editKey.value, value });
          if (res2.status === 200) { Toast(t('admin.paramSaved'), 'success'); renderRoute(); }
        } }),
      ] }));
    } else if (adminTab === 'labels') {
      const entries = labelEntries().slice(0, 60);
      const search = TextInput({ placeholder: t('admin.search') });
      const listHost = h('div', {});
      const renderList = (filter) => {
        listHost.innerHTML = '';
        for (const e of entries.filter((x) => !filter || x.key.includes(filter) || String(x.value).includes(filter)).slice(0, 40)) {
          const input = TextInput({ value: e.value });
          listHost.appendChild(h('div', { style: { display: 'flex', gap: '8px', alignItems: 'flex-end', marginBottom: '8px' } },
            h('span', { style: { fontFamily: 'monospace', fontSize: '9.5px', color: 'var(--fg-subtle)', width: '140px', overflow: 'hidden', 'text-overflow': 'ellipsis', whiteSpace: 'nowrap', flexShrink: 0 } }, e.key),
            input.el,
            Button({ variant: 'ghost', size: 'sm', icon: 'save', label: '', onClick: async () => {
              await s.call('PUT', '/admin/labels', { key: e.key, value: input.input.value });
              Toast(t('common.saved') + ' ✓', 'success');
            } }),
          ));
        }
      };
      search.input.addEventListener('input', () => renderList(search.input.value.trim()));
      page.appendChild(Card({ title: t('admin.labels'), children: [search.el, h('div', { style: { height: '10px' } }), listHost] }));
      renderList('');
    } else if (adminTab === 'rates') {
      const res = await s.call('GET', '/rates', {});
      const snaps = res.data.rates.slice(-30).reverse();
      const valueInput = TextInput({ placeholder: t('admin.rateValue'), inputMode: 'numeric' });
      const hoursInput = TextInput({ placeholder: '24', inputMode: 'numeric' });
      page.appendChild(Card({ title: t('admin.rateHistory'), children: [
        table(h('tr', {}, h('th', {}, 'code'), h('th', {}, 'value'), h('th', {}, 'source'), h('th', {}, 'time')),
          snaps.map((r) => h('tr', {},
            h('td', { style: { fontFamily: 'monospace', fontSize: '10.5px' } }, r.code),
            h('td', { class: 'tabular-nums' }, formatIRR(r.value, 'toman')),
            h('td', {}, r.source === 'manual' ? Badge({ tone: 'warning', label: 'manual' }) : 'auto'),
            h('td', {}, timeAgoFa(Date.parse(r.fetched_at))),
          ))),
        h('div', { style: { height: '12px' } }),
        Card({ padSm: true, title: t('admin.rateOverride'), children: [
          Field({ label: t('admin.rateValue'), children: [valueInput.el] }),
          Field({ label: t('admin.rateHours'), children: [hoursInput.el] }),
          Button({ variant: 'cta', icon: 'pencil', label: t('admin.rateOverride'), onClick: async () => {
            const val = Number(String(valueInput.input.value).replace(/[۰-۹٬,]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d) >= 0 ? String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)) : ''));
            if (!val) { Toast(t('err.invalidInput'), 'error'); return; }
            await s.call('POST', '/rates/override', { code: 'USD_IRT', value: val, expires_hours: Number(hoursInput.input.value) || 24 });
            Toast('✓ — کلاینت فوراً می‌بیند (AC3.6)', 'success');
            renderRoute();
          } }),
        ] }),
      ] }));
    } else if (adminTab === 'sms') {
      const res = await s.call('GET', '/notifications/sms-log', {});
      const d = res.data;
      page.appendChild(Card({ title: t('admin.smsCostReport', { amount: formatIRR(d.monthly_cost, 'rial') }), children: [
        table(h('tr', {}, h('th', {}, 'mobile'), h('th', {}, 'body'), h('th', {}, 'status'), h('th', {}, 'time')),
          d.messages.slice(0, 25).map((m) => h('tr', {},
            h('td', { class: 'tabular-nums' }, m.mobile),
            h('td', {}, m.body),
            h('td', {}, Badge({ tone: 'success', label: m.status })),
            h('td', {}, timeAgoFa(Date.parse(m.sent_at))),
          ))),
        h('div', { style: { height: '12px' } }),
        Card({ padSm: true, title: t('admin.smsTemplates'), children: d.templates.map((tpl) => {
          const input = TextInput({ value: tpl.body });
          return h('div', { style: { marginBottom: '10px' } },
            h('p', { style: { margin: '0 0 4px', fontFamily: 'monospace', fontSize: '10px', color: 'var(--fg-subtle)' } }, tpl.key + ' · ' + tpl.kind),
            input.el,
            Button({ variant: 'ghost', size: 'sm', icon: 'save', label: t('common.save'), onClick: async () => {
              await s.call('PUT', '/notifications/template', { key: tpl.key, body: input.input.value });
              Toast('✓', 'success');
            } }),
          );
        }) }),
      ] }));
    } else if (adminTab === 'cms') {
      // CMS (P7-ADM1): آموزش‌ها/درس‌ها/ویژگی‌ها + انتشار با نسخه/تاریخ بازبینی
      page.appendChild(Card({ title: t('admin.cmsTrainings'), children: [
        table(h('tr', {}, h('th', {}, 'slug'), h('th', {}, 'lessons'), h('th', {}, 'status'), h('th', {}, t('admin.contentVersion')), h('th', {}, t('admin.reviewed'))),
          [...TRAININGS, ...LIBRARY].map((tr) => h('tr', {},
            h('td', {}, tr.slug),
            h('td', { class: 'tabular-nums' }, faDigits((tr.lessons || []).length)),
            h('td', {}, tr.status === 'published' ? Badge({ tone: 'success', label: 'published' }) : Badge({ tone: 'warning', label: 'draft' })),
            h('td', { class: 'tabular-nums' }, 'v' + (tr.content_version || 0)),
            h('td', {}, tr.reviewed_at ? formatDateFa(tr.reviewed_at, 'jalali') : '—'),
          ))),
        h('div', { style: { height: '12px' } }),
        Card({ padSm: true, title: 'features — ' + t('admin.permissions'), children: [
          table(h('tr', {}, h('th', {}, 'key'), h('th', {}, 'module'), h('th', {}, 'policy'), h('th', {}, 'active')),
            FEATURES.map((f) => h('tr', {},
              h('td', { style: { fontFamily: 'monospace', fontSize: '10px' } }, f.key),
              h('td', {}, f.module_code),
              h('td', {}, f.policy === 'core' ? Badge({ tone: 'success', label: 'core' }) : f.policy === 'soft_lock' ? Badge({ tone: 'warning', label: 'soft_lock' }) : Badge({ tone: 'info', label: 'paid' })),
              h('td', {}, f.is_active ? '✓' : '—'),
            ))),
          h('p', { style: { fontSize: '10px', color: 'var(--warning)', margin: '8px 0 0' } }, t('admin.lockCoreDenied')),
        ] }),
      ] }));
    } else if (adminTab === 'tickets') {
      const res = await s.call('GET', '/admin/tickets', {});
      const tickets = res.data.tickets;
      const messages = res.data.messages;
      if (tickets.length === 0) { page.appendChild(EmptyState({ icon: 'inbox', title: t('common.empty'), body: '' })); return; }
      page.appendChild(Card({ children: tickets.map((tk) => {
        const thread = messages.filter((m) => m.ticket_id === tk.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
        return AccordionSafe(tk.subject + ' — ' + t('sup.status.' + tk.status), [
          ...thread.map((m) => h('p', { style: { margin: '0 0 8px', fontSize: '11px', color: m.author_type === 'note' ? 'var(--warning)' : 'var(--fg-muted)' } }, (m.author_type === 'note' ? '[داخلی] ' : '') + m.body)),
          ReplyBox(tk),
        ]);
      }) }));
    } else if (adminTab === 'sales') {
      const codes = await s.call('GET', '/admin/codes', {});
      const orders = await s.call('GET', '/admin/orders', {});
      page.appendChild(Card({ title: t('admin.orders'), children: [
        table(h('tr', {}, h('th', {}, 'id'), h('th', {}, 'plan'), h('th', {}, 'amount'), h('th', {}, 'status')),
          orders.data.orders.map((o) => h('tr', {},
            h('td', { style: { fontFamily: 'monospace', fontSize: '9.5px' } }, o.id.slice(0, 8)),
            h('td', {}, o.plan_id),
            h('td', { class: 'tabular-nums' }, formatIRR(o.amount, 'toman')),
            h('td', {}, Badge({ tone: 'success', label: o.status })),
          ))),
        h('div', { style: { height: '12px' } }),
        Card({ padSm: true, title: t('admin.codes'), children: [
          table(h('tr', {}, h('th', {}, 'code'), h('th', {}, 'batch'), h('th', {}, t('admin.usedCount'))),
            codes.data.codes.map((c) => h('tr', {},
              h('td', { style: { fontFamily: 'monospace' } }, c.code),
              h('td', {}, c.batch_label),
              h('td', {}, t('admin.usedCount', { used: faDigits(c.used_count), max: faDigits(c.max_uses) })),
            ))),
          Button({ variant: 'brand', size: 'sm', icon: 'plus', label: t('admin.generateCode'), onClick: () => Toast('تولید دسته‌ای در نسخه‌ی سروری واقعی', 'info') }),
        ] }),
      ] }));
    } else if (adminTab === 'audit') {
      const res = await s.call('GET', '/admin/audit', {});
      page.appendChild(Card({ children: [
        table(h('tr', {}, h('th', {}, 'action'), h('th', {}, 'subject'), h('th', {}, 'time')),
          res.data.logs.slice(0, 40).map((l) => h('tr', {},
            h('td', { style: { fontFamily: 'monospace', fontSize: '10px' } }, l.action),
            h('td', {}, l.subject_type + (l.subject_id ? ' · ' + String(l.subject_id).slice(0, 12) : '')),
            h('td', {}, timeAgoFa(Date.parse(l.created_at))),
          ))),
      ] }));
    }
  } catch (err) {
    page.appendChild(EmptyState({ icon: 'alert-circle', title: t('err.server'), body: String(err && err.message) }));
  }
}

function statBox(label, value, icon) {
  return Card({ padSm: true, children: [
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
      h('span', { class: 'row-icon brand' }, iconEl(icon, 15)),
      h('p', { style: { margin: 0, fontSize: '10.5px', color: 'var(--fg-muted)' } }, label),
    ),
    h('p', { class: 'tabular-nums', style: { margin: '6px 0 0', fontWeight: 700, fontSize: '15px' } }, value),
  ] });
}

function table(header, rows) {
  return h('div', { class: 'table-wrap' }, h('table', { class: 'table' }, h('thead', {}, header), h('tbody', {}, rows)));
}

function ReplyBox(ticket) {
  const input = TextInput({ placeholder: t('admin.reply') });
  return h('div', { style: { display: 'flex', gap: '8px', marginTop: '6px' } },
    input.el,
    Button({ variant: 'brand', size: 'sm', icon: 'send', label: t('admin.reply'), onClick: async () => {
      if (!input.input.value.trim()) return;
      await Repo.server.call('POST', `/admin/tickets/${ticket.id}/reply`, { message: input.input.value.trim(), internal: false });
      Toast('✓', 'success'); renderRoute();
    } }),
    Button({ variant: 'ghost', size: 'sm', icon: 'pencil', label: t('admin.internalNote'), onClick: async () => {
      if (!input.input.value.trim()) return;
      await Repo.server.call('POST', `/admin/tickets/${ticket.id}/reply`, { message: input.input.value.trim(), internal: true });
      Toast('یادداشت داخلی ثبت شد (برای کاربر نامرئی)', 'info'); renderRoute();
    } }),
  );
}

function AccordionSafe(title, children) {
  return Accordion({ title, children });
}

function renderRoute() {
  if (location.hash !== '#/admin') location.hash = '#/admin';
  else setTimeout(() => Router.resolve(), 0);
}

export function resetAdminSession() { adminSession = null; }
