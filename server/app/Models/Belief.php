<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class Belief extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'beliefs';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
