<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Team\AddTeamMemberRequest;
use App\Http\Requests\Team\StoreTeamRequest;
use App\Http\Requests\Team\UpdateTeamMemberRoleRequest;
use App\Http\Requests\Team\UpdateTeamRequest;
use App\Http\Resources\TeamResource;
use App\Models\Task;
use App\Models\Team;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class TeamController extends Controller
{
    /**
     * List teams: admins see all teams; members only see teams they belong to.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Team::class);

        $user = $request->user();
        $query = Team::query()
            ->with(['creator', 'users'])
            ->withCount(['users', 'tasks'])
            ->orderBy('name');

        if (! $user->isAdmin()) {
            $query->whereHas('users', fn ($q) => $q->where('users.id', $user->id));
        }

        if ($search = $request->query('search')) {
            $query->where('name', 'like', "%{$search}%");
        }

        return TeamResource::collection($query->get());
    }

    /**
     * Create a new team (admin only).
     */
    public function store(StoreTeamRequest $request): JsonResponse
    {
        $this->authorize('create', Team::class);

        $team = Team::create([
            ...$request->validated(),
            'created_by' => $request->user()->id,
        ]);

        $team->load(['creator', 'users'])->loadCount(['users', 'tasks']);

        return response()->json([
            'message' => 'Team created successfully.',
            'team' => new TeamResource($team),
        ], 201);
    }

    /**
     * View team details including members and task counts.
     */
    public function show(Team $team): JsonResponse
    {
        $this->authorize('view', $team);

        $team->load(['creator', 'users'])->loadCount(['users', 'tasks']);

        return response()->json([
            'team' => new TeamResource($team),
        ]);
    }

    /**
     * Update a team's name or description (admin only).
     */
    public function update(UpdateTeamRequest $request, Team $team): JsonResponse
    {
        $this->authorize('update', $team);

        $team->update($request->validated());
        $team->load(['creator', 'users'])->loadCount(['users', 'tasks']);

        return response()->json([
            'message' => 'Team updated successfully.',
            'team' => new TeamResource($team),
        ]);
    }

    /**
     * Delete a team (admin only; cascades team_members and tasks).
     */
    public function destroy(Team $team): JsonResponse
    {
        $this->authorize('delete', $team);

        $team->delete();

        return response()->json([
            'message' => 'Team deleted successfully.',
        ]);
    }

    /**
     * Add a user to a team with an optional pivot role (lead or member).
     */
    public function addMember(AddTeamMemberRequest $request, Team $team): JsonResponse
    {
        $this->authorize('manageMembers', $team);

        $validated = $request->validated();

        $team->users()->attach($validated['user_id'], [
            'role' => $validated['role'] ?? 'member',
        ]);

        $team->load(['creator', 'users'])->loadCount(['users', 'tasks']);

        return response()->json([
            'message' => 'Member added to team.',
            'team' => new TeamResource($team),
        ], 201);
    }

    /**
     * Update an existing team member's pivot role (lead or member).
     */
    public function updateMemberRole(UpdateTeamMemberRoleRequest $request, Team $team, User $user): JsonResponse
    {
        $this->authorize('manageMembers', $team);

        if (! $team->users()->where('users.id', $user->id)->exists()) {
            return response()->json([
                'message' => 'User is not a member of this team.',
            ], 404);
        }

        $team->users()->updateExistingPivot($user->id, [
            'role' => $request->validated()['role'],
        ]);

        $team->load(['creator', 'users'])->loadCount(['users', 'tasks']);

        return response()->json([
            'message' => 'Team member role updated.',
            'team' => new TeamResource($team),
        ]);
    }

    /**
     * Remove a member from a team and unassign their tasks in that team.
     */
    public function removeMember(Team $team, User $user): JsonResponse
    {
        $this->authorize('manageMembers', $team);

        if (! $team->users()->where('users.id', $user->id)->exists()) {
            return response()->json([
                'message' => 'User is not a member of this team.',
            ], 404);
        }

        $team->users()->detach($user->id);

        // Keep the invariant that a task's assignee must belong to the task's team.
        Task::where('team_id', $team->id)
            ->where('assigned_to', $user->id)
            ->update(['assigned_to' => null]);

        $team->load(['creator', 'users'])->loadCount(['users', 'tasks']);

        return response()->json([
            'message' => 'Member removed from team.',
            'team' => new TeamResource($team),
        ]);
    }
}
