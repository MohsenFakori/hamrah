<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class Parameter extends Model
{
    use HasFactory; protected \$guarded = []; protected \$casts = ['value' => 'array', 'effective_from' => 'date', 'effective_to' => 'date'];
    protected $table = 'parameters';
}
