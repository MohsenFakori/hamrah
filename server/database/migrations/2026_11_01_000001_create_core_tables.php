<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $t) {
            $t->char('id', 36)->primary(); // UUIDv7 از کلاینت
            $t->string('mobile', 15)->unique(); // نرمال‌شده +98…
            $t->timestamp('mobile_verified_at')->nullable();
            $t->string('username', 40)->nullable()->unique();
            $t->string('email', 190)->nullable()->unique();
            $t->string('display_name', 80)->nullable();
            $t->enum('status', ['active', 'suspended', 'deleted'])->default('active');
            $t->timestamp('last_login_at')->nullable();
            $t->timestamps();
            $t->softDeletes();
        });
        Schema::create('user_settings', function (Blueprint $t) {
            $t->char('user_id', 36)->primary();
            $t->enum('calendar', ['jalali', 'gregorian'])->default('jalali');
            $t->string('display_unit', 20)->default('toman');
            $t->unsignedTinyInteger('session_ttl_days')->default(30);
            $t->enum('checkin_period', ['weekly', 'monthly', 'quarterly'])->default('monthly');
            $t->string('timezone', 40)->default('Asia/Tehran');
            $t->unsignedInteger('version')->default(1);
            $t->timestamps();
            $t->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
        Schema::create('devices', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->char('user_id', 36)->index();
            $t->string('name', 80)->nullable();
            $t->string('platform', 20)->nullable();
            $t->string('user_agent', 190)->nullable();
            $t->timestamp('last_seen_at')->nullable();
            $t->timestamp('revoked_at')->nullable();
            $t->timestamps();
            $t->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
        Schema::create('otp_challenges', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('mobile', 15)->index();
            $t->string('code_hash');
            $t->timestamp('expires_at');
            $t->unsignedTinyInteger('attempts')->default(0);
            $t->timestamp('consumed_at')->nullable();
            $t->string('ip', 45)->nullable();
            $t->timestamps();
            $t->index(['mobile', 'created_at']);
        });
        Schema::create('rate_snapshots', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->enum('code', ['USD_IRT', 'GOLD_18G_IRT']);
            $t->bigInteger('value'); // ریال — STD-2.2
            $t->enum('source', ['auto', 'manual'])->default('auto');
            $t->timestamp('fetched_at');
            $t->uuid('set_by_admin_id')->nullable();
            $t->timestamp('expires_at')->nullable();
            $t->timestamps();
            $t->index(['code', 'fetched_at']);
        });
        Schema::create('parameters', function (Blueprint $t) {
            $t->id();
            $t->string('key', 60);
            $t->json('value');
            $t->string('type', 20)->default('int');
            $t->string('description', 190)->nullable();
            $t->date('effective_from');
            $t->date('effective_to')->nullable();
            $t->string('updated_by', 60)->nullable();
            $t->timestamps();
            $t->unique(['key', 'effective_from']);
        });
        Schema::create('labels', function (Blueprint $t) {
            $t->id();
            $t->string('key', 80);
            $t->string('locale', 5)->default('fa');
            $t->text('value');
            $t->string('context', 60)->nullable();
            $t->string('updated_by', 60)->nullable();
            $t->timestamps();
            $t->unique(['key', 'locale']);
        });
        Schema::create('audit_logs', function (Blueprint $t) {
            $t->id();
            $t->string('actor_type', 20);
            $t->string('actor_id', 36)->nullable();
            $t->string('action', 60)->index();
            $t->string('subject_type', 40)->nullable();
            $t->string('subject_id', 36)->nullable();
            $t->json('changes')->nullable();
            $t->string('ip', 45)->nullable();
            $t->timestamps();
        });
        Schema::create('media_assets', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->enum('kind', ['image', 'pdf', 'video_link']);
            $t->string('path_or_url', 190);
            $t->string('mime', 40)->nullable();
            $t->unsignedInteger('size')->nullable();
            $t->string('alt_text', 190)->nullable();
            $t->string('uploaded_by', 36)->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['media_assets', 'audit_logs', 'labels', 'parameters', 'rate_snapshots', 'otp_challenges', 'devices', 'user_settings', 'users'] as $tbl) {
            Schema::dropIfExists($tbl);
        }
    }
};
