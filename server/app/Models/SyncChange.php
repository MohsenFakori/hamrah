<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class SyncChange extends Model
{
    use HasFactory; protected \$guarded = [];
    protected $table = 'sync_changes';
}
