<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class DebtBalanceSnapshot extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'debt_balance_snapshots';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
