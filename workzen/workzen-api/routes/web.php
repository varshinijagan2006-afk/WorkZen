<?php

use Illuminate\Support\Facades\Route;

// Pure REST API: root returns service metadata instead of a Blade view.
Route::get('/', function () {
    return response()->json([
        'app' => config('app.name'),
        'status' => 'running',
    ]);
});
