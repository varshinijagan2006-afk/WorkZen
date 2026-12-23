<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardStatsTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_dashboard_stats(): void
    {
        $this->getJson('/api/dashboard/stats')->assertStatus(401);
    }

    public function test_admin_receives_accurate_workspace_stats_and_user_productivity(): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Admin']);
        $alice = User::factory()->create(['name' => 'Alice']);
        $bob = User::factory()->create(['name' => 'Bob']);

        $teamOne = Team::create(['name' => 'Team One', 'created_by' => $admin->id]);
        $teamOne->users()->attach($alice->id);

        $teamTwo = Team::create(['name' => 'Team Two', 'created_by' => $admin->id]);
        $teamTwo->users()->attach($bob->id);

        // Alice: 2 tasks (1 completed, 1 overdue todo) => 50% rate
        $task1 = Task::create([
            'team_id' => $teamOne->id,
            'created_by' => $admin->id,
            'assigned_to' => $alice->id,
            'title' => 'Completed task',
            'priority' => 'high',
            'status' => 'completed',
            'due_date' => now()->subDays(3)->toDateString(),
            'completed_at' => now()->subDays(2),
        ]);

        Task::create([
            'team_id' => $teamOne->id,
            'created_by' => $admin->id,
            'assigned_to' => $alice->id,
            'title' => 'Overdue todo task',
            'priority' => 'medium',
            'status' => 'todo',
            'due_date' => now()->subDay()->toDateString(),
        ]);

        // Bob: 2 tasks (1 overdue in_progress, 1 due today todo - not overdue)
        Task::create([
            'team_id' => $teamTwo->id,
            'created_by' => $admin->id,
            'assigned_to' => $bob->id,
            'title' => 'Overdue in progress',
            'priority' => 'high',
            'status' => 'in_progress',
            'due_date' => now()->subDays(2)->toDateString(),
        ]);

        Task::create([
            'team_id' => $teamTwo->id,
            'created_by' => $admin->id,
            'assigned_to' => $bob->id,
            'title' => 'Due today',
            'priority' => 'low',
            'status' => 'todo',
            'due_date' => now()->toDateString(),
        ]);

        TaskActivity::create([
            'task_id' => $task1->id,
            'user_id' => $alice->id,
            'action' => 'status_changed',
            'old_value' => 'in_progress',
            'new_value' => 'completed',
        ]);

        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/dashboard/stats');

        $response->assertStatus(200)
            ->assertJson([
                'total' => 4,
                'pending' => 2,
                'in_progress' => 1,
                'completed' => 1,
                'overdue' => 2,
                'tasks_by_status' => [
                    ['status' => 'todo', 'label' => 'Pending', 'count' => 2],
                    ['status' => 'in_progress', 'label' => 'In Progress', 'count' => 1],
                    ['status' => 'completed', 'label' => 'Completed', 'count' => 1],
                ],
                'tasks_by_priority' => [
                    ['priority' => 'low', 'label' => 'Low', 'count' => 1],
                    ['priority' => 'medium', 'label' => 'Medium', 'count' => 1],
                    ['priority' => 'high', 'label' => 'High', 'count' => 2],
                ],
            ])
            ->assertJsonCount(1, 'recent_activities')
            ->assertJsonPath('recent_activities.0.task.title', 'Completed task');

        $productivity = collect($response->json('user_productivity'))->keyBy('user_id');
        $this->assertSame(1, $productivity[$alice->id]['completed_count']);
        $this->assertEquals(50.0, $productivity[$alice->id]['completion_rate']);
        $this->assertSame(0, $productivity[$bob->id]['completed_count']);
        $this->assertEquals(0.0, $productivity[$bob->id]['completion_rate']);
    }

    public function test_member_only_sees_stats_scoped_to_own_teams(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create();
        $outsider = User::factory()->create();

        $ownTeam = Team::create(['name' => 'Own Team', 'created_by' => $admin->id]);
        $ownTeam->users()->attach($member->id);

        $otherTeam = Team::create(['name' => 'Other Team', 'created_by' => $admin->id]);
        $otherTeam->users()->attach($outsider->id);

        $ownTask = Task::create([
            'team_id' => $ownTeam->id,
            'created_by' => $admin->id,
            'assigned_to' => $member->id,
            'title' => 'Own task',
            'priority' => 'high',
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        $otherTask = Task::create([
            'team_id' => $otherTeam->id,
            'created_by' => $admin->id,
            'assigned_to' => $outsider->id,
            'title' => 'Other team task',
            'priority' => 'low',
            'status' => 'todo',
            'due_date' => now()->subDays(2)->toDateString(),
        ]);

        TaskActivity::create([
            'task_id' => $ownTask->id,
            'user_id' => $member->id,
            'action' => 'created',
            'new_value' => 'Own task',
        ]);

        TaskActivity::create([
            'task_id' => $otherTask->id,
            'user_id' => $outsider->id,
            'action' => 'created',
            'new_value' => 'Other team task',
        ]);

        Sanctum::actingAs($member);

        $this->getJson('/api/dashboard/stats')
            ->assertStatus(200)
            ->assertJson([
                'total' => 1,
                'pending' => 0,
                'in_progress' => 0,
                'completed' => 1,
                'overdue' => 0,
            ])
            ->assertJsonCount(1, 'user_productivity')
            ->assertJsonCount(1, 'recent_activities')
            ->assertJsonPath('recent_activities.0.task.title', 'Own task');
    }
}
