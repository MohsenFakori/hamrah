// features/auth.js — ورود با موبایل + OTP (فاز ۳، STD-5.2)، قفل PIN (فاز ۴)، نشست
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Repo } from '../data/repository.js';
import { SettingsStore } from '../data/settings-store.js';
import { Button, Field, TextInput, Toast, Badge, PinPad, Card, Dialog } from '../ui/components.js';
import { issueSession, isSessionValid, isAppLocked, wrongAttemptDelay } from '../domain/session.js';
import { enDigits } from '../utils/digits.js';
import { timeAgoFa } from '../utils/calendar.js';

let otpContext = null; // {request_id, mobile, dev_hint, expires_at}
let resendTimer = null;
let failedAttempts = 0;
let lockUntil = 0;

export function renderLogin() {
  const root = h('div', { class: 'content-pad', style: { paddingTop: '48px' } });
  root.appendChild(h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', marginBottom: '28px' } },
    h('span', { class: 'app-avatar', style: { width: '64px', height: '64px', fontSize: '24px', boxShadow: 'var(--shadow-brand)' } }, 'ه'),
    h('h1', { style: { margin: 0, fontSize: '22px', fontWeight: 800 } }, t('auth.welcomeTitle')),
    h('p', { style: { margin: 0, color: 'var(--fg-muted)', fontSize: '12.5px', textAlign: 'center', lineHeight: 2 } }, t('auth.welcomeBody')),
  ));

  const mobileInput = TextInput({ placeholder: '۰۹۱۲…', type: 'tel', inputMode: 'tel', ariaLabel: t('auth.mobileLabel') });
  const errorBox = h('p', { class: 'error-text', style: { minHeight: '18px', margin: '0 0 10px', fontSize: '11px', color: 'var(--danger)' } });
  const sendBtn = Button({ variant: 'cta', icon: 'send', label: t('auth.loginTitle'), block: true, onClick: sendOtp });

  const step1 = h('div', {},
    Field({ label: t('auth.mobileLabel'), children: [mobileInput.el] }),
    errorBox,
    sendBtn,
    h('p', { style: { fontSize: '10px', color: 'var(--fg-subtle)', marginTop: '12px', textAlign: 'center' } }, t('auth.demoHint')),
  );
  root.appendChild(step1);

  async function sendOtp() {
    const mobile = enDigits(mobileInput.input.value.trim());
    if (!/^09\d{9}$/.test(mobile)) {
      errorBox.textContent = t('err.invalidInput') + ' — ۰۹xxxxxxxxx';
      return;
    }
    sendBtn.disabled = true;
    const res = await Repo.server.call('POST', '/auth/otp/request', { mobile });
    sendBtn.disabled = false;
    if (res.status !== 200) {
      errorBox.textContent = t(res.error && res.error.message_key || 'err.server');
      return;
    }
    otpContext = { mobile, dev_hint: res.data.dev_hint, expires_at: Date.now() + res.data.expires_in * 1000 };
    renderOtpStep();
  }

  let otpStep = null;
  function renderOtpStep() {
    step1.remove();
    otpStep = h('div', {});
    root.appendChild(otpStep);
    const codeInput = TextInput({ placeholder: '------', inputMode: 'numeric', ariaLabel: t('auth.otpTitle') });
    codeInput.input.setAttribute('autocomplete', 'one-time-code');
    codeInput.input.style.letterSpacing = '8px';
    codeInput.input.style.textAlign = 'center';
    codeInput.input.style.fontSize = '20px';
    const otpError = h('p', { class: 'error-text', style: { minHeight: '18px', margin: '0 0 10px', fontSize: '11px', color: 'var(--danger)' } });
    const resendBtn = Button({ variant: 'ghost', size: 'sm', label: t('auth.otpResend'), onClick: async () => {
      const res = await Repo.server.call('POST', '/auth/otp/request', { mobile: otpContext.mobile });
      if (res.status === 200) { otpContext.dev_hint = res.data.dev_hint; hintBadge.textContent = t('auth.demoHint') + ' ↯ ' + res.data.dev_hint; startResend(60); }
      else otpError.textContent = t(res.error.message_key);
    } });
    const hintBadge = h('p', { style: { fontSize: '11px', color: 'var(--fg-subtle)', textAlign: 'center', margin: '6px 0 12px' } }, t('auth.demoHint') + ' ↯ ' + otpContext.dev_hint);
    otpStep.appendChild(Card({ title: t('auth.otpSent'), sub: t('auth.otpSentBody') + ' — ' + otpContext.mobile, children: [
      codeInput.el,
      otpError,
      hintBadge,
      Button({ variant: 'cta', icon: 'check', label: t('auth.otpVerify'), block: true, onClick: verify }),
      h('div', { style: { display: 'flex', gap: '10px', marginTop: '10px' } },
        resendBtn,
        Button({ variant: 'text', size: 'sm', label: t('auth.otpChangeNumber'), onClick: () => { otpStep.remove(); root.appendChild(step1); } }),
      ),
    ] }));
    codeInput.input.focus();

    function startResend(sec) {
      resendBtn.disabled = true;
      const tick = () => {
        resendBtn.textContent = t('auth.otpResendIn', { sec: String(sec) });
        if (sec <= 0) { resendBtn.disabled = false; resendBtn.textContent = t('auth.otpResend'); return; }
        sec -= 1;
        resendTimer = setTimeout(tick, 1000);
      };
      tick();
    }
    startResend(60);

    async function verify() {
      const code = enDigits(codeInput.input.value.trim());
      if (!/^\d{6}$/.test(code)) { otpError.textContent = t('err.invalidInput'); return; }
      const deviceId = Repo.deviceId();
      const res = await Repo.server.call('POST', '/auth/otp/verify', { mobile: otpContext.mobile, code, device_id: deviceId, device_name: 'مرورگر من', platform: 'web' });
      if (res.status !== 200) {
        failedAttempts += 1;
        otpError.textContent = t(res.error.message_key, res.error.details || {});
        return;
      }
      // ذخیره‌ی نشست + auth (فاز ۳: hm.auth.v1)
      const ttl = Store.settings.session_ttl_days ?? 30;
      SettingsStore.saveSession(issueSession(Number(ttl)));
      SettingsStore.saveAuth({ token: res.data.token, device_id: res.data.device_id, user_id: res.data.user_id, expires_at: null });
      Toast(t('auth.welcomeBack', { name: Store.profile.username || '' }), 'success');
      // مهاجرت تنظیمات محلی فاز ۱ به حساب (P3-US5) — سرور برنده مگر حساب تازه
      await Repo.server.call('PUT', '/me/settings', { user_id: res.data.user_id, settings: { calendar: Store.settings.calendar, display_unit: Store.settings.display_unit, session_ttl_days: Store.settings.session_ttl_days, checkin_period: Store.settings.checkin_period } });
      await Repo.sync();
      location.hash = '#/dashboard';
      location.reload();
    }
  }
  return root;
}

/** دروازه‌ی قفل اپ: اگر PIN فعال و قفل شده، صفحه‌ی ورود رمز */
export async function maybeAppLock() {
  if (!Repo.local.hasCryptoSetup()) return true;
  if (sessionStorage.getItem('hm.unlocked') === '1') {
    // قفل خودکار پس از timeout پس از رفتن به پس‌زمینه (P4-US5)
    const bg = Number(sessionStorage.getItem('hm.last_bg') || 0);
    const timeout = Store.params().get('app_lock.timeout_s');
    if (!isAppLocked({ pin_set: true, last_background_at: bg || null, timeout_s: timeout })) return true;
  } else if (sessionStorage.getItem('hm.unlocked') !== '1') {
    // اولین باز شدن در این نشست مرورگر → قفل
  }
  return new Promise((resolve) => {
    renderPinGate(resolve);
  });
}

let bgTimer = null;
export function setupAutoLockWatch() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      sessionStorage.setItem('hm.last_bg', String(Date.now()));
      bgTimer = setTimeout(() => { sessionStorage.removeItem('hm.unlocked'); }, Store.params().get('app_lock.timeout_s') * 1000 + 1000);
    } else {
      clearTimeout(bgTimer);
      sessionStorage.setItem('hm.last_bg', String(Date.now()));
    }
  });
  window.addEventListener('pagehide', () => sessionStorage.setItem('hm.last_bg', String(Date.now())));
}

function renderPinGate(resolve) {
  const overlay = h('div', { style: { position: 'fixed', inset: '0', zIndex: '500', background: 'var(--ink)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px' } });
  const title = h('h2', { style: { margin: '0 0 4px', fontSize: '16px' } }, t('pin.enter'));
  const error = h('p', { style: { minHeight: '20px', fontSize: '11.5px', color: 'var(--danger)', margin: '0' } });
  const pin = PinPad({ onSubmit: async (value) => {
    if (Date.now() < lockUntil) {
      error.textContent = t('pin.waitForRetry', { sec: String(Math.ceil((lockUntil - Date.now()) / 1000)) });
      pin.clear();
      return;
    }
    const res = await Repo.local.unlock(value);
    if (res.ok) {
      sessionStorage.setItem('hm.unlocked', '1');
      overlay.remove();
      resolve(true);
    } else {
      failedAttempts += 1;
      const delayS = wrongAttemptDelay(failedAttempts);
      if (delayS > 0) lockUntil = Date.now() + delayS * 1000;
      error.textContent = delayS > 0 ? t('pin.waitForRetry', { sec: String(delayS) }) : t('pin.wrong');
      pin.clear();
    }
  } });
  overlay.appendChild(h('span', { class: 'app-avatar', style: { width: '52px', height: '52px', marginBottom: '16px' } }, 'ه'));
  overlay.appendChild(title);
  overlay.appendChild(error);
  overlay.appendChild(pin.el);
  overlay.appendChild(h('button', {
    style: { background: 'none', border: 'none', color: 'var(--fg-subtle)', fontFamily: 'inherit', fontSize: '11px', marginTop: '10px', cursor: 'pointer' },
    onclick: () => {
      const dlg = Dialog({
        title: t('pin.forgot'),
        body: t('pin.forgotBody', { link: '' }),
        actions: [
          Button({ variant: 'ghost', label: t('common.close'), onClick: () => dlg.close() }),
          Button({ variant: 'brand', label: t('auth.loginTitle'), onClick: () => { dlg.close(); overlay.remove(); sessionStorage.removeItem('hm.unlocked'); localStorage.removeItem('hm.crypto.v1'); location.hash = '#/login'; location.reload(); } }),
        ],
      });
    },
  }, t('pin.forgot')));
  document.body.appendChild(overlay);
}
