<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NotificationEvent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificationController extends Controller
{
    const TYPES = ['checkin_due', 'inactivity', 'milestone', 'quarterly_review'];

    public function index(Request $req)
    {
        $rows = DB::table('notification_preferences')->where('user_id', $req->user()->id)->get();
        $prefs = collect(self::TYPES)->map(fn ($t) => ['type' => $t, 'enabled' => $rows->firstWhere('type', $t)->enabled ?? true])->all();
        return response()->json(['data' => ['preferences' => $prefs]]);
    }

    /** از همان لحظه اعمال (AC6.4) */
    public function update(Request $req)
    {
        $data = $req->validate([
            'type' => ['required', 'in:' . implode(',', self::TYPES)],
            'enabled' => ['required', 'boolean'],
        ]);
        DB::table('notification_preferences')->updateOrInsert(
            ['user_id' => $req->user()->id, 'type' => $data['type']],
            ['enabled' => $data['enabled'], 'updated_at' => now()]
        );
        return response()->json(['data' => ['ok' => true]]);
    }

    /** زمان‌بند (app/Console/Commands یا schedule): تولید رویدادها با قواعد ۶٫۲ */
    public static function generateFor(object $user): void
    {
        $days = (int) (now()->diffInDays($user->last_login_at) ?? 0);
        if ($days >= 7) {
            NotificationEvent::firstOrCreate(['dedupe_key' => 'inact-' . $user->id . '-' . now()->format('Ymd')], [
                'id' => (string) \Illuminate\Support\Str::uuid(), 'user_id' => $user->id, 'type' => 'inactivity',
                'scheduled_for' => now(), 'status' => 'pending', 'reason' => 'inactivity',
            ]);
        }
    }
}
