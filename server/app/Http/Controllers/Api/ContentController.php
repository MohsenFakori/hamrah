<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Training, Lesson, LessonBlock, Quiz, QuizQuestion, Tip};
use Illuminate\Http\Request;

class ContentController extends Controller
{
    /** GET /content/trainings — کتابخانه + ماژول‌ها (فاز ۷/۱۳) با ETag */
    public function index(Request $req)
    {
        $trainings = Training::where('status', 'published')->with(['lessons' => fn ($q) => $q->orderBy('sort_order')])
            ->get(['id', 'slug', 'kind', 'module_code', 'title', 'summary', 'sort_order', 'status', 'content_version', 'reviewed_at']);
        $etag = 'edu-' . md5($trainings->toJson());
        if ($req->header('If-None-Match') === $etag) return response()->noContent()->setEtag($etag);
        return response()->json(['data' => ['trainings' => $trainings]])->setEtag($etag);
    }

    /** GET /content/trainings/{slug} — درس‌ها و بلوک‌ها برای کش آفلاین (P7-US2) */
    public function show(string $slug)
    {
        $training = Training::where('slug', $slug)->with(['lessons.blocks' => fn ($q) => $q->orderBy('sort_order')])->firstOrFail();
        $training->lessons->each(fn ($l) => $l->blocks->each(fn ($b) => $b->payload = json_decode($b->payload)));
        return response()->json(['data' => ['training' => $training]]);
    }
}
