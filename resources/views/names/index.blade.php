@extends('layout')

@section('content')
    <h1>Keresztnevek listája</h1>
    <form action="{{ route('names.index') }}" method="GET" class="search">
        <input type="search" name="search" placeholder="Név keresése..." value="{{ $search }}" maxlength="100">
        <button type="submit">Keresés</button>
        @if($search !== '')
            <a href="{{ route('names.index') }}">Összes név</a>
        @endif
    </form>

    @if($error)
        <p class="error">{{ $error }}</p>
    @elseif(count($names) === 0)
        <p>Nincs találat.</p>
    @else
        <table>
            <thead>
                <tr><th>Név</th><th>Nem</th><th>Részletek</th></tr>
            </thead>
            <tbody>
                @foreach($names as $item)
                    <tr>
                        <td>{{ $item['name'] }}</td>
                        <td>{{ [1 => 'Férfi', 2 => 'Női', 3 => 'Uniszex'][$item['sex'] ?? 0] ?? '-' }}</td>
                        <td><a href="{{ route('names.show', ['name' => $item['name']]) }}">Megnyitás</a></td>
                    </tr>
                @endforeach
            </tbody>
        </table>
        <div class="pagination">
            @if($token)
                <a href="{{ route('names.index', ['search' => $search]) }}">Első oldal</a>
            @endif
            @if($nextPageToken)
                <a href="{{ route('names.index', ['search' => $search, 'pageToken' => $nextPageToken]) }}">Következő oldal &raquo;</a>
            @endif
        </div>
    @endif
@endsection
