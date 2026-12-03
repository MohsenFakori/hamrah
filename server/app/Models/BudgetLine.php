<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class BudgetLine extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'budget_lines';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
