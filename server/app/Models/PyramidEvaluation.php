<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class PyramidEvaluation extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'pyramid_evaluations';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
