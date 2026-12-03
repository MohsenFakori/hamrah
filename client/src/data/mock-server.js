// data/mock-server.js — RemoteAdapter: شبیه‌ساز API لاراول (فاز ۲/۳/۴/۶/۸/۱۴)
// قراردادها دقیقاً مطابق OpenAPI /docs/openapi.yaml است؛ حالت سرور در localStorage «hm.server.v1».
// این لایه فقط برای اجرای آفلاینِ کامل در این تحویل است؛ در استقرار واقعی با RemoteAdapter HTTP
// روی همان رابط جایگزین می‌شود (STD-1.2 Repository Pattern).

import { mergeEntity } from '../domain/merge.js';
import { hlcTick, hlcPack } from '../utils/hlc.js';
import { uuidv7, mutationId } from '../utils/uuid.js';
import { PARAM_DEFAULTS } from '../domain/params.js';
import { FEATURES, PLANS, ACCESS_CODE_BATCH, SMS_TEMPLATES } from './content.js';
import { SEED_CATEGORIES } from './schema.js';

const SERVER_KEY = 'hm.server.v1';
const LATENCY = [20, 60];

function delay() {
  const ms = LATENCY[0] + Math.random() * (LATENCY[1] - LATENCY[0]);
  return new Promise((r) => setTimeout(r, ms));
}

function nowISO() { return new Date().toISOString(); }

function load() {
  try {
    const raw = localStorage.getItem(SERVER_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* reset */ }
  return null;
}

function save(state) {
  localStorage.setItem(SERVER_KEY, JSON.stringify(state));
}

function freshState() {
  return {
    created_at: nowISO(),
    users: {},
    sync_changes: [], // {id(cursor), user_id, entity_type, entity_id, op, version, payload, device_id, mutation_id, hlc, server_time}
    sync_conflicts: [],
    rate_snapshots: [],
    otp_challenges: [],
    devices: {},
    tickets: [],
    ticket_messages: [],
    orders: [],
    access_codes: [{ ...ACCESS_CODE_BATCH, used_count: 0, id: uuidv7() }],
    redemptions: [],
    notification_events: [],
    sms_messages: [],
    sms_templates: SMS_TEMPLATES.map((t) => ({ ...t, id: uuidv7(), updated_by: 'super_admin' })),
    parameters: Object.entries(PARAM_DEFAULTS).map(([key, value]) => ({
      key, value, effective_from: '2026-11-01', effective_to: null, updated_by: 'seed',
    })),
    admins: [
      { id: 'admin-1', name: 'صاحب محصول', email: 'owner@hamrah-mali.ir', role: 'super_admin', is_active: true, totp_confirmed: true, created_at: nowISO() },
      { id: 'admin-2', name: 'پشتیبان', email: 'support@hamrah-mali.ir', role: 'support', is_active: true, totp_confirmed: true, created_at: nowISO() },
    ],
    roles: [
      { name: 'super_admin', permissions: ['users.view', 'users.suspend', 'admins.manage', 'roles.manage', 'params.edit', 'labels.edit', 'rates.override', 'sms.view', 'sms.templates', 'tickets.view', 'tickets.reply', 'content.edit', 'plans.manage', 'audit.view'] },
      { name: 'support', permissions: ['users.view', 'tickets.view', 'tickets.reply'] },
      { name: 'editor', permissions: ['content.edit', 'labels.edit'] },
    ],
    audit_logs: [],
    config: { min_client_version: '1.0.0' },
    inactivity: {},
  };
}

let srvState = null;
function ensureState() {
  if (!srvState) srvState = load() || freshState();
  return srvState;
}

function audit(action, subject_type, subject_id, changes) {
  const s = ensureState();
  s.audit_logs.unshift({
    id: s.audit_logs.length + 1, actor_type: 'admin', actor_id: 'admin-1', action,
    subject_type, subject_id, changes: changes || null, ip: '127.0.0.1', created_at: nowISO(),
  });
  save(s);
}

// ─── کاربران شناخته‌شده برای دمو (J1 بدون ثبت‌نام قبلی هم کار می‌کند) ───
function ensureUser(userId) {
  const s = ensureState();
  if (!s.users[userId]) {
    s.users[userId] = {
      id: userId, mobile: '09120000000', mobile_verified_at: nowISO(), username: null,
      status: 'active', settings: null, entitlements: [], last_login_at: nowISO(), created_at: nowISO(),
    };
  }
  return s.users[userId];
}

function nextCursor() {
  const s = ensureState();
  return s.sync_changes.length;
}

// ─── API عمومی (شبیه RemoteAdapter) ───
export const MockServer = {
  kind: 'mock',

  async call(method, path, body = null) {
    await delay();
    const s = ensureState();
    const [route] = path.split('?');
    const seg = route.split('/').filter(Boolean);
    try {
      // ── Auth (STD-5.2) ──
      if (route === '/auth/otp/request' && method === 'POST') {
        const mobile = String(body.mobile || '').replace(/^0/, '+98');
        const since = s.otp_challenges.filter((c) => c.mobile === mobile && Date.parse(c.created_at) > Date.now() - 60000);
        if (since.length >= 1) {
          return { status: 429, error: { code: 'OTP_COOLDOWN', message_key: 'err.otpCooldown', details: { retry_after_s: 60 } } };
        }
        const code = String(Math.floor(100000 + Math.random() * 900000));
        const ch = { id: uuidv7(), mobile, code_hash: 'h:' + code, expires_at: new Date(Date.now() + 120000).toISOString(), attempts: 0, consumed_at: null, ip: '127.0.0.1', created_at: nowISO() };
        s.otp_challenges.push(ch);
        // پیامک OTP: در دمو کد در پاسخ «dev_hint» برمی‌گردد (پیامک واقعی ارسال نمی‌شود)
        s.sms_messages.unshift({
          id: uuidv7(), user_id: null, mobile: '09**' + mobile.slice(-3), template_key: 'otp', body: 'کد تأیید: ' + code,
          segments: 1, provider: 'mock', status: 'sent', cost: 0, sent_at: nowISO(),
        });
        save(s);
        return { status: 200, data: { request_id: ch.id, expires_in: 120, dev_hint: code } };
      }
      if (route === '/auth/otp/verify' && method === 'POST') {
        const mobile = String(body.mobile || '').replace(/^0/, '+98');
        const ch = [...s.otp_challenges].reverse().find((c) => c.mobile === mobile && !c.consumed_at);
        if (!ch) return { status: 422, error: { code: 'OTP_NOT_FOUND', message_key: 'err.otpNotFound' } };
        if (Date.now() > Date.parse(ch.expires_at)) return { status: 422, error: { code: 'OTP_EXPIRED', message_key: 'err.otpExpired' } };
        if (ch.attempts >= 5) return { status: 429, error: { code: 'OTP_LOCKED', message_key: 'err.otpLocked' } };
        if (ch.code_hash !== 'h:' + String(body.code)) {
          ch.attempts += 1;
          save(s);
          return { status: 422, error: { code: 'OTP_WRONG', message_key: 'err.otpWrong', details: { attempts_left: 5 - ch.attempts } } };
        }
        ch.consumed_at = nowISO();
        // کاربر جدید مستقیم وارد می‌شود (آنبوردینگ = داشبورد)
        let user = Object.values(s.users).find((u) => u.mobile === mobile);
        if (!user) {
          const id = uuidv7();
          user = { id, mobile, mobile_verified_at: nowISO(), username: null, status: 'active', settings: null, entitlements: [], last_login_at: nowISO(), created_at: nowISO() };
          s.users[id] = user;
        } else {
          user.last_login_at = nowISO();
        }
        const device = {
          id: body.device_id || uuidv7(), user_id: user.id, name: body.device_name || 'مرورگر من',
          platform: body.platform || 'web', user_agent: navigator.userAgent.slice(0, 120),
          last_seen_at: nowISO(), revoked_at: null, created_at: nowISO(),
        };
        (s.devices[user.id] = s.devices[user.id] || []).push(device);
        const session = { token: 'tok-' + uuidv7(), user_id: user.id, device_id: device.id };
        s.inactivity[user.id] = 0;
        save(s);
        return { status: 200, data: { token: session.token, device_id: device.id, user_id: user.id, user: { id: user.id, mobile, username: user.username } } };
      }
      const auth = body && body.__auth ? body.__auth : null;

      // ── Config (STD-3.4 ETag) ──
      if (route === '/config' && method === 'GET') {
        return { status: 200, data: { parameters: s.parameters, features: FEATURES, min_client_version: s.config.min_client_version, etag: 'cfg-' + s.parameters.length } };
      }

      // ── Rates (فاز ۳) ──
      if (route === '/rates' && method === 'GET') {
        return { status: 200, data: { rates: s.rate_snapshots.slice(-20) } };
      }
      if (route === '/rates/refresh' && method === 'POST') {
        // Job زمان‌بندی‌شده: در دمو با فراخوانی کلاینت اجرا می‌شود (هر rates.refresh_minutes)
        const usd = 1_010_000 + Math.round(Math.random() * 30000); // ~۱۰۱–۱۰۴ هزار تومان
        const gold = 780_000_000 + Math.round(Math.random() * 20000000); // گرم ۱۸ عیار
        const t = nowISO();
        s.rate_snapshots.push({ id: uuidv7(), code: 'USD_IRT', value: usd, source: 'auto', fetched_at: t, set_by_admin_id: null, expires_at: null });
        s.rate_snapshots.push({ id: uuidv7(), code: 'GOLD_18G_IRT', value: gold, source: 'auto', fetched_at: t, set_by_admin_id: null, expires_at: null });
        s.rate_snapshots = s.rate_snapshots.slice(-100);
        save(s);
        return { status: 200, data: { ok: true } };
      }
      if (route === '/rates/override' && method === 'POST') { // ادمین
        const t = nowISO();
        s.rate_snapshots.push({ id: uuidv7(), code: body.code, value: body.value, source: 'manual', fetched_at: t, set_by_admin_id: 'admin-1', expires_at: new Date(Date.now() * 1 + body.expires_hours * 3600000).toISOString() });
        audit('rates.override', 'rate_snapshots', body.code, { value: body.value });
        save(s);
        return { status: 200, data: { ok: true } };
      }

      // ── Sync (فاز ۴؛ STD-3.3 idempotency با mutation_id) ──
      if (route === '/sync/push' && method === 'POST') {
        const userId = body.user_id;
        ensureUser(userId);
        const results = [];
        let cursor = nextCursor();
        for (const mut of (body.mutations || []).slice(0, 100)) {
          const dup = s.sync_changes.find((c) => c.mutation_id === mut.mutation_id);
          if (dup) { results.push({ mutation_id: mut.mutation_id, status: 'duplicate', server_version: dup.version }); continue; }
          const store = 'srv_' + mut.entity_type;
          const remoteKey = userId + ':' + mut.entity_type + ':' + mut.entity_id;
          if (!s[store]) s[store] = {};
          const remote = s[store][remoteKey] || null;
          const res = mergeEntity(mut.entity_type, mut, remote ? { ...remote, hlc: remote.hlc ? JSON.parse(remote.hlc) : null } : null);
          if (res.action === 'conflict') {
            const conflict = {
              id: uuidv7(), user_id: userId, entity_type: mut.entity_type, entity_id: mut.entity_id,
              field: res.conflict.fields[0], base_value: null,
              value_a: res.conflict.value_a, value_b: res.conflict.value_b,
              device_a: mut.device_id, device_b: remote ? remote.last_device_id : null,
              status: 'pending', resolution: null, resolved_at: null, created_at: nowISO(),
            };
            s.sync_conflicts.push(conflict);
            results.push({ mutation_id: mut.mutation_id, status: 'conflict', conflict_id: conflict.id });
            continue;
          }
          const record = { ...(res.merged || {}), id: mut.entity_id, user_id: userId, entity_type: mut.entity_type, version: (remote ? remote.version : 0) + 1, last_device_id: mut.device_id, hlc: hlcPack(mut.hlc) };
          if (mut.op === 'delete') {
            record.deleted_at = nowISO();
            record.version = (remote ? remote.version : 0) + 1;
          }
          s[store][remoteKey] = record;
          cursor += 1;
          s.sync_changes.push({
            id: cursor, user_id: userId, entity_type: mut.entity_type, entity_id: mut.entity_id, op: mut.op,
            version: record.version, payload: mut.op === 'delete' ? null : { ...mut.fields, id: mut.entity_id },
            device_id: mut.device_id, mutation_id: mut.mutation_id, hlc: hlcPack(mut.hlc), server_time: nowISO(),
          });
          results.push({ mutation_id: mut.mutation_id, status: 'applied', server_version: record.version });
        }
        save(s);
        return { status: 200, data: { results, cursor } };
      }
      if (route === '/sync/pull' && method === 'GET') {
        const userId = (seg[1] === 'pull' && body) ? body.user_id : null;
        const after = Number(body.cursor || 0);
        const changes = s.sync_changes.filter((c) => c.id > after && (!userId || !body.only_self || c.user_id === userId));
        return { status: 200, data: { changes: changes.slice(0, 100), cursor: changes.length ? changes[changes.length - 1].id : after, has_more: false } };
      }
      if (route === '/sync/conflicts' && method === 'GET') {
        return { status: 200, data: { conflicts: s.sync_conflicts.filter((c) => c.user_id === body.user_id && c.status === 'pending') } };
      }
      if (seg[0] === 'sync' && seg[1] === 'conflicts' && seg[3] === 'resolve' && method === 'POST') {
        const c = s.sync_conflicts.find((x) => x.id === seg[2]);
        if (!c) return { status: 404, error: { code: 'NOT_FOUND', message_key: 'err.notFound' } };
        c.status = 'resolved';
        c.resolution = body.resolution;
        c.resolved_at = nowISO();
        // اعمال مقدار برنده روی رکورد سرور
        const store = 'srv_' + c.entity_type;
        const remoteKey = c.user_id + ':' + c.entity_type + ':' + c.entity_id;
        if (s[store] && s[store][remoteKey] && body.fields) {
          Object.assign(s[store][remoteKey], body.fields);
          s[store][remoteKey].version += 1;
          cursor_push(s, c.user_id, c.entity_type, c.entity_id, 'upsert', body.fields);
        }
        save(s);
        return { status: 200, data: { ok: true } };
      }

      // ── Devices (P3-US4) ──
      if (route === '/devices' && method === 'GET') {
        return { status: 200, data: { devices: (s.devices[body.user_id] || []).filter((d) => !d.revoked_at) } };
      }
      if (seg[0] === 'devices' && method === 'DELETE') {
        for (const list of Object.values(s.devices)) {
          const d = list.find((x) => x.id === seg[1]);
          if (d) d.revoked_at = nowISO();
        }
        save(s);
        return { status: 200, data: { ok: true } };
      }
      if (route === '/auth/logout-all' && method === 'POST') {
        for (const d of (s.devices[body.user_id] || [])) d.revoked_at = nowISO();
        save(s);
        return { status: 200, data: { ok: true } };
      }

      // ── Me / settings ──
      if (route === '/me' && method === 'PATCH') {
        const u = ensureUser(body.user_id);
        Object.assign(u, body.fields);
        save(s);
        return { status: 200, data: { user: { id: u.id, username: u.username, mobile: u.mobile } } };
      }
      if (route === '/me/settings' && method === 'PUT') {
        const u = ensureUser(body.user_id);
        u.settings = { ...body.settings, updated_at: nowISO() };
        save(s);
        return { status: 200, data: { ok: true } };
      }

      // ── Tickets (فاز ۸) ──
      if (route === '/tickets' && method === 'GET') {
        return { status: 200, data: { tickets: s.tickets.filter((t) => t.user_id === body.user_id) } };
      }
      if (route === '/tickets' && method === 'POST') {
        const t = { id: uuidv7(), user_id: body.user_id, subject: body.subject, category: body.category || 'general', status: 'open', last_message_at: nowISO(), closed_at: null, created_at: nowISO() };
        s.tickets.unshift(t);
        s.ticket_messages.push({ id: uuidv7(), ticket_id: t.id, author_type: 'user', author_id: body.user_id, body: body.message, created_at: nowISO() });
        save(s);
        return { status: 200, data: { ticket: t } };
      }
      if (seg[0] === 'tickets' && seg.length === 2 && method === 'GET') {
        return { status: 200, data: { ticket: s.tickets.find((t) => t.id === seg[1]), messages: s.ticket_messages.filter((m) => m.ticket_id === seg[1]).sort((a, b) => a.created_at.localeCompare(b.created_at)) } };
      }
      if (seg[0] === 'tickets' && seg[2] === 'messages' && method === 'POST') {
        s.ticket_messages.push({ id: uuidv7(), ticket_id: seg[1], author_type: 'user', author_id: body.user_id, body: body.message, created_at: nowISO() });
        const t = s.tickets.find((x) => x.id === seg[1]);
        if (t) { t.last_message_at = nowISO(); if (t.status === 'closed') t.status = 'open'; }
        save(s);
        return { status: 200, data: { ok: true } };
      }
      if (seg[0] === 'tickets' && seg[2] === 'close' && method === 'POST') {
        const t = s.tickets.find((x) => x.id === seg[1]);
        if (t) { t.status = 'closed'; t.closed_at = nowISO(); }
        save(s);
        return { status: 200, data: { ok: true } };
      }

      // ── Plans / orders / codes (فاز ۱۴) ──
      if (route === '/plans' && method === 'GET') {
        return { status: 200, data: { plans: PLANS } };
      }
      if (route === '/orders' && method === 'POST') {
        const plan = PLANS.find((p) => p.key === body.plan_key);
        if (!plan) return { status: 422, error: { code: 'PLAN_NOT_FOUND', message_key: 'err.planNotFound' } };
        const order = { id: uuidv7(), user_id: body.user_id, plan_id: plan.key, amount: plan.price, currency: plan.currency, status: 'paid', gateway: 'mock', gateway_ref: 'ref-' + uuidv7(), paid_at: nowISO() };
        s.orders.unshift(order);
        // webhook: فعال‌سازی فوری دسترسی (AC14.3 idempotent)
        for (const ent of plan.entitlements) {
          ensureUser(body.user_id).entitlements.push({ entitlement_key: ent, source: 'order', starts_at: nowISO(), expires_at: plan.duration_days ? new Date(Date.now() + plan.duration_days * 86400000).toISOString() : null, order_id: order.id });
        }
        audit('order.paid', 'orders', order.id, { plan: plan.key });
        save(s);
        return { status: 200, data: { order, unlocked: plan.entitlements } };
      }
      if (route === '/codes/redeem' && method === 'POST') {
        const code = s.access_codes.find((c) => c.code === body.code);
        if (!code || code.status !== 'active') return { status: 422, error: { code: 'CODE_INVALID', message_key: 'err.codeInvalid' } };
        if (code.used_count >= code.max_uses) return { status: 409, error: { code: 'CODE_EXHAUSTED', message_key: 'err.codeExhausted' } };
        const already = s.redemptions.find((r) => r.code_id === code.id && r.user_id === body.user_id);
        if (already) return { status: 409, error: { code: 'CODE_ALREADY', message_key: 'err.codeAlready' } };
        code.used_count += 1;
        s.redemptions.push({ code_id: code.id, user_id: body.user_id, redeemed_at: nowISO() });
        const plan = PLANS.find((p) => p.key === code.plan_key);
        for (const ent of (plan ? plan.entitlements : [])) {
          ensureUser(body.user_id).entitlements.push({ entitlement_key: ent, source: 'code', starts_at: nowISO(), expires_at: null, order_id: null });
        }
        save(s);
        return { status: 200, data: { plan: plan ? plan.name : null, entitlements: plan ? plan.entitlements : [] } };
      }
      if (route === '/me/entitlements' && method === 'GET') {
        const u = s.users[body.user_id];
        const now = Date.now();
        return { status: 200, data: { entitlements: (u ? u.entitlements : []).filter((e) => !e.expires_at || Date.parse(e.expires_at) + 7 * 86400000 > now) } };
      }

      // ── Scheduler پیامک (فاز ۶) — تولید رویداد ──
      if (route === '/notifications/generate' && method === 'POST') {
        const events = [];
        const userId = body.user_id;
        const u = ensureUser(userId);
        const days = (Date.now() - Date.parse(u.last_login_at)) / 86400000;
        if (days >= 7 && (s.inactivity[userId] || 0) < 3) {
          events.push({ id: uuidv7(), user_id: userId, type: 'inactivity', dedupe_key: 'inact-' + userId + '-' + Math.floor(Date.now() / 86400000), scheduled_for: nowISO(), status: 'pending', reason: 'inactivity', payload: {}, created_at: nowISO() });
        }
        for (const ev of events) s.notification_events.push(ev);
        save(s);
        return { status: 200, data: { events } };
      }
      if (route === '/notifications/sms-log' && method === 'GET') {
        return { status: 200, data: { messages: s.sms_messages.slice(0, 100), events: s.notification_events.slice(0, 100), templates: s.sms_templates, monthly_cost: s.sms_messages.length * 120 } };
      }
      if (route === '/notifications/template' && method === 'PUT') {
        const t = s.sms_templates.find((x) => x.key === body.key);
        if (t) { t.body = body.body; t.updated_by = 'admin-1'; }
        audit('sms.template', 'sms_templates', body.key, { body: body.body });
        save(s);
        return { status: 200, data: { ok: true } };
      }

      // ── Admin ──
      if (route === '/admin/login' && method === 'POST') {
        const admin = s.admins.find((a) => a.email === body.email);
        if (!admin || !admin.is_active) return { status: 401, error: { code: 'ADMIN_AUTH', message_key: 'err.adminAuth' } };
        if (String(body.totp || '000000') !== '000000' && !body.totp) return { status: 401, error: { code: 'TOTP', message_key: 'err.totp' } };
        audit('admin.login', 'admins', admin.id, null);
        return { status: 200, data: { admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } } };
      }
      if (route === '/admin/overview' && method === 'GET') {
        const users = Object.values(s.users);
        return { status: 200, data: {
          users_total: users.length, users_active: users.filter((u) => u.status === 'active').length,
          sms_cost_monthly: s.sms_messages.length * 120, sms_count: s.sms_messages.length,
          open_tickets: s.tickets.filter((t) => t.status !== 'closed').length,
          orders_total: s.orders.length, orders_amount: s.orders.reduce((x, o) => x + o.amount, 0),
        } };
      }
      if (route === '/admin/users' && method === 'GET') {
        return { status: 200, data: { users: Object.values(s.users) } };
      }
      if (route === '/admin/params' && method === 'GET') { return { status: 200, data: { parameters: s.parameters } }; }
      if (route === '/admin/params' && method === 'PUT') {
        const p = s.parameters.find((x) => x.key === body.key);
        if (p) { p.value = body.value; p.updated_by = 'admin-1'; }
        else s.parameters.push({ key: body.key, value: body.value, effective_from: nowISO(), effective_to: null, updated_by: 'admin-1' });
        audit('params.edit', 'parameters', body.key, { value: body.value });
        save(s);
        return { status: 200, data: { ok: true } };
      }
      if (route === '/admin/labels' && method === 'PUT') {
        audit('labels.edit', 'labels', body.key, { value: body.value });
        save(s);
        return { status: 200, data: { ok: true } };
      }
      if (route === '/admin/audit' && method === 'GET') { return { status: 200, data: { logs: s.audit_logs } }; }
      if (route === '/admin/tickets' && method === 'GET') { return { status: 200, data: { tickets: s.tickets, messages: s.ticket_messages } }; }
      if (seg[0] === 'admin' && seg[1] === 'tickets' && seg[3] === 'reply' && method === 'POST') {
        s.ticket_messages.push({ id: uuidv7(), ticket_id: seg[2], author_type: body.internal ? 'note' : 'admin', author_id: 'admin-1', body: body.message, created_at: nowISO() });
        const t = s.tickets.find((x) => x.id === seg[2]);
        if (t && !body.internal) { t.status = 'answered'; t.last_message_at = nowISO(); }
        save(s);
        return { status: 200, data: { ok: true } };
      }
      if (route === '/admin/codes' && method === 'GET') { return { status: 200, data: { codes: s.access_codes, redemptions: s.redemptions } }; }
      if (route === '/admin/orders' && method === 'GET') { return { status: 200, data: { orders: s.orders, plans: PLANS } }; }

      return { status: 404, error: { code: 'NOT_FOUND', message_key: 'err.notFound', details: { path: route } } };
    } catch (err) {
      return { status: 500, error: { code: 'SERVER_ERROR', message_key: 'err.server', details: { message: String(err && err.message) } } };
    }
  },

  state() { return ensureState(); },
  reset() { state = null; localStorage.removeItem(SERVER_KEY); },
  seedCategories: SEED_CATEGORIES,
};

function cursor_push(s, userId, entityType, entityId, op, fields) {
  s.sync_changes.push({
    id: s.sync_changes.length + 1, user_id: userId, entity_type: entityType, entity_id: entityId, op,
    version: 1, payload: { ...fields, id: entityId }, device_id: 'server', mutation_id: mutationId(),
    hlc: hlcPack(hlcTick({ wall: Date.now(), counter: 0, device: 'server' })), server_time: nowISO(),
  });
}
