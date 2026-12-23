<?php

namespace Database\Seeders;

use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\Team;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed local demo data with 1 admin, 4 members, 2 teams, and 25 varied tasks.
     *
     * Never run this seeder in production; it creates accounts with fixed
     * development credentials.
     */
    public function run(): void
    {
        $password = Hash::make('password');

        // 1. Create 1 Admin and 4 Members
        $admin = User::create([
            'name' => 'Alex Rivera',
            'email' => 'admin@workzen.dev',
            'password' => $password,
            'role' => 'admin',
        ]);

        $priya = User::create([
            'name' => 'Priya Sharma',
            'email' => 'priya@workzen.dev',
            'password' => $password,
            'role' => 'member',
        ]);

        $marcus = User::create([
            'name' => 'Marcus Chen',
            'email' => 'marcus@workzen.dev',
            'password' => $password,
            'role' => 'member',
        ]);

        $elena = User::create([
            'name' => 'Elena Gomez',
            'email' => 'elena@workzen.dev',
            'password' => $password,
            'role' => 'member',
        ]);

        $liam = User::create([
            'name' => 'Liam Patel',
            'email' => 'liam@workzen.dev',
            'password' => $password,
            'role' => 'member',
        ]);

        // 2. Create 2 Teams and attach members via team_members pivot
        $platformTeam = Team::create([
            'name' => 'Platform Engineering',
            'description' => 'Core REST API, authentication, database optimization, and deployment pipelines.',
            'created_by' => $admin->id,
        ]);

        $productTeam = Team::create([
            'name' => 'Product & Design',
            'description' => 'React dashboard experience, design system, and customer workflows.',
            'created_by' => $admin->id,
        ]);

        $platformTeam->users()->attach([
            $admin->id => ['role' => 'lead'],
            $priya->id => ['role' => 'lead'],
            $marcus->id => ['role' => 'member'],
        ]);

        $productTeam->users()->attach([
            $elena->id => ['role' => 'lead'],
            $liam->id => ['role' => 'member'],
            $marcus->id => ['role' => 'member'],
        ]);

        // 3. Create 25 varied tasks (mix of status, priority, teams, and overdue dates)
        $today = now()->startOfDay();

        $taskDefinitions = [
            // Platform Engineering (13 tasks)
            ['team' => $platformTeam, 'creator' => $admin, 'assignee' => $priya, 'title' => 'Configure Sanctum token expiration policy', 'priority' => 'high', 'status' => 'completed', 'start_offset' => -12, 'due_offset' => -7, 'completed_offset' => -8],
            ['team' => $platformTeam, 'creator' => $admin, 'assignee' => $priya, 'title' => 'Add composite index on tasks status and due_date', 'priority' => 'medium', 'status' => 'completed', 'start_offset' => -10, 'due_offset' => -5, 'completed_offset' => -6],
            ['team' => $platformTeam, 'creator' => $priya, 'assignee' => $marcus, 'title' => 'Implement rate limiting on login endpoint', 'priority' => 'high', 'status' => 'in_progress', 'start_offset' => -6, 'due_offset' => -2, 'completed_offset' => null], // Overdue
            ['team' => $platformTeam, 'creator' => $admin, 'assignee' => $priya, 'title' => 'Write PHPUnit tests for TeamPolicy authorization', 'priority' => 'high', 'status' => 'todo', 'start_offset' => -5, 'due_offset' => -1, 'completed_offset' => null], // Overdue
            ['team' => $platformTeam, 'creator' => $priya, 'assignee' => $marcus, 'title' => 'Standardize JSON error responses across exceptions', 'priority' => 'medium', 'status' => 'in_progress', 'start_offset' => -3, 'due_offset' => 1, 'completed_offset' => null],
            ['team' => $platformTeam, 'creator' => $admin, 'assignee' => $priya, 'title' => 'Set up MySQL slow query log monitoring', 'priority' => 'low', 'status' => 'todo', 'start_offset' => -2, 'due_offset' => 4, 'completed_offset' => null],
            ['team' => $platformTeam, 'creator' => $priya, 'assignee' => $marcus, 'title' => 'Verify CORS headers for Vite production build', 'priority' => 'medium', 'status' => 'completed', 'start_offset' => -8, 'due_offset' => -4, 'completed_offset' => -4],
            ['team' => $platformTeam, 'creator' => $admin, 'assignee' => $admin, 'title' => 'Audit fillable attributes across Eloquent models', 'priority' => 'high', 'status' => 'completed', 'start_offset' => -9, 'due_offset' => -6, 'completed_offset' => -6],
            ['team' => $platformTeam, 'creator' => $priya, 'assignee' => $priya, 'title' => 'Optimize dashboard aggregation queries', 'priority' => 'high', 'status' => 'in_progress', 'start_offset' => -1, 'due_offset' => 3, 'completed_offset' => null],
            ['team' => $platformTeam, 'creator' => $admin, 'assignee' => $marcus, 'title' => 'Add pagination metadata to task resource collection', 'priority' => 'medium', 'status' => 'todo', 'start_offset' => 0, 'due_offset' => 5, 'completed_offset' => null],
            ['team' => $platformTeam, 'creator' => $priya, 'assignee' => null, 'title' => 'Document API error codes in README', 'priority' => 'low', 'status' => 'todo', 'start_offset' => 1, 'due_offset' => 8, 'completed_offset' => null],
            ['team' => $platformTeam, 'creator' => $admin, 'assignee' => $marcus, 'title' => 'Fix timezone mismatch on overdue calculation', 'priority' => 'high', 'status' => 'todo', 'start_offset' => -7, 'due_offset' => -3, 'completed_offset' => null], // Overdue
            ['team' => $platformTeam, 'creator' => $priya, 'assignee' => $priya, 'title' => 'Clean up stale personal access tokens command', 'priority' => 'low', 'status' => 'completed', 'start_offset' => -14, 'due_offset' => -9, 'completed_offset' => -10],

            // Product & Design (12 tasks)
            ['team' => $productTeam, 'creator' => $admin, 'assignee' => $elena, 'title' => 'Design dark navy sidebar and top navigation shell', 'priority' => 'high', 'status' => 'completed', 'start_offset' => -11, 'due_offset' => -6, 'completed_offset' => -7],
            ['team' => $productTeam, 'creator' => $elena, 'assignee' => $liam, 'title' => 'Build responsive task board and table toggle', 'priority' => 'high', 'status' => 'in_progress', 'start_offset' => -4, 'due_offset' => -1, 'completed_offset' => null], // Overdue
            ['team' => $productTeam, 'creator' => $elena, 'assignee' => $marcus, 'title' => 'Connect Axios interceptor for 401 token refresh/redirect', 'priority' => 'high', 'status' => 'completed', 'start_offset' => -7, 'due_offset' => -3, 'completed_offset' => -3],
            ['team' => $productTeam, 'creator' => $admin, 'assignee' => $liam, 'title' => 'Implement Recharts donut chart for task statuses', 'priority' => 'medium', 'status' => 'in_progress', 'start_offset' => -2, 'due_offset' => 2, 'completed_offset' => null],
            ['team' => $productTeam, 'creator' => $elena, 'assignee' => $elena, 'title' => 'Create priority and status badge component library', 'priority' => 'medium', 'status' => 'completed', 'start_offset' => -10, 'due_offset' => -5, 'completed_offset' => -5],
            ['team' => $productTeam, 'creator' => $elena, 'assignee' => $liam, 'title' => 'Add toast notifications for task updates', 'priority' => 'low', 'status' => 'todo', 'start_offset' => 0, 'due_offset' => 6, 'completed_offset' => null],
            ['team' => $productTeam, 'creator' => $admin, 'assignee' => $elena, 'title' => 'Refine mobile drawer animation on small viewports', 'priority' => 'low', 'status' => 'todo', 'start_offset' => -6, 'due_offset' => -2, 'completed_offset' => null], // Overdue
            ['team' => $productTeam, 'creator' => $elena, 'assignee' => $marcus, 'title' => 'Add empty state illustrations for My Tasks view', 'priority' => 'low', 'status' => 'completed', 'start_offset' => -9, 'due_offset' => -4, 'completed_offset' => -4],
            ['team' => $productTeam, 'creator' => $elena, 'assignee' => $liam, 'title' => 'Build create/edit task modal with inline validation', 'priority' => 'high', 'status' => 'in_progress', 'start_offset' => -1, 'due_offset' => 2, 'completed_offset' => null],
            ['team' => $productTeam, 'creator' => $admin, 'assignee' => $elena, 'title' => 'Add team member role selector in Team Details', 'priority' => 'medium', 'status' => 'todo', 'start_offset' => 0, 'due_offset' => 4, 'completed_offset' => null],
            ['team' => $productTeam, 'creator' => $elena, 'assignee' => null, 'title' => 'Review WCAG contrast on orange accent buttons', 'priority' => 'medium', 'status' => 'todo', 'start_offset' => 1, 'due_offset' => 7, 'completed_offset' => null],
            ['team' => $productTeam, 'creator' => $admin, 'assignee' => $liam, 'title' => 'Add 404 fallback page with quick navigation back', 'priority' => 'low', 'status' => 'completed', 'start_offset' => -8, 'due_offset' => -2, 'completed_offset' => -3],
        ];

        foreach ($taskDefinitions as $index => $item) {
            $createdAt = $today->copy()->addDays($item['start_offset']);
            $completedAt = $item['completed_offset'] !== null
                ? $today->copy()->addDays($item['completed_offset'])->setTime(16, 30)
                : null;

            $task = Task::create([
                'team_id' => $item['team']->id,
                'created_by' => $item['creator']->id,
                'assigned_to' => $item['assignee']?->id,
                'title' => $item['title'],
                'description' => sprintf(
                    'WorkZen seeded task #%d for %s.',
                    $index + 1,
                    $item['team']->name
                ),
                'priority' => $item['priority'],
                'status' => $item['status'],
                'start_date' => $today->copy()->addDays($item['start_offset'])->toDateString(),
                'due_date' => $today->copy()->addDays($item['due_offset'])->toDateString(),
                'completed_at' => $completedAt,
            ]);

            TaskActivity::create([
                'task_id' => $task->id,
                'user_id' => $item['creator']->id,
                'action' => 'created',
                'old_value' => null,
                'new_value' => $task->title,
                'created_at' => $createdAt->copy()->setTime(9, 15),
            ]);

            if ($item['status'] !== 'todo') {
                TaskActivity::create([
                    'task_id' => $task->id,
                    'user_id' => ($item['assignee'] ?? $item['creator'])->id,
                    'action' => 'status_changed',
                    'old_value' => 'todo',
                    'new_value' => $item['status'],
                    'created_at' => ($completedAt ?? $today->copy()->setTime(11, 0)),
                ]);
            }
        }
    }
}
