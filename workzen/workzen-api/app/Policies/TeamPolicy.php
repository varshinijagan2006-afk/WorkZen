<?php

namespace App\Policies;

use App\Models\Team;
use App\Models\User;

class TeamPolicy
{
    /**
     * Any authenticated user can hit GET /api/teams (controller scopes results for members).
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Admins can view any team; members can only view teams they belong to.
     */
    public function view(User $user, Team $team): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $team->users()->where('users.id', $user->id)->exists();
    }

    /**
     * Only admins can create teams.
     */
    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    /**
     * Only admins can edit team metadata.
     */
    public function update(User $user, Team $team): bool
    {
        return $user->isAdmin();
    }

    /**
     * Only admins can delete teams.
     */
    public function delete(User $user, Team $team): bool
    {
        return $user->isAdmin();
    }

    /**
     * Only admins can add, remove, or change roles of team members.
     */
    public function manageMembers(User $user, Team $team): bool
    {
        return $user->isAdmin();
    }
}
