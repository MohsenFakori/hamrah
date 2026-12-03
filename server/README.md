# سرور همراه مالی — Laravel 11 + MySQL 8

پوشه‌ی `server/` کدهای اختصاصی API پروژه (کنترلرها، مدل‌ها، سرویس‌ها، مهاجرت‌ها و Seederها) را نگه می‌دارد؛ اسکلت کامل Laravel در این مخزن قرار ندارد.

## پیش‌نیازها

- PHP 8.3 یا بالاتر با افزونه‌های موردنیاز Laravel
- Composer
- MySQL 8

## راه‌اندازی در Windows / PowerShell

در این مثال فرض شده مخزن را در پوشه‌ای به نام `hamrah` دریافت کرده‌ای و پوشه‌ی `hamrah-mali-server` را کنار آن می‌سازی.

### ۱. ساخت پروژه Laravel

از پوشه‌ی والد مخزن اجرا کن:

```powershell
composer create-project laravel/laravel hamrah-mali-server "^11.0"
cd .\hamrah-mali-server
composer require laravel/sanctum spatie/laravel-permission pragmarx/google2fa
php artisan install:api
```

### ۲. انتقال فایل‌های پروژه

مسیرهای زیر را متناسب با محل واقعی مخزن خودت اصلاح کن. اگر دو پوشه‌ی `hamrah` و `hamrah-mali-server` کنار هم هستند، دستورات زیر قابل استفاده‌اند:

```powershell
Copy-Item ..\hamrah\server\app\* .\app\ -Recurse -Force
Copy-Item ..\hamrah\server\routes\api.php .\routes\api.php -Force
Copy-Item ..\hamrah\server\database\migrations\* .\database\migrations\ -Recurse -Force
Copy-Item ..\hamrah\server\database\seeders\* .\database\seeders\ -Recurse -Force
Copy-Item ..\hamrah\server\.env.example .\.env -Force
```

Laravel به‌صورت پیش‌فرض یک Migration برای جدول `users` دارد؛ چون Migration اصلی همراه مالی این جدول را با ساختار اختصاصی خودش ایجاد می‌کند، Migration پیش‌فرض ایجاد کاربران را حذف کن تا هنگام مهاجرت با خطای جدول تکراری روبه‌رو نشوی:

```powershell
Get-ChildItem .\database\migrations\*create_users_table.php | Remove-Item
```

### ۳. تنظیم محیط و دیتابیس

در فایل `.env` مقادیر زیر را برای محیط محلی تنظیم کن:

- `APP_ENV=local`
- `APP_DEBUG=true`
- `APP_URL=http://127.0.0.1:8000`
- نام دیتابیس، نام کاربری و رمز MySQL مطابق تنظیمات محلی خودت

ابتدا دیتابیس `hamrah_mali` را در MySQL بساز. سپس:

```powershell
php artisan key:generate
php artisan migrate --seed
```

### ۴. اجرای API

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

آدرس پایه API:

```
http://127.0.0.1:8000/api/v1
```

برای اجرای زمان‌بند Laravel نیز در یک ترمینال جداگانه اجرا کن:

```powershell
php artisan schedule:work
```

## اتصال کلاینت به API

در ترمینال کلاینت، پیش از اجرای Vite:

```powershell
$env:API_TARGET = "http://127.0.0.1:8000"
npm run dev
```

در صورت تنظیم نبودن API، کلاینت برای اجرای اولیه از Mock محلی استفاده می‌کند.

## نکات مهم پیش از استفاده واقعی

- مقادیر دیتابیس و سایر تنظیمات `.env` را با محیط خودت هماهنگ کن.
- رمز اولیه حساب مدیر را از Seeder بررسی و پیش از استفاده واقعی تغییر بده.
- درایورهای پیامک، پرداخت و نرخ در حالت Mock هستند و برای استفاده عملیاتی باید به سرویس واقعی متصل شوند.
- این راهنما مسیر آماده‌سازی محیط را توضیح می‌دهد؛ اجرای کامل API، مهاجرت‌ها، احراز هویت و اتصال کلاینت هنوز باید در محیط محلی تست شود.
- در حال حاضر تست‌های خودکار در مخزن قرار ندارند.
