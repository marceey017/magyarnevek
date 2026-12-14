<!DOCTYPE html>
<html lang="hu">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'Magyar nevek')</title>
    <link rel="stylesheet" href="{{ asset('style.css') }}">
</head>
<body>
    <header>
        <div class="container">
            <a href="{{ route('names.index') }}">Magyar keresztnevek</a>
        </div>
    </header>
    <main class="container">
        @if(session('error'))
            <p class="error">{{ session('error') }}</p>
        @endif
        @yield('content')
    </main>
    <footer>Adatok: <a href="https://magyarnevek.hu/">magyarnevek.hu</a></footer>
</body>
</html>
