<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the team_members pivot table linking users to teams with a team role.
     */
    public function up(): void
    {
        Schema::create('team_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')
                ->constrained('teams')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->enum('role', ['lead', 'member'])->default('member');
            $table->timestamps();

            // Prevent adding the same user to the same team twice.
            $table->unique(['team_id', 'user_id']);
        });
    }

    /**
     * Drop the team_members table.
     */
    public function down(): void
    {
        Schema::dropIfExists('team_members');
    }
};
