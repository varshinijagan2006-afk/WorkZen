<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_role_always_defaults_to_member(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Jordan Lee',
            'email' => 'jordan@workzen.dev',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'role' => 'admin', // Attempt privilege escalation; must be ignored.
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'user' => ['id', 'name', 'email', 'role', 'avatar', 'created_at'],
                'token',
            ])
            ->assertJsonPath('user.email', 'jordan@workzen.dev')
            ->assertJsonPath('user.role', 'member');

        $user = User::where('email', 'jordan@workzen.dev')->firstOrFail();
        $this->assertSame('member', $user->role);
        $this->assertTrue(Hash::check('secret123', $user->password));
    }

    public function test_register_validation_returns_422_json(): void
    {
        User::factory()->create(['email' => 'taken@workzen.dev']);

        $response = $this->postJson('/api/auth/register', [
            'name' => '',
            'email' => 'taken@workzen.dev',
            'password' => 'short',
            'password_confirmation' => 'mismatch',
        ]);

        $response->assertStatus(422)
            ->assertJsonStructure(['message', 'errors' => ['name', 'email', 'password']]);
    }

    public function test_user_can_login_with_valid_credentials(): void
    {
        User::factory()->create([
            'email' => 'priya@workzen.dev',
            'password' => Hash::make('password123'),
            'role' => 'member',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'priya@workzen.dev',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['message', 'user', 'token'])
            ->assertJsonPath('user.email', 'priya@workzen.dev');
    }

    public function test_login_fails_with_invalid_credentials(): void
    {
        User::factory()->create([
            'email' => 'priya@workzen.dev',
            'password' => Hash::make('password123'),
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'priya@workzen.dev',
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(401)
            ->assertJson(['message' => 'Invalid email or password.']);
    }

    public function test_login_is_rate_limited_after_five_attempts(): void
    {
        User::factory()->create([
            'email' => 'ratelimit@workzen.dev',
            'password' => Hash::make('password123'),
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => 'ratelimit@workzen.dev',
                'password' => 'wrong-password',
            ])->assertStatus(401);
        }

        $this->postJson('/api/auth/login', [
            'email' => 'ratelimit@workzen.dev',
            'password' => 'wrong-password',
        ])->assertStatus(429)
            ->assertJson(['message' => 'Too many attempts. Please try again later.']);
    }

    public function test_unauthenticated_requests_return_401_json(): void
    {
        $this->getJson('/api/auth/me')
            ->assertStatus(401)
            ->assertJson(['message' => 'Unauthenticated.']);
    }

    public function test_authenticated_user_can_fetch_me_and_update_profile(): void
    {
        $user = User::factory()->create([
            'name' => 'Old Name',
            'email' => 'member@workzen.dev',
            'role' => 'member',
        ]);

        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertStatus(200)
            ->assertJsonPath('user.email', 'member@workzen.dev');

        $this->withToken($token)
            ->putJson('/api/auth/profile', [
                'name' => 'New Name',
                'email' => 'updated@workzen.dev',
                'password' => 'newpass123',
                'password_confirmation' => 'newpass123',
                'role' => 'admin', // Should be ignored.
            ])
            ->assertStatus(200)
            ->assertJsonPath('user.name', 'New Name')
            ->assertJsonPath('user.email', 'updated@workzen.dev')
            ->assertJsonPath('user.role', 'member');

        $user->refresh();
        $this->assertTrue(Hash::check('newpass123', $user->password));
        $this->assertSame('member', $user->role);
    }

    public function test_user_can_logout_and_revoke_current_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/auth/logout')
            ->assertStatus(200)
            ->assertJson(['message' => 'Logged out successfully.']);

        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Reset resolved auth guards in the test process before re-using the revoked token.
        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertStatus(401);
    }
}
