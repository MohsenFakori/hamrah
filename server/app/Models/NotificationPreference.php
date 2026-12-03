<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class NotificationPreference extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'notification_preferences';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
