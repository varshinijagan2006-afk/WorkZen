<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TeamTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_crud_teams_and_manage_members(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['name' => 'Priya']);

        Sanctum::actingAs($admin);

        // Create team
        $createRes = $this->postJson('/api/teams', [
            'name' => 'Backend Platform',
            'description' => 'Handles API and database architecture.',
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('team.name', 'Backend Platform')
            ->assertJsonPath('team.created_by', $admin->id);

        $teamId = $createRes->json('team.id');

        // Add member
        $this->postJson("/api/teams/{$teamId}/members", [
            'user_id' => $member->id,
            'role' => 'member',
        ])
            ->assertStatus(201)
            ->assertJsonPath('team.members_count', 1)
            ->assertJsonPath('team.members.0.team_role', 'member');

        // Duplicate member rejected with 422
        $this->postJson("/api/teams/{$teamId}/members", [
            'user_id' => $member->id,
            'role' => 'lead',
        ])->assertStatus(422)
            ->assertJsonStructure(['message', 'errors' => ['user_id']]);

        // Change member role to lead
        $this->patchJson("/api/teams/{$teamId}/members/{$member->id}", [
            'role' => 'lead',
        ])
            ->assertStatus(200)
            ->assertJsonPath('team.members.0.team_role', 'lead');

        // Create a task assigned to this member so we verify unassign on removal
        $task = Task::create([
            'team_id' => $teamId,
            'created_by' => $admin->id,
            'assigned_to' => $member->id,
            'title' => 'Verify team cleanup',
            'priority' => 'medium',
            'status' => 'todo',
        ]);

        // Remove member
        $this->deleteJson("/api/teams/{$teamId}/members/{$member->id}")
            ->assertStatus(200)
            ->assertJsonPath('team.members_count', 0);

        $this->assertNull($task->fresh()->assigned_to);

        // Update team
        $this->putJson("/api/teams/{$teamId}", [
            'name' => 'Core Platform',
            'description' => 'Updated description.',
        ])
            ->assertStatus(200)
            ->assertJsonPath('team.name', 'Core Platform');

        // Delete team
        $this->deleteJson("/api/teams/{$teamId}")
            ->assertStatus(200);

        $this->assertDatabaseMissing('teams', ['id' => $teamId]);
    }

    public function test_member_only_sees_own_teams_and_cannot_view_other_teams(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create();

        $ownTeam = Team::create([
            'name' => 'Own Team',
            'created_by' => $admin->id,
        ]);
        $ownTeam->users()->attach($member->id, ['role' => 'member']);

        $otherTeam = Team::create([
            'name' => 'Secret Team',
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($member);

        // Index only returns ownTeam
        $this->getJson('/api/teams')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownTeam->id);

        // Show ownTeam succeeds
        $this->getJson("/api/teams/{$ownTeam->id}")
            ->assertStatus(200)
            ->assertJsonPath('team.name', 'Own Team');

        // Show otherTeam returns 403
        $this->getJson("/api/teams/{$otherTeam->id}")
            ->assertStatus(403);
    }

    public function test_member_cannot_mutate_teams_or_manage_members(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create();
        $otherUser = User::factory()->create();

        $team = Team::create([
            'name' => 'Product Team',
            'created_by' => $admin->id,
        ]);
        $team->users()->attach($member->id, ['role' => 'lead']);

        Sanctum::actingAs($member);

        $this->postJson('/api/teams', ['name' => 'Rogue Team'])->assertStatus(403);
        $this->putJson("/api/teams/{$team->id}", ['name' => 'Renamed'])->assertStatus(403);
        $this->deleteJson("/api/teams/{$team->id}")->assertStatus(403);
        $this->postJson("/api/teams/{$team->id}/members", ['user_id' => $otherUser->id])->assertStatus(403);
        $this->patchJson("/api/teams/{$team->id}/members/{$member->id}", ['role' => 'member'])->assertStatus(403);
        $this->deleteJson("/api/teams/{$team->id}/members/{$member->id}")->assertStatus(403);
    }
}
