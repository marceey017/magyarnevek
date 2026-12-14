<?php

namespace App\Providers;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Http::macro('namesApi', function () {
            return Http::baseUrl(config('services.names.url'))
                ->acceptJson()
                ->withHeaders([
                    'x-client-id' => config('services.names.id'),
                    'x-api-key' => config('services.names.key'),
                ])
                ->timeout(12);
        });
    }
}
