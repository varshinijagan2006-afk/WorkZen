<?php

namespace Tests\Feature;

use Tests\TestCase;

class ExampleTest extends TestCase
{
    /**
     * Verify the API root and health endpoint respond with WorkZen JSON.
     */
    public function test_the_application_returns_a_successful_response(): void
    {
        $this->getJson('/')
            ->assertStatus(200)
            ->assertJson([
                'app' => 'WorkZen',
                'status' => 'running',
            ]);

        $this->getJson('/api/health')
            ->assertStatus(200)
            ->assertJson([
                'status' => 'ok',
                'app' => 'WorkZen',
            ]);
    }
}
