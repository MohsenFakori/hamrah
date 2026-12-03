// features/shell.js — پوسته‌ی اپ: نوار بالا (کاربر + وضعیت همگام + همبرگر)، نوار پایین ۵ تب با دکمه‌ی مرکزی،
// سایدبار دسکتاپ (فاز ۱۵)، منوی همبرگر ۵ آیتمی (P1-US3)، بنر آفلاین (STD-4.2)
import { h, iconEl } from '../ui/dom.js';
import { t } from '../core/labels.js';
import { Store } from '../core/store.js';
import { Router } from '../core/router.js';
import { Events, EV } from '../core/events.js';
import { Repo } from '../data/repository.js';
import { SettingsStore } from '../data/settings-store.js';
import { AppConfig } from '../core/config.js';
import { Badge, Toast, Button, IconButton, Sheet } from '../ui/components.js';
import { isSessionValid } from '../domain/session.js';

export function renderShell() {
  const app = h('div', { class: 'app-shell' });
  const sidebar = renderSidebar();
  const main = h('div', {}, renderTopBar(), renderOfflineBanner(), h('div', { class: 'app-main', id: 'app-main' }, h('div', { id: 'app-outlet' })));
  app.appendChild(sidebar);
  app.appendChild(main);
  document.body.appendChild(app);
  Router.setOutlet(document.getElementById('app-outlet'));
  document.body.appendChild(renderBottomNav());
  return app;
}

function renderTopBar() {
  const bar = h('header', { class: 'top-bar' });
  const profile = Store.profile;
  const avatarLetter = (profile.username || 'م').trim().charAt(0);
  const userName = h('span', {}, profile.display_name || profile.username || t('app.name'));
  const userBtn = h('button', {
    class: 'top-bar-user', style: { background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'inherit', fontFamily: 'inherit' },
    'aria-label': t('menu.profile'),
    onclick: (e) => openUserMenu(e.currentTarget),
  },
    h('span', { class: 'app-avatar' }, avatarLetter),
    h('span', { style: { fontSize: '12px', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', 'text-overflow': 'ellipsis' } }, userName),
  );
  const sync = renderSyncIndicator();
  const menuBtn = IconButton({ icon: 'menu', ariaLabel: t('nav.menu'), onClick: (e) => openHamburgerMenu(e.currentTarget) });
  bar.appendChild(userBtn);
  bar.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 } }, sync, menuBtn));
  return bar;
}

function renderSyncIndicator() {
  const el = h('button', {
    class: 'sync-indicator', 'data-state': 'synced', role: 'status',
    'aria-label': t('sync.details'),
    onclick: () => openSyncSheet(),
  }, h('span', { class: 'dot' }), h('span', { class: 'sync-label' }, t('sync.synced')));
  Events.on(EV.SYNC_STATE, ({ state, error }) => {
    el.setAttribute('data-state', state);
    const label = el.querySelector('.sync-label');
    if (label) label.textContent = t(state === 'idle' ? 'sync.synced' : `sync.${state === 'idle' ? 'synced' : state}`);
  });
  return el;
}

function openSyncSheet() {
  const meta = Repo.local;
    const info = Store.auth ? [
    h('p', { class: 'row-sub' }, t('settings.storage', { kind: meta.storageKind() === 'indexeddb' ? 'IndexedDB' : 'localStorage' })),
    h('p', { class: 'row-sub' }, t('sync.details') + ': ' + (Store.auth ? 'device ' + Repo.deviceId().slice(-6) : '—')),
  ] : [];
  Sheet.open({
    title: t('sync.details'),
    children: [
      ...info,
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px' } },
        Button({ variant: 'brand', icon: 'refresh-cw', label: t('sync.now'), onClick: async () => { const r = await Repo.sync(); if (r && r.ok) Toast(t('sync.synced'), 'success'); } }),
      ),
    ],
  });
}

function renderOfflineBanner() {
  const banner = h('div', { class: 'offline-banner', style: { display: 'none' } }, iconEl('wifi-off', 15), h('span', {}, t('offline.banner')));
  function refresh() {
    banner.style.display = Repo.isOnline() ? 'none' : 'flex';
  }
  window.addEventListener('online', () => { Repo.setOnline(true); refresh(); });
  window.addEventListener('offline', () => { Repo.setOnline(false); refresh(); });
  refresh();
  return banner;
}

function renderBottomNav() {
  const nav = h('nav', { class: 'bottom-nav', 'aria-label': t('nav.menu') });
  const items = [
    { path: '/dashboard', icon: 'home', labelKey: 'nav.dashboard' },
    { path: '/assets', icon: 'wallet', labelKey: 'nav.assets' },
    null, // FAB مرکزی
    { path: '/tools', icon: 'calculator', labelKey: 'nav.tools' },
    { path: '/edu', icon: 'book-open', labelKey: 'nav.edu' },
  ];
  for (const item of items) {
    if (!item) {
      const fab = h('button', { class: 'nav-fab', 'aria-label': t('quick.title'), onclick: () => openQuickAdd() }, iconEl('plus', 21));
      nav.appendChild(fab);
      continue;
    }
    nav.appendChild(navItem(item));
  }
  function highlight() {
    const path = Router.path();
    for (const btn of nav.querySelectorAll('.nav-item')) {
      btn.classList.toggle('active', btn.dataset.path === path);
    }
  }
  Events.on(EV.ROUTE_CHANGED, highlight);
  setTimeout(highlight, 0);
  return nav;
}

function navItem({ path, icon, labelKey }) {
  return h('button', {
    class: 'nav-item', 'data-path': path,
    'aria-label': t(labelKey),
    onclick: () => Router.navigate(path),
  }, iconEl(icon, 20), h('span', {}, t(labelKey)));
}

function renderSidebar() {
  const side = h('aside', { class: 'sidebar' });
  side.appendChild(h('div', { class: 'side-logo' },
    h('span', { class: 'app-avatar' }, 'ه'),
    h('div', {}, h('p', { style: { margin: 0, fontSize: '13px', fontWeight: 700 } }, t('app.name')), h('p', { style: { margin: 0, fontSize: '10px', color: 'var(--fg-subtle)' } }, t('app.tagline'))),
  ));
  const links = [
    { path: '/dashboard', icon: 'home', labelKey: 'nav.dashboard' },
    { path: '/assets', icon: 'wallet', labelKey: 'nav.assets' },
    { path: '/cashflow', icon: 'arrow-right-left', labelKey: 'cashflow.title' },
    { path: '/debts', icon: 'credit-card', labelKey: 'debts.title' },
    { path: '/pyramid', icon: 'chart-pie', labelKey: 'pyramid.title' },
    { path: '/checkin', icon: 'refresh-cw', labelKey: 'checkin.title' },
    { path: '/tools', icon: 'calculator', labelKey: 'nav.tools' },
    { path: '/edu', icon: 'book-open', labelKey: 'nav.edu' },
    { path: '/sale', icon: 'crown', labelKey: 'sale.title' },
    { path: '/settings', icon: 'settings', labelKey: 'settings.title' },
  ];
  for (const link of links) {
    side.appendChild(h('a', { class: 'side-link', href: '#' + link.path, 'data-path': link.path }, iconEl(link.icon, 18), h('span', {}, t(link.labelKey))));
  }
  side.appendChild(h('div', { class: 'side-footer' }, t('settings.aboutBody', { version: AppConfig.version })));
  Events.on(EV.ROUTE_CHANGED, ({ path }) => {
    for (const a of side.querySelectorAll('.side-link')) a.classList.toggle('active', a.dataset.path === path);
  });
  return side;
}

// ── منوی کاربر (پروفایل، تنظیمات، خروج) ──
function openUserMenu(anchor) {
    Sheet.open({
    title: Store.profile.display_name || Store.profile.username || t('app.name'),
    children: [
      menuRow('user', t('menu.profile'), () => Router.navigate('/profile')),
      menuRow('settings', t('menu.settings'), () => Router.navigate('/settings')),
      menuRow('log-out', t('menu.logout'), () => logout()),
    ],
  });
}

// ── منوی همبرگر ۵ آیتمی (P1-US3) ──
function openHamburgerMenu() {
    const supportEnabled = true; // فاز ۸ فعال است
  Sheet.open({
    title: t('nav.menu'),
    children: [
      menuRow('book-open', t('menu.edu'), () => Router.navigate('/edu')),
      menuRow('calculator', t('menu.tools'), () => Router.navigate('/tools')),
      menuRow('settings', t('menu.settings'), () => Router.navigate('/settings')),
      h('div', { style: { position: 'relative' } },
        menuRow('message-circle', t('menu.support'), () => Router.navigate('/support'), !supportEnabled),
        !supportEnabled ? Badge({ tone: 'warning', label: t('common.soon') }) : null,
      ),
      menuRow('info', t('menu.about'), () => Router.navigate('/about')),
    ],
  });
}

function menuRow(icon, label, onClick, disabled) {
  return h('button', {
    class: 'row', style: {
      width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '12px',
      background: 'none', border: 'none', borderBottom: '1px solid var(--line)',
      color: disabled ? 'var(--fg-subtle)' : 'var(--fg)', cursor: disabled ? 'default' : 'pointer', fontFamily: 'inherit', fontSize: '13px', textAlign: 'start',
    },
    onclick: disabled ? null : () => { onClick(); },
  }, iconEl(icon, 18), h('span', {}, label));
}

async function logout() {
  // خروج محلی: نشست و توکن پاک می‌شود؛ داده محلی می‌ماند
  SettingsStore.clearSession();
  SettingsStore.clearAuth();
  Toast(t('auth.logoutDone'), 'info');
  setTimeout(() => { location.hash = '#/login'; location.reload(); }, 600);
}

// افزودن سریع (شیت پایین با پیکربندی — P1-US5/P5-US2)
export function openQuickAdd() {
    const items = AppConfig.quickActions;
  const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginTop: '6px' } });
  for (const qa of items) {
    const tone = qa.tint || 'brand';
    grid.appendChild(h('button', {
      class: 'card pad-sm', style: { display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', textAlign: 'start' },
      onclick: () => Router.navigate(qa.route.startsWith('/') ? qa.route.slice(1) : qa.route),
    },
      h('span', { class: `row-icon ${tone}` }, iconEl(qa.icon, 18)),
      h('span', { style: { fontSize: '12.5px', fontWeight: 500 } }, t(qa.labelKey)),
    ));
  }
  Sheet.open({ title: t('quick.choose'), children: [grid] });
}

