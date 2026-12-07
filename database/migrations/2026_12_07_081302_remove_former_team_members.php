<?php

use App\Support\FormerTeamMembers;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Drop Nicola Spessato and Albina Dinislamova from a stored About page team.
     */
    public function up(): void
    {
        FormerTeamMembers::apply();
    }

    public function down(): void
    {
        // They have left. Leave them off the public team.
    }
};
