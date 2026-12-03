<?php

namespace App\Services;

use App\Models\{SyncChange, SyncConflict};
use Illuminate\Support\Facades\DB;

/**
 * سرویس همگام‌سازی (فاز ۴؛ STD-4.3) — پورت وفادار موتور کلاینت با همان سیاست‌ها.
 * append_only | field_lww | critical (تعارض مبلغ) + حذف برنده (DEC-03).
 */
class SyncService
{
    /** سیاست ادغام هر نوع موجودیت — کنترل تغییر پس از فاز ۲ (STD-2.6) */
    public const POLICIES = [
        'transactions' => 'append_only',
        'asset_valuations' => 'append_only',
        'debt_balance_snapshots' => 'append_only',
        'pyramid_evaluations' => 'append_only',
        'checkins' => 'append_only',
        'user_quiz_attempts' => 'append_only',
        'user_feature_unlocks' => 'append_only',
        'tool_runs' => 'append_only',
        'assets' => 'critical',
        'debts' => 'critical',
        // بقیه field_lww
    ];

    public const CRITICAL_FIELDS = [
        'assets' => ['last_value'],
        'debts' => ['balance', 'monthly_payment'],
    ];

    public function policyOf(string $entityType): string
    {
        return self::POLICIES[$entityType] ?? 'field_lww';
    }

    /** اعمال یک جهش idempotent در تراکنش */
    public function apply(object $user, array $m, ?string $ip = null): array
    {
        return DB::transaction(function () use ($user, $m) {
            // ۱) idempotency (STD-3.3)
            $dup = SyncChange::where('mutation_id', $m['mutation_id'])->first();
            if ($dup) {
                return ['mutation_id' => $m['mutation_id'], 'status' => 'duplicate', 'server_version' => $dup->version];
            }

            $entityType = $m['entity_type'];
            $fields = $m['fields'] ?? [];
            $baseVersion = (int) ($m['base_version'] ?? 0);

            // ۲) حذف در برابر ویرایش: حذف برنده + tombstone (DEC-03)
            if ($m['op'] === 'delete') {
                $remote = $this->remote($user->id, $entityType, $m['entity_id']);
                $version = ($remote->version ?? 0) + 1;
                DB::table($entityType)->where('id', $m['entity_id'])->update([
                    'deleted_at' => now(), 'version' => $version, 'last_device_id' => $m['device_id'] ?? null,
                ]);
                $this->logChange($user->id, $entityType, $m, $version, null);
                return ['mutation_id' => $m['mutation_id'], 'status' => 'applied', 'server_version' => $version];
            }
            if ($remote = $this->remote($user->id, $entityType, $m['entity_id'])) {
                if ($remote->deleted_at) {
                    return ['mutation_id' => $m['mutation_id'], 'status' => 'applied', 'server_version' => $remote->version, 'note' => 'tombstone'];
                }
            }

            $policy = $this->policyOf($entityType);
            $critical = self::CRITICAL_FIELDS[$entityType] ?? [];

            // ۳) فیلد بحرانی: هر دو از base_version تغییر داده باشند → تعارض (AC4.3)
            if ($critical && $remote && $baseVersion < $remote->version) {
                $changed = array_values(array_filter($critical, fn ($f) => isset($fields[$f]) && $remote->{$f} !== null && $remote->{$f} != $fields[$f]));
                if ($changed) {
                    $conflict = SyncConflict::create([
                        'user_id' => $user->id, 'entity_type' => $entityType, 'entity_id' => $m['entity_id'],
                        'field' => $changed[0],
                        'value_a' => [$changed[0] => $fields[$changed[0]]],
                        'value_b' => [$changed[0] => $remote->{$changed[0]}],
                        'device_a' => $m['device_id'] ?? null,
                        'device_b' => $remote->last_device_id ?? null,
                        'status' => 'pending',
                    ]);
                    return ['mutation_id' => $m['mutation_id'], 'status' => 'conflict', 'conflict_id' => $conflict->id];
                }
            }

            // ۴) ادغام
            $version = ($remote->version ?? 0) + 1;
            if ($policy === 'append_only' || !$remote) {
                $payload = array_merge($fields, ['id' => $m['entity_id'], 'user_id' => $user->id, 'version' => $version, 'last_device_id' => $m['device_id'] ?? null]);
                DB::table($entityType)->updateOrInsert(['id' => $m['entity_id']], $payload);
            } else {
                // field_lww: آخرین تغییر برنده — مقایسه‌ی HLC
                $localWins = ($m['hlc'] ?? '') >= ($remote->hlc ?? '');
                $winner = $localWins ? $fields : (array) $remote;
                $payload = [];
                foreach ($winner as $k => $v) {
                    if ($k === 'id' || $k === 'user_id') continue;
                    $payload[$k] = $v;
                }
                $payload['version'] = $version;
                $payload['last_device_id'] = $m['device_id'] ?? $remote->last_device_id;
                $payload['hlc'] = $localWins ? ($m['hlc'] ?? null) : ($remote->hlc ?? null);
                DB::table($entityType)->where('id', $m['entity_id'])->update($payload);
            }

            $this->logChange($user->id, $entityType, $m, $version, array_merge($fields, ['id' => $m['entity_id']]));
            return ['mutation_id' => $m['mutation_id'], 'status' => 'applied', 'server_version' => $version];
        });
    }

    private function remote(string $userId, string $entityType, string $entityId): ?object
    {
        return DB::table($entityType)->where('id', $entityId)->where('user_id', $userId)->first();
    }

    private function logChange(string $userId, string $entityType, array $m, int $version, ?array $payload): void
    {
        SyncChange::create([
            'user_id' => $userId, 'entity_type' => $entityType, 'entity_id' => $m['entity_id'],
            'op' => $m['op'], 'version' => $version, 'payload' => $payload,
            'device_id' => $m['device_id'] ?? null, 'mutation_id' => $m['mutation_id'],
            'hlc' => $m['hlc'] ?? '', 'server_time' => now(),
        ]);
    }
}
