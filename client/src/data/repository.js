// data/repository.js — Repository (STD-1.1/1.2): UI فقط با این رابط کار می‌کند.
// نوشتن همیشه اول محلی + صف خروجی (outbox)؛ همگام‌سازی push/pull با سرور (STD-4.1).
import { LocalAdapter } from './local-adapter.js';
import { Server } from './remote.js';
import { MockServer } from './mock-server.js';
import { SettingsStore } from './settings-store.js';
import { SCHEMA_VERSION, newSyncEntity } from './schema.js';
import { Events, EV } from '../core/events.js';
import { hlcTick, hlcPack, hlcUnpack } from '../utils/hlc.js';
import { uuidv7, mutationId } from '../utils/uuid.js';
import { isRecyclable } from '../domain/merge.js';

const BATCH_MAX = 100;

let hlcClock = null;
let syncing = false;
let online = true;

function meta() { return SettingsStore.getSyncMeta(); }
function deviceId() {
  const m = meta();
  if (m.device_id) return m.device_id;
  const id = 'dev-' + uuidv7().slice(0, 8);
  SettingsStore.saveSyncMeta({ device_id: id });
  return id;
}

function clock() {
  const m = meta();
  if (!hlcClock) hlcClock = hlcUnpack(m.hlc_state || hlcPack({ wall: Date.now(), counter: 0, device: deviceId() }));
  hlcClock.device = deviceId();
  return hlcClock;
}

function persistClock() { SettingsStore.saveSyncMeta({ hlc_state: hlcPack(hlcClock) }); }

export const Repo = {
  local: LocalAdapter,
  server: Server, // RemoteAdapter HTTP با سقوط خودکار به ماک در حالت آفلاین/دمو (STD-1.2)
  isOnline() { return online; },
  setOnline(v) {
    online = v;
    Events.emit(EV.SYNC_STATE, { state: v ? 'idle' : 'offline' });
    if (v) this.sync();
  },
  isSyncing() { return syncing; },
  deviceId: deviceId,

  // ── خواندن ──
  async getAll(store) {
    return LocalAdapter.getAll(store);
  },

  async get(store, id) {
    return LocalAdapter.get(store, id);
  },

  // ── نوشتن: اول محلی + outbox (STD-4.1) ──
  async put(store, fields, opts = {}) {
    const existing = fields.id ? await LocalAdapter.get(store, fields.id) : null;
    let record;
    if (existing) {
      hlcClock = hlcTick(clock());
      record = { ...existing, ...fields, id: existing.id, version: (existing.version || 1), updated_at: new Date().toISOString(), deleted_at: null, last_device_id: deviceId() };
      record._hlc = hlcPack(hlcClock);
      persistClock();
    } else {
      record = newSyncEntity(store, fields, deviceId());
      hlcClock = hlcTick(clock());
      record._hlc = hlcPack(hlcClock);
      persistClock();
    }
    await LocalAdapter.put(store, record);
    await enqueueOutbox(record, existing ? 'upsert' : 'upsert', existing ? existing.version : 0);
    Events.emit(EV.DATA_CHANGED, { store, id: record.id, op: 'upsert' });
    if (online && !opts.noSync) this.sync();
    return record;
  },

  /** حذف نرم: سطل بازیافت + outbox delete (STD-7.5 بازگردانی، STD-2.8) */
  async softDelete(store, id) {
    const record = await LocalAdapter.get(store, id);
    if (!record) return null;
    const deletedAt = new Date().toISOString();
    await LocalAdapter.put(store, { ...record, deleted_at: deletedAt, updated_at: deletedAt });
    // سطل بازیافت
    const bin = await LocalAdapter.getAll('recycle_bin');
    bin.push({ id: record.id, store, record: { ...record, deleted_at: null }, deleted_at: deletedAt });
    await LocalAdapter.put('recycle_bin', { id: record.id + ':bin', store, snapshot: record, deleted_at: deletedAt });
    await enqueueOutbox({ ...record, deleted_at: deletedAt }, 'delete', record.version);
    Events.emit(EV.DATA_CHANGED, { store, id, op: 'delete' });
    if (online) this.sync();
    return record;
  },

  async restore(id) {
    const binRow = await LocalAdapter.get('recycle_bin', id + ':bin');
    if (!binRow) return false;
    const record = { ...binRow.snapshot, deleted_at: null, updated_at: new Date().toISOString() };
    await LocalAdapter.put(binRow.store, record);
    await enqueueOutbox(record, 'upsert', record.version);
    await LocalAdapter.delete('recycle_bin', id + ':bin');
    Events.emit(EV.DATA_CHANGED, { store: binRow.store, id, op: 'restore' });
    if (online) this.sync();
    return true;
  },

  async recycleBin() {
    const rows = await LocalAdapter.getAll('recycle_bin');
    const now = Date.now();
    const live = [];
    for (const r of rows) {
      if (isRecyclable(r.deleted_at, now)) live.push(r);
      else await LocalAdapter.delete('recycle_bin', r.id);
    }
    return live;
  },

  // ── همگام‌سازی (فاز ۴) ──
  async sync(opts = {}) {
    if (syncing || !online) return { skipped: true };
    syncing = true;
    Events.emit(EV.SYNC_STATE, { state: 'syncing' });
    try {
      const auth = SettingsStore.getAuth();
      // push
      const outbox = (await LocalAdapter.getAll('outbox')).filter((m) => m.status !== 'done');
      if (outbox.length && auth) {
        for (let i = 0; i < outbox.length; i += BATCH_MAX) {
          const batch = outbox.slice(i, i + BATCH_MAX);
          const res = await MockServer.call('POST', '/sync/push', {
            user_id: auth.user_id,
            mutations: batch.map((m) => ({
              mutation_id: m.mutation_id, entity_type: m.entity_type, entity_id: m.entity_id,
              op: m.op, base_version: m.base_version, fields: m.fields, hlc: hlcUnpack(m.hlc), device_id: deviceId(),
            })),
          });
          if (res.status === 200) {
            const byMut = new Map((res.data.results || []).map((r) => [r.mutation_id, r]));
            for (const m of batch) {
              const r = byMut.get(m.mutation_id);
              if (r && r.status === 'applied') {
                await LocalAdapter.put('outbox', { ...m, status: 'done' });
              } else if (r && r.status === 'conflict') {
                await LocalAdapter.put('outbox', { ...m, status: 'conflict', conflict_id: r.conflict_id });
              }
            }
          }
        }
      }
      // pull
      if (auth) {
        let cursor = meta().cursor;
        for (let guard = 0; guard < 20; guard += 1) {
          const res = await MockServer.call('GET', '/sync/pull', { cursor, user_id: auth.user_id, only_self: true });
          if (res.status !== 200) break;
          const changes = res.data.changes || [];
          for (const ch of changes) {
            if (ch.device_id === deviceId()) continue; // تغییر خودمان
            const store = ch.entity_type;
            if (ch.op === 'delete') {
              const local = await LocalAdapter.get(store, ch.entity_id);
              if (local) await LocalAdapter.put(store, { ...local, deleted_at: ch.server_time });
            } else {
              const local = await LocalAdapter.get(store, ch.entity_id);
              const remote = { ...ch.payload, id: ch.entity_id, version: ch.version, updated_at: ch.server_time, last_device_id: ch.device_id, _hlc: ch.hlc };
              // حذف در برابر ویرایش (DEC-03): حذف برنده
              if (local && local.deleted_at) {
                // محلی حذف شده → حذف برنده؛ اعلان در تغییرات
              } else {
                await LocalAdapter.put(store, remote);
              }
            }
            Events.emit(EV.DATA_CHANGED, { store: ch.entity_type, id: ch.entity_id, op: ch.op, remote: true });
          }
          cursor = res.data.cursor;
          if (!res.data.has_more || changes.length === 0) break;
        }
        SettingsStore.saveSyncMeta({ cursor, last_pull_at: new Date().toISOString() });
        // تعارض‌ها
        const cf = await MockServer.call('GET', '/sync/conflicts', { user_id: auth.user_id });
        if (cf.status === 200 && cf.data.conflicts.length) Events.emit(EV.CONFLICTS, cf.data.conflicts);
      }
      // پاک‌سازی outbox انجام‌شده
      Events.emit(EV.SYNC_STATE, { state: 'synced' });
      return { ok: true };
    } catch (err) {
      Events.emit(EV.SYNC_STATE, { state: 'attention', error: String(err && err.message) });
      return { ok: false, error: String(err && err.message) };
    } finally {
      syncing = false;
    }
  },

  /** حل تعارض (AC4.3): انتخاب یا مقدار سوم */
  async resolveConflict(conflictId, resolution, fields) {
    const auth = SettingsStore.getAuth();
    const res = await MockServer.call('POST', `/sync/conflicts/${conflictId}/resolve`, {
      user_id: auth.user_id, resolution, fields,
    });
    if (res.status === 200) {
      // اعمال محلی
      const outbox = (await LocalAdapter.getAll('outbox')).filter((m) => m.status === 'conflict' && m.conflict_id === conflictId);
      for (const m of outbox) {
        const record = { ...m.fields, id: m.entity_id, ...fields };
        await LocalAdapter.put(m.entity_type, record);
        await enqueueOutbox({ ...m, ...fields }, 'upsert', m.base_version + 1);
        await LocalAdapter.put('outbox', { ...m, status: 'done' });
      }
      await this.sync();
    }
    return res;
  },

  // ── نرخ‌ها (فاز ۱/۳) ──
  async refreshRates() {
    await MockServer.call('POST', '/rates/refresh', {});
    const res = await MockServer.call('GET', '/rates', {});
    if (res.status === 200) {
      for (const snap of res.data.rates) {
        const local = await LocalAdapter.get('rates', snap.id);
        if (!local) await LocalAdapter.put('rates', snap);
      }
      Events.emit(EV.RATES, {});
    }
    return res.status === 200;
  },

  async getRates() {
    const rows = await LocalAdapter.getAll('rates');
    const out = {};
    for (const code of ['USD_IRT', 'GOLD_18G_IRT']) {
      const list = rows.filter((r) => r.code === code).sort((a, b) => Date.parse(b.fetched_at) - Date.parse(a.fetched_at));
      const manual = list.find((s) => s.source === 'manual' && s.expires_at && Date.parse(s.expires_at) > Date.now());
      out[code] = manual || list[0] || null;
    }
    return out;
  },

  // ── پشتیبان (P1-US9) ──
  async exportAll() {
    const stores = await LocalAdapter.exportStores();
    return {
      format: 'hm-backup/1',
      schema: SCHEMA_VERSION,
      exported_at: new Date().toISOString(),
      app_version: '1.0.0',
      settings: SettingsStore.getSettings(),
      profile: SettingsStore.getProfile(),
      stores,
    };
  },

  async importAll(backup) {
    const snapshotStores = {};
    for (const store of Object.keys(backup.stores || {})) {
      snapshotStores[store] = await LocalAdapter.getAll(store);
    }
    for (const [store, rows] of Object.entries(backup.stores || {})) {
      for (const row of rows) await LocalAdapter.put(store, row);
    }
    SettingsStore.saveSettings(backup.settings);
    SettingsStore.saveProfile(backup.profile);
    Events.emit(EV.SETTINGS, {});
    Events.emit(EV.DATA_CHANGED, { store: '*', op: 'import' });
    return { snapshotStores }; // برای بازگردانی کوتاه‌مدت
  },

  async restoreSnapshot(snapshotStores) {
    for (const [store, rows] of Object.entries(snapshotStores || {})) {
      const current = await LocalAdapter.getAll(store);
      for (const row of current) if (!rows.find((r) => r.id === row.id)) await LocalAdapter.delete(store, row.id);
      for (const row of rows) await LocalAdapter.put(store, row);
    }
    Events.emit(EV.DATA_CHANGED, { store: '*', op: 'restore' });
  },

  async wipeAll() {
    await LocalAdapter.clearAll();
    SettingsStore.clearAll();
    Events.emit(EV.DATA_CHANGED, { store: '*', op: 'wipe' });
  },
};

async function enqueueOutbox(record, op, baseVersion) {
  const mut = {
    id: 'out-' + mutationId(),
    mutation_id: mutationId(),
    entity_type: Array.isArray(record) ? record.entity_type : (record.entity_type || currentStoreOf(record)),
    entity_id: record.id,
    op,
    base_version: baseVersion || 0,
    fields: stripMeta(record),
    hlc: record._hlc || hlcPack(hlcTick(clock())),
    attempts: 0,
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  await LocalAdapter.put('outbox', mut);
}

function currentStoreOf(record) { return record.entity_type; }

function stripMeta(record) {
  const { id, entity_type, created_at, updated_at, deleted_at, version, last_device_id, _hlc, __enc, ...fields } = record;
  return fields;
}
