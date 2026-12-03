// core/config.js — پیکربندی اپ (قابل بازنویسی از پارامترهای سرور)
export const AppConfig = {
  name: 'همراه مالی',
  version: '1.0.0',
  schemaVersion: 1,
  // آدرس آموزش‌های عمومی (P1-US8) — مالک بعداً پیوند واقعی را جایگزین می‌کند
  educationWebsite: 'https://hamrah-mali.example.ir/education',
  ratesRefreshMinutes: 30, // پیش‌فرض؛ از parameters override می‌شود
  quickActions: [ // پیکربندی افزودن سریع (P1-US5 / P5-US2)
    { key: 'expense', icon: 'arrow-up-right', labelKey: 'quick.expense', tint: 'danger', route: '/quick-add?type=expense' },
    { key: 'income', icon: 'arrow-down-left', labelKey: 'quick.income', tint: 'success', route: '/quick-add?type=income' },
    { key: 'asset', icon: 'wallet', labelKey: 'quick.asset', tint: 'brand', route: '/quick-add?type=asset' },
    { key: 'debt', icon: 'credit-card', labelKey: 'quick.debt', tint: 'warning', route: '/quick-add?type=debt' },
    { key: 'goal', icon: 'flag', labelKey: 'quick.goal', tint: 'info', route: '/quick-add?type=goal' },
  ],
  supportEnabled: true, // فاز ۸
  devMode: true,        // گالری توسعه #/_gallery
};
