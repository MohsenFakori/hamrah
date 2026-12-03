<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Device;
use App\Services\OtpService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuthOtpController extends Controller
{
    public function __construct(private OtpService $otp) {}

    /** POST /auth/otp/request — پاسخ یکسان برای شماره‌ی موجود/ناموجود (STD-5.2) */
    public function request(Request $req)
    {
        $data = $req->validate(['mobile' => ['required', 'regex:/^09\d{9}$/']]);
        $out = $this->otp->request($data['mobile'], $req->ip());
        return response()->json(['data' => $out]);
    }

    /** POST /auth/otp/verify — توکن Sanctum دستگاه‌محور (P3-US1) */
    public function verify(Request $req)
    {
        $data = $req->validate([
            'mobile' => ['required', 'regex:/^09\d{9}$/'],
            'code' => ['required', 'digits:6'],
            'device_id' => ['required', 'uuid'],
            'device_name' => ['nullable', 'string', 'max:80'],
            'platform' => ['nullable', 'string', 'max:20'],
        ]);
        $user = $this->otp->verify($data['mobile'], $data['code']);
        $device = Device::updateOrCreate(
            ['id' => $data['device_id'], 'user_id' => $user->id],
            ['name' => $data['device_name'] ?? 'دستگاه من', 'platform' => $data['platform'] ?? 'web',
             'user_agent' => substr((string) $req->userAgent(), 0, 190), 'last_seen_at' => now(), 'revoked_at' => null]
        );
        $token = $user->createToken('device-' . $device->id)->plainTextToken;
        return response()->json(['data' => [
            'token' => $token, 'device_id' => $device->id, 'user_id' => $user->id,
            'user' => ['id' => $user->id, 'mobile' => $user->mobile, 'username' => $user->username],
        ]]);
    }

    public function logout(Request $req)
    {
        $req->user()->currentAccessToken()->delete();
        return response()->json(['data' => ['ok' => true]]);
    }

    /** خروج از همه‌ی دستگاه‌ها (P3-US4) */
    public function logoutAll(Request $req)
    {
        DB::transaction(function () use ($req) {
            $req->user()->tokens()->delete();
            Device::where('user_id', $req->user()->id)->update(['revoked_at' => now()]);
        });
        return response()->json(['data' => ['ok' => true]]);
    }
}
