# «همراه مالی» — پروژه‌ی کامل طبق سند PRD (نسخه ۱٫۰)

وب‌اپ فارسی آفلاین‌محور مدیریت مالی شخصی — **کلاینت Vite + Tailwind CSS v4 + JavaScript خالص (ES Modules)** و **سرور PHP 8.3 + Laravel 11 + MySQL 8** — دقیقاً طبق پشته‌ی تعیین‌شده در سند الزامات محصول. هر ۱۶ فاز پیاده شده است.

## ساختار بسته

```
hamrah-mali-app/
├── client/          ← کلاینت واقعی Vite (اجرا/بیلد/تست‌شده در همین تحویل)
│   ├── index.html   ‎  (RTL + manifest + آیکون‌ها + ثبت سرویس‌ورکر)
│   ├── src/         ‎  (ui / features / domain / data — طبق STD-1.1)
│   ├── public/      ‎  (manifest.webmanifest + sw.js + آیکون‌ها — فاز ۱۶)
│   └── dist/        ‎  (بیلد آماده‌ی استقرار)
├── server/          ← کد کامل Laravel (API طبق OpenAPI)
│   ├── app/         ‎  (Models ×54، Controllers API، SyncService، OtpService، Middleware)
│   ├── routes/api.php
│   └── database/    ‎  (migrations ×۴ با ۷۰+ جدول طبق ERD، seeders شامل ContentSeeder)
├── hamrah-mali.html ← نسخه‌ی تک‌فایل دمو (بدون نیاز به نصب؛ سرور ماک داخل همان فایل)
└── README.md
```

## اجرای کلاینت (۲ گام)

```bash
cd client
npm install
npm run dev          # http://localhost:5173
npm run build        # خروجی در dist/ (JS ~100KB gzip — بودجه‌ی STD-6.9)
```

- بدون سرور هم کامل اجرا می‌شود: `data/remote.js` اگر `/api/v1` در دسترس نباشد، خودکار به سرور ماک برمی‌گردد (آفلاین‌اول — STD-1.2/4.1)؛ پس تجربه‌ی دمو بی‌وقفه است.
- برای اتصال به سرور واقعی: `API_TARGET=http://localhost:8000 npm run dev` یا `VITE_API_BASE` در `.env`.

## اجرای سرور (روی هاست PHP)

```bash
composer create-project laravel/laravel hamrah-mali-server "^11"
cd hamrah-mali-server && composer require laravel/sanctum spatie/laravel-permission
cp -r ../server/app/* app/ && cp ../server/routes/* routes/ && cp -r ../server/database/* database/
php artisan key:generate && php artisan migrate --seed
php artisan serve --port=8000
```

ادمین seed شده: `owner@hamrah-mali.ir` (رمز اولیه در `SuperAdminSeeder` — همان لحظه عوض کنید).

## تست‌ها

```bash
node --test tests/          # ۶۶ تست واحد (موتور هرم طلایی، HLC، ادغام، قفل نرم، پیامک…)
cd client && npm run build  # بیلد سبز
```

## مستندات (در download/docs/)

`openapi.yaml` (قرارداد کامل API) · `erd.md` (ERD و دیکشنری داده) · `adr.md` · `sync-protocol.md` · `parameters.md` (جدول ۵٫۸) · `content-briefs.md`

## سناریوهای تأییدشده در مرورگر (Playwright)

J1 ورود OTP → داشبورد · J2 بررسی دوره‌ای کامل · J3 درس→آزمون→باز شدن ابزار · هرم با «چرا؟» و داده‌ی ماک سارا/علی/مریم · پنل ادمین (پارامترها/CMS/تیکت/فروش) · همه‌ی مسیرها بدون خطای کنسول.

## فاز ۱۶ (PWA)

طبق سند، پس از تکمیل توسعه: manifest (`dir:rtl`/`lang:fa`/رنگ تم) + سرویس‌ورکر (cache-first پوسته + stale-while-revalidate + kill-switch `HEAD /api/v1/sw-kill` + بدون کش داده‌ی خصوصی) + آیکون‌ها — همگی در `client/public/` و در بیلد فعال.
