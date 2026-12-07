const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const { CLIENT_ID, API_KEY, PORT = 3000 } = process.env;

if (!CLIENT_ID || !API_KEY) {
    console.error('Add meg a CLIENT_ID és az API_KEY értékét az .env fájlban.');
    process.exit(1);
}

const files = {
    '/': ['index.html', 'text/html'],
    '/style.css': ['style.css', 'text/css'],
    '/app.js': ['app.js', 'text/javascript']
};

function json(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
}

createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (req.method !== 'GET') {
        return json(res, 405, { error: 'Csak GET kérés küldhető.' });
    }

    if (Object.hasOwn(files, url.pathname)) {
        const [file, type] = files[url.pathname];
        res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
        return res.end(readFileSync(join(__dirname, 'public', file)));
    }

    if (!/^\/api\/(names|search|stats|(names|namedays|name-forms)\/[^/]+)$/.test(url.pathname)) {
        return json(res, 404, { error: 'Az oldal nem található.' });
    }

    try {
        const upstream = await fetch('https://magyarnevek.hu/api/v1/' + url.pathname.slice(5) + url.search, {
            headers: { 'x-client-id': CLIENT_ID, 'x-api-key': API_KEY },
            redirect: 'error',
            signal: AbortSignal.timeout(10000)
        });

        if (!upstream.ok) {
            const messages = {
                400: 'Ellenőrizd a megadott szűrőket.',
                401: 'Az API elutasította a hitelesítő adatokat.',
                403: 'Az API elutasította a hozzáférést.',
                404: 'Nincs ilyen név vagy nincs hozzá adat.',
                429: 'Túl sok lekérés. Próbáld újra egy perc múlva.'
            };
            return json(res, upstream.status, { error: messages[upstream.status] || 'Hibát jelzett az API.' });
        }

        return json(res, 200, await upstream.json());
    } catch {
        return json(res, 502, { error: 'A magyarnevek.hu API jelenleg nem érhető el.' });
    }
}).listen(Number(PORT), '127.0.0.1', () => {
    console.log('http://127.0.0.1:' + PORT);
});
