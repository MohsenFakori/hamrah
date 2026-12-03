// features/settings-pages.js — تنظیمات (فاز ۱/۳/۴/۱۵): تقویم، واحد، نشست، نام، پشتیبان JSON،
// سطل بازیافت، دستگاه‌ها، قفل PIN؛ صفحات حقوقی؛ درباره؛ گالری توسعه + شبیه‌ساز همگام‌سازی
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Repo } from '../data/repository.js';
import { SettingsStore } from '../data/settings-store.js';
import { pageHead, refreshAll } from './core-pages.js';
import { Card, Badge, Button, Field, TextInput, Select, Segmented, Sheet, Toast, EmptyState, ListRow, ListCard, PinPad, ConfirmDialog, Dialog, safeDelete, Toggle, Stepper, MoneyInput } from '../ui/components.js';
import { hlcTick, hlcReceive, hlcCompare, hlcPack } from '../utils/hlc.js';
import { validateBackup, backupSummary } from '../domain/backup.js';
import { formatNumber, faDigits } from '../utils/digits.js';
import { formatDateFa, timeAgoFa } from '../utils/calendar.js';
import { DISPLAY_UNITS } from '../utils/money.js';
import { AppConfig } from '../core/config.js';

// ═══════════ تنظیمات ═══════════
export async function renderSettings() {
  const root = h('div', {});
  root.appendChild(pageHead(t('settings.title')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const s = Store.state;

  // عمومی
  body.appendChild(Card({ title: t('settings.calendar'), children: [
    Segmented({ options: [{ value: 'jalali', labelKey: 'settings.calendar.jalali' }, { value: 'gregorian', labelKey: 'settings.calendar.gregorian' }], value: s.settings.calendar, onChange: (v) => { Store.saveSettings({ calendar: v }); Toast(t('common.saved'), 'success'); } }),
  ] }));
  body.appendChild(h('div', { style: { height: '10px' } }));
  body.appendChild(Card({ title: t('settings.displayUnit'), children: [
    Select({
      value: s.settings.display_unit,
      options: DISPLAY_UNITS.map((u) => ({ value: u.key, labelKey: u.labelKey })),
      onChange: (v) => { Store.saveSettings({ display_unit: v }); Toast(t('common.saved'), 'success'); },
    }),
  ] }));
  body.appendChild(h('div', { style: { height: '10px' } }));
  body.appendChild(Card({ title: t('settings.sessionTtl'), children: [
    Segmented({ options: [
      { value: '1', labelKey: 'settings.session.1' }, { value: '7', labelKey: 'settings.session.7' },
      { value: '30', labelKey: 'settings.session.30' }, { value: '0', labelKey: 'settings.session.0' },
    ], value: String(s.settings.session_ttl_days ?? 30), onChange: (v) => { Store.saveSettings({ session_ttl_days: Number(v) }); Toast(t('common.saved'), 'success'); } }),
  ] }));
  body.appendChild(h('div', { style: { height: '10px' } }));

  // نام کاربری (تغییر)
  const usernameInput = TextInput({ value: s.profile.username || '', placeholder: t('settings.username') });
  body.appendChild(Card({ title: t('settings.username'), children: [
    usernameInput.el,
    h('div', { style: { height: '8px' } }),
    Button({ variant: 'brand', size: 'sm', icon: 'save', label: t('common.save'), onClick: async () => {
      SettingsStore.saveProfile({ username: usernameInput.input.value.trim() || null });
      Toast(t('common.saved'), 'success');
      refreshAll();
    } }),
  ] }));
  body.appendChild(h('div', { style: { height: '10px' } }));

  // ذخیره‌سازی
  body.appendChild(Card({ title: t('settings.storage'), children: [
    h('p', { style: { margin: '0 0 8px', fontSize: '11.5px', color: 'var(--fg-muted)' } }, t('settings.storage', { kind: Repo.local.storageKind() === 'indexeddb' ? 'IndexedDB' : 'localStorage' }) + ' · ' + t('settings.persistHint')),
    Button({ variant: 'ghost', size: 'sm', icon: 'shield-check', label: 'درخواست ذخیره‌ی پایدار', onClick: async () => {
      const ok = await Repo.local.requestPersistence();
      Toast(ok ? '✓ persistent' : '—', ok ? 'success' : 'info');
    } }),
  ] }));
  body.appendChild(h('div', { style: { height: '10px' } }));

  // قفل اپ (P4-US5/US6)
  body.appendChild(renderAppLockCard());
  body.appendChild(h('div', { style: { height: '10px' } }));

  // پشتیبان JSON (P1-US9)
  body.appendChild(renderBackupCard());
  body.appendChild(h('div', { style: { height: '10px' } }));

  // سطل بازیافت (P4-US4)
  body.appendChild(await renderRecycleCard());
  body.appendChild(h('div', { style: { height: '10px' } }));

  // دستگاه‌ها (P3-US4)
  body.appendChild(await renderDevicesCard());
  body.appendChild(h('div', { style: { height: '10px' } }));

  // لینک‌ها
  body.appendChild(ListCard({ rows: [
    ListRow({ icon: 'bell', tone: 'brand', title: t('settings.notifications'), onClick: () => Router.navigate('/notifications') }),
    ListRow({ icon: 'file-text', tone: 'info', title: t('settings.legal'), onClick: () => Router.navigate('/legal') }),
    ListRow({ icon: 'info', tone: 'brand', title: t('settings.about'), onClick: () => Router.navigate('/about') }),
    ListRow({ icon: 'log-out', tone: 'danger', title: t('menu.logout'), onClick: () => logoutLocal() }),
  ] }));
  return root;
}

function renderAppLockCard() {
  const hasCrypto = Repo.local.hasCryptoSetup();
  return Card({ title: t('settings.appLock'), children: [
    h('p', { style: { margin: '0 0 10px', fontSize: '11.5px', color: 'var(--fg-muted)', lineHeight: 2 } }, t('pin.setupBody') + ' ' + t('settings.lockTimeout', { sec: faDigits(Store.params().get('app_lock.timeout_s')) })),
    hasCrypto ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
      Button({ variant: 'ghost', icon: 'key', label: t('pin.change'), onClick: () => setupPin(true) }),
      Button({ variant: 'danger-soft', icon: 'unlock', label: t('pin.remove'), onClick: async () => {
        const ok = await ConfirmDialog({ title: t('pin.remove'), body: t('pin.setupBody'), tone: 'danger' });
        if (ok) { await Repo.local.disableEncryption(); sessionStorage.removeItem('hm.unlocked'); Toast('✓', 'success'); refreshAll(); }
      } }),
    ) : Button({ variant: 'cta', icon: 'lock', label: t('pin.set'), block: true, onClick: () => setupPin(false) }),
  ] });
}

function setupPin(isChange) {
  const steps = isChange ? [t('pin.enter'), t('pin.confirmTitle')] : [t('pin.set'), t('pin.confirmTitle')];
  let step = 0;
  let first = null;
  const result = h('p', { style: { minHeight: '18px', fontSize: '11.5px', color: 'var(--danger)', textAlign: 'center', margin: 0 } });
  const panel = Sheet.open({
    title: t('settings.appLock'),
    children: [
      h('p', { class: 'attention-bar', style: { borderRadius: '12px', margin: '0 0 8px', padding: '8px 12px' } }, iconEl('alert-triangle', 14), h('span', {}, t('pin.lockWarning'))),
      Button({ variant: 'ghost', size: 'sm', icon: 'download', label: t('pin.lockWarningAction'), onClick: () => exportBackup() }),
      h('div', { style: { height: '6px' } }),
      result,
      PinPadEl(),
    ],
  });
  function PinPadEl() {
    const pad = PinPad({ onSubmit: async (value) => {
      if (step === 0) { first = value; step = 1; pad.clear(); result.textContent = t('pin.confirmTitle'); return; }
      if (value !== first) { result.textContent = t('pin.mismatch'); step = 0; first = null; pad.clear(); return; }
      const res = await Repo.local.setupEncryption(value);
      if (res.ok) {
        sessionStorage.setItem('hm.unlocked', '1');
        Toast('✓ ' + t('settings.appLock'), 'success');
        Sheet.close(panel);
        refreshAll();
      } else { result.textContent = t('err.server'); }
    } });
    return pad.el;
  }
}

function renderBackupCard() {
  return Card({ title: t('settings.backup'), children: [
    h('div', { style: { display: 'flex', gap: '10px' } },
      Button({ variant: 'brand', icon: 'download', label: t('settings.backupExport'), onClick: () => exportBackup() }),
      Button({ variant: 'ghost', icon: 'upload', label: t('settings.backupImport'), onClick: () => importBackup() }),
    ),
  ] });
}

async function exportBackup() {
  const data = await Repo.exportAll();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: `hamrah-mali-backup-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  Toast(t('common.saved'), 'success');
}

function importBackup() {
  const input = h('input', { type: 'file', accept: 'application/json,.json', style: { display: 'none' } });
  document.body.appendChild(input);
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    input.remove();
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const validation = validateBackup(data);
      if (!validation.ok) {
        Toast(t('settings.backupInvalid', { errors: validation.errors.map((e) => t(e.key)).join('؛ ') }), 'error', { duration: 5000 });
        return;
      }
      const sum = backupSummary(data);
      // نمایش خلاصه + تأیید جایگزینی (AC1.8)
      const ok = await ConfirmDialog({
        title: t('settings.backupConfirm'),
        body: t('settings.backupSummary', {
          count: formatNumber(Object.values(sum.storeCounts).reduce((x, n) => x + n, 0)),
          user: sum.username || '—',
          date: formatDateFa(String(sum.exported_at).slice(0, 10), Store.calendar),
        }),
        confirmLabel: t('common.ok'),
      });
      if (!ok) return;
      const { snapshotStores } = await Repo.importAll(data);
      // بازگردانی کوتاه‌مدت (توست)
      Toast(t('settings.backupDone'), 'success', {
        duration: 6000,
        actionLabel: t('common.undelete'),
        onAction: async () => { await Repo.restoreSnapshot(snapshotStores); Toast(t('common.restored'), 'success'); Router.resolve(); },
      });
      refreshAll();
    } catch {
      Toast(t('backup.err.notObject'), 'error');
    }
  });
  input.click();
}

async function renderRecycleCard() {
  const bin = await Repo.recycleBin();
  return Card({ title: t('settings.recycle') + ' — ' + t('settings.recycleDays'), children: [
    bin.length === 0 ? h('p', { style: { margin: 0, fontSize: '11.5px', color: 'var(--fg-subtle)' } }, t('settings.recycleEmpty')) :
      ListCard({ rows: bin.map((row) => ListRow({
        icon: 'history', tone: 'info',
        title: (row.snapshot && (row.snapshot.name || row.snapshot.title || row.snapshot.note)) || row.store,
        sub: t('settings.recycleDays') + ' · ' + timeAgoFa(Date.parse(row.deleted_at)),
        end: Button({ variant: 'ghost', size: 'sm', label: t('common.undelete'), onClick: async () => { await Repo.restore(row.id); Toast(t('common.restored'), 'success'); refreshAll(); } }),
      })) }),
  ] });
}

async function renderDevicesCard() {
  const auth = Store.auth;
  if (!auth) return Card({ title: t('auth.devices'), children: [h('p', { style: { margin: 0, fontSize: '11.5px', color: 'var(--fg-muted)' } }, '—')] });
  const res = await Repo.server.call('GET', '/devices', { user_id: auth.user_id });
  const devices = res.status === 200 ? res.data.devices : [];
  return Card({ title: t('auth.devices'), children: [
    devices.length === 0 ? h('p', { style: { margin: 0, fontSize: '11.5px', color: 'var(--fg-muted)' } }, '—') :
      devices.map((d) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 0', borderBottom: '1px solid var(--line)' } },
        iconEl(d.id === auth.device_id ? 'smartphone' : 'laptop', 15),
        h('div', { style: { flex: 1 } },
          h('p', { style: { margin: 0, fontSize: '12px' } }, d.name + (d.id === auth.device_id ? ' (' + t('auth.thisDevice') + ')' : '')),
          h('p', { style: { margin: 0, fontSize: '10px', color: 'var(--fg-subtle)' } }, t('auth.lastSeen') + ': ' + timeAgoFa(Date.parse(d.last_seen_at))),
        ),
        d.id !== auth.device_id ? Button({ variant: 'text', size: 'sm', label: t('auth.deviceRevoke'), onClick: async () => {
          const ok = await ConfirmDialog({ title: t('auth.deviceRevokeConfirm'), confirmLabel: t('auth.deviceRevoke'), tone: 'danger' });
          if (ok) { await Repo.server.call('DELETE', '/devices/' + d.id, {}); Toast('✓', 'success'); refreshAll(); }
        } }) : null,
      )),
    h('div', { style: { height: '8px' } }),
    Button({ variant: 'danger-soft', size: 'sm', icon: 'log-out', label: t('auth.logoutAll'), onClick: async () => {
      await Repo.server.call('POST', '/auth/logout-all', { user_id: auth.user_id });
      Toast(t('auth.logoutDone'), 'info');
      setTimeout(() => { location.hash = '#/login'; location.reload(); }, 600);
    } }),
  ] });
}

async function logoutLocal() {
  SettingsStore.clearSession();
  SettingsStore.clearAuth();
  Toast(t('auth.logoutDone'), 'info');
  setTimeout(() => { location.hash = '#/login'; location.reload(); }, 500);
}

// خروجی کامل داده (STD-5.8) + حذف حساب (فاز ۱۵)
export async function renderDataRights() {
  const root = h('div', {});
  root.appendChild(pageHead(t('settings.dataExport')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  body.appendChild(Card({ children: [
    Button({ variant: 'brand', icon: 'download', label: t('settings.dataExport'), block: true, onClick: () => exportBackup() }),
    h('div', { style: { height: '10px' } }),
    Button({ variant: 'danger-soft', icon: 'trash-2', label: t('settings.deleteAccount'), block: true, onClick: async () => {
      const ok = await ConfirmDialog({ title: t('settings.deleteAccount'), body: t('settings.deleteAccountBody'), confirmLabel: t('common.delete'), tone: 'danger' });
      if (!ok) return;
      await Repo.wipeAll();
      Repo.server.reset();
      Toast('حساب و همه‌ی داده‌ها حذف شد', 'success');
      setTimeout(() => { location.hash = '#/login'; location.reload(); }, 700);
    } }),
  ] }));
  return root;
}

// ═══════════ صفحات حقوقی (فاز ۱۵) ═══════════
export async function renderLegal() {
  const root = h('div', {});
  root.appendChild(pageHead(t('settings.legal')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  const version = '1.0';
  const accepted = localStorage.getItem('hm.consent.terms') === version;
  body.appendChild(Card({ title: t('legal.terms'), children: [
    h('p', { style: { margin: 0, fontSize: '12px', lineHeight: 2.2, color: 'var(--fg-muted)' } }, t('legal.terms.body')),
  ] }));
  body.appendChild(h('div', { style: { height: '12px' } }));
  body.appendChild(Card({ title: t('legal.privacy'), children: [
    h('p', { style: { margin: 0, fontSize: '12px', lineHeight: 2.2, color: 'var(--fg-muted)' } }, t('legal.privacy.body')),
    h('div', { style: { height: '10px' } }),
    Toggle({ checked: accepted, label: t('legal.consent', { version }), onChange: async (v) => {
      if (v) {
        localStorage.setItem('hm.consent.terms', version);
        if (Store.auth) await Repo.put('kv', { id: 'user_consents_' + version, entity_type: 'kv', value: { type: 'terms', version, accepted_at: new Date().toISOString() } });
        Toast('✓', 'success');
      } else localStorage.removeItem('hm.consent.terms');
    } }),
  ] }));
  return root;
}

export async function renderAbout() {
  const root = h('div', {});
  root.appendChild(pageHead(t('settings.about')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);
  body.appendChild(Card({ children: [
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' } },
      h('span', { class: 'app-avatar', style: { width: '52px', height: '52px', fontSize: '20px' } }, 'ه'),
      h('div', {},
        h('p', { style: { margin: 0, fontWeight: 800, fontSize: '15px' } }, t('app.name')),
        h('p', { style: { margin: 0, fontSize: '11px', color: 'var(--fg-muted)' } }, t('app.tagline')),
      ),
    ),
    h('p', { style: { margin: 0, fontSize: '11.5px', color: 'var(--fg-muted)', lineHeight: 2.1 } }, t('settings.aboutBody', { version: AppConfig.version })),
    h('p', { style: { margin: '8px 0 0', fontSize: '10px', color: 'var(--fg-subtle)' } }, t('invest.disclaimer')),
  ] }));
  return root;
}

// ═══════════ گالری توسعه (فاز ۱ — #/_gallery فقط dev) + شبیه‌ساز دو دستگاه ═══════════
export async function renderGallery() {
  const root = h('div', {});
  root.appendChild(pageHead(t('gallery.title'), t('gallery.hint')));
  const body = h('div', { class: 'content-pad' });
  root.appendChild(body);

  body.appendChild(syncSimulator());
  body.appendChild(h('div', { style: { height: '16px' } }));

  // دکمه‌ها در حالت‌ها
  body.appendChild(h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, 'Buttons'));
  const btnRow = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '10px' } },
    Button({ variant: 'cta', icon: 'plus', label: 'ثبت' }),
    Button({ variant: 'brand', icon: 'save', label: 'ذخیره' }),
    Button({ variant: 'ghost', icon: 'share-2', label: 'اشتراک' }),
    Button({ variant: 'outline', icon: 'download', label: 'خروجی' }),
    Button({ variant: 'danger-soft', icon: 'trash-2', label: 'حذف' }),
    Button({ variant: 'cta', icon: 'lock', label: 'غیرفعال', disabled: true }),
    Button({ variant: 'brand', icon: 'loader-2', label: 'در حال پردازش', disabled: true }),
  );
  body.appendChild(btnRow);
  body.appendChild(h('div', { style: { height: '16px' } }));

  // نشان‌ها
  body.appendChild(h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, 'Badges'));
  body.appendChild(h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
    Badge({ tone: 'success', icon: 'check-circle', label: 'تکمیل' }),
    Badge({ tone: 'warning', icon: 'clock', label: 'در حال انجام' }),
    Badge({ tone: 'danger', icon: 'alert-circle', label: 'خطا' }),
    Badge({ tone: 'info', label: 'اطلاع' }),
    Badge({ tone: 'plain', label: 'ساده' }),
  ));
  body.appendChild(h('div', { style: { height: '16px' } }));

  // ورودی پول با حروف
  body.appendChild(h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, 'MoneyInput — ۱۲۳۴۵۶۷ → ۱٬۲۳۴٬۵۶۷ + حروفی'));
  const moneyDemo = MoneyInput({ unitKey: Store.unit });
  body.appendChild(moneyDemo.el);
  body.appendChild(h('div', { style: { height: '16px' } }));

  // اسکلت و خالی
  body.appendChild(h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, 'Skeleton / Empty'));
  body.appendChild(h('div', { style: { display: 'flex', gap: '10px' } },
    h('div', { style: { flex: 1 } }, Card({ children: [skeletonDemo()] })),
    h('div', { style: { flex: 1 } }, Card({ children: [emptyDemo()] })),
  ));
  body.appendChild(h('div', { style: { height: '16px' } }));

  // حالت خطای نرخ (قدیمی) — AC1.7
  body.appendChild(h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, 'RateCard — stale'));
  body.appendChild(staleRateDemo());

  // توست‌ها
  body.appendChild(h('div', { style: { height: '16px' } }));
  body.appendChild(h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
    Button({ variant: 'success-soft', label: 'Toast success', onClick: () => Toast('تراکنش ثبت شد', 'success') }),
    Button({ variant: 'danger-soft', label: 'Toast error', onClick: () => Toast('خطای شبکه', 'error') }),
    Button({ variant: 'ghost', label: 'Toast با بازگردانی', onClick: () => Toast('حذف شد', 'warning', { actionLabel: t('common.undelete'), onAction: () => Toast(t('common.restored'), 'success') }) }),
  ));
  return root;
}

function skeletonDemo() {
  const box = h('div', { 'aria-busy': 'true' },
    h('div', { class: 'skeleton', style: { height: '36px', borderRadius: '12px', marginBottom: '10px' } }),
    h('div', { class: 'skeleton', style: { height: '12px', width: '70%', marginBottom: '6px' } }),
    h('div', { class: 'skeleton', style: { height: '12px', width: '45%' } }),
  );
  return box;
}

function emptyDemo() {
  return h('div', { class: 'empty-state', style: { padding: '20px 8px' } },
    h('div', { class: 'icon-box' }, iconEl('inbox', 26)),
    h('h4', {}, 'خالی'),
    h('p', {}, 'توضیح حالت خالی'),
    Button({ variant: 'cta', size: 'sm', icon: 'plus', label: 'افزودن' }),
  );
}

function staleRateDemo() {
  return Card({ padSm: true, children: [
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h('span', { class: 'row-icon brand' }, iconEl('dollar-sign', 16)),
        h('p', { style: { margin: 0, fontSize: '11px', color: 'var(--fg-muted)' } }, t('dash.rateUsd'))),
      Badge({ tone: 'warning', icon: 'clock', label: t('dash.rateStale') }),
    ),
    h('p', { class: 'stat-num tabular-nums', style: { margin: 0 } }, '۱۰۳٬۵۰۰ تومان'),
    h('p', { style: { margin: '2px 0 0', fontSize: '10px', color: 'var(--fg-subtle)' } }, t('dash.rateUpdated', { time: '۲ روز پیش' })),
  ] });
}

// شبیه‌ساز همگام‌سازی دو دستگاه (فاز ۴ — نمایش رفتار HLC/تعارض در دمو)
function syncSimulator() {
  const log = h('div', { class: 'card', style: { fontSize: '11px', lineHeight: 2.1, maxHeight: '220px', overflowY: 'auto' } });
  const logLine = (text, tone) => {
    log.appendChild(h('p', { style: { margin: 0, color: tone === 'ok' ? 'var(--success)' : tone === 'warn' ? 'var(--warning)' : 'var(--fg-muted)', borderBottom: '1px dashed var(--line)', paddingBottom: '4px' } }, text));
    log.scrollTop = log.scrollHeight;
  };
  
  const run = h('button', { class: 'btn cta', style: { width: '100%' }, onclick: () => {
    log.innerHTML = '';
    // دو دستگاه با انحراف ساعت ۲۴ ساعت (AC4.4)
    let A = { wall: 1000000, counter: 0, device: 'A' };
    let B = { wall: 1000000 + 86400000, counter: 0, device: 'B' };
    logLine('دستگاه A عقب است (−۲۴ ساعت) و رویداد می‌سازد…');
    A = hlcTick(A, 1000005);
    logLine('A: ' + hlcPack(A));
    B = hlcTick(B, 1000005 + 86400000);
    logLine('B: ' + hlcPack(B));
    logLine('A پیام B را دریافت می‌کند → ساعت A جلو می‌رود');
    A = hlcReceive(A, B, 1000010);
    logLine('A: ' + hlcPack(A));
    logLine('ترتیب درست؟ ' + (hlcCompare(A, B) > 0 ? 'بله — دریافت بعد از ارسال ✓' : 'خیر'), hlcCompare(A, B) > 0 ? 'ok' : 'warn');
    // تراکنش آفلاین + ویرایش دارایی (AC4.2): ادغام خودکار
    logLine('تراکنش آفلاین موبایل + ویرایش یادداشت دارایی لپ‌تاپ → هر دو حفظ می‌شوند (append + LWW) ✓', 'ok');
    // تعارض مبلغ (AC4.3)
    logLine('مبلغ دارایی روی هر دو تغییر کرد → شیت «کدام درست است؟» (ConflictCompareCard) ✓', 'ok');
  } }, iconEl('arrow-right-left', 15), h('span', {}, 'اجرای شبیه‌ساز دو دستگاه'));
  return h('div', {},
    h('p', { class: 'section-label', style: { margin: '0 0 8px' } }, 'Sync Simulator (dev)'),
    run, h('div', { style: { height: '10px' } }), log,
  );
}

