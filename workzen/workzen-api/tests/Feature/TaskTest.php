<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskTest extends TestCase
{
    use RefreshDatabase;

    public function test_member_can_create_task_in_own_team_but_not_other_teams(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create();

        $ownTeam = Team::create(['name' => 'Own Team', 'created_by' => $admin->id]);
        $ownTeam->users()->attach($member->id, ['role' => 'member']);

        $otherTeam = Team::create(['name' => 'Other Team', 'created_by' => $admin->id]);

        Sanctum::actingAs($member);

        $this->postJson('/api/tasks', [
            'team_id' => $ownTeam->id,
            'assigned_to' => $member->id,
            'title' => 'Build task filters',
            'priority' => 'high',
            'status' => 'todo',
            'due_date' => now()->addDays(3)->toDateString(),
        ])
            ->assertStatus(201)
            ->assertJsonPath('task.title', 'Build task filters')
            ->assertJsonPath('task.is_overdue', false);

        $this->assertDatabaseHas('task_activities', [
            'action' => 'created',
            'user_id' => $member->id,
            'new_value' => 'Build task filters',
        ]);

        // Forbidden in team user does not belong to
        $this->postJson('/api/tasks', [
            'team_id' => $otherTeam->id,
            'title' => 'Unauthorized task',
        ])->assertStatus(403);
    }

    public function test_task_assignee_must_belong_to_tasks_team(): void
    {
        $admin = User::factory()->admin()->create();
        $teamMember = User::factory()->create(['name' => 'Team Member']);
        $outsider = User::factory()->create(['name' => 'Outsider']);

        $team = Team::create(['name' => 'Platform', 'created_by' => $admin->id]);
        $team->users()->attach($teamMember->id, ['role' => 'member']);

        Sanctum::actingAs($admin);

        // Creating with an outsider fails validation with 422
        $this->postJson('/api/tasks', [
            'team_id' => $team->id,
            'assigned_to' => $outsider->id,
            'title' => 'Invalid assignment',
        ])
            ->assertStatus(422)
            ->assertJsonStructure(['message', 'errors' => ['assigned_to']]);

        $task = Task::create([
            'team_id' => $team->id,
            'created_by' => $admin->id,
            'title' => 'Valid task',
            'priority' => 'medium',
            'status' => 'todo',
        ]);

        // Reassigning to an outsider fails validation with 422
        $this->patchJson("/api/tasks/{$task->id}/assign", [
            'assigned_to' => $outsider->id,
        ])
            ->assertStatus(422)
            ->assertJsonStructure(['message', 'errors' => ['assigned_to']]);

        // Reassigning to a valid team member succeeds and logs activity
        $this->patchJson("/api/tasks/{$task->id}/assign", [
            'assigned_to' => $teamMember->id,
        ])
            ->assertStatus(200)
            ->assertJsonPath('task.assigned_to', $teamMember->id);

        $this->assertDatabaseHas('task_activities', [
            'task_id' => $task->id,
            'action' => 'reassigned',
            'old_value' => 'Unassigned',
            'new_value' => 'Team Member',
        ]);
    }

    public function test_assigned_member_can_update_own_task_status_and_others_cannot(): void
    {
        $admin = User::factory()->admin()->create();
        $assignee = User::factory()->create();
        $teammate = User::factory()->create();

        $team = Team::create(['name' => 'Engineering', 'created_by' => $admin->id]);
        $team->users()->attach([$assignee->id, $teammate->id]);

        $task = Task::create([
            'team_id' => $team->id,
            'created_by' => $admin->id,
            'assigned_to' => $assignee->id,
            'title' => 'Overdue task',
            'priority' => 'high',
            'status' => 'todo',
            'due_date' => now()->subDays(2)->toDateString(),
        ]);

        $this->assertTrue($task->is_overdue);

        // Teammate who is not assigned cannot update status
        Sanctum::actingAs($teammate);
        $this->patchJson("/api/tasks/{$task->id}/status", [
            'status' => 'in_progress',
        ])->assertStatus(403);

        // Assigned member updates status to completed
        Sanctum::actingAs($assignee);
        $this->patchJson("/api/tasks/{$task->id}/status", [
            'status' => 'completed',
        ])
            ->assertStatus(200)
            ->assertJsonPath('task.status', 'completed')
            ->assertJsonPath('task.is_overdue', false);

        $this->assertNotNull($task->fresh()->completed_at);
        $this->assertDatabaseHas('task_activities', [
            'task_id' => $task->id,
            'action' => 'status_changed',
            'old_value' => 'todo',
            'new_value' => 'completed',
        ]);
    }

    public function test_admin_edit_logs_activity_and_member_cannot_full_edit_or_delete(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['name' => 'Alex Member']);

        $team = Team::create(['name' => 'Design', 'created_by' => $admin->id]);
        $team->users()->attach($member->id, ['role' => 'member']);

        $task = Task::create([
            'team_id' => $team->id,
            'created_by' => $admin->id,
            'title' => 'Initial Title',
            'priority' => 'low',
            'status' => 'todo',
        ]);

        Sanctum::actingAs($member);
        $this->putJson("/api/tasks/{$task->id}", ['title' => 'Member Hack'])->assertStatus(403);
        $this->deleteJson("/api/tasks/{$task->id}")->assertStatus(403);

        Sanctum::actingAs($admin);
        $this->putJson("/api/tasks/{$task->id}", [
            'title' => 'Updated Title',
            'priority' => 'high',
            'status' => 'in_progress',
            'assigned_to' => $member->id,
        ])
            ->assertStatus(200)
            ->assertJsonPath('task.title', 'Updated Title')
            ->assertJsonPath('task.priority', 'high');

        $this->assertDatabaseHas('task_activities', [
            'task_id' => $task->id,
            'action' => 'updated',
            'old_value' => 'Initial Title',
            'new_value' => 'Updated Title',
        ]);
        $this->assertDatabaseHas('task_activities', [
            'task_id' => $task->id,
            'action' => 'status_changed',
            'old_value' => 'todo',
            'new_value' => 'in_progress',
        ]);
        $this->assertDatabaseHas('task_activities', [
            'task_id' => $task->id,
            'action' => 'reassigned',
            'old_value' => 'Unassigned',
            'new_value' => 'Alex Member',
        ]);
    }

    public function test_task_search_filter_sort_pagination_and_my_tasks(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create();
        $otherMember = User::factory()->create();

        $teamA = Team::create(['name' => 'Team A', 'created_by' => $admin->id]);
        $teamA->users()->attach([$member->id, $otherMember->id]);

        $teamB = Team::create(['name' => 'Team B', 'created_by' => $admin->id]);

        Task::create([
            'team_id' => $teamA->id,
            'created_by' => $admin->id,
            'assigned_to' => $member->id,
            'title' => 'Alpha API endpoint',
            'priority' => 'low',
            'status' => 'todo',
            'due_date' => now()->addDays(5)->toDateString(),
        ]);

        Task::create([
            'team_id' => $teamA->id,
            'created_by' => $admin->id,
            'assigned_to' => $member->id,
            'title' => 'Beta API endpoint',
            'priority' => 'high',
            'status' => 'in_progress',
            'due_date' => now()->addDays(1)->toDateString(),
        ]);

        Task::create([
            'team_id' => $teamA->id,
            'created_by' => $admin->id,
            'assigned_to' => $otherMember->id,
            'title' => 'Gamma other user',
            'priority' => 'medium',
            'status' => 'todo',
            'due_date' => now()->addDays(2)->toDateString(),
        ]);

        Task::create([
            'team_id' => $teamB->id,
            'created_by' => $admin->id,
            'assigned_to' => $otherMember->id,
            'title' => 'Secret Team B task',
            'priority' => 'high',
            'status' => 'todo',
        ]);

        Sanctum::actingAs($member);

        // Member sees only Team A's 3 tasks; search & filter & sort work
        $this->getJson('/api/tasks')
            ->assertStatus(200)
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/tasks?search=API&status=in_progress&priority=high&sort_by=due_date&sort_dir=asc')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Beta API endpoint');

        // Sort by priority desc puts high first
        $this->getJson('/api/tasks?assignee='.$member->id.'&sort_by=priority&sort_dir=desc')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.priority', 'high')
            ->assertJsonPath('data.1.priority', 'low');

        // Pagination
        $this->getJson('/api/tasks?per_page=2')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 3);

        // My Tasks returns only tasks assigned to $member
        $this->getJson('/api/tasks/my')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data');
    }
}
