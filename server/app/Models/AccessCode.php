<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class AccessCode extends Model
{
    use HasFactory; protected \$guarded = []; protected \$keyType = 'string';
    protected $table = 'access_codes';
}
