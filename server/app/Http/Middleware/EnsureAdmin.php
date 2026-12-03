<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;

/** guard ادمین: سشن admin_id + نقش (spatie permission در نصب کامل) */
class EnsureAdmin
{
    public function handle(Request $request, Closure $next)
    {
        $adminId = $request->session()->get('admin_id');
        abort_unless($adminId && User::where('id', $adminId)->where('is_admin', true)->exists(), 401, 'ADMIN_AUTH');
        return $next($request);
    }
}
