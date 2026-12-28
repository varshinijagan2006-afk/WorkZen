<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BootstrapAdminCommandTest extends TestCase
{
    use RefreshDatabase {
        refreshDatabase as refreshDatabaseUsingTrait;
    }

    private array $originalEnvironment = [];

    protected function setUp(): void
    {
        foreach (['BOOTSTRAP_ADMIN_NAME', 'BOOTSTRAP_ADMIN_EMAIL', 'BOOTSTRAP_ADMIN_PASSWORD'] as $key) {
            $this->originalEnvironment[$key] = getenv($key);
        }

        parent::setUp();
    }

    protected function tearDown(): void
    {
        foreach ($this->originalEnvironment as $key => $value) {
            $this->setEnvironmentValue($key, $value === false ? null : $value);
        }

        parent::tearDown();
    }

    public function refreshDatabase(): void
    {
        config([
            'database.default' => 'sqlite',
            'database.connections.sqlite.database' => ':memory:',
        ]);
        DB::purge('sqlite');

        $this->refreshDatabaseUsingTrait();
    }

    public function test_it_creates_the_first_admin_and_does_not_print_credentials(): void
    {
        $this->setBootstrapEnvironment();

        $exitCode = Artisan::call('workzen:bootstrap-admin');
        $output = Artisan::output();

        $this->assertSame(Command::SUCCESS, $exitCode);
        $this->assertStringContainsString('Admin account created successfully.', $output);
        $this->assertOutputDoesNotExposeBootstrapValues($output);

        $admin = User::where('email', 'first-admin@example.test')->firstOrFail();
        $this->assertSame('admin', $admin->role);
        $this->assertTrue(Hash::check('Secure-Initial-Admin-2026!', $admin->password));
    }

    public function test_it_refuses_to_create_an_admin_when_one_already_exists(): void
    {
        $this->setBootstrapEnvironment();
        User::factory()->admin()->create();

        $exitCode = Artisan::call('workzen:bootstrap-admin');
        $output = Artisan::output();

        $this->assertSame(Command::FAILURE, $exitCode);
        $this->assertStringContainsString('an admin account already exists', $output);
        $this->assertSame(1, User::where('role', 'admin')->count());
        $this->assertOutputDoesNotExposeBootstrapValues($output);
    }

    public function test_it_refuses_to_promote_or_overwrite_a_member_with_the_same_email(): void
    {
        $this->setBootstrapEnvironment();
        $member = User::factory()->create([
            'name' => 'Existing Member',
            'email' => 'first-admin@example.test',
            'password' => Hash::make('Existing-Member-Password-1!'),
            'role' => 'member',
        ]);

        $exitCode = Artisan::call('workzen:bootstrap-admin');
        $output = Artisan::output();

        $this->assertSame(Command::FAILURE, $exitCode);
        $this->assertStringContainsString('configured email is already in use', $output);
        $this->assertSame('member', $member->fresh()->role);
        $this->assertTrue(Hash::check('Existing-Member-Password-1!', $member->fresh()->password));
        $this->assertOutputDoesNotExposeBootstrapValues($output);
    }

    private function setBootstrapEnvironment(): void
    {
        $this->setEnvironmentValue('BOOTSTRAP_ADMIN_NAME', 'Private Bootstrap Name');
        $this->setEnvironmentValue('BOOTSTRAP_ADMIN_EMAIL', 'first-admin@example.test');
        $this->setEnvironmentValue('BOOTSTRAP_ADMIN_PASSWORD', 'Secure-Initial-Admin-2026!');
    }

    private function assertOutputDoesNotExposeBootstrapValues(string $output): void
    {
        foreach (['Private Bootstrap Name', 'first-admin@example.test', 'Secure-Initial-Admin-2026!'] as $value) {
            $this->assertStringNotContainsString($value, $output);
        }
    }

    private function setEnvironmentValue(string $key, ?string $value): void
    {
        if ($value === null) {
            putenv($key);
            unset($_ENV[$key], $_SERVER[$key]);

            return;
        }

        putenv("$key=$value");
        $_ENV[$key] = $value;
        $_SERVER[$key] = $value;
    }
}
