<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class UserFeatureUnlock extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'user_feature_unlocks';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
