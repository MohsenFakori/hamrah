<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class PortfolioTarget extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'portfolio_targets';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
