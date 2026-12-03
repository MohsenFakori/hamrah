<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class IncomePlan extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'income_plans';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
