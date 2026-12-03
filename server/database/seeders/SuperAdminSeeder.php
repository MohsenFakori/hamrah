<?php

namespace Database\Seeders;

use App\Models\{User, SmsTemplate, Plan};
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        // ادمین اصلی — رمز را بعد از نصب عوض کنید (P3-ADM1: Argon2id + TOTP)
        User::firstOrCreate(['email' => 'owner@hamrah-mali.ir'], [
            'id' => (string) \Illuminate\Support\Str::uuid(), 'mobile' => '+989120000000',
            'display_name' => 'صاحب محصول', 'is_admin' => true, 'status' => 'active',
            'password' => Hash::make('ChangeMe!1405'),
        ]);
        foreach ([
            ['checkin_due', 'سلام {name}، وقت بررسی {period}ت رسیده. ۳۰ ثانیه کافیه: {link}'],
            ['inactivity', 'سلام {name}، جایگاه مالی‌ت منتظرته؛ یه نگاه کافیه: {link}'],
            ['milestone', 'سلام {name}، {milestone} — قدم بعدی: {next}: {link}'],
            ['quarterly_review', 'سلام {name}، مرور سه‌ماهه‌ی چارت رستگاری رسید: {link}'],
            ['otp', 'کد تأیید: {code}'],
        ] as [$key, $body]) {
            SmsTemplate::firstOrCreate(['key' => $key], ['kind' => $key === 'otp' ? 'otp' : 'service', 'body' => $body]);
        }
        foreach ([
            ['plan-monthly', 'اشتراک ماهانه همراه', 'subscription', 9900000, 30, ['all']],
            ['plan-m5-bundle', 'بسته‌ی ماژول سرمایه‌گذاری', 'bundle', 29000000, null, ['module:M5']],
            ['plan-pro-tool', 'دسترسی گزارش‌های پیشرفته', 'module', 19000000, null, ['feature:tool.advanced-reports']],
        ] as [$key, $name, $type, $price, $days, $ents]) {
            $plan = Plan::firstOrCreate(['key' => $key], ['name' => $name, 'type' => $type, 'price' => $price, 'duration_days' => $days]);
            foreach ($ents as $ent) {
                DB::table('plan_entitlements')->firstOrCreate(['plan_key' => $key, 'entitlement_key' => $ent]);
            }
        }
    }
}
