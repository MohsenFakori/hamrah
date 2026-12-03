<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RateSnapshot;
use Illuminate\Http\Request;

class RatesController extends Controller
{
    /** GET /rates — نرخ مؤثر: بازنویسی دستی تا expires_at، بعد آخرین auto (AC3.6) */
    public function index()
    {
        $rates = [];
        foreach (['USD_IRT', 'GOLD_18G_IRT'] as $code) {
            $manual = RateSnapshot::where('code', $code)->where('source', 'manual')
                ->where('expires_at', '>', now())->orderByDesc('fetched_at')->first();
            $rates[$code] = $manual ?: RateSnapshot::where('code', $code)->where('source', 'auto')
                ->orderByDesc('fetched_at')->first();
        }
        return response()->json(['data' => ['rates' => array_values(array_filter($rates))]]);
    }
}
