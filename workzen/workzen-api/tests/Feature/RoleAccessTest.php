<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RoleAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_manage_users(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['name' => 'Existing Member']);

        Sanctum::actingAs($admin);

        // List users
        $this->getJson('/api/users')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data');

        // Create a user
        $createResponse = $this->postJson('/api/users', [
            'name' => 'New Team Member',
            'email' => 'newmember@workzen.dev',
            'password' => 'password123',
            'role' => 'member',
        ]);

        $createResponse->assertStatus(201)
            ->assertJsonPath('user.email', 'newmember@workzen.dev');

        $createdId = $createResponse->json('user.id');

        // Update user role
        $this->putJson("/api/users/{$createdId}", [
            'name' => 'Promoted Lead',
            'role' => 'admin',
        ])
            ->assertStatus(200)
            ->assertJsonPath('user.name', 'Promoted Lead')
            ->assertJsonPath('user.role', 'admin');

        // Delete another user
        $this->deleteJson("/api/users/{$member->id}")
            ->assertStatus(200);

        $this->assertDatabaseMissing('users', ['id' => $member->id]);
    }

    public function test_admin_cannot_delete_own_account(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $this->deleteJson("/api/users/{$admin->id}")
            ->assertStatus(403);

        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_member_is_forbidden_from_admin_user_endpoints(): void
    {
        $member = User::factory()->create();
        $otherUser = User::factory()->create();

        Sanctum::actingAs($member);

        $this->getJson('/api/users')->assertStatus(403);
        $this->getJson("/api/users/{$otherUser->id}")->assertStatus(403);
        $this->postJson('/api/users', [
            'name' => 'Unauthorized',
            'email' => 'unauth@workzen.dev',
            'password' => 'password123',
            'role' => 'admin',
        ])->assertStatus(403);
        $this->putJson("/api/users/{$otherUser->id}", ['name' => 'Hacked'])->assertStatus(403);
        $this->deleteJson("/api/users/{$otherUser->id}")->assertStatus(403);
    }

    public function test_user_policy_allows_viewing_self_but_forbids_viewing_others_for_members(): void
    {
        $member = User::factory()->create();
        $other = User::factory()->create();

        $this->assertTrue($member->can('view', $member));
        $this->assertFalse($member->can('view', $other));
        $this->assertFalse($member->can('viewAny', User::class));
    }
}
