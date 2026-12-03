<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Parameter, Feature};
use Illuminate\Http\Request;

class ConfigController extends Controller
{
    /** GET /config — ETag برای کش (STD-3.4)؛ برچسب‌ها هم قابل افزودن‌اند */
    public function index(Request $req)
    {
        $params = Parameter::where('effective_from', '<=', today())
            ->where(fn ($q) => $q->whereNull('effective_to')->orWhere('effective_to', '>=', today()))
            ->get(['key', 'value', 'effective_from', 'effective_to'])->all();
        $data = [
            'parameters' => $params,
            'features' => Feature::where('is_active', true)->with('unlockRules')->get(),
            'min_client_version' => '1.0.0',
        ];
        $etag = 'cfg-' . md5(json_encode($data));
        if ($req->header('If-None-Match') === $etag) {
            return response()->noContent()->setEtag($etag);
        }
        return response()->json(['data' => $data])->setEtag($etag);
    }
}
