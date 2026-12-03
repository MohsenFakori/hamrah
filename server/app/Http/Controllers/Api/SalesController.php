<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Plan, Order, AccessCode, AccessCodeRedemption};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SalesController extends Controller
{
    public function plans()
    {
        return response()->json(['data' => ['plans' => Plan::where('is_active', true)->with('entitlements')->get()]]);
    }

    public function entitlements(Request $req)
    {
        $rows = DB::table('user_entitlements')->where('user_id', $req->user()->id)->get();
        return response()->json(['data' => ['entitlements' => $rows]]);
    }

    /** POST /orders — idempotent؛ webhook درگاه = فعال‌سازی فوری (AC14.3) */
    public function order(Request $req)
    {
        $data = $req->validate(['plan_key' => ['required', 'exists:plans,key'], 'idempotency_key' => ['nullable', 'string', 'max:60']]);
        $plan = Plan::where('key', $data['plan_key'])->firstOrFail();
        if ($data['idempotency_key'] ?? null) {
            $existing = Order::where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) return response()->json(['data' => ['order' => $existing, 'duplicate' => true]]);
        }
        $order = DB::transaction(function () use ($req, $plan, $data) {
            $order = Order::create([
                'id' => (string) \Illuminate\Support\Str::uuid(), 'user_id' => $req->user()->id, 'plan_key' => $plan->key,
                'amount' => $plan->price, 'currency' => $plan->currency, 'idempotency_key' => $data['idempotency_key'] ?? null,
                'status' => env('PAYMENT_GATEWAY', 'mock') === 'mock' ? 'paid' : 'pending',
                'gateway' => env('PAYMENT_GATEWAY', 'mock'), 'paid_at' => now(),
            ]);
            foreach ($plan->entitlements as $ent) {
                DB::table('user_entitlements')->insert([
                    'id' => (string) \Illuminate\Support\Str::uuid(), 'user_id' => $req->user()->id,
                    'entitlement_key' => $ent->entitlement_key, 'source' => 'order', 'starts_at' => now(),
                    'expires_at' => $plan->duration_days ? now()->addDays($plan->duration_days) : null,
                    'order_id' => $order->id, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            return $order;
        });
        return response()->json(['data' => ['order' => $order, 'unlocked' => $plan->entitlements->pluck('entitlement_key')]]);
    }

    /** POST /codes/redeem — قفل ردیف ضد race (AC14.2) */
    public function redeem(Request $req)
    {
        $data = $req->validate(['code' => ['required', 'string', 'max:40']]);
        return DB::transaction(function () use ($req, $data) {
            $code = AccessCode::where('code', $data['code'])->lockForUpdate()->where('status', 'active')->first();
            if (!$code) abort(422, 'CODE_INVALID');
            if ($code->expires_at && now()->gt($code->expires_at)) abort(422, 'CODE_INVALID');
            if ($code->used_count >= $code->max_uses) abort(409, 'CODE_EXHAUSTED');
            $already = AccessCodeRedemption::where('code_id', $code->id)->where('user_id', $req->user()->id)->exists();
            if ($already) abort(409, 'CODE_ALREADY');
            $code->increment('used_count');
            AccessCodeRedemption::create(['code_id' => $code->id, 'user_id' => $req->user()->id, 'redeemed_at' => now()]);
            $plan = Plan::where('key', $code->plan_key)->firstOrFail();
            foreach ($plan->entitlements as $ent) {
                DB::table('user_entitlements')->insert([
                    'id' => (string) \Illuminate\Support\Str::uuid(), 'user_id' => $req->user()->id,
                    'entitlement_key' => $ent->entitlement_key, 'source' => 'code', 'starts_at' => now(),
                    'expires_at' => $plan->duration_days ? now()->addDays($plan->duration_days) : null,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            return response()->json(['data' => ['plan' => $plan->name, 'entitlements' => $plan->entitlements->pluck('entitlement_key')]]);
        });
    }
}
