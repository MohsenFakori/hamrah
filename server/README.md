# سرور «همراه مالی» — Laravel 11 + MySQL 8

کد کامل API طبق `download/docs/openapi.yaml` و ERD (فاز ۲ سند). شامل:
احراز OTP (Argon2id + Sanctum دستگاه‌محور)، همگام‌سازی با HLC/سیاست‌های append/LWW/critical و تعارض مبلغ،
تنظیمات/نرخ/پارامتر تاریخ‌دار، بررسی دوره‌ای، اعلان‌ها/قالب‌های پیامک، محتوای آموزش، تیکت،
فروش (پلن/سفارش idempotent/کد دسترسی با قفل ردیف)، و پنل ادمین با ممیزی.

## نصب (۴ گام)

```bash
# ۱) اسکلت فریم‌ورک (فقط یک‌بار)
composer create-project laravel/laravel hamrah-mali-server "^11"
cd hamrah-mali-server
composer require laravel/sanctum spatie/laravel-permission

# ۲) فایل‌های این پوشه را روی پروژه کپی کنید (همان مسیرها):
#    app/ routes/ database/ .env.example
cp -r ../server/app/* app/ && cp ../server/routes/* routes/
cp -r ../server/database/* database/ && cp ../server/.env.example .env

# ۳) پیکربندی و مهاجرت
php artisan key:generate
php artisan migrate --seed        # migrations + ParametersSeeder + SuperAdminSeeder

# ۴) اجرا
php artisan serve --port=8000     # API: http://localhost:8000/api/v1
php artisan schedule:work         # زمان‌بند: نرخ‌ها/اعلان‌ها/پاک‌سازی سطل بازیافت
```

## نکته‌های مهم
- **ادمین:** `owner@hamrah-mali.ir` / رمز اولیه از seeder — همان لحظه عوض کنید؛ TOTP با بسته‌ی `pragmarx/google2fa` قلاب `totp.verify` را وصل می‌کند.
- **پیامک/پرداخت/نرخ:** درایورهای تعویض‌پذیر در `config/services.php` — حالت `mock` فقط لاگ ثبت می‌کند (DEC-02/04/06).
- **ایندکس‌ها:** همه‌ی جداول همگام روی `(user_id)` و `sync_changes` روی `(user_id, id)` ایندکس دارند (STD-4.4).
- **صف:** درایور database (ADR-09)؛ نیازی به Redis نیست.
- **idempotency:** `mutation_id` یکتاست؛ `orders.idempotency_key` دوب خرید را برمی‌گرداند (AC14.3).

## تست‌های پیشنهادی CI
`SyncServiceTest` (سیاست‌ها/تعارض/HLC)، `OtpServiceTest` (ttl/attempts/cooldown)، `RedeemCodeTest` (race)،
`SyncPushIdempotencyTest` — مدل‌سازی از تست‌های واحد کلاینت (tests/ در ریشه‌ی مخزن).
