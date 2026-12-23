<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    /**
     * Only admins can view the full user directory.
     */
    public function viewAny(User $authUser): bool
    {
        return $authUser->isAdmin();
    }

    /**
     * Admins can view any user; members can only view their own user record.
     */
    public function view(User $authUser, User $targetUser): bool
    {
        return $authUser->isAdmin() || $authUser->id === $targetUser->id;
    }

    /**
     * Only admins can create user accounts directly via /api/users.
     */
    public function create(User $authUser): bool
    {
        return $authUser->isAdmin();
    }

    /**
     * Only admins can manage other users via /api/users.
     */
    public function update(User $authUser, User $targetUser): bool
    {
        return $authUser->isAdmin();
    }

    /**
     * Admins can delete user accounts, except their own account to avoid self-lockout.
     */
    public function delete(User $authUser, User $targetUser): bool
    {
        return $authUser->isAdmin() && $authUser->id !== $targetUser->id;
    }
}
