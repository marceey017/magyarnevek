<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\ConnectionException;

class NameController extends Controller
{
    private function getData($path, $parameters = [])
    {
        if (!config('services.names.key')) {
            throw new \RuntimeException('Az API-kulcs nincs beállítva a .env fájlban.');
        }

        try {
            $response = Http::namesApi()->get($path, $parameters);
        } catch (ConnectionException $e) {
            throw new \RuntimeException('Nem sikerült kapcsolódni az API-hoz.');
        }

        if ($response->status() == 404) {
            throw new \RuntimeException('A név nem található.');
        }
        if ($response->status() == 401 || $response->status() == 403) {
            throw new \RuntimeException('Az API elutasította a hozzáférést.');
        }
        if ($response->status() == 429) {
            throw new \RuntimeException('Túl sok lekérdezés. Próbáld újra később.');
        }
        if ($response->failed() || !is_array($response->json())) {
            throw new \RuntimeException('Hiba történt a lekérdezés során.');
        }

        return $response->json();
    }

    public function index(Request $request)
    {
        $request->validate([
            'search' => 'nullable|string|max:100',
            'pageToken' => 'nullable|string|max:2000',
        ]);

        $search = trim($request->input('search') ?? '');
        $token = $request->input('pageToken', '');
        $parameters = ['fields' => 'name,sex', 'limit' => 20];

        if ($search !== '') {
            $parameters['search'] = $search;
        }
        if ($token) {
            $parameters['pageToken'] = $token;
        }

        $names = [];
        $nextPageToken = null;
        $error = null;

        try {
            $result = $this->getData('/names', $parameters);
            $names = $result['data'] ?? [];
            $nextPageToken = $result['nextPageToken'] ?? null;
        } catch (\RuntimeException $e) {
            $error = $e->getMessage();
        }

        return view('names.index', compact('names', 'search', 'token', 'nextPageToken', 'error'));
    }

    public function show($name)
    {
        $encoded = rawurlencode($name);
        $days = [];
        $stats = [];
        $errors = [];

        try {
            $info = $this->getData('/names/'.$encoded, ['fields' => '*']);
        } catch (\RuntimeException $e) {
            return redirect()->route('names.index')->with('error', $e->getMessage());
        }

        try {
            $days = $this->getData('/namedays/'.$encoded)['dates'] ?? [];
        } catch (\RuntimeException $e) {
            $errors[] = 'Névnapok: '.$e->getMessage();
        }

        try {
            $stats = $this->getData('/stats', ['name' => $info['name'] ?? $name, 'limit' => 20])['data'] ?? [];
        } catch (\RuntimeException $e) {
            $errors[] = 'Statisztika: '.$e->getMessage();
        }

        return view('names.show', compact('info', 'days', 'stats', 'errors'));
    }
}
