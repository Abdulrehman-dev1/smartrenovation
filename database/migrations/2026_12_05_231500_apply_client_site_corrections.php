<?php

use App\Support\ClientSiteCorrections;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Replace Juby's phone, the stray "Our" in the reviews heading, and public "studio" wording.
     */
    public function up(): void
    {
        ClientSiteCorrections::apply();
    }

    public function down(): void
    {
        // Content correction. Leave the CRM number and cleaned copy in place.
    }
};
