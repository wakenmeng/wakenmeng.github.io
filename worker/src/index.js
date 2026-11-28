// waken-notes: the guest notes behind waken.dev/api/notes (a Cloudflare Worker, a D1 database, Turnstile).
//
//   GET  /api/notes                  the pinned notes, newest first (cached at the edge for a minute)
//   GET  /api/notes?mine=id,id       ... plus how the visitor's own notes are doing (pending / approved / gone)
//   POST /api/notes                  a new note: { body, name, color, token } -> waits for Waken to read it
//   GET  /api/notes/mod?id&a&sig     a signed link from the notification: shows the note and one button
//   POST /api/notes/mod              that button: pin it up (approve) or throw it away (reject)
//   GET  /api/notes/admin?exp&sig    every note waiting, and the ones on the board, with the same buttons (a link that
//                                    works for 7 days: each notification carries a fresh one)
//
// Nothing a visitor writes is shown before it is approved. Notes are plain text: links are taken out, and the site
// draws them as text, never as HTML. The visitor's address is never stored, only a keyed hash for the rate limit.
// Secrets (wrangler secret put ...): TURNSTILE_SECRET, MOD_SECRET (signs the links, keys the hash), and optionally
// TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID, NOTIFY_TO (with a send_email binding named MAIL) for the notification.
import { EmailMessage } from 'cloudflare:email';

const COLORS = ['yellow', 'pink', 'mint', 'blue', 'lilac'];
const LIMITS = { body: 140, lines: 6, name: 24, perHour: 3, perDay: 10, pendingMax: 300, list: 60 };
const LIST_TTL = 60;   // seconds the public list is cached

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, '');
    try {
      if (req.method === 'OPTIONS') return preflight(req, env);
      if (path === '/api/notes' && req.method === 'GET') return cors(req, env, await list(env, ctx, url));
      if (path === '/api/notes' && req.method === 'POST') return cors(req, env, await create(req, env, ctx, url));
      if (path === '/api/notes/mod' && req.method === 'GET') return await modPage(env, url);
      if (path === '/api/notes/mod' && req.method === 'POST') return await modAction(req, env, url);
      if (path === '/api/notes/admin' && req.method === 'GET') return await adminPage(env, url);
      return json({ error: 'not_found' }, 404);
    } catch (e) {
      console.error('notes:', e && e.stack || e);
      return cors(req, env, json({ error: 'server', message: 'Something went wrong on our side. Try again in a bit.' }, 500));
    }
  },
};

// ---- reading -------------------------------------------------------------------------------------------------------
const listKey = (url) => new Request(`${url.origin}/api/notes?list=1`);
async function list(env, ctx, url) {
  const cache = caches.default, key = listKey(url);
  let notes;
  const hit = await cache.match(key);
  if (hit) notes = (await hit.json()).notes;
  else {
    const { results } = await env.DB.prepare("SELECT id, body, name, color, created_at AS at FROM notes WHERE status = 'approved' ORDER BY created_at DESC LIMIT ?").bind(LIMITS.list).all();
    notes = results;
    ctx.waitUntil(cache.put(key, json({ notes }, 200, { 'cache-control': `public, max-age=${LIST_TTL}` })));
  }
  const mine = (url.searchParams.get('mine') || '').split(',').filter((s) => /^[A-Za-z0-9]{12}$/.test(s)).slice(0, 20);
  if (!mine.length) return json({ notes }, 200, { 'cache-control': `public, max-age=${LIST_TTL}` });
  const { results } = await env.DB.prepare(`SELECT id, status FROM notes WHERE id IN (${mine.map(() => '?').join(',')})`).bind(...mine).all();
  const status = Object.fromEntries(results.map((r) => [r.id, r.status === 'rejected' ? 'gone' : r.status]));
  return json({ notes, mine: Object.fromEntries(mine.map((id) => [id, status[id] || 'gone'])) });
}

// ---- writing -------------------------------------------------------------------------------------------------------
async function create(req, env, ctx, url) {
  if (!originOk(req, env)) return json({ error: 'origin' }, 403);
  const raw = await req.text();
  if (raw.length > 4096) return json({ error: 'too_big' }, 413);
  let data;
  try { data = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, 400); }
  if (!data || typeof data !== 'object') return json({ error: 'bad_json' }, 400);
  const body = cleanText(data.body, LIMITS.body, LIMITS.lines), name = cleanText(data.name, LIMITS.name, 1);
  const color = COLORS.includes(data.color) ? data.color : COLORS[0];
  if ([...body.replace(/[\s…]/g, '')].length < 2) return json({ error: 'empty', message: 'Write a few words first (links are taken out).' }, 400);

  const ip = req.headers.get('cf-connecting-ip') || '';
  const human = await verifyTurnstile(env, data.token, ip);
  if (!human.ok) return json({ error: 'turnstile', message: "We couldn't check that you're a person. Try once more.", codes: human.codes }, 403);

  const now = Date.now(), ipHash = await hmacHex(env, `ip:${ip}`);
  const seen = await env.DB.prepare('SELECT SUM(CASE WHEN created_at > ? THEN 1 ELSE 0 END) AS hour, COUNT(*) AS day FROM notes WHERE ip_hash = ? AND created_at > ?')
    .bind(now - 3600e3, ipHash, now - 86400e3).first();
  if ((seen?.hour || 0) >= LIMITS.perHour || (seen?.day || 0) >= LIMITS.perDay) return json({ error: 'rate', message: "That's a lot of notes! The mailbox needs a rest. Try again later." }, 429);
  const waiting = await env.DB.prepare("SELECT COUNT(*) AS n FROM notes WHERE status = 'pending'").first('n');
  if (waiting >= LIMITS.pendingMax) return json({ error: 'full', message: 'The mailbox is full right now. Try again tomorrow.' }, 503);

  const id = randomId(12);
  await env.DB.prepare("INSERT INTO notes (id, body, name, color, status, ip_hash, created_at) VALUES (?, ?, ?, ?, 'pending', ?, ?)").bind(id, body, name, color, ipHash, now).run();
  ctx.waitUntil(notify(env, url.origin, { id, body, name }).catch((e) => console.error('notes: notify failed', e && e.stack || e)));
  return json({ id, status: 'pending', body, name, color, at: now }, 201);
}

// plain text, one paragraph or a few short lines: no control or invisible characters, no links, no runs of spaces
const URLISH = /\b(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|io|dev|app|ai|xyz|top|cn|ru|info|biz|me|co|cc|site|online|shop|store|link|ly|gg|tv|to|vip|live|club|win|work|click|pro|page|sh)\b(?:\/\S*)?/gi;
function cleanText(input, max, lines) {
  let s = String(input ?? '').normalize('NFC');
  s = s.replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF\uFFF0-\uFFFF]/g, (c) => (c === '\t' ? ' ' : ''));
  s = s.replace(URLISH, '\u2026');
  if (lines <= 1) s = s.replace(/\n/g, ' ');
  s = s.replace(/[ \u00A0\u3000]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n');
  s = s.split('\n').slice(0, lines).join(lines > 1 ? '\n' : ' ').trim();
  const cps = [...s];
  return cps.length > max ? cps.slice(0, max).join('').trimEnd() : s;
}

async function verifyTurnstile(env, token, ip) {
  if (typeof token !== 'string' || !token || token.length > 2048) return { ok: false, codes: ['missing-token'] };
  if (!env.TURNSTILE_SECRET) throw new Error('TURNSTILE_SECRET is not set (wrangler secret put TURNSTILE_SECRET)');
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET); form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const d = await r.json().catch(() => ({}));
  if (!d.success) return { ok: false, codes: d['error-codes'] || ['failed'] };
  const hosts = (env.TURNSTILE_HOSTNAMES || '').split(',').map((h) => h.trim()).filter(Boolean);
  if (hosts.length && !hosts.includes(d.hostname)) return { ok: false, codes: ['hostname'] };
  if (d.action && d.action !== 'note') return { ok: false, codes: ['action'] };
  return { ok: true };
}

// ---- moderation: signed links, a confirm page, one POST -------------------------------------------------------------
// The links arrive in a notification. A GET never changes anything (mail scanners and chat apps open links to preview
// them): it shows the note and a button, and the button POSTs.
const ACTIONS = { approve: 'Pin it up', reject: 'Throw it away' };
const modLink = async (env, origin, id, a) => `${origin}/api/notes/mod?id=${id}&a=${a}&sig=${await sign(env, `mod:${id}:${a}`)}`;
// The note links only ever act on their own note and stay good; the admin link opens everything, so it expires (7 days):
// its expiry is signed with it. A note's pages never hand out a fresh admin link (an old message would renew it forever).
const ADMIN_TTL = 7 * 86400;   // seconds
const adminLink = async (env, origin, exp = Math.floor(Date.now() / 1000) + ADMIN_TTL) => `${origin}/api/notes/admin?exp=${exp}&sig=${await sign(env, `admin:${exp}`)}`;
async function adminOk(env, exp, sig) {   // 'ok' | 'expired' | 'bad'
  exp = String(exp ?? '');
  if (!/^\d{9,11}$/.test(exp) || !(await sigOk(env, `admin:${exp}`, String(sig ?? '')))) return 'bad';
  return Number(exp) * 1000 < Date.now() ? 'expired' : 'ok';
}

async function modPage(env, url) {
  const id = url.searchParams.get('id') || '', a = url.searchParams.get('a') || '', sig = url.searchParams.get('sig') || '';
  if (!ACTIONS[a] || !(await sigOk(env, `mod:${id}:${a}`, sig))) return page('Not a valid link', '<p>This link is broken or was signed with an old key.</p>', 403);
  const n = await env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(id).first();
  if (!n) return page('Gone', '<p>There is no such note.</p>', 404);
  const done = (a === 'approve' && n.status === 'approved') || (a === 'reject' && n.status === 'rejected');
  return page(ACTIONS[a] + '?', `${noteHtml(n)}${done ? `<p class="done">Already ${n.status}.</p>` : await modForm(env, n.id, a)}
    <p class="small"><a href="/notes/">the board</a></p>`);
}
// back: the admin page's own { exp, sig }, so its buttons lead back to it (until it expires)
const modForm = async (env, id, a, back = null) => `<form method="post" action="/api/notes/mod"><input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="a" value="${a}"><input type="hidden" name="sig" value="${await sign(env, `mod:${id}:${a}`)}">${back ? `<input type="hidden" name="exp" value="${esc(back.exp)}"><input type="hidden" name="asig" value="${esc(back.sig)}">` : ''}<button class="${a}">${ACTIONS[a]}</button></form>`;

async function modAction(req, env, url) {
  const f = await req.formData(), id = String(f.get('id') || ''), a = String(f.get('a') || ''), sig = String(f.get('sig') || '');
  if (!ACTIONS[a] || !(await sigOk(env, `mod:${id}:${a}`, sig))) return page('Not a valid link', '<p>This button was signed with an old key.</p>', 403);
  const status = a === 'approve' ? 'approved' : 'rejected';
  const r = await env.DB.prepare('UPDATE notes SET status = ?, decided_at = ? WHERE id = ?').bind(status, Date.now(), id).run();
  if (!r.meta.changes) return page('Gone', '<p>There is no such note.</p>', 404);
  await caches.default.delete(listKey(url));
  const n = await env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(id).first();
  const exp = String(f.get('exp') || ''), asig = String(f.get('asig') || '');
  const back = (await adminOk(env, exp, asig)) === 'ok' ? `<a href="/api/notes/admin?exp=${esc(exp)}&amp;sig=${esc(asig)}">back to all notes</a> · ` : '';
  return page(a === 'approve' ? 'Pinned up' : 'Thrown away', `${noteHtml(n)}<p class="done">${a === 'approve' ? 'Pinned up. It shows on the board within a minute.' : 'Thrown away. Nobody else will see it.'}</p>
    <p class="small">${back}<a href="/notes/">the board</a></p>`);
}

async function adminPage(env, url) {
  const exp = url.searchParams.get('exp'), sig = url.searchParams.get('sig'), ok = await adminOk(env, exp, sig);
  if (ok === 'expired') return page('This link has expired', '<p>Links to this page work for 7 days. Use the 📋 All notes button in a newer message, or run <code>npm run admin-url</code> in <code>worker/</code>.</p>', 403);
  if (ok !== 'ok') return page('Not a valid link', '<p>This link is broken or was signed with an old key.</p>', 403);
  const back = { exp, sig };
  const { results: waiting } = await env.DB.prepare("SELECT * FROM notes WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100").all();
  const { results: pinned } = await env.DB.prepare("SELECT * FROM notes WHERE status = 'approved' ORDER BY created_at DESC LIMIT 60").all();
  const row = async (n, acts) => `<li>${noteHtml(n)}<div class="acts">${(await Promise.all(acts.map((a) => modForm(env, n.id, a, back)))).join('')}</div></li>`;
  return page('Guest notes', `<h2>Waiting (${waiting.length})</h2>${waiting.length ? `<ul>${(await Promise.all(waiting.map((n) => row(n, ['approve', 'reject'])))).join('')}</ul>` : '<p class="small">Nothing waiting.</p>'}
    <h2>On the board (${pinned.length})</h2>${pinned.length ? `<ul>${(await Promise.all(pinned.map((n) => row(n, ['reject'])))).join('')}</ul>` : '<p class="small">Nothing pinned yet.</p>'}
    <p class="small">This link works until ${new Date(Number(exp) * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC.</p>`);
}

const PAPER = { yellow: '#f6d76a', pink: '#f2a7a0', mint: '#a8d8c8', blue: '#b5d3f0', lilac: '#d9c6ee' };
const noteHtml = (n) => `<figure class="note" style="background:${PAPER[n.color] || PAPER.yellow}"><blockquote>${esc(n.body).replace(/\n/g, '<br>')}</blockquote>
  <figcaption>${n.name ? '— ' + esc(n.name) : '<i>no name</i>'} · ${new Date(n.created_at).toISOString().slice(0, 16).replace('T', ' ')} UTC · <b>${n.status}</b></figcaption></figure>`;
function page(title, inner, status = 200) {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(title)} · waken.dev notes</title>
<style>body{margin:0;background:#c39466;font:16px/1.5 Georgia,serif;color:#3b2a1e}main{max-width:620px;margin:24px auto;padding:22px 26px;background:#fbf3e0;border-radius:6px;box-shadow:0 6px 18px rgba(60,32,14,.35)}
h1,h2{font-family:system-ui,sans-serif}h2{font-size:17px;margin-top:28px}ul{list-style:none;padding:0}li{margin:0 0 18px}.note{margin:0;padding:14px 16px;border-radius:3px;box-shadow:0 2px 5px rgba(60,32,14,.25);transform:rotate(-.4deg)}
blockquote{margin:0 0 8px;font-size:18px}figcaption{font-size:13px;opacity:.75}.acts{display:flex;gap:8px;margin-top:8px}form{display:inline}button{font:600 15px system-ui,sans-serif;padding:8px 14px;border-radius:6px;border:2px solid #3b2a1e;cursor:pointer;background:#fff8ea}
button.approve{background:#2f9c94;color:#fff;border-color:#24766f}button.reject{background:#fbf3e0;color:#c84a35;border-color:#c84a35}.done{font-weight:600}.small{font-size:13px;opacity:.8}a{color:#c84a35}</style>
<main><h1>${esc(title)}</h1>${inner}</main></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
}

// ---- the notification: Telegram and/or e-mail, whichever is set up ----------------------------------------------------
async function notify(env, origin, n) {
  const approve = await modLink(env, origin, n.id, 'approve'), reject = await modLink(env, origin, n.id, 'reject'), all = await adminLink(env, origin);
  const text = `New note on waken.dev${n.name ? ` from ${n.name}` : ''}:\n\n${n.body}\n\nPin it up: ${approve}\nThrow it away: ${reject}\nAll notes (link good for 7 days): ${all}`;
  const jobs = [];
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    const msg = { chat_id: env.TELEGRAM_CHAT_ID, text, link_preview_options: { is_disabled: true } };
    // two buttons for this note, and a row below for the admin page (every note waiting, and the ones on the board)
    if (origin.startsWith('https://')) msg.reply_markup = { inline_keyboard: [[{ text: '📌 Pin it up', url: approve }, { text: '🗑 Throw away', url: reject }], [{ text: '📋 All notes', url: all }]] };
    jobs.push(fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(msg) })
      .then(async (r) => { if (!r.ok) throw new Error(`telegram ${r.status}: ${await r.text()}`); }));
  }
  if (env.MAIL && env.NOTIFY_TO) jobs.push(sendMail(env, `New note: ${[...n.body.replace(/\s+/g, ' ')].slice(0, 48).join('')}`, text));
  if (!jobs.length) console.log('notes: new note', n.id, '(no notification set up; open the admin page)');
  await Promise.all(jobs);
}
async function sendMail(env, subject, text) {
  const from = env.NOTIFY_FROM || `notes@${(env.ALLOWED_ORIGINS || 'https://waken.dev').split(',')[0].replace(/^https?:\/\//, '')}`;
  const raw = [`From: waken.dev notes <${from}>`, `To: <${env.NOTIFY_TO}>`, `Subject: =?UTF-8?B?${b64(enc.encode(subject))}?=`,
    `Message-ID: <${crypto.randomUUID()}@${from.split('@')[1]}>`, `Date: ${new Date().toUTCString()}`, 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(enc.encode(text)).replace(/.{76}/g, '$&\r\n')].join('\r\n');
  await env.MAIL.send(new EmailMessage(from, env.NOTIFY_TO, raw));
}

// ---- small helpers ---------------------------------------------------------------------------------------------------
const enc = new TextEncoder();
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store', ...headers } });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64url = (u8) => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const allowedOrigins = (env) => (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const originOk = (req, env) => allowedOrigins(env).includes(req.headers.get('origin') || '');
function cors(req, env, res) {
  const o = req.headers.get('origin');
  if (o && allowedOrigins(env).includes(o)) { res.headers.set('access-control-allow-origin', o); res.headers.append('vary', 'Origin'); }
  return res;
}
function preflight(req, env) {
  const o = req.headers.get('origin');
  if (!o || !allowedOrigins(env).includes(o)) return new Response(null, { status: 403 });
  return new Response(null, { status: 204, headers: { 'access-control-allow-origin': o, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'Origin' } });
}

let hmacKey = null, hmacFor = null;
async function hmac(env, msg) {
  const secret = env.MOD_SECRET;
  if (!secret || secret.length < 24) throw new Error('MOD_SECRET is not set or too short (wrangler secret put MOD_SECRET)');
  if (hmacFor !== secret) { hmacKey = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); hmacFor = secret; }
  return new Uint8Array(await crypto.subtle.sign('HMAC', hmacKey, enc.encode(msg)));
}
const sign = async (env, msg) => b64url((await hmac(env, msg)).subarray(0, 18));
const hmacHex = async (env, msg) => [...(await hmac(env, msg)).subarray(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function sigOk(env, msg, sig) {
  const want = await sign(env, msg);
  if (typeof sig !== 'string' || sig.length !== want.length) return false;
  let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}
const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function randomId(n) {
  let out = '';
  while (out.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && out.length < n) out += ALNUM[b % 62];
  return out;
}
