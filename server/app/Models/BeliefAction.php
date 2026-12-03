<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class BeliefAction extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'belief_actions';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
