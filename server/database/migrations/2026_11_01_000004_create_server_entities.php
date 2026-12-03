<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // آموزش (فاز ۷/۱۳ — محتوا؛ فقط‌خواندنی برای کلاینت)
        Schema::create('trainings', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('slug', 40)->unique();
            $t->enum('kind', ['core_module', 'standalone']);
            $t->string('module_code', 4)->nullable();
            $t->string('title', 120);
            $t->text('summary')->nullable();
            $t->unsignedInteger('sort_order')->default(0);
            $t->string('status', 12)->default('draft');
            $t->unsignedInteger('content_version')->default(1);
            $t->date('reviewed_at')->nullable();
            $t->timestamps();
        });
        Schema::create('lessons', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('training_id')->index();
            $t->string('slug', 40)->unique();
            $t->unsignedSmallInteger('duration_min')->default(5);
            $t->string('status', 12)->default('draft');
            $t->unsignedInteger('sort_order')->default(0);
            $t->timestamps();
            $t->foreign('training_id')->references('id')->on('trainings')->cascadeOnDelete();
        });
        Schema::create('lesson_blocks', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('lesson_id')->index();
            $t->unsignedInteger('sort_order')->default(0);
            $t->enum('type', ['text', 'video_link', 'slides_image', 'exercise', 'quiz_ref']);
            $t->text('payload'); // JSON: {body, url, tool_key, quiz…}
            $t->timestamps();
            $t->foreign('lesson_id')->references('id')->on('lessons')->cascadeOnDelete();
        });
        Schema::create('quizzes', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('lesson_id')->nullable()->index();
            $t->string('key', 40)->unique();
            $t->enum('scope', ['lesson', 'already_know']);
            $t->unsignedTinyInteger('pass_score_pct')->default(70);
            $t->timestamps();
        });
        Schema::create('quiz_questions', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('quiz_id')->index();
            $t->unsignedInteger('sort_order')->default(0);
            $t->text('prompt');
            $t->json('options');
            $t->unsignedTinyInteger('correct_index');
            $t->text('explanation')->nullable();
            $t->timestamps();
        });
        Schema::create('features', function (Blueprint $t) {
            $t->id();
            $t->string('key', 40)->unique();
            $t->string('module_code', 4);
            $t->enum('policy', ['core', 'soft_lock', 'paid'])->default('soft_lock');
            $t->boolean('is_active')->default(true);
            $t->string('intro_lesson', 40)->nullable();
            $t->timestamps();
        });
        Schema::create('feature_unlock_rules', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('feature_id');
            $t->enum('rule_type', ['lesson_completed', 'quiz_passed', 'level_reached', 'entitlement']);
            $t->string('ref_id', 40);
            $t->json('params')->nullable();
            $t->enum('logic', ['all', 'any'])->default('all');
            $t->timestamps();
            $t->foreign('feature_id')->references('id')->on('features')->cascadeOnDelete();
        });
        Schema::create('tips', function (Blueprint $t) {
            $t->id();
            $t->string('feature_key', 40)->index();
            $t->string('lesson_slug', 40)->nullable();
            $t->text('text');
            $t->timestamps();
        });
        Schema::create('tags', function (Blueprint $t) {
            $t->id();
            $t->string('key', 40)->unique();
            $t->string('label', 60);
        });
        Schema::create('training_tag', function (Blueprint $t) {
            $t->id();
            $t->uuid('training_id');
            $t->unsignedBigInteger('tag_id');
            $t->unique(['training_id', 'tag_id']);
        });

        // پشتیبانی (فاز ۸ — همگام نمی‌شوند)
        Schema::create('tickets', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->char('user_id', 36)->index();
            $t->string('subject', 120);
            $t->string('category', 20)->default('general');
            $t->enum('status', ['open', 'answered', 'closed'])->default('open');
            $t->timestamp('last_message_at')->nullable();
            $t->timestamp('closed_at')->nullable();
            $t->timestamps();
        });
        Schema::create('ticket_messages', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('ticket_id')->index();
            $t->enum('author_type', ['user', 'admin', 'note']); // note = داخلی؛ هرگز برای کاربر (AC8.4)
            $t->string('author_id', 36)->nullable();
            $t->text('body');
            $t->timestamps();
            $t->foreign('ticket_id')->references('id')->on('tickets')->cascadeOnDelete();
        });
        Schema::create('ticket_attachments', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('ticket_message_id')->index();
            $t->uuid('media_asset_id');
            $t->timestamps();
        });

        // فروش و دسترسی (فاز ۱۴)
        Schema::create('plans', function (Blueprint $t) {
            $t->string('key', 40)->primary();
            $t->string('name', 80);
            $t->enum('type', ['subscription', 'bundle', 'module', 'code_only']);
            $t->bigInteger('price')->default(0);
            $t->string('currency', 8)->default('IRR');
            $t->unsignedInteger('duration_days')->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });
        Schema::create('plan_entitlements', function (Blueprint $t) {
            $t->id();
            $t->string('plan_key', 40);
            $t->string('entitlement_key', 60);
        });
        Schema::create('orders', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->char('user_id', 36)->index();
            $t->string('plan_key', 40);
            $t->bigInteger('amount')->default(0);
            $t->string('currency', 8)->default('IRR');
            $t->string('idempotency_key', 60)->nullable()->unique();
            $t->enum('status', ['pending', 'paid', 'refunded'])->default('pending');
            $t->string('gateway', 20)->nullable();
            $t->string('gateway_ref', 60)->nullable();
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
        });
        Schema::create('access_codes', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('code', 40)->unique();
            $t->string('plan_key', 40);
            $t->string('batch_label', 80)->nullable();
            $t->unsignedInteger('max_uses')->default(1);
            $t->unsignedInteger('used_count')->default(0);
            $t->timestamp('expires_at')->nullable();
            $t->enum('status', ['active', 'disabled'])->default('active');
            $t->timestamps();
        });
        Schema::create('access_code_redemptions', function (Blueprint $t) {
            $t->id();
            $t->uuid('code_id');
            $t->char('user_id', 36);
            $t->timestamp('redeemed_at');
            $t->unique(['code_id', 'user_id']);
        });

        // اعلان/پیامک (فاز ۶)
        Schema::create('notification_events', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->char('user_id', 36)->index();
            $t->string('type', 20);
            $t->string('dedupe_key', 80)->unique();
            $t->timestamp('scheduled_for');
            $t->enum('status', ['pending', 'sent', 'skipped'])->default('pending');
            $t->string('reason', 40)->nullable();
            $t->json('payload')->nullable();
            $t->timestamps();
        });
        Schema::create('sms_templates', function (Blueprint $t) {
            $t->id();
            $t->string('key', 30)->unique();
            $t->enum('kind', ['service', 'transactional', 'otp']);
            $t->text('body');
            $t->boolean('is_active')->default(true);
            $t->string('updated_by', 60)->nullable();
            $t->timestamps();
        });
        Schema::create('sms_messages', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->char('user_id', 36)->nullable();
            $t->string('mobile_masked', 15);
            $t->string('template_key', 30)->nullable();
            $t->text('body');
            $t->unsignedTinyInteger('segments')->default(1);
            $t->string('provider', 20)->default('mock');
            $t->enum('status', ['queued', 'sent', 'failed'])->default('queued');
            $t->unsignedInteger('cost')->default(0);
            $t->timestamp('sent_at')->nullable();
            $t->timestamps();
        });

        // ادمین‌ها روی users (is_admin) + spatie/laravel-permission جداول خودش را با publish می‌سازد
        Schema::table('users', function (Blueprint $t) {
            $t->boolean('is_admin')->default(false)->after('status');
        });
    }

    public function down(): void
    {
        foreach (['sms_messages', 'sms_templates', 'notification_events', 'access_code_redemptions', 'access_codes', 'orders', 'plan_entitlements', 'plans', 'ticket_attachments', 'ticket_messages', 'tickets', 'training_tag', 'tags', 'tips', 'feature_unlock_rules', 'features', 'quiz_questions', 'quizzes', 'lesson_blocks', 'lessons', 'trainings'] as $tbl) {
            Schema::dropIfExists($tbl);
        }
    }
};
