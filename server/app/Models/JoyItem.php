<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class JoyItem extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'joy_items';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
