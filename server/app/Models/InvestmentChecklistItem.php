<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class InvestmentChecklistItem extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'investment_checklist_items';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
