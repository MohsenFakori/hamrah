<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class NextStepState extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'next_step_states';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
