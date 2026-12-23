<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Task\AssignTaskRequest;
use App\Http\Requests\Task\StoreTaskRequest;
use App\Http\Requests\Task\UpdateTaskRequest;
use App\Http\Requests\Task\UpdateTaskStatusRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class TaskController extends Controller
{
    /**
     * List tasks with search, filters, sorting, and pagination.
     * Admins see all tasks; members only see tasks in teams they belong to.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Task::class);

        $user = $request->user();
        $query = Task::query()->with(['team', 'assignee', 'creator']);

        if (! $user->isAdmin()) {
            $teamIds = $user->teams()->pluck('teams.id');
            $query->whereIn('team_id', $teamIds);
        }

        $this->applyFiltersAndSorting($query, $request);

        $perPage = min(max((int) $request->query('per_page', 10), 1), 50);

        return TaskResource::collection($query->paginate($perPage));
    }

    /**
     * List tasks assigned directly to the currently authenticated user.
     */
    public function myTasks(Request $request): AnonymousResourceCollection
    {
        $query = Task::query()
            ->with(['team', 'assignee', 'creator'])
            ->where('assigned_to', $request->user()->id);

        $this->applyFiltersAndSorting($query, $request);

        $perPage = min(max((int) $request->query('per_page', 10), 1), 50);

        return TaskResource::collection($query->paginate($perPage));
    }

    /**
     * Create a new task and record the initial creation activity.
     */
    public function store(StoreTaskRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $this->authorize('create', [Task::class, (int) $validated['team_id']]);

        $status = $validated['status'] ?? 'todo';

        $task = Task::create([
            'team_id' => $validated['team_id'],
            'created_by' => $request->user()->id,
            'assigned_to' => $validated['assigned_to'] ?? null,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'priority' => $validated['priority'] ?? 'medium',
            'status' => $status,
            'start_date' => $validated['start_date'] ?? null,
            'due_date' => $validated['due_date'] ?? null,
            'completed_at' => $status === 'completed' ? now() : null,
        ]);

        $this->logActivity($task, $request->user(), 'created', null, $task->title);

        $task->load(['team', 'assignee', 'creator', 'activities.user']);

        return response()->json([
            'message' => 'Task created successfully.',
            'task' => new TaskResource($task),
        ], 201);
    }

    /**
     * Display a single task along with its activity history.
     */
    public function show(Task $task): JsonResponse
    {
        $this->authorize('view', $task);

        $task->load(['team', 'assignee', 'creator', 'activities.user']);

        return response()->json([
            'task' => new TaskResource($task),
        ]);
    }

    /**
     * Update task fields (admin only) and log status, reassignment, and edit activities.
     */
    public function update(UpdateTaskRequest $request, Task $task): JsonResponse
    {
        $this->authorize('update', $task);

        $validated = $request->validated();
        $oldStatus = $task->status;
        $oldAssigneeId = $task->assigned_to;
        $oldTitle = $task->title;
        $oldPriority = $task->priority;
        $oldDueDate = $task->due_date?->format('Y-m-d');
        $oldDescription = $task->description;
        $oldTeamId = $task->team_id;

        // Maintain completed_at timestamp whenever status transitions.
        if (array_key_exists('status', $validated)) {
            if ($validated['status'] === 'completed' && $oldStatus !== 'completed') {
                $validated['completed_at'] = now();
            } elseif ($validated['status'] !== 'completed') {
                $validated['completed_at'] = null;
            }
        }

        $task->update($validated);
        $actor = $request->user();

        if (array_key_exists('status', $validated) && $validated['status'] !== $oldStatus) {
            $this->logActivity($task, $actor, 'status_changed', $oldStatus, $validated['status']);
        }

        if (array_key_exists('assigned_to', $validated) && $validated['assigned_to'] != $oldAssigneeId) {
            $this->logActivity(
                $task,
                $actor,
                'reassigned',
                $this->formatAssigneeLabel($oldAssigneeId),
                $this->formatAssigneeLabel($validated['assigned_to'])
            );
        }

        $otherEdited = (array_key_exists('title', $validated) && $validated['title'] !== $oldTitle)
            || (array_key_exists('priority', $validated) && $validated['priority'] !== $oldPriority)
            || (array_key_exists('description', $validated) && $validated['description'] !== $oldDescription)
            || (array_key_exists('due_date', $validated) && $validated['due_date'] !== $oldDueDate)
            || (array_key_exists('team_id', $validated) && (int) $validated['team_id'] !== $oldTeamId);

        if ($otherEdited) {
            $this->logActivity($task, $actor, 'updated', $oldTitle, $task->title);
        }

        $task->load(['team', 'assignee', 'creator', 'activities.user']);

        return response()->json([
            'message' => 'Task updated successfully.',
            'task' => new TaskResource($task),
        ]);
    }

    /**
     * Delete a task (admin only).
     */
    public function destroy(Task $task): JsonResponse
    {
        $this->authorize('delete', $task);

        $task->delete();

        return response()->json([
            'message' => 'Task deleted successfully.',
        ]);
    }

    /**
     * Update only a task's status (allowed for admins and the assigned member).
     */
    public function updateStatus(UpdateTaskStatusRequest $request, Task $task): JsonResponse
    {
        $this->authorize('updateStatus', $task);

        $newStatus = $request->validated()['status'];
        $oldStatus = $task->status;

        if ($newStatus !== $oldStatus) {
            $task->update([
                'status' => $newStatus,
                'completed_at' => $newStatus === 'completed' ? now() : null,
            ]);

            $this->logActivity($task, $request->user(), 'status_changed', $oldStatus, $newStatus);
        }

        $task->load(['team', 'assignee', 'creator', 'activities.user']);

        return response()->json([
            'message' => 'Task status updated.',
            'task' => new TaskResource($task),
        ]);
    }

    /**
     * Reassign a task to a member of the same team (admin only).
     */
    public function assign(AssignTaskRequest $request, Task $task): JsonResponse
    {
        $this->authorize('assign', $task);

        $newAssigneeId = $request->validated()['assigned_to'];
        $oldAssigneeId = $task->assigned_to;

        if ($newAssigneeId != $oldAssigneeId) {
            $task->update(['assigned_to' => $newAssigneeId]);

            $this->logActivity(
                $task,
                $request->user(),
                'reassigned',
                $this->formatAssigneeLabel($oldAssigneeId),
                $this->formatAssigneeLabel($newAssigneeId)
            );
        }

        $task->load(['team', 'assignee', 'creator', 'activities.user']);

        return response()->json([
            'message' => 'Task assignment updated.',
            'task' => new TaskResource($task),
        ]);
    }

    /**
     * Shared search, filter, and sort pipeline for task listings.
     */
    protected function applyFiltersAndSorting(Builder $query, Request $request): void
    {
        if ($search = $request->query('search')) {
            $query->where('title', 'like', "%{$search}%");
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($priority = $request->query('priority')) {
            $query->where('priority', $priority);
        }

        $assignee = $request->query('assignee', $request->query('assigned_to'));
        if ($assignee !== null && $assignee !== '') {
            $query->where('assigned_to', $assignee);
        }

        $team = $request->query('team', $request->query('team_id'));
        if ($team !== null && $team !== '') {
            $query->where('team_id', $team);
        }

        if ($request->boolean('overdue')) {
            $query->overdue();
        }

        $allowedSorts = ['priority', 'due_date', 'status', 'created_at'];
        $sortBy = $request->query('sort_by', 'created_at');
        $sortDir = strtolower((string) $request->query('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';

        if (in_array($sortBy, $allowedSorts, true)) {
            $query->orderBy($sortBy, $sortDir);
        } else {
            $query->latest('created_at');
        }
    }

    protected function logActivity(Task $task, User $actor, string $action, ?string $oldValue, ?string $newValue): void
    {
        TaskActivity::create([
            'task_id' => $task->id,
            'user_id' => $actor->id,
            'action' => $action,
            'old_value' => $oldValue,
            'new_value' => $newValue,
            'created_at' => now(),
        ]);
    }

    protected function formatAssigneeLabel(?int $userId): string
    {
        if (! $userId) {
            return 'Unassigned';
        }

        return User::find($userId)?->name ?? "User #{$userId}";
    }
}
