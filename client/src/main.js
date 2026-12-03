import './styles/app.css';
// main.js — ورودی اپ (STD-1.4): راه‌اندازی، ثبت مسیرها، محافظ قفل/نشست، همگام‌سازی و نرخ‌ها
import { h, iconEl } from './ui/dom.js';
import { t } from './core/labels.js';
import { Store } from './core/store.js';
import { Router } from './core/router.js';
import { Events, EV } from './core/events.js';
import { Repo } from './data/repository.js';
import { SettingsStore } from './data/settings-store.js';
import { AppConfig } from './core/config.js';
import { Toast, Card, EmptyState, Button, Sheet, ConflictCompareCard, Badge, Dialog, MoneyInput } from './ui/components.js';
import { formatIRR, unitInputToIRR } from './utils/money.js';
import { isSessionValid } from './domain/session.js';
import { renderLogin, maybeAppLock, setupAutoLockWatch } from './features/auth.js';
import { renderShell } from './features/shell.js';
import { renderDashboard } from './features/dashboard.js';
import { renderCashflow, renderAssets, renderDebts, renderShock, renderGoals, renderPyramid, renderQuickAdd, renderProfile, pageHead } from './features/core-pages.js';
import { renderCheckin, renderNotifications } from './features/checkin.js';
import { renderEdu, renderLesson, renderLibrary } from './features/education.js';
import { renderTools, renderPledge, renderFPM, renderWealthMatrix, renderCompound, renderFreedomSim } from './features/tools.js';
import { renderBeliefs, renderBudget, renderHourValue, renderLeakAudit, renderImpulseHold, renderIncomePlan, renderJitzon, renderReadiness } from './features/modules.js';
import { renderInvestChecklist, renderPortfolio, renderProfitRules, renderMarkets, renderAdvancedReports, renderSale, renderSupport, renderTicketChat } from './features/m5-sale-support.js';
import { renderSettings, renderLegal, renderAbout, renderGallery, renderDataRights } from './features/settings-pages.js';
import { renderAdmin } from './features/admin.js';

// ── مسیرها ──
Router.register('/login', renderLogin);
Router.register('/dashboard', renderDashboard);
Router.register('/assets', renderAssets);
Router.register('/cashflow', renderCashflow);
Router.register('/debts', renderDebts);
Router.register('/shock', renderShock);
Router.register('/goals', renderGoals);
Router.register('/pyramid', renderPyramid);
Router.register('/profile', renderProfile);
Router.register('/quick-add', renderQuickAdd);
Router.register('/checkin', renderCheckin);
Router.register('/notifications', renderNotifications);
Router.register('/edu', renderEdu);
Router.register('/edu/lesson', (query) => renderLesson(query));
Router.register('/library', renderLibrary);
Router.register('/tools', renderTools);
Router.register('/tools/pledge', (q) => guarded('tool.pledge', renderPledge, q));
Router.register('/tools/fpm', (q) => guarded('tool.fpm', renderFPM, q));
Router.register('/tools/wealth-matrix', (q) => guarded('tool.wealth-matrix', renderWealthMatrix, q));
Router.register('/tools/compound', (q) => guarded('tool.compound', renderCompound, q));
Router.register('/tools/freedom-sim', (q) => guarded('tool.freedom-sim', renderFreedomSim, q));
Router.register('/tools/beliefs', (q) => guarded('tool.beliefs', renderBeliefs, q));
Router.register('/tools/budget', (q) => guarded('tool.budget', renderBudget, q));
Router.register('/tools/hour-value', (q) => guarded('tool.hour-value', renderHourValue, q));
Router.register('/tools/leak-audit', (q) => guarded('tool.leak-audit', renderLeakAudit, q));
Router.register('/tools/impulse-hold', (q) => guarded('tool.impulse-hold', renderImpulseHold, q));
Router.register('/tools/income-plan', (q) => guarded('tool.income-plan', renderIncomePlan, q));
Router.register('/tools/jitzon', (q) => guarded('tool.jitzon', renderJitzon, q));
Router.register('/tools/readiness', (q) => guarded('tool.readiness', renderReadiness, q));
Router.register('/tools/invest-checklist', (q) => guarded('tool.invest-checklist', renderInvestChecklist, q));
Router.register('/tools/portfolio', (q) => guarded('tool.portfolio', renderPortfolio, q));
Router.register('/tools/profit-rules', (q) => guarded('tool.profit-rules', renderProfitRules, q));
Router.register('/tools/markets', (q) => guarded('tool.markets', renderMarkets, q));
Router.register('/tools/advanced-reports', (q) => guarded('tool.advanced-reports', renderAdvancedReports, q));
Router.register('/sale', renderSale);
Router.register('/support', renderSupport);
Router.register('/support/ticket', (query) => renderTicketChat(query));
Router.register('/settings', renderSettings);
Router.register('/data-rights', renderDataRights);
Router.register('/legal', renderLegal);
Router.register('/about', renderAbout);
Router.register('/gallery', renderGallery);
Router.register('/admin', renderAdmin);
Router.register('/404', render404);

// مسیرهای داینامیک (پارامتری)
Router.registerPattern('/edu/lesson/', renderLesson);
Router.registerPattern('/support/', renderTicketChat);

async function render404() {
  const root = h('div', {});
  root.appendChild(pageHead(t('err404.title')));
  root.appendChild(h('div', { class: 'content-pad' }, EmptyState({ icon: 'search', title: t('err404.title'), body: t('err404.body'), actionLabel: t('err404.cta'), onAction: () => Router.navigate('/dashboard') })));
  return root;
}

/** مسیر محافظ‌شده با FeatureGate (۵٫۷) */
async function guarded(featureKey, renderer, query) {
  const status = Store.featureStatus(featureKey).status;
  if (status === 'unlocked') return renderer(query);
  // قفل: برگشت به هاب ابزارها با کارت قفل‌شده
  Router.navigate('/tools', { replace: true });
  const root = h('div', { class: 'content-pad' });
  return root;
}

// ── راه‌اندازی ──
async function boot() {
  // نشست (AC1.2): بررسی اعتبار تعیین می‌کند ورود یا اپ
  const session = SettingsStore.getSession();
  const valid = isSessionValid(session);

  if (!valid) {
    renderShellOnlyLogin();
    const hash = location.hash || '';
    if (!hash.startsWith('#/login') && !hash.startsWith('#/admin') && hash !== '#/') {
      location.replace('#/login');
    } else if (!hash) {
      location.replace('#/login');
    }
    await Router.start();
    return;
  }

  // قفل اپ (P4-US5)
  const unlocked = await maybeAppLock();
  if (!unlocked) return;

  await Store.load();
  renderShell();
  setupAutoLockWatch();

  // نرخ‌ها: تازه‌سازی هر rates.refresh_minutes و در شروع (P1-US6)
  await Repo.refreshRates();
  const refreshMin = Store.params().get('rates.refresh_minutes');
  setInterval(async () => { await Repo.refreshRates(); Store.recompute(); Router.resolve(); }, refreshMin * 60000);

  // همگام‌سازی خودکار در شروع و با آنلاین شدن (STD-4.1)
  await Repo.sync();

  // رویداد تعارض → شیت «کدام درست است؟» (AC4.3)
  Events.on(EV.CONFLICTS, (conflicts) => {
    for (const conflict of conflicts.slice(0, 1)) showConflictSheet(conflict);
  });

  // رویداد باز شدن ابزار (توست دلگرم‌کننده)
  Events.on(EV.FEATURE_UNLOCKED, ({ features }) => {
    Toast('🔧 ' + features.map((f) => t(f)).join('، ') + ' باز شد', 'success');
    Router.resolve();
  });

  // تولید رویدادهای پیامک (زمان‌بند شبیه‌سازی‌شده فاز ۶)
  if (Store.auth) Repo.server.call('POST', '/notifications/generate', { user_id: Store.auth.user_id }).catch(() => null);

  // نوار نسخه‌ی جدید (فاز ۱۶ — آماده‌سازی)
  showUpdateBar();

  await Router.start();
}

function renderShellOnlyLogin() {
  // حالت ورود: پوسته‌ی مینیمال بدون نوار پایین
  const app = h('div', { class: 'app-shell' });
  app.appendChild(h('div', { class: 'app-main' }, h('div', { id: 'app-outlet' })));
  document.body.appendChild(app);
  Router.setOutlet(document.getElementById('app-outlet'));
}

function showConflictSheet(conflict) {
  // شیت تعارض: دو مقدار + زمان + دستگاه + گزینه‌ی مقدار سوم (AC4.3)
  const compare = ConflictCompareCard({
    conflict,
    formatValue: (v) => {
      const unit = Store.unit;
      return formatIRRSafe(v, unit);
    },
  });
  const custom = { el: null };
  Sheet.open({
    title: 'کدام درست است؟ — ' + t('sync.attention'),
    children: [
      h('p', { style: { margin: '0 0 10px', fontSize: '11.5px', color: 'var(--fg-muted)' } }, 'مبلغ این ' + (conflict.entity_type === 'assets' ? 'دارایی' : 'بدهی') + ' روی دو دستگاه متفاوت ثبت شده؛ انتخاب کن یا مقدار درست را وارد کن.'),
      compare,
      h('div', { style: { height: '10px' } }),
      Button({ variant: 'ghost', icon: 'pencil', label: 'مقدار سوم را وارد می‌کنم', block: true, onClick: () => {
        const money = MoneyInput({ unitKey: Store.unit });
        Sheet.open({ title: 'مقدار درست', children: [money.el, Button({ variant: 'cta', label: t('common.save'), block: true, onClick: async () => {
          if (money.irr === null) return;
          await Repo.resolveConflict(conflict.id, 'custom', { [conflict.field]: money.irr });
          Toast('✓ — روی هر دو دستگاه یکسان می‌شود', 'success');
          Router.resolve();
        } })] });
      } }),
      h('div', { style: { height: '10px' } }),
      Button({ variant: 'brand', icon: 'check', label: t('common.ok'), block: true, onClick: async () => {
        const chosen = compare.getChosen();
        const value = chosen === 'a' ? conflict.value_a[conflict.field] : chosen === 'b' ? conflict.value_b[conflict.field] : null;
        if (value === null) { Toast('یکی را انتخاب کن', 'warning'); return; }
        await Repo.resolveConflict(conflict.id, chosen, { [conflict.field]: value });
        Toast('✓ — روی هر دو دستگاه یکسان می‌شود', 'success');
        Router.resolve();
      } }),
    ],
  });
}

function formatIRRSafe(v, unit) {
  return formatIRR(Number(v) || 0, unit);
}

function showUpdateBar() {
  // فاز ۱۶: نوار «نسخه‌ی جدید آماده است» + دعوت به نصب — آماده‌ی PWA واقعی
  const dismissed = sessionStorage.getItem('hm.update.dismissed');
  if (dismissed) return;
  const bar = h('div', { class: 'update-bar', role: 'status' },
    iconEl('refresh-cw', 15),
    h('span', { style: { flex: 1 } }, t('pwa.update')),
    h('button', { style: { background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', fontFamily: 'inherit', fontSize: '11px', fontWeight: 600, padding: '6px 12px', borderRadius: '8px', cursor: 'pointer' }, onclick: () => { sessionStorage.setItem('hm.update.dismissed', '1'); bar.remove(); Toast('به‌روز شد ✓', 'success'); } }, t('pwa.updateNow')),
  );
  document.body.appendChild(bar);
  setTimeout(() => bar.remove(), 8000);
}

// ── توست سراسری از Store (پیام ارتقا) ──
Events.on(EV.TOAST, ({ message, type, values }) => {
  Toast(t(message, values || {}), type || 'success');
});

boot().catch((err) => {
  console.error('[boot]', err);
  document.body.appendChild(h('div', { class: 'admin-shell' }, Card({ children: [h('p', { style: { color: 'var(--danger)' } }, 'خطای راه‌اندازی: ' + String(err && err.message))] })));
});
