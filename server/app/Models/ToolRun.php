<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class ToolRun extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'tool_runs';
    protected $guarded = [];
    protected $keyType = 'string';
    public $incrementing = false;
}
