<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Device;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AccountController extends Controller
{
    public function show(Request $req)
    {
        $u = $req->user();
        return response()->json(['data' => ['id' => $u->id, 'mobile' => $u->mobile, 'username' => $u->username, 'display_name' => $u->display_name, 'email' => $u->email, 'status' => $u->status]]);
    }

    public function update(Request $req)
    {
        $data = $req->validate([
            'username' => ['nullable', 'string', 'max:40', 'unique:users,username,' . $req->user()->id . ',id'],
            'display_name' => ['nullable', 'string', 'max:80'],
            'email' => ['nullable', 'email', 'max:190', 'unique:users,email,' . $req->user()->id . ',id'],
        ]);
        $req->user()->update($data);
        return $this->show($req);
    }

    public function settings(Request $req)
    {
        $row = DB::table('user_settings')->where('user_id', $req->user()->id)->first();
        return response()->json(['data' => $row ?? (object) []]);
    }

    /** تنظیمات حساب بین دستگاه‌ها همگام می‌شود (P3-US5) */
    public function putSettings(Request $req)
    {
        $data = $req->validate([
            'calendar' => ['nullable', 'in:jalali,gregorian'],
            'display_unit' => ['nullable', 'in:toman,rial,hezar_toman,hezar_rial,milion_toman,milion_rial'],
            'session_ttl_days' => ['nullable', 'integer', 'in:1,7,30,0'],
            'checkin_period' => ['nullable', 'in:weekly,monthly,quarterly'],
        ]);
        DB::table('user_settings')->updateOrInsert(['user_id' => $req->user()->id], $data + ['updated_at' => now()]);
        return response()->json(['data' => ['ok' => true]]);
    }

    public function devices(Request $req)
    {
        $devices = Device::where('user_id', $req->user()->id)->whereNull('revoked_at')->get();
        return response()->json(['data' => ['devices' => $devices]]);
    }

    public function revokeDevice(Request $req, string $id)
    {
        Device::where('user_id', $req->user()->id)->where('id', $id)->update(['revoked_at' => now()]);
        return response()->json(['data' => ['ok' => true]]);
    }
}
