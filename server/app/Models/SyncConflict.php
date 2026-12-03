<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class SyncConflict extends Model
{
    use HasFactory; protected \$guarded = []; protected \$keyType = 'string'; protected \$casts = ['value_a' => 'array', 'value_b' => 'array', 'base_value' => 'array'];
    protected $table = 'sync_conflicts';
}
