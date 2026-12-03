<?php

use App\Http\Controllers\Api\AuthOtpController;
use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\ConfigController;
use App\Http\Controllers\Api\RatesController;
use App\Http\Controllers\Api\SyncController;
use App\Http\Controllers\Api\CheckinController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ContentController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\SalesController;
use App\Http\Controllers\Api\AdminController;
use Illuminate\Support\Facades\Route;

// kill-switch سرویس‌ورکر (فاز ۱۶)
Route::get('sw-kill', fn () => response()->noContent());

Route::prefix('v1')->group(function () {
    // ── عمومی ──
    Route::post('auth/otp/request', [AuthOtpController::class, 'request'])->middleware('throttle:3,1');
    Route::post('auth/otp/verify', [AuthOtpController::class, 'verify'])->middleware('throttle:10,1');
    Route::get('config', [ConfigController::class, 'index']);
    Route::get('rates', [RatesController::class, 'index']);
    Route::get('plans', [SalesController::class, 'plans']);
    Route::get('content/trainings', [ContentController::class, 'index']);
    Route::get('content/trainings/{slug}', [ContentController::class, 'show']);

    // ── کاربر (توکن Sanctum دستگاه‌محور) ──
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('auth/logout', [AuthOtpController::class, 'logout']);
        Route::post('auth/logout-all', [AuthOtpController::class, 'logoutAll']);
        Route::get('me', [AccountController::class, 'show']);
        Route::patch('me', [AccountController::class, 'update']);
        Route::get('me/settings', [AccountController::class, 'settings']);
        Route::put('me/settings', [AccountController::class, 'putSettings']);
        Route::get('me/entitlements', [SalesController::class, 'entitlements']);
        Route::get('devices', [AccountController::class, 'devices']);
        Route::delete('devices/{id}', [AccountController::class, 'revokeDevice']);

        // همگام‌سازی (فاز ۴)
        Route::post('sync/push', [SyncController::class, 'push']);
        Route::get('sync/pull', [SyncController::class, 'pull']);
        Route::get('sync/conflicts', [SyncController::class, 'conflicts']);
        Route::post('sync/conflicts/{id}/resolve', [SyncController::class, 'resolve']);
        Route::get('sync/status', [SyncController::class, 'status']);

        Route::post('checkins', [CheckinController::class, 'store']);
        Route::get('checkins/next-due', [CheckinController::class, 'nextDue']);
        Route::get('notifications/preferences', [NotificationController::class, 'index']);
        Route::put('notifications/preferences', [NotificationController::class, 'update']);

        Route::get('tickets', [TicketController::class, 'index']);
        Route::post('tickets', [TicketController::class, 'store']);
        Route::get('tickets/{id}', [TicketController::class, 'show']);
        Route::post('tickets/{id}/messages', [TicketController::class, 'reply']);
        Route::post('tickets/{id}/close', [TicketController::class, 'close']);

        Route::post('orders', [SalesController::class, 'order']);
        Route::post('codes/redeem', [SalesController::class, 'redeem']);
    });

    // ── پنل مدیریت (سشن + permission) ──
    Route::prefix('admin')->middleware(['web', 'auth.admin'])->group(function () {
        Route::post('login', [AdminController::class, 'login'])->withoutMiddleware('auth.admin');
        Route::get('overview', [AdminController::class, 'overview']);
        Route::get('users', [AdminController::class, 'users']);
        Route::post('users/{id}/suspend', [AdminController::class, 'suspend']);
        Route::get('params', [AdminController::class, 'params']);
        Route::put('params', [AdminController::class, 'putParam']);
        Route::put('labels', [AdminController::class, 'putLabel']);
        Route::post('rates/override', [AdminController::class, 'rateOverride']);
        Route::get('sms/log', [AdminController::class, 'smsLog']);
        Route::put('sms/template', [AdminController::class, 'putTemplate']);
        Route::get('tickets', [AdminController::class, 'tickets']);
        Route::post('tickets/{id}/reply', [AdminController::class, 'ticketReply']);
        Route::get('codes', [AdminController::class, 'codes']);
        Route::post('codes', [AdminController::class, 'generateCodes']);
        Route::get('orders', [AdminController::class, 'orders']);
        Route::get('audit', [AdminController::class, 'audit']);
    });
});
