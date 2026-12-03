<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class NotificationEvent extends Model
{
    use HasFactory; protected \$guarded = []; protected \$keyType = 'string'; protected \$casts = ['payload' => 'array', 'scheduled_for' => 'datetime'];
    protected $table = 'notification_events';
}
