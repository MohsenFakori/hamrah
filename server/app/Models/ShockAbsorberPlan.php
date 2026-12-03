<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class ShockAbsorberPlan extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'shock_absorber_plans';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
