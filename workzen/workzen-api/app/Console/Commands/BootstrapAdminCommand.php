<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;
use Throwable;

class BootstrapAdminCommand extends Command
{
    protected $signature = 'workzen:bootstrap-admin';

    protected $description = 'Create the first WorkZen administrator from bootstrap environment values.';

    public function handle(): int
    {
        $values = [
            'name' => env('BOOTSTRAP_ADMIN_NAME'),
            'email' => env('BOOTSTRAP_ADMIN_EMAIL'),
            'password' => env('BOOTSTRAP_ADMIN_PASSWORD'),
        ];

        $validator = Validator::make($values, [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => [
                'required',
                'string',
                Password::min(12)->mixedCase()->numbers()->symbols(),
            ],
        ]);

        if ($validator->fails()) {
            $this->error('Admin bootstrap refused: configuration is missing or invalid.');

            return self::FAILURE;
        }

        $name = $values['name'];
        $email = $values['email'];
        $password = $values['password'];
        $connection = null;
        $lockAcquired = false;
        $outcome = null;

        try {
            $connection = DB::connection();

            if ($connection->getDriverName() === 'mysql') {
                $database = (string) config('database.connections.mysql.database');
                $lockName = 'workzen-admin-bootstrap-'.substr(hash('sha256', $database), 0, 40);
                $lockResult = $connection->selectOne('SELECT GET_LOCK(?, 10) AS acquired', [$lockName]);
                $lockAcquired = (int) ($lockResult->acquired ?? 0) === 1;

                if (! $lockAcquired) {
                    $outcome = 'lock_unavailable';
                }
            }

            if ($outcome === null) {
                $outcome = $connection->transaction(function () use ($name, $email, $password) {
                    if (User::query()->where('role', 'admin')->exists()) {
                        return 'admin_exists';
                    }

                    if (User::query()->where('email', $email)->exists()) {
                        return 'email_exists';
                    }

                    User::create([
                        'name' => $name,
                        'email' => $email,
                        'password' => Hash::make($password),
                        'role' => 'admin',
                    ]);

                    return 'created';
                });
            }
        } catch (Throwable) {
            $outcome = 'database_failure';
        } finally {
            if ($lockAcquired && $connection !== null) {
                try {
                    $database = (string) config('database.connections.mysql.database');
                    $lockName = 'workzen-admin-bootstrap-'.substr(hash('sha256', $database), 0, 40);
                    $releaseResult = $connection->selectOne('SELECT RELEASE_LOCK(?) AS released', [$lockName]);

                    if ((int) ($releaseResult->released ?? 0) !== 1) {
                        $outcome = 'database_failure';
                    }
                } catch (Throwable) {
                    $outcome = 'database_failure';
                }
            }
        }

        if ($outcome === 'created') {
            $this->info('Admin account created successfully.');

            return self::SUCCESS;
        }

        if ($outcome === 'admin_exists') {
            $this->error('Admin bootstrap refused: an admin account already exists.');

            return self::FAILURE;
        }

        if ($outcome === 'email_exists') {
            $this->error('Admin bootstrap refused: the configured email is already in use.');

            return self::FAILURE;
        }

        if ($outcome === 'lock_unavailable') {
            $this->error('Admin bootstrap failed: could not safely acquire the bootstrap lock.');

            return self::FAILURE;
        }

        $this->error('Admin bootstrap failed: database details suppressed.');

        return self::FAILURE;
    }
}
