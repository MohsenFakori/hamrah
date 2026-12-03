<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class SmsMessage extends Model
{
    use HasFactory; protected \$guarded = []; protected \$keyType = 'string';
    protected $table = 'sms_messages';
}
