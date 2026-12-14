@extends('layout')
@section('title', $info['name'] ?? 'Név adatai')

@section('content')
    <a href="{{ route('names.index') }}">&laquo; Vissza a listához</a>
    <h1>{{ $info['name'] ?? 'Név adatai' }}</h1>

    <section>
        <h2>Leírás</h2>
        <p>{{ $info['description'] ?? 'Ehhez a névhez nincs leírás.' }}</p>
        <p><strong>Nem:</strong> {{ [1 => 'Férfi', 2 => 'Női', 3 => 'Uniszex'][$info['sex'] ?? 0] ?? '-' }}</p>
    </section>

    @foreach($errors as $error)
        <p class="error">{{ $error }}</p>
    @endforeach

    <section>
        <h2>Névnapok</h2>
        <ul>
            @forelse($days as $day)
                <li>{{ $day['hu'] ?? $day['iso'] ?? '-' }} @if($day['main'] ?? false) <strong>(fő névnap)</strong> @endif</li>
            @empty
                <li>Nincs megjeleníthető névnap.</li>
            @endforelse
        </ul>
    </section>

    <section>
        <h2>Statisztikai adatok</h2>
        @if(count($stats))
            <table>
                <thead><tr><th>Év</th><th>Első utónév (fő)</th><th>Második utónév (fő)</th></tr></thead>
                <tbody>
                    @foreach($stats as $stat)
                        <tr><td>{{ $stat['year'] ?? '-' }}</td><td>{{ $stat['first'] ?? '-' }}</td><td>{{ $stat['middle'] ?? '-' }}</td></tr>
                    @endforeach
                </tbody>
            </table>
        @else
            <p>Nincs megjeleníthető statisztika.</p>
        @endif
    </section>
@endsection
