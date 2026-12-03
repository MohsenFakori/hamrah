<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// موجودیت‌های همگام — ستون‌های مشترک STD-2.5: id (UUIDv7 از کلاینت)، user_id، version، last_device_id، hlc،
// timestamps، softDeletes (حذف نرم + سطل بازیافت ۳۰ روزه — STD-2.8).
// سیاست ادغام هر جدول در App\Services\SyncService::POLICIES (STD-4.3). کنترل تغییر نام‌ها پس از فاز ۲ (STD-2.6).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->nullable()->index();
            $t->enum('kind', ['income', 'expense']);
            $t->string('label_key', 60)->nullable();
            $t->string('name', 80)->nullable();
            $t->enum('nature', ['essential', 'want', 'saving'])->nullable();
            $t->string('icon', 30)->nullable();
            $t->integer('sort')->nullable();
            $t->boolean('is_archived')->default(false);
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('cashflow_items', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->enum('kind', ['income', 'expense']);
            $t->string('name', 120);
            $t->char('category_id', 36)->nullable();
            $t->bigInteger('amount');
            $t->string('currency', 8)->default('IRR');
            $t->enum('frequency', ['weekly', 'monthly', 'quarterly', 'yearly'])->default('monthly');
            $t->enum('nature', ['essential', 'want', 'saving'])->nullable();
            $t->boolean('is_active')->default(true);
            $t->text('note')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('transactions', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->enum('kind', ['income', 'expense']);
            $t->char('category_id', 36)->nullable();
            $t->bigInteger('amount');
            $t->string('currency', 8)->default('IRR');
            $t->date('occurred_on');
            $t->string('nature', 12)->nullable();
            $t->string('note', 190)->nullable();
            $t->char('cashflow_item_id', 36)->nullable();
            $t->string('source', 20)->default('manual');
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('assets', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('name', 120)->nullable();
            $t->string('class', 20);
            $t->enum('role', ['shock_absorber', 'investable', 'personal_use', 'other']);
            $t->string('currency', 8)->default('IRR');
            $t->bigInteger('last_value')->nullable();
            $t->date('last_valued_on')->nullable();
            $t->decimal('quantity', 18, 4)->nullable();
            $t->string('unit', 10)->nullable();
            $t->boolean('is_archived')->default(false);
            $t->text('note')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('asset_valuations', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->nullable()->index();
            $t->char('asset_id', 36)->index();
            $t->date('as_of');
            $t->bigInteger('value');
            $t->string('currency', 8)->default('IRR');
            $t->decimal('quantity', 18, 4)->nullable();
            $t->bigInteger('unit_rate')->nullable();
            $t->uuid('rate_snapshot_id')->nullable();
            $t->string('method', 20)->default('manual');
            $t->string('note', 190)->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('debts', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('name', 120)->nullable();
            $t->string('kind', 20);
            $t->string('creditor', 80)->nullable();
            $t->bigInteger('original_amount');
            $t->bigInteger('balance');
            $t->string('currency', 8)->default('IRR');
            $t->integer('interest_rate_bp')->nullable();
            $t->bigInteger('monthly_payment')->nullable();
            $t->date('next_due_on')->nullable();
            $t->integer('remaining_installments')->nullable();
            $t->enum('status', ['active', 'paid_off'])->default('active');
            $t->text('note')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('debt_balance_snapshots', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->nullable()->index();
            $t->char('debt_id', 36)->index();
            $t->date('as_of');
            $t->bigInteger('balance');
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('shock_absorber_plans', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->decimal('target_months', 4, 1);
            $t->string('essential_method', 12)->default('avg');
            $t->bigInteger('manual_essential_amount')->nullable();
            $t->date('started_on')->nullable();
            $t->string('status', 12)->default('active');
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('goals', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('kind', 20);
            $t->string('title', 120)->nullable();
            $t->bigInteger('target_amount');
            $t->string('currency', 8)->default('IRR');
            $t->date('target_date')->nullable();
            $t->char('linked_asset_id', 36)->nullable();
            $t->bigInteger('current_amount')->default(0);
            $t->bigInteger('monthly_plan_amount')->nullable();
            $t->unsignedTinyInteger('priority')->default(1);
            $t->enum('status', ['active', 'paused', 'achieved'])->default('active');
            $t->boolean('is_wealth_milestone')->default(false);
            $t->date('achieved_on')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('pyramid_evaluations', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->timestamp('evaluated_at')->nullable();
            $t->unsignedTinyInteger('level')->nullable();
            $t->enum('status', ['determined', 'unknown', 'stale']);
            $t->json('reasons')->nullable();
            $t->json('inputs')->nullable();
            $t->string('rule_version', 12);
            $t->uuid('rate_snapshot_id')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('next_step_states', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('node_code', 30);
            $t->timestamp('snoozed_until')->nullable();
            $t->timestamp('last_shown_at')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('checkins', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->enum('period_type', ['weekly', 'monthly', 'quarterly']);
            $t->date('period_start');
            $t->date('period_end');
            $t->enum('status', ['in_progress', 'completed', 'skipped']);
            $t->bigInteger('income_monthly')->nullable();
            $t->bigInteger('expense_monthly')->nullable();
            $t->bigInteger('expense_essential_monthly')->nullable();
            $t->bigInteger('debt_payment_monthly')->nullable();
            $t->string('method', 12)->nullable();
            $t->json('snapshot')->nullable();
            $t->timestamp('completed_at')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('notification_preferences', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('type', 20);
            $t->boolean('enabled')->default(true);
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('user_lesson_progress', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('lesson_id', 40);
            $t->string('status', 12);
            $t->integer('last_block_idx')->default(0);
            $t->decimal('percent', 4, 2)->default(0);
            $t->timestamp('completed_at')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('user_quiz_attempts', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('quiz_id', 40);
            $t->unsignedTinyInteger('score');
            $t->boolean('passed')->default(false);
            $t->json('answers')->nullable();
            $t->timestamp('attempted_at');
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('user_feature_unlocks', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('feature_key', 40);
            $t->string('unlocked_by', 40)->nullable();
            $t->timestamp('unlocked_at');
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('commitment_pledges', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->unsignedInteger('version')->default(1);
            $t->json('clauses')->nullable();
            $t->timestamp('signed_at');
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('tool_runs', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('tool_key', 40);
            $t->json('inputs')->nullable();
            $t->json('outputs')->nullable();
            $t->uuid('rate_snapshot_id')->nullable();
            $t->timestamp('created_at')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('beliefs', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('text', 190);
            $t->enum('category', ['dont_want', 'cant', 'others']);
            $t->text('origin_note')->nullable();
            $t->enum('brain_stage', ['browse', 'reflect', 'attack', 'install', 'nurture'])->default('browse');
            $t->json('evaluation')->nullable();
            $t->text('challenge_note')->nullable();
            $t->text('new_belief_text')->nullable();
            $t->json('actions')->nullable();
            $t->enum('status', ['active', 'replaced', 'archived'])->default('active');
            $t->timestamp('replaced_at')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('belief_actions', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->char('belief_id', 36)->index();
            $t->string('description', 190);
            $t->date('due_on')->nullable();
            $t->timestamp('done_at')->nullable();
            $t->string('evidence_note', 190)->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('budgets', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('month', 7);
            $t->string('rule_code', 12);
            $t->bigInteger('income_basis');
            $t->string('status', 12)->default('active');
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('budget_lines', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->nullable()->index();
            $t->char('budget_id', 36)->index();
            $t->enum('nature', ['essential', 'want', 'saving']);
            $t->bigInteger('planned_amount');
            $t->char('category_id', 36)->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('leak_audits', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->timestamp('started_at')->nullable();
            $t->enum('status', ['in_progress', 'completed'])->default('in_progress');
            $t->bigInteger('monthly_saving_est')->nullable();
            $t->timestamp('completed_at')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('leak_findings', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->nullable()->index();
            $t->char('audit_id', 36)->index();
            $t->string('kind', 20);
            $t->string('title', 190);
            $t->bigInteger('amount_monthly')->nullable();
            $t->enum('action', ['cancel', 'reduce', 'keep']);
            $t->string('status', 12)->default('open');
            $t->date('decided_on')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('impulse_holds', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('title', 190);
            $t->bigInteger('price')->nullable();
            $t->string('currency', 8)->default('IRR');
            $t->timestamp('hold_until');
            $t->enum('decision', ['pending', 'buy', 'skip'])->default('pending');
            $t->timestamp('decided_at')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('joy_items', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('title', 190);
            $t->bigInteger('est_cost')->nullable();
            $t->string('note', 190)->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('income_plans', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('track_current', 20);
            $t->string('track_target', 20);
            $t->bigInteger('target_monthly_income');
            $t->string('currency', 8)->default('IRR');
            $t->date('target_date')->nullable();
            $t->string('status', 12)->default('active');
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('income_plan_steps', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->nullable()->index();
            $t->char('plan_id', 36)->index();
            $t->string('kind', 20);
            $t->string('title', 190);
            $t->date('due_on')->nullable();
            $t->enum('recurrence', ['none', 'weekly', 'monthly'])->default('none');
            $t->timestamp('done_at')->nullable();
            $t->string('note', 190)->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('readiness_items', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->char('plan_id', 36)->nullable();
            $t->string('item_key', 20);
            $t->enum('status', ['have', 'not_needed', 'can_borrow', 'must_build']);
            $t->string('note', 190)->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('portfolio_targets', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('asset_class', 20);
            $t->decimal('target_pct', 5, 2);
            $t->decimal('tolerance_pct', 5, 2)->default(5);
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('investment_checklist_items', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->char('goal_id', 36)->nullable();
            $t->string('item_key', 40);
            $t->enum('mode', ['auto', 'manual']);
            $t->timestamp('checked_at')->nullable();
            $t->string('note', 190)->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('profit_rules', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->char('asset_id', 36)->nullable();
            $t->char('goal_id', 36)->nullable();
            $t->decimal('trigger_pct', 5, 2);
            $t->string('action_note', 190)->nullable();
            $t->boolean('is_active')->default(true);
            $t->timestamp('last_triggered_at')->nullable();
            $t->bigInteger('basis_value')->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });

        Schema::create('user_entitlements', function (Blueprint $t) {
            $t->char('id', 36)->primary();
            $t->char('user_id', 36)->index();
            $t->string('entitlement_key', 60);
            $t->string('source', 12);
            $t->timestamp('starts_at');
            $t->timestamp('expires_at')->nullable();
            $t->char('order_id', 36)->nullable();
            $t->unsignedInteger('version')->default(1);
            $t->string('last_device_id', 40)->nullable();
            $t->string('hlc', 40)->nullable();
            $t->timestamps();
            $t->softDeletes();
            $t->index(['user_id', 'id']);
        });
    }

    public function down(): void
    {
        foreach (array_reverse(['categories', 'cashflow_items', 'transactions', 'assets', 'asset_valuations', 'debts', 'debt_balance_snapshots', 'shock_absorber_plans', 'goals', 'pyramid_evaluations', 'next_step_states', 'checkins', 'notification_preferences', 'user_lesson_progress', 'user_quiz_attempts', 'user_feature_unlocks', 'commitment_pledges', 'tool_runs', 'beliefs', 'belief_actions', 'budgets', 'budget_lines', 'leak_audits', 'leak_findings', 'impulse_holds', 'joy_items', 'income_plans', 'income_plan_steps', 'readiness_items', 'portfolio_targets', 'investment_checklist_items', 'profit_rules', 'user_entitlements']) as $tbl) {
            Schema::dropIfExists($tbl);
        }
    }
};
