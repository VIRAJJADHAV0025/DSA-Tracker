const $ = id => document.getElementById(id);
let data, state = {}, noteId, busy = false;
const opened = new Set([1]);
const due = e => e.done && !e.revised && e.date && Date.now() - Date.parse(e.date) >= 604800000;
const entry = id => state[id] || { done: false, revised: false, note: '', date: '' };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plan = [
    'Basics & Math, Arrays (first half)',
    'Arrays (rest), Strings',
    'Hashing, Two Pointers & Sliding Window',
    'Sorting & Binary Search + revise weeks 1–3',
    'Recursion & Backtracking, Linked List (start)',
    'Linked List (rest), Stack & Queue',
    'Binary Trees, BST',
    'Heaps, Greedy + revise weeks 5–7',
    'Graphs: BFS, DFS, grids, topo sort',
    'Graphs: Union-Find, Dijkstra, MST + start DP',
    'Dynamic Programming',
    'Tries & Bits + re-solve every ★ + mock tests'
];
$('plan').innerHTML = plan.map((x, i) => `<li>Week ${i + 1} — ${esc(x)}</li>`).join('');
const native = () => window.Capacitor?.isNativePlatform?.();
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseDay = s => new Date(s + 'T00:00:00');
const diff = (a, b) => Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);
$('start').value = localStorage.start || dayKey(new Date());
$('reminder').value = localStorage.reminder || '09:00';
let month = new Date();
month.setDate(1);
let selected = dayKey(new Date());
const ranges = [
    [1, 18],
    [19, 37],
    [38, 57],
    [58, 70],
    [71, 88],
    [89, 106],
    [107, 129],
    [130, 144],
    [145, 154],
    [155, 169],
    [170, 181],
    [182, 191]
];
function scheduled(d) {
    let offset = diff(d, parseDay($('start').value));
    if (offset < 0 || offset >= 84)
        return [];
    let [a, b] = ranges[Math.floor(offset / 7)], i = offset % 7, n = b - a + 1;
    return data.problems.filter(p => p.id >= a + Math.floor(i * n / 7) && p.id < a + Math.floor((i + 1) * n / 7));
}
function calendar() {
    if (!data)
        return;
    $('month').textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    let html = [
        'S',
        'M',
        'T',
        'W',
        'T',
        'F',
        'S'
    ].map(x => `<small style="text-align:center">${x}</small>`).join('') + '<span></span>'.repeat(month.getDay());
    for (let i = 1; i <= new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(); i++) {
        let d = new Date(month.getFullYear(), month.getMonth(), i), k = dayKey(d), ps = scheduled(d), n = ps.filter(p => entry(p.id).done).length;
        html += `<button data-day="${k}" style="padding:8px 0;${k === selected ? 'outline:2px solid var(--accent);' : ''}${ps.length ? 'background:' + (n === ps.length ? '#16835b' : n ? '#a66c15' : 'var(--card)') + ';' : ''}">${i}<br><small>${ps.length ? n + '/' + ps.length : '–'}</small></button>`;
    }
    $('calendar').innerHTML = html;
    let ps = scheduled(parseDay(selected));
    $('dayDetails').innerHTML = esc(selected) + ' · ' + (ps.length ? ps.map(p => `<a href="${esc(p.url)}" target="_blank">${entry(p.id).done ? '✓ ' : ''}${esc(p.name)}</a>`).join(' · ') : 'No scheduled problems');
}
$('calendar').onclick = e => {
    let b = e.target.closest('[data-day]');
    if (b) {
        selected = b.dataset.day;
        calendar();
    }
};
$('prev').onclick = () => {
    month.setMonth(month.getMonth() - 1);
    calendar();
};
$('next').onclick = () => {
    month.setMonth(month.getMonth() + 1);
    calendar();
};
$('start').onchange = () => {
    if (!$('start').value)
        return;
    localStorage.start = $('start').value;
    calendar();
};
$('notify').onclick = async () => {
    try {
        if (!native())
            throw Error('Daily background reminders are available in the Android APK.');
        let plugin = window.Capacitor.Plugins.LocalNotifications;
        let perm = await plugin.requestPermissions();
        if (perm.display !== 'granted')
            throw Error('Notification permission denied');
        let [hour, minute] = $('reminder').value.split(':').map(Number);
        await plugin.cancel({ notifications: [{ id: 1 }] });
        await plugin.schedule({ notifications: [{ id: 1, title: 'DSA practice', body: 'Open DSA Track and complete today’s study plan.', schedule: { on: { hour, minute }, allowWhileIdle: true } }] });
        localStorage.reminder = $('reminder').value;
        $('reminderStatus').textContent = 'Daily reminder scheduled.';
    }
    catch (e) {
        $('reminderStatus').textContent = e.message;
    }
};
function render() {
    calendar();
    let ps = data.problems, done = ps.filter(p => entry(p.id).done).length, star = ps.filter(p => p.star && entry(p.id).done).length, rev = ps.filter(p => entry(p.id).revised).length, d = ps.filter(p => due(entry(p.id))).length;
    $('stats').innerHTML = [['Overall progress', `${done}/191`, done, 191], ['Must-do solved', `${star}/92`, star, 92], ['Revised', rev, rev, 191], ['Revision due', d, null, null]].map(([label, n, v, max]) => `<div class="card"><div class="muted">${label}</div><div class="metric">${n}</div>${max ? `<progress value="${v}" max="${max}"></progress>` : '<span class="muted">After 7 days</span>'}</div>`).join('');
    let q = $('search').value.toLowerCase(), level = $('level').value, status = $('status').value, filter = q || level || status || $('stars').checked;
    let html = '';
    for (let t of data.topics) {
        let all = ps.filter(p => p.topic === t.id), n = all.filter(p => entry(p.id).done).length, shown = all.filter(p => {
            let e = entry(p.id);
            return (!q || (p.name + ' ' + p.pattern).toLowerCase().includes(q)) && (!level || p.level === level) && (!$('stars').checked || p.star) && (!status || ({ pending: !e.done, done: e.done, due: due(e), revised: e.revised })[status]);
        });
        if (!shown.length)
            continue;
        html += `<details data-topic="${t.id}" ${opened.has(t.id) || filter ? 'open' : ''}><summary>${esc(t.name)} <span class="count">${esc(t.week)} · ${n}/${all.length}</span><progress value="${n}" max="${all.length}"></progress></summary>` + shown.map(p => {
            let e = entry(p.id);
            return `<div class="row"><input aria-label="Solved ${esc(p.name)}" title="Solved" type="checkbox" data-id="${p.id}" data-field="done" ${e.done ? 'checked' : ''}><div><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${p.id}. ${esc(p.name)} ↗</a> ${p.star ? '<span class="star">★</span>' : ''}${due(e) ? '<small class="star"> · Due</small>' : ''}</div><span class="pattern muted">${esc(p.pattern)}</span><span class="tag ${p.level}">${p.level}</span><label class="rev" title="Revised"><input aria-label="Revised ${esc(p.name)}" type="checkbox" data-id="${p.id}" data-field="revised" ${e.revised ? 'checked' : ''} ${!e.done ? 'disabled' : ''}> <small>Rev</small></label><button class="note" data-note="${p.id}">${e.note ? 'Edit note' : 'Note'}</button></div>`;
        }).join('') + '</details>';
    }
    $('topics').innerHTML = html || '<p>No matching problems.</p>';
    document.querySelectorAll('details[data-topic]').forEach(el => el.querySelector('summary').onclick = () => {
        if (el.open)
            opened.delete(+el.dataset.topic);
        else
            opened.add(+el.dataset.topic);
    });
}
async function save(id, e) {
    if (busy) {
        render();
        return false;
    }
    busy = true;
    try {
        if (native()) {
            let old = entry(id);
            e.date = e.done ? (old.done ? old.date : new Date().toISOString()) : '';
            if (!e.done)
                e.revised = false;
            let next = { ...state, [id]: e };
            localStorage.setItem('dsaProgress', JSON.stringify(next));
            state = next;
            return true;
        }
        let r = await fetch('/api/progress', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, entry: e }) });
        if (!r.ok)
            throw Error('Could not save progress');
        state[id] = await r.json();
        $('error').textContent = '';
        return true;
    }
    catch (err) {
        $('error').textContent = err.message;
        return false;
    }
    finally {
        busy = false;
        render();
    }
}
$('topics').onchange = e => {
    let el = e.target;
    if (el.dataset.field)
        save(+el.dataset.id, { ...entry(el.dataset.id), [el.dataset.field]: el.checked });
};
$('topics').onclick = e => {
    if (e.target.dataset.note) {
        noteId = +e.target.dataset.note;
        $('noteTitle').textContent = data.problems[noteId - 1].name;
        $('noteText').value = entry(noteId).note;
        $('dialog').showModal();
    }
};
$('saveNote').onclick = async () => {
    if (await save(noteId, { ...entry(noteId), note: $('noteText').value }))
        $('dialog').close();
};
$('cancelNote').onclick = () => $('dialog').close();
for (let id of ['search', 'level', 'status', 'stars'])
    $(id).oninput = () => data && render();
$('theme').onclick = () => {
    document.body.classList.toggle('dark');
    localStorage.theme = document.body.classList.contains('dark') ? 'dark' : 'light';
};
if (localStorage.theme === 'dark')
    document.body.classList.add('dark');
(async () => {
    try {
        if (native()) {
            data = await (await fetch('./data.json')).json();
            state = JSON.parse(localStorage.getItem('dsaProgress') || '{}');
            render();
            return;
        }
        let [a, b] = await Promise.all([fetch('/data.json'), fetch('/api/progress')]);
        if (!a.ok || !b.ok)
            throw Error('Cannot load tracker');
        data = await a.json();
        state = await b.json();
        render();
    }
    catch (e) {
        $('error').textContent = e.message;
    }
})();
