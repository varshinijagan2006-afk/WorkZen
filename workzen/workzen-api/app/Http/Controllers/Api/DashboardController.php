<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TaskActivityResource;
use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Return task statistics, chart distributions, per-user productivity, and recent activity.
     * Admins see workspace-wide metrics; members see metrics scoped to their teams.
     */
    public function stats(Request $request): JsonResponse
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();
        $teamIds = $isAdmin ? collect() : $user->teams()->pluck('teams.id');

        $baseTaskQuery = Task::query();
        if (! $isAdmin) {
            $baseTaskQuery->whereIn('team_id', $teamIds);
        }

        // Core stat card counts (overdue is computed dynamically via scopeOverdue)
        $total = (clone $baseTaskQuery)->count();
        $pending = (clone $baseTaskQuery)->where('status', 'todo')->count();
        $inProgress = (clone $baseTaskQuery)->where('status', 'in_progress')->count();
        $completed = (clone $baseTaskQuery)->where('status', 'completed')->count();
        $overdue = (clone $baseTaskQuery)->overdue()->count();

        // Chart data: tasks by status & priority
        $tasksByStatus = [
            ['status' => 'todo', 'label' => 'Pending', 'count' => $pending],
            ['status' => 'in_progress', 'label' => 'In Progress', 'count' => $inProgress],
            ['status' => 'completed', 'label' => 'Completed', 'count' => $completed],
        ];

        $tasksByPriority = [
            ['priority' => 'low', 'label' => 'Low', 'count' => (clone $baseTaskQuery)->where('priority', 'low')->count()],
            ['priority' => 'medium', 'label' => 'Medium', 'count' => (clone $baseTaskQuery)->where('priority', 'medium')->count()],
            ['priority' => 'high', 'label' => 'High', 'count' => (clone $baseTaskQuery)->where('priority', 'high')->count()],
        ];

        // Per-user productivity using pure Eloquent withCount
        $usersQuery = User::query();
        if (! $isAdmin) {
            $usersQuery->whereHas('teams', fn ($q) => $q->whereIn('teams.id', $teamIds));
        }

        $users = $usersQuery->withCount([
            'assignedTasks as total_assigned' => function ($q) use ($isAdmin, $teamIds) {
                if (! $isAdmin) {
                    $q->whereIn('team_id', $teamIds);
                }
            },
            'assignedTasks as completed_count' => function ($q) use ($isAdmin, $teamIds) {
                $q->where('status', 'completed');
                if (! $isAdmin) {
                    $q->whereIn('team_id', $teamIds);
                }
            },
        ])->orderByDesc('completed_count')->orderBy('name')->get();

        $userProductivity = $users->map(function (User $member) {
            $assigned = (int) $member->total_assigned;
            $done = (int) $member->completed_count;
            $rate = $assigned > 0 ? round(($done / $assigned) * 100, 1) : 0.0;

            return [
                'user_id' => $member->id,
                'name' => $member->name,
                'email' => $member->email,
                'role' => $member->role,
                'total_assigned' => $assigned,
                'completed_count' => $done,
                'completion_rate' => $rate,
            ];
        })->values();

        // Recent activity feed (latest 10 entries)
        $activitiesQuery = TaskActivity::query()
            ->with(['user', 'task:id,title,team_id'])
            ->latest('created_at')
            ->limit(10);

        if (! $isAdmin) {
            $activitiesQuery->whereHas('task', fn ($q) => $q->whereIn('team_id', $teamIds));
        }

        $recentActivities = TaskActivityResource::collection($activitiesQuery->get());

        return response()->json([
            'total' => $total,
            'pending' => $pending,
            'in_progress' => $inProgress,
            'completed' => $completed,
            'overdue' => $overdue,
            'tasks_by_status' => $tasksByStatus,
            'tasks_by_priority' => $tasksByPriority,
            'user_productivity' => $userProductivity,
            'recent_activities' => $recentActivities,
        ]);
    }
}
