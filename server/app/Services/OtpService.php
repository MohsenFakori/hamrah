<?php

namespace App\Services;

use App\Models\{OtpChallenge, SmsMessage, User};
use Illuminate\Support\Facades\Hash;

/** OTP (STD-5.2): ttl/attempts/cooldown از پارامترها یا env */
class OtpService
{
    public function request(string $mobile, ?string $ip = null): array
    {
        $ttl = (int) config('services.otp.ttl', env('OTP_TTL', 120));
        $cooldown = (int) env('OTP_COOLDOWN', 60);
        $recent = OtpChallenge::where('mobile', $mobile)->where('created_at', '>=', now()->subSeconds($cooldown))->exists();
        abort_if($recent, 429, 'OTP_COOLDOWN');

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $challenge = OtpChallenge::create([
            'mobile' => $mobile, 'code_hash' => Hash::make($code),
            'expires_at' => now()->addSeconds($ttl), 'ip' => $ip,
        ]);
        // ارسال پیامک (درایور تعویض‌پذیر — DEC-06)؛ در حالت mock ثبت لاگ
        $this->send($mobile, 'otp', 'کد تأیید: ' . $code);
        return ['request_id' => $challenge->id, 'expires_in' => $ttl];
    }

    public function verify(string $mobile, string $code): User
    {
        $maxAttempts = (int) env('OTP_MAX_ATTEMPTS', 5);
        $ch = OtpChallenge::where('mobile', $mobile)->whereNull('consumed_at')->latest('id')->firstOrFail();
        abort_if(now()->gt($ch->expires_at), 422, 'OTP_EXPIRED');
        abort_if($ch->attempts >= $maxAttempts, 429, 'OTP_LOCKED');
        if (!Hash::check($code, $ch->code_hash)) {
            $ch->increment('attempts');
            $left = $maxAttempts - $ch->attempts;
            abort(422, 'OTP_WRONG' . ($left > 0 ? "|{$left}" : ''));
        }
        $ch->update(['consumed_at' => now()]);

        $user = User::withTrashed()->firstOrCreate(['mobile' => $mobile]);
        $user->forceFill(['mobile_verified_at' => now(), 'last_login_at' => now(), 'status' => 'active', 'deleted_at' => null])->save();
        return $user;
    }

    private function send(string $mobile, string $templateKey, string $body): void
    {
        if (env('SMS_PROVIDER', 'mock') === 'mock') {
            SmsMessage::create([
                'user_id' => null, 'mobile_masked' => '09**' . substr($mobile, -3),
                'template_key' => $templateKey, 'body' => $body, 'segments' => 1,
                'provider' => 'mock', 'status' => 'sent', 'sent_at' => now(),
            ]);
            return;
        }
        // درایور واقعی (DEC-06): SmsGatewayInterface را این‌جا صدا بزنید
    }
}
