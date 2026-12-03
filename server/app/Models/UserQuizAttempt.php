<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class UserQuizAttempt extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'user_quiz_attempts';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
