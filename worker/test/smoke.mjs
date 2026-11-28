// A smoke test of the notes Worker against `npm run dev` (wrangler dev on :8787, a fresh local D1 database, the
// Turnstile test secret from .dev.vars.example). It posts notes, hits the rate limit, moderates with signed links.
//   npm run dev        (in one terminal)
//   npm test           (in another)
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8787', ORIGIN = 'http://localhost:4000';
const vars = Object.fromEntries(readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8').split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const sign = (msg) => createHmac('sha256', vars.MOD_SECRET).update(msg).digest().subarray(0, 18).toString('base64url');
const ip = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;   // a fresh "visitor" each run

let failed = 0;
const check = (ok, what, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${extra ? `  (${extra})` : ''}`); if (!ok) failed++; };
const post = (body, { origin = ORIGIN, token = 'XXXX.DUMMY.TOKEN.XXXX' } = {}) => fetch(`${BASE}/api/notes`, {
  method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(origin ? { origin } : {}) }, body: JSON.stringify({ token, ...body }) });
const list = (q = '') => fetch(`${BASE}/api/notes${q}`, { headers: { origin: ORIGIN } }).then((r) => r.json());
const mod = (id, a, sig = sign(`mod:${id}:${a}`)) => fetch(`${BASE}/api/notes/mod`, { method: 'POST', body: new URLSearchParams({ id, a, sig }), redirect: 'manual' });

const before = (await list()).notes.length;

let r = await post({ body: 'hello' }, { origin: null });
check(r.status === 403, 'a post without an Origin is refused', r.status);
r = await post({ body: 'hello' }, { origin: 'https://evil.example' });
check(r.status === 403, 'a post from another site is refused', r.status);
r = await post({ body: '   https://spam.example/buy   ' });
check(r.status === 400, 'a note that is only a link is refused', r.status);
r = await post({ body: 'hello' }, { token: '' });
check(r.status === 403 && (await r.json()).error === 'turnstile', 'a post without a Turnstile token is refused', r.status);

r = await post({ body: 'Lovely   little book! see https://spam.example/x and buy.com/now ​ ok', name: '  Ada\nLovelace  ', color: 'pink' });
const a = await r.json();
check(r.status === 201 && a.status === 'pending', 'a note goes in, waiting', r.status);
check(a.body === 'Lovely little book! see … and … ok', 'links and invisible characters are taken out', JSON.stringify(a.body));
check(a.name === 'Ada Lovelace' && a.color === 'pink', 'the name is one line, the colour kept', `${a.name} / ${a.color}`);

r = await post({ body: 'x'.repeat(300) + '\n\n\n\nline\nline\nline\nline\nline\nline\nline', color: 'tartan' });
const b = await r.json();
check(r.status === 201 && [...b.body].length === 140 && b.color === 'yellow', 'long notes are cut to 140, an unknown colour is yellow', `${[...b.body].length} ${b.color}`);
r = await post({ body: 'Third note \u{1F407}', name: 'Bun' });
const c = await r.json();
check(r.status === 201 && c.body === 'Third note \u{1F407}', 'emoji survive', c.body);
r = await post({ body: 'One too many' });
check(r.status === 429, 'the fourth note in an hour is refused', r.status);

let l = await list();
check(l.notes.length === before && !l.notes.some((n) => n.id === a.id), 'waiting notes are not on the board');
l = await list(`?mine=${a.id},${b.id},nope,AAAAAAAAAAAA`);
check(l.mine?.[a.id] === 'pending' && l.mine?.AAAAAAAAAAAA === 'gone' && !('nope' in l.mine), 'a visitor can see how their notes are doing', JSON.stringify(l.mine));

r = await fetch(`${BASE}/api/notes/mod?id=${a.id}&a=approve&sig=${sign(`mod:${a.id}:reject`)}`);
check(r.status === 403, 'a link signed for another action is refused', r.status);
r = await fetch(`${BASE}/api/notes/mod?id=${a.id}&a=approve&sig=${sign(`mod:${a.id}:approve`)}`);
const html = await r.text();
check(r.status === 200 && html.includes('Pin it up') && html.includes('Lovely little book!'), 'a signed link shows the note and one button (a GET changes nothing)');
check((r.headers.get('content-security-policy') || '').includes("default-src 'none'") && r.headers.get('referrer-policy') === 'no-referrer', 'the moderation page is locked down');
check((await list(`?mine=${a.id}`)).mine[a.id] === 'pending', '...still waiting after the GET');

r = await mod(a.id, 'approve', sign(`mod:${b.id}:approve`));
check(r.status === 403, 'a button signed for another note is refused', r.status);
r = await mod(a.id, 'approve');
check(r.status === 200 && (await r.text()).includes('Pinned up'), 'the button pins it up', r.status);
r = await mod(b.id, 'reject');
check(r.status === 200, 'the other button throws one away', r.status);
l = await list(`?mine=${a.id},${b.id}`);
check(l.notes.some((n) => n.id === a.id && n.body.startsWith('Lovely')) && !l.notes.some((n) => n.id === b.id), 'the board shows the pinned note at once, not the thrown-away one');
check(l.mine[a.id] === 'approved' && l.mine[b.id] === 'gone', 'the writer sees pinned / gone', JSON.stringify(l.mine));
check(!('ip_hash' in l.notes[0]) && !('status' in l.notes[0]), 'the public list carries no hash and no status', Object.keys(l.notes[0]).join(','));

r = await fetch(`${BASE}/api/notes/admin?sig=nope`);
check(r.status === 403, 'the admin page needs its signature', r.status);
r = await fetch(`${BASE}/api/notes/admin?sig=${sign('admin')}`);
const admin = await r.text();
check(r.status === 200 && admin.includes('Third note') && admin.includes('On the board'), 'the admin page lists what is waiting and what is up');

r = await fetch(`${BASE}/api/notes`, { method: 'OPTIONS', headers: { origin: ORIGIN, 'access-control-request-method': 'POST' } });
check(r.status === 204 && r.headers.get('access-control-allow-origin') === ORIGIN, 'the dev site may call it across origins');
r = await fetch(`${BASE}/api/notes`, { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' } });
check(r.status === 403, '...and another site may not');

await mod(c.id, 'reject');
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
