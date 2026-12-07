const byId = id => document.getElementById(id);
const tabs = document.querySelectorAll('nav button');
const nameList = byId('name-list');
const statsTable = byId('stats-table');
const pagination = byId('pagination');
const previous = byId('previous');
const next = byId('next');
const status = byId('status');
const details = byId('name-details');
const detailsTitle = byId('details-title');
const detailsContent = byId('details-content');
const sexes = { 1: 'Férfi', 2: 'Női', 3: 'Uniszex' };
const titles = { names: 'Nevek', search: 'Találatok', stats: 'Névstatisztika' };

let view = 'names';
let filters = new URLSearchParams();
let tokens = [''];
let page = 0;
let listRequest;
let nameRequest;

async function get(path, params, signal) {
    const query = params.toString();
    const response = await fetch('/api/' + path + (query ? '?' + query : ''), { signal });
    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data.error);
        error.status = response.status;
        throw error;
    }
    return data;
}

function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value ?? '–';
    return node;
}

function nameButton(name) {
    const button = element('button', name);
    button.type = 'button';
    button.addEventListener('click', () => openName(name, false, button));

    const item = document.createElement('li');
    item.append(button);
    return item;
}

function renderStats(rows) {
    const body = statsTable.tBodies[0];
    body.replaceChildren();

    for (const row of rows) {
        const tr = body.insertRow();
        for (const value of [row.name, row.year, row.first, row.middle, sexes[row.sex]]) {
            tr.append(element('td', value));
        }
    }

    statsTable.hidden = rows.length === 0;
}

async function loadPage(target, showExact = false) {
    listRequest?.abort();
    nameRequest?.abort();
    const { signal } = listRequest = new AbortController();
    const params = new URLSearchParams(filters);

    if (tokens[target]) params.set('pageToken', tokens[target]);

    status.textContent = 'Betöltés…';
    nameList.replaceChildren();
    details.hidden = true;
    statsTable.hidden = true;
    pagination.hidden = true;

    if (view === 'search' && !filters.size) {
        status.textContent = 'Adj meg egy keresőszót vagy legalább egy szűrőt.';
        return;
    }

    try {
        const result = await get(view, params, signal);
        if (signal.aborted) return;

        status.textContent = result.data.length ? '' : 'Nincs találat.';
        if (view === 'stats') {
            renderStats(result.data);
            return;
        }

        page = target;
        tokens[page + 1] = result.nextPageToken || '';
        nameList.replaceChildren(...result.data.map(row => nameButton(row.name)));
        byId('page').textContent = (page + 1) + '. oldal';
        previous.disabled = page === 0;
        next.disabled = !tokens[page + 1];
        pagination.hidden = previous.disabled && next.disabled;

        const query = filters.get('q');
        if (showExact && query) {
            const lower = query.toLocaleLowerCase('hu');
            const exact = result.data.find(row => row.name.toLocaleLowerCase('hu') === lower);
            const candidate = exact?.name || lower[0].toLocaleUpperCase('hu') + lower.slice(1);
            if (exact || filters.size === 1) openName(candidate, true);
        }
    } catch (error) {
        if (!signal.aborted) status.textContent = error.message;
    }
}

function addRow(list, label, value) {
    if (value == null || value === '') return;
    list.append(element('dt', label), element('dd', value));
}

function renderDetails(name, days, forms) {
    const list = document.createElement('dl');
    addRow(list, 'Nem', sexes[name.sex]);
    addRow(list, 'Kiejtés', name.phonetic);
    addRow(list, 'Anyakönyvezhető', name.certificate == null ? null : name.certificate ? 'Igen' : 'Nem');
    addRow(list, 'Eredetcsoport', name.group);
    detailsContent.replaceChildren(list);

    if (name.description) detailsContent.append(element('h3', 'Leírás'), element('p', name.description));
    if (name.descriptionEnglish) {
        const english = element('p', name.descriptionEnglish);
        english.lang = 'en';
        detailsContent.append(element('h3', 'Angol leírás'), english);
    }

    detailsContent.append(element('h3', 'Névnapok'));
    if (days.status === 'fulfilled' && days.value.dates.length) {
        const dates = document.createElement('ul');
        for (const date of days.value.dates) {
            const text = date.hu + ' (' + date.en + ', ' + date.iso + ')' + (date.main ? ' – fő névnap' : '');
            dates.append(element('li', text));
        }
        detailsContent.append(dates);
    } else {
        detailsContent.append(element('p', days.reason?.message || 'Nincs névnap.'));
    }

    detailsContent.append(element('h3', 'Történelmi névformák'));
    const variants = document.createElement('dl');
    if (forms.status === 'fulfilled') {
        const { latin, cyrillic, greek } = forms.value.forms;
        addRow(variants, 'Latin', latin?.join(', '));
        addRow(variants, 'Cirill', cyrillic?.join(', '));
        addRow(variants, 'Görög', greek?.join(', '));
    }
    detailsContent.append(variants.childElementCount ? variants : element('p', forms.reason?.message || 'Nincs történelmi névforma.'));
}

async function openName(name, automatic, button) {
    nameRequest?.abort();
    const { signal } = nameRequest = new AbortController();
    const segment = encodeURIComponent(name);
    let nameData;

    if (!automatic) {
        for (const selected of nameList.querySelectorAll('[aria-current]')) selected.removeAttribute('aria-current');
        button.setAttribute('aria-current', 'true');
        detailsTitle.textContent = name;
        detailsContent.replaceChildren(element('p', 'Betöltés…'));
        details.hidden = false;
        detailsTitle.tabIndex = -1;
        detailsTitle.focus();
    }

    try {
        nameData = await get('names/' + segment, new URLSearchParams({ fields: '*' }), signal);
    } catch (error) {
        if (signal.aborted || (automatic && error.status === 404)) return;
        detailsTitle.textContent = name;
        detailsContent.replaceChildren(element('p', error.message));
        details.hidden = false;
        return;
    }

    const [days, forms] = await Promise.allSettled([
        get('namedays/' + segment, new URLSearchParams(), signal),
        get('name-forms/' + segment, new URLSearchParams(), signal)
    ]);
    if (signal.aborted) return;

    detailsTitle.textContent = nameData.name;
    renderDetails(nameData, days, forms);
    details.hidden = false;
}

function applyFilters() {
    filters = new URLSearchParams();
    for (const [key, value] of new FormData(byId(view))) {
        if (value.trim()) filters.set(key, value.trim());
    }
    tokens = [''];
    loadPage(0, view === 'search');
}

for (const tab of tabs) {
    tab.addEventListener('click', () => {
        if (view === tab.value) return;
        document.querySelector('nav [aria-current]').removeAttribute('aria-current');
        byId(view).hidden = true;
        view = tab.value;
        byId(view).hidden = false;
        tab.setAttribute('aria-current', 'true');
        byId('results-title').textContent = titles[view];
        applyFilters();
    });

    byId(tab.value).addEventListener('submit', event => {
        event.preventDefault();
        applyFilters();
    });
}

previous.addEventListener('click', () => loadPage(page - 1));
next.addEventListener('click', () => loadPage(page + 1));
applyFilters();
