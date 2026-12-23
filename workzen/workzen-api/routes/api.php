<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\TeamController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'app' => config('app.name'),
    ]);
});

// Public authentication endpoints
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
});

// Protected routes requiring a valid Sanctum Bearer token
Route::middleware('auth:sanctum')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::match(['put', 'patch'], '/profile', [AuthController::class, 'updateProfile']);
    });

    // Backwards-compatible alias for the authenticated user
    Route::get('/user', [AuthController::class, 'me']);

    // Dashboard metrics and chart distributions
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

    // Teams viewable by admins (all) and members (own teams only via TeamPolicy)
    Route::get('/teams', [TeamController::class, 'index']);
    Route::get('/teams/{team}', [TeamController::class, 'show']);

    // Tasks: members can list own-team tasks, list my tasks, create in own teams, and update own status
    Route::get('/tasks/my', [TaskController::class, 'myTasks']);
    Route::get('/my-tasks', [TaskController::class, 'myTasks']);
    Route::get('/tasks', [TaskController::class, 'index']);
    Route::post('/tasks', [TaskController::class, 'store']);
    Route::get('/tasks/{task}', [TaskController::class, 'show']);
    Route::patch('/tasks/{task}/status', [TaskController::class, 'updateStatus']);

    // Admin-only routes (enforced by both middleware and Policies)
    Route::middleware('role:admin')->group(function () {
        Route::apiResource('users', UserController::class);

        Route::post('/teams', [TeamController::class, 'store']);
        Route::match(['put', 'patch'], '/teams/{team}', [TeamController::class, 'update']);
        Route::delete('/teams/{team}', [TeamController::class, 'destroy']);

        Route::post('/teams/{team}/members', [TeamController::class, 'addMember']);
        Route::match(['put', 'patch'], '/teams/{team}/members/{user}', [TeamController::class, 'updateMemberRole']);
        Route::delete('/teams/{team}/members/{user}', [TeamController::class, 'removeMember']);

        Route::match(['put', 'patch'], '/tasks/{task}', [TaskController::class, 'update']);
        Route::delete('/tasks/{task}', [TaskController::class, 'destroy']);
        Route::patch('/tasks/{task}/assign', [TaskController::class, 'assign']);
    });
});
