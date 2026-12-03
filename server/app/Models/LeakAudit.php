<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class LeakAudit extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'leak_audits';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
