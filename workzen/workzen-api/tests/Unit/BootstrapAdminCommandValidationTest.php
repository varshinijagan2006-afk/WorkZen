<?php

namespace Tests\Unit;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class BootstrapAdminCommandValidationTest extends TestCase
{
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

    public function test_it_rejects_missing_values_without_exposing_environment_values(): void
    {
        $this->setEnvironmentValue('BOOTSTRAP_ADMIN_NAME', 'Secret Admin Name');
        $this->setEnvironmentValue('BOOTSTRAP_ADMIN_EMAIL', null);
        $this->setEnvironmentValue('BOOTSTRAP_ADMIN_PASSWORD', 'Secret-Password-Value-123!');

        $exitCode = Artisan::call('workzen:bootstrap-admin');
        $output = Artisan::output();

        $this->assertSame(Command::FAILURE, $exitCode);
        $this->assertStringContainsString('configuration is missing or invalid', $output);
        $this->assertStringNotContainsString('Secret Admin Name', $output);
        $this->assertStringNotContainsString('Secret-Password-Value-123!', $output);
    }

    public function test_it_rejects_short_or_weak_passwords_without_printing_them(): void
    {
        $this->setEnvironmentValue('BOOTSTRAP_ADMIN_NAME', 'Secret Admin Name');
        $this->setEnvironmentValue('BOOTSTRAP_ADMIN_EMAIL', 'secret-admin@example.test');

        foreach (['Short1!', 'weak-password'] as $password) {
            $this->setEnvironmentValue('BOOTSTRAP_ADMIN_PASSWORD', $password);

            $exitCode = Artisan::call('workzen:bootstrap-admin');
            $output = Artisan::output();

            $this->assertSame(Command::FAILURE, $exitCode);
            $this->assertStringContainsString('configuration is missing or invalid', $output);
            $this->assertStringNotContainsString('Secret Admin Name', $output);
            $this->assertStringNotContainsString('secret-admin@example.test', $output);
            $this->assertStringNotContainsString($password, $output);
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
