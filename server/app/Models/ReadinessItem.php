<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class ReadinessItem extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'readiness_items';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
