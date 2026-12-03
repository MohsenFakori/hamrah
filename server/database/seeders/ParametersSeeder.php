<?php

namespace Database\Seeders;

use App\Models\Parameter;
use Illuminate\Database\Seeder;

/** پیش‌فرض‌های ۵٫۸ سند — تاریخی، قابل ویرایش از پنل بدون انتشار نسخه (AC3.5) */
class ParametersSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            ['shock.min_months', 3], ['shock.complete_months', 6], ['shock.essential_avg_periods', 3],
            ['freedom.multiplier', 25], ['freedom.yield_pct', 5],
            ['budget.rule.default', ['need' => 50, 'want' => 30, 'save' => 20]],
            ['checkin.default_period', 'monthly'], ['checkin.stale_factor', 2],
            ['chart.review_days', 90], ['chart.leak_audit_valid_days', 90], ['chart.assets_fresh_days', 45],
            ['pyramid.drop_confirm_evaluations', 2], ['quiz.pass_score_pct', 70],
            ['rates.refresh_minutes', 30], ['sms.max_per_week', 2],
            ['sms.quiet_hours', ['start' => '21:00', 'end' => '09:00']],
            ['sms.inactivity_days', [7, 21, 60]],
            ['otp.length', 6], ['otp.ttl', 120], ['otp.attempts', 5], ['otp.cooldown', 60],
            ['session.ttl_options', [1, 7, 30, 0]], ['sync.push_batch_max', 100],
            ['income.benchmark.family3_monthly_irt', 65000000000],
            ['app_lock.timeout_s', 60], ['impulse.hold_hours', 24], ['entitlement.offline_grace_days', 7],
        ];
        foreach ($rows as [$key, $value]) {
            Parameter::create(['key' => $key, 'value' => $value, 'type' => gettype($value) === 'integer' ? 'int' : (is_array($value) ? 'json' : 'string'),
                'effective_from' => '2026-11-01', 'updated_by' => 'seed']);
        }
    }
}
