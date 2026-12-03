<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class AuditLog extends Model
{
    use HasFactory; protected \$guarded = []; protected \$casts = ['changes' => 'array'];
    protected $table = 'audit_logs';
}
