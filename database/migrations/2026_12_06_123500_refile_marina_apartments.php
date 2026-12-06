<?php

use App\Support\ApartmentProjectCorrections;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Marina Heights and Marina Park Island are apartments, not villas.
     */
    public function up(): void
    {
        ApartmentProjectCorrections::apply();
    }

    public function down(): void
    {
        // Content correction. Leave the apartment category and cleaned titles in place.
    }
};
