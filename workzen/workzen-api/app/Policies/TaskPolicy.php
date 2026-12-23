<?php

namespace App\Policies;

use App\Models\Task;
use App\Models\Team;
use App\Models\User;

class TaskPolicy
{
    /**
     * Any authenticated user can list tasks (controller scopes results to own teams for members).
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Admins can view any task; members can only view tasks in teams they belong to.
     */
    public function view(User $user, Task $task): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->teams()->where('teams.id', $task->team_id)->exists();
    }

    /**
     * Admins can create tasks in any team; members can create tasks only in their own teams.
     */
    public function create(User $user, ?int $teamId = null): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        if ($teamId === null) {
            return $user->teams()->exists();
        }

        return $user->teams()->where('teams.id', $teamId)->exists();
    }

    /**
     * Only admins can fully edit task fields.
     */
    public function update(User $user, Task $task): bool
    {
        return $user->isAdmin();
    }

    /**
     * Only admins can delete tasks.
     */
    public function delete(User $user, Task $task): bool
    {
        return $user->isAdmin();
    }

    /**
     * Only admins can reassign tasks to another team member.
     */
    public function assign(User $user, Task $task): bool
    {
        return $user->isAdmin();
    }

    /**
     * Admins or the user currently assigned to the task can update its status.
     */
    public function updateStatus(User $user, Task $task): bool
    {
        return $user->isAdmin() || $task->assigned_to === $user->id;
    }
}
