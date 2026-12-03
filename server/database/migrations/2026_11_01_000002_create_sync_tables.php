<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sync_changes', function (Blueprint $t) {
            $t->bigIncrements('id'); // cursor
            $t->char('user_id', 36)->index();
            $t->string('entity_type', 40)->index();
            $t->char('entity_id', 36);
            $t->enum('op', ['upsert', 'delete']);
            $t->unsignedInteger('version');
            $t->json('payload')->nullable(); // tombstone برای حذف
            $t->string('device_id', 40)->nullable();
            $t->string('mutation_id', 60)->unique(); // idempotency (STD-3.3)
            $t->string('hlc', 40);
            $t->timestamp('server_time');
            $t->index(['user_id', 'id']);
        });
        Schema::create('sync_conflicts', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->char('user_id', 36)->index();
            $t->string('entity_type', 40);
            $t->char('entity_id', 36);
            $t->string('field', 40);
            $t->json('base_value')->nullable();
            $t->json('value_a')->nullable();
            $t->json('value_b')->nullable();
            $t->string('device_a', 40)->nullable();
            $t->string('device_b', 40)->nullable();
            $t->enum('status', ['pending', 'resolved'])->default('pending');
            $t->string('resolution', 10)->nullable();
            $t->timestamp('resolved_at')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sync_conflicts');
        Schema::dropIfExists('sync_changes');
    }
};
