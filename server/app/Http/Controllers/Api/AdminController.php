<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{AuditLog, Parameter, RateSnapshot, SmsTemplate, Ticket, TicketMessage, AccessCode, Order, User};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/** پنل مدیریت (فاز ۳ به بعد) — guard ادمین: auth.admin (سشن + permission) */
class AdminController extends Controller
{
    /** ورود: Argon2id + TOTP (P3-ADM1) */
    public function login(Request $req)
    {
        $data = $req->validate([
            'email' => ['required', 'email'], 'password' => ['required', 'string'],
            'totp' => ['required', 'digits:6'],
        ]);
        $admin = User::where('email', $data['email'])->where('is_admin', true)->first();
        if (!$admin || !Hash::check($data['password'], $admin->password)) {
            abort(401, 'ADMIN_AUTH');
        }
        // TOTP واقعی: PragmaRX/google2fa — این‌جا قلاب شده
        if (!app()->bound('totp.verify') || !app('totp.verify')($admin, $data['totp'])) {
            abort(401, 'TOTP');
        }
        session()->put('admin_id', $admin->id);
        $this->audit('admin.login', 'users', $admin->id);
        return response()->json(['data' => ['admin' => ['id' => $admin->id, 'name' => $admin->display_name, 'email' => $admin->email, 'role' => 'super_admin']]]);
    }

    public function overview()
    {
        return response()->json(['data' => [
            'users_total' => User::count(), 'users_active' => User::where('status', 'active')->count(),
            'sms_cost_monthly' => DB::table('sms_messages')->whereMonth('created_at', now()->month)->sum('cost'),
            'sms_count' => DB::table('sms_messages')->count(),
            'open_tickets' => Ticket::where('status', '!=', 'closed')->count(),
            'orders_total' => Order::where('status', 'paid')->count(),
            'orders_amount' => Order::where('status', 'paid')->sum('amount'),
        ]]);
    }

    public function users(Request $req)
    {
        $q = trim((string) $req->query('q', ''));
        $users = User::when($q, fn ($b) => $b->where('mobile', 'like', "%{$q}%")->orWhere('username', 'like', "%{$q}%"))
            ->orderByDesc('created_at')->paginate(30);
        $users->getCollection()->transform(fn ($u) => $u->only(['id', 'mobile', 'username', 'status', 'last_login_at']));
        return response()->json(['data' => ['users' => $users]]);
    }

    public function suspend(string $id)
    {
        User::where('id', $id)->update(['status' => 'suspended']);
        $this->audit('users.suspend', 'users', $id);
        return response()->json(['data' => ['ok' => true]]);
    }

    public function params()
    {
        return response()->json(['data' => ['parameters' => Parameter::orderBy('key')->get()]]);
    }

    /** ویرایش پارامتر تاریخ‌دار + لاگ ممیزی؛ اعمال ≤۵ دقیقه (AC3.5) */
    public function putParam(Request $req)
    {
        $data = $req->validate([
            'key' => ['required', 'string', 'max:60'], 'value' => ['required'],
            'effective_from' => ['required', 'date'], 'effective_to' => ['nullable', 'date'],
        ]);
        Parameter::create([...$data, 'value' => json_decode($data['value']) ?? $data['value'], 'updated_by' => 'admin']);
        $this->audit('params.edit', 'parameters', $data['key'], ['value' => $data['value']]);
        return response()->json(['data' => ['ok' => true]]);
    }

    public function putLabel(Request $req)
    {
        $data = $req->validate(['key' => ['required', 'string', 'max:80'], 'value' => ['required', 'string', 'max:500']]);
        DB::table('labels')->updateOrInsert(['key' => $data['key'], 'locale' => 'fa'], ['value' => $data['value'], 'updated_by' => 'admin', 'updated_at' => now()]);
        $this->audit('labels.edit', 'labels', $data['key'], ['value' => $data['value']]);
        return response()->json(['data' => ['ok' => true]]);
    }

    /** بازنویسی دستی نرخ با انقضا (AC3.6) */
    public function rateOverride(Request $req)
    {
        $data = $req->validate([
            'code' => ['required', 'in:USD_IRT,GOLD_18G_IRT'], 'value' => ['required', 'integer', 'min:0'],
            'expires_hours' => ['required', 'integer', 'min:1', 'max:168'],
        ]);
        RateSnapshot::create(['id' => (string) \Illuminate\Support\Str::uuid(), 'code' => $data['code'], 'value' => $data['value'],
            'source' => 'manual', 'fetched_at' => now(), 'set_by_admin_id' => session('admin_id'),
            'expires_at' => now()->addHours($data['expires_hours'])]);
        $this->audit('rates.override', 'rate_snapshots', $data['code'], ['value' => $data['value']]);
        return response()->json(['data' => ['ok' => true]]);
    }

    public function smsLog()
    {
        return response()->json(['data' => [
            'messages' => DB::table('sms_messages')->orderByDesc('created_at')->limit(100)->get(),
            'events' => DB::table('notification_events')->orderByDesc('created_at')->limit(100)->get(),
            'templates' => SmsTemplate::all(),
            'monthly_cost' => DB::table('sms_messages')->whereMonth('created_at', now()->month)->sum('cost'),
        ]]);
    }

    public function putTemplate(Request $req)
    {
        $data = $req->validate(['key' => ['required', 'string'], 'body' => ['required', 'string', 'max:200']]);
        $tpl = SmsTemplate::where('key', $data['key'])->firstOrFail();
        $tpl->update(['body' => $data['body'], 'updated_by' => 'admin']);
        $this->audit('sms.template', 'sms_templates', $data['key'], ['body' => $data['body']]);
        return response()->json(['data' => ['ok' => true]]);
    }

    public function tickets()
    {
        return response()->json(['data' => [
            'tickets' => Ticket::orderByDesc('last_message_at')->get(),
            'messages' => TicketMessage::orderBy('created_at')->get(),
        ]]);
    }

    /** پاسخ ادمین؛ internal=true → یادداشت داخلی (برای کاربر نامرئی — AC8.4) */
    public function ticketReply(Request $req, string $id)
    {
        $data = $req->validate(['message' => ['required', 'string', 'max:2000'], 'internal' => ['nullable', 'boolean']]);
        TicketMessage::create(['id' => (string) \Illuminate\Support\Str::uuid(), 'ticket_id' => $id,
            'author_type' => $data['internal'] ?? false ? 'note' : 'admin', 'author_id' => (string) session('admin_id'), 'body' => $data['message']]);
        if (!($data['internal'] ?? false)) Ticket::where('id', $id)->update(['status' => 'answered', 'last_message_at' => now()]);
        return response()->json(['data' => ['ok' => true]]);
    }

    public function generateCodes(Request $req)
    {
        $data = $req->validate([
            'plan_key' => ['required', 'exists:plans,key'], 'count' => ['required', 'integer', 'min:1', 'max:1000'],
            'max_uses' => ['nullable', 'integer', 'min:1'], 'batch_label' => ['nullable', 'string', 'max:80'],
        ]);
        $codes = [];
        for ($i = 0; $i < $data['count']; $i++) {
            $code = 'HM-' . strtoupper(\Illuminate\Support\Str::random(10));
            AccessCode::create(['id' => (string) \Illuminate\Support\Str::uuid(), 'code' => $code, 'plan_key' => $data['plan_key'],
                'batch_label' => $data['batch_label'] ?? null, 'max_uses' => $data['max_uses'] ?? 1]);
            $codes[] = $code;
        }
        return response()->json(['data' => ['codes' => $codes]]);
    }

    public function codes()
    {
        return response()->json(['data' => ['codes' => AccessCode::withCount('redemptions')->orderByDesc('created_at')->limit(100)->get()]]);
    }

    public function orders()
    {
        return response()->json(['data' => ['orders' => Order::orderByDesc('created_at')->limit(100)->get()]]);
    }

    public function audit()
    {
        return response()->json(['data' => ['logs' => AuditLog::orderByDesc('id')->limit(100)->get()]]);
    }

    private function audit(string $action, string $subjectType, ?string $subjectId, ?array $changes = null): void
    {
        AuditLog::create(['actor_type' => 'admin', 'actor_id' => (string) session('admin_id'), 'action' => $action,
            'subject_type' => $subjectType, 'subject_id' => $subjectId, 'changes' => $changes, 'ip' => request()->ip()]);
    }
}
