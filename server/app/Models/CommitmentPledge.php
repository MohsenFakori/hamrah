<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class CommitmentPledge extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'commitment_pledges';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
