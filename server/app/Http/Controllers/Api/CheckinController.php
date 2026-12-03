<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CheckinController extends Controller
{
    public function store(Request $req)
    {
        $data = $req->validate([
            'period_type' => ['required', 'in:weekly,monthly,quarterly'],
            'period_start' => ['required', 'date'], 'period_end' => ['required', 'date'],
            'status' => ['required', 'in:completed,skipped'],
            'income_monthly' => ['nullable', 'integer'], 'expense_monthly' => ['nullable', 'integer'],
            'expense_essential_monthly' => ['nullable', 'integer'], 'debt_payment_monthly' => ['nullable', 'integer'],
            'method' => ['required', 'in:edited,confirmed_same'], 'snapshot' => ['nullable', 'array'],
        ]);
        $row = array_merge($data, ['id' => (string) \Illuminate\Support\Str::uuid(), 'user_id' => $req->user()->id, 'version' => 1]);
        DB::table('checkins')->insert($row + ['created_at' => now(), 'updated_at' => now()]);
        return response()->json(['data' => ['id' => $row['id']]]);
    }

    /** موعد بررسی بعدی بر اساس دوره‌ی کاربر (P6-US1) */
    public function nextDue(Request $req)
    {
        $settings = (array) DB::table('user_settings')->where('user_id', $req->user()->id)->first();
        $period = $settings['checkin_period'] ?? 'monthly';
        $days = ['weekly' => 7, 'monthly' => 30, 'quarterly' => 90][$period];
        $last = DB::table('checkins')->where('user_id', $req->user()->id)->where('status', 'completed')->max('completed_at');
        return response()->json(['data' => [
            'period' => $period, 'last_completed_at' => $last,
            'next_due_at' => $last ? \Carbon\Carbon::parse($last)->addDays($days) : now(),
        ]]);
    }
}
