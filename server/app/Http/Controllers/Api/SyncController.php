<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{SyncChange, SyncConflict};
use App\Services\SyncService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SyncController extends Controller
{
    public function __construct(private SyncService $sync) {}

    /** POST /sync/push — دسته ≤۱۰۰ جهش idempotent (AC4.5) */
    public function push(Request $req)
    {
        $data = $req->validate([
            'mutations' => ['required', 'array', 'max:100'],
            'mutations.*.mutation_id' => ['required', 'string', 'max:60'],
            'mutations.*.entity_type' => ['required', 'string', 'max:40'],
            'mutations.*.entity_id' => ['required', 'uuid'],
            'mutations.*.op' => ['required', 'in:upsert,delete'],
            'mutations.*.base_version' => ['nullable', 'integer'],
            'mutations.*.fields' => ['nullable', 'array'],
            'mutations.*.hlc' => ['nullable', 'string', 'max:40'],
            'mutations.*.device_id' => ['nullable', 'string', 'max:40'],
        ]);
        $results = [];
        foreach ($data['mutations'] as $m) {
            $results[] = $this->sync->apply($req->user(), $m, $req->ip());
        }
        return response()->json(['data' => ['results' => $results]]);
    }

    /** GET /sync/pull?cursor=N — تغییرات به‌ترتیب id (شامل tombstone) */
    public function pull(Request $req)
    {
        $cursor = (int) $req->query('cursor', 0);
        $limit = min(100, max(1, (int) $req->query('limit', 100)));
        $changes = SyncChange::where('user_id', $req->user()->id)
            ->where('id', '>', $cursor)->orderBy('id')->limit($limit + 1)->get();
        $hasMore = $changes->count() > $limit;
        $page = $changes->take($limit)->values();
        return response()->json(['data' => [
            'changes' => $page, 'cursor' => $page->max('id') ?? $cursor, 'has_more' => $hasMore,
        ]]);
    }

    public function conflicts(Request $req)
    {
        return response()->json(['data' => ['conflicts' => SyncConflict::where('user_id', $req->user()->id)
            ->where('status', 'pending')->get()]]);
    }

    /** حل تعارض: a | b | custom + ثبت تغییر resolves_conflict_id (AC4.3) */
    public function resolve(Request $req, string $id)
    {
        $data = $req->validate(['resolution' => ['required', 'in:a,b,custom'], 'fields' => ['required', 'array']]);
        $conflict = SyncConflict::where('user_id', $req->user()->id)->where('id', $id)->where('status', 'pending')->firstOrFail();
        DB::transaction(function () use ($req, $conflict, $data) {
            $fields = $data['fields'];
            DB::table($conflict->entity_type)->where('id', $conflict->entity_id)->update([
                ...$fields, 'version' => DB::raw('version + 1'), 'last_device_id' => 'server',
            ]);
            $change = $this->sync->apply($req->user(), [
                'mutation_id' => 'resolve-' . $conflict->id, 'entity_type' => $conflict->entity_type,
                'entity_id' => $conflict->entity_id, 'op' => 'upsert', 'base_version' => 0,
                'fields' => $fields, 'hlc' => now()->format('U') . '.0.server', 'device_id' => 'server',
            ]);
            $conflict->update(['status' => 'resolved', 'resolution' => $data['resolution'], 'resolved_at' => now()]);
        });
        return response()->json(['data' => ['ok' => true]]);
    }

    public function status(Request $req)
    {
        return response()->json(['data' => [
            'cursor_head' => SyncChange::where('user_id', $req->user()->id)->max('id') ?? 0,
            'schema_version' => 1, 'min_client_version' => '1.0.0',
        ]]);
    }
}
