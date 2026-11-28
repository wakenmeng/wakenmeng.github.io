// Waken Dev storybook: guest notes. A visitor writes a short sticky note (140 characters, five paper colours, a name if
// they like); Waken reads it, then it is pinned on the board. The backend is worker/ (a Cloudflare Worker on
// /api/notes, with Turnstile against bots). This script is plain HTML and works everywhere: it mounts the board and the
// form on the /notes/ page, and on the home page it is a paper dialog the 3D scene opens (book.js: the cork board on the
// desk and the mailbox in the meadow) through window.sbNotes. Events for the scene: 'sb:notes' (the board's notes,
// whenever they load) and 'sb:notes-closed' (the dialog shut; detail.posted says whether a note went in the mailbox).
// Notes are always drawn as text (textContent), never as HTML.
(() => {
  const cfgEl = document.getElementById('notes-config');
  if (!cfgEl) return;
  const CFG = JSON.parse(cfgEl.textContent);
  const COLORS = { yellow: '#f6d76a', pink: '#f2a7a0', mint: '#a8d8c8', blue: '#b5d3f0', lilac: '#d9c6ee' };
  const MAX = 140, MINE = 'sb-notes-mine', KEEP_DAYS = 30;
  const mineGet = () => { try { const v = JSON.parse(localStorage.getItem(MINE) || '[]'); return Array.isArray(v) ? v.filter((m) => m && m.id && Date.now() - m.at < KEEP_DAYS * 864e5) : []; } catch { return []; } };
  const mineSet = (v) => { try { localStorage.setItem(MINE, JSON.stringify(v.slice(0, 12))); } catch { /* private mode: the note still went in */ } };
  let state = { notes: [], mine: mineGet(), loaded: false, error: null, pinnedNow: [] };
  const walls = new Set();   // mounted boards, redrawn when the notes load

  // ---- the board's notes, and how the visitor's own notes are doing -------------------------------------------------
  let loading = null;
  function load() {
    if (loading) return loading;
    const mine = mineGet();
    loading = fetch(CFG.api + (mine.length ? `?mine=${mine.map((m) => m.id).join(',')}` : ''), { headers: { accept: 'application/json' } })
      .then((r) => { if (!r.ok) throw new Error(`notes: ${r.status}`); return r.json(); })
      .then((d) => {
        const st = d.mine || {};
        const keep = mine.filter((m) => !st[m.id] || st[m.id] === 'pending');   // pinned ones are on the board now; gone ones are gone
        mineSet(keep);
        state = { notes: Array.isArray(d.notes) ? d.notes : [], mine: keep, loaded: true, error: null, pinnedNow: mine.filter((m) => st[m.id] === 'approved') };
      })
      .catch(() => { state = { ...state, mine, loaded: true, error: 'offline' }; })
      .finally(() => { loading = null; emit(); });
    return loading;
  }
  function emit() {
    for (const w of walls) drawWall(w);
    dispatchEvent(new CustomEvent('sb:notes', { detail: { notes: state.notes, mine: state.mine, pinnedNow: state.pinnedNow, error: state.error } }));
  }

  // ---- drawing --------------------------------------------------------------------------------------------------------
  const h = (tag, props = {}, ...kids) => { const el = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v); } el.append(...kids.filter(Boolean)); return el; };
  const tilt = (id) => { let x = 0; for (const c of String(id)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return ((x % 1000) / 1000 - 0.5) * 5; };
  const day = (t) => new Date(t).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
  function noteEl(n, waiting = false) {
    const el = h('figure', { class: `gnote${waiting ? ' waiting' : ''}` },
      h('blockquote', { text: n.body }),
      h('figcaption', {}, h('span', { class: 'who', text: n.name ? `— ${n.name}` : '— a visitor' }), h('time', { datetime: new Date(n.at).toISOString(), text: day(n.at) })),
      waiting && h('span', { class: 'stamp', text: 'waiting for a pin' }));
    el.style.setProperty('--c', COLORS[n.color] || COLORS.yellow); el.style.setProperty('--r', `${tilt(n.id).toFixed(2)}deg`);
    return el;
  }
  function drawWall(w) {
    w.replaceChildren();
    if (!state.loaded) { w.append(h('p', { class: 'gempty', text: 'Fetching the notes…' })); return; }
    const list = h('div', { class: 'gwall-grid' });
    for (const m of state.mine) list.append(noteEl(m, true));
    for (const n of state.notes) list.append(noteEl(n));
    if (list.children.length) w.append(list);
    if (state.error) w.append(h('p', { class: 'gempty', text: "The board can't be reached right now. Try again in a little while." }));
    else if (!state.notes.length && !state.mine.length) w.append(h('p', { class: 'gempty', text: 'No notes pinned up yet. Be the first!' }));
  }
  function mountWall(el) { el.classList.add('gwall'); walls.add(el); drawWall(el); return el; }

  // ---- the form: the textarea is the sticky note itself, in the paper colour picked -----------------------------------
  let tsLoad = null, formN = 0;
  function turnstileReady() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    tsLoad ||= new Promise((ok, fail) => {
      window.__sbTurnstileReady = () => ok(window.turnstile);
      const s = h('script', { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__sbTurnstileReady' });
      s.onerror = () => { tsLoad = null; fail(new Error('turnstile')); };
      document.head.append(s);
    });
    return tsLoad;
  }
  function mountForm(el, { onPosted = null, done = null } = {}) {
    const n = ++formN, id = (s) => `gn-${s}-${n}`;
    let color = 'yellow', token = null, widget = null, busy = false;
    const body = h('textarea', { id: id('body'), name: 'body', maxlength: MAX, rows: 5, required: true, placeholder: 'Say hi, ask something, leave a tip for the next visitor…' });
    const name = h('input', { id: id('name'), name: 'name', maxlength: 24, autocomplete: 'nickname', placeholder: 'your name (optional)' });
    const count = h('span', { class: 'count', 'aria-hidden': 'true', text: String(MAX) });
    const pad = h('div', { class: 'gpad' }, h('label', { class: 'sr-only', for: id('body'), text: 'Your note' }), body,
      h('div', { class: 'gpad-foot' }, h('label', { class: 'sr-only', for: id('name'), text: 'Your name (optional)' }), name, count));
    const swatches = h('fieldset', { class: 'gcolors' }, h('legend', { text: 'Paper' }),
      ...Object.entries(COLORS).map(([k, c]) => {
        const r = h('input', { type: 'radio', name: id('color'), value: k, id: id(k), checked: k === color, onchange: () => { color = k; paint(); } });
        const l = h('label', { for: id(k), title: k }, h('span', { class: 'sr-only', text: k }));
        l.style.setProperty('--c', c);
        return h('span', { class: 'gswatch' }, r, l);
      }));
    const ts = h('div', { class: 'gts' });
    const msg = h('p', { class: 'gmsg', role: 'status', 'aria-live': 'polite' });
    const post = h('button', { type: 'submit', class: 'gpost', text: 'Post it ✉' });
    const form = h('form', { class: 'gform', novalidate: true }, pad, swatches, ts,
      h('p', { class: 'gfine', text: "I read every note before pinning it up. Plain text only: links are taken out. Your address isn't stored." }),
      h('div', { class: 'gactions' }, post, msg));
    const paint = () => { pad.style.setProperty('--c', COLORS[color]); const left = MAX - [...body.value].length; count.textContent = String(left); count.classList.toggle('low', left < 15); };
    body.addEventListener('input', paint); paint();

    const say = (t, bad = false) => { msg.textContent = t; msg.classList.toggle('bad', bad); };
    const startTurnstile = () => turnstileReady().then((T) => {
      if (widget !== null || !CFG.sitekey) return;
      widget = T.render(ts, { sitekey: CFG.sitekey, action: 'note', appearance: 'interaction-only', theme: 'light', size: 'flexible',
        callback: (t) => { token = t; }, 'expired-callback': () => { token = null; }, 'error-callback': () => { token = null; } });
    }).catch(() => say("The spam check didn't load. Check your connection, then try again.", true));
    // the check starts once someone begins writing (no Cloudflare script for visitors who only read)
    const warm = () => { startTurnstile(); body.removeEventListener('focus', warm); };
    body.addEventListener('focus', warm);
    const waitToken = async () => { for (let i = 0; i < 60 && !token; i++) await new Promise((r) => setTimeout(r, 200)); return token; };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const text = body.value.trim();
      if ([...text].length < 2) { say('Write a few words first.', true); body.focus(); return; }
      busy = true; post.disabled = true; say('Checking you’re a person…');
      try {
        await startTurnstile();
        const t = await waitToken();
        if (!t) { say("The spam check didn't finish. Try once more.", true); return; }
        say('Posting…');
        const r = await fetch(CFG.api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body: text, name: name.value.trim(), color, token: t }) });
        const d = await r.json().catch(() => ({}));
        if (r.status !== 201) { say(d.message || 'The mailbox is closed right now. Try again later.', true); return; }
        const note = { id: d.id, body: d.body, name: d.name, color: d.color, at: d.at };
        state = { ...state, mine: [note, ...state.mine.filter((m) => m.id !== note.id)] }; mineSet(state.mine); emit();
        body.value = ''; name.value = ''; paint(); say('');
        form.replaceWith(thanks(note, () => { thanksEl.replaceWith(form); body.focus(); }, done));
        const thanksEl = el.querySelector('.gthanks');
        onPosted?.(note);
      } catch {
        say("Couldn't reach the mailbox. Check your connection and try again.", true);
      } finally {
        busy = false; post.disabled = false; token = null;
        if (widget !== null) try { window.turnstile.reset(widget); } catch { /* gone */ }
      }
    });
    el.append(form);
    return { focus: () => body.focus(), form };
  }
  function thanks(note, again, done) {
    const card = noteEl(note, true); card.classList.add('posted');
    return h('div', { class: 'gthanks' }, card,
      h('p', { text: "Thanks! It's in the mailbox. I'll pin it on the board once I've read it." }),
      h('div', { class: 'gactions' },
        done && h('button', { type: 'button', class: 'gpost', text: done.label, onclick: done.fn }),
        h('button', { type: 'button', class: 'glink', text: 'Write another', onclick: again })));
  }

  // ---- the home page: a paper dialog over the desk ------------------------------------------------------------------
  let dlg = null, ui = null, posted = false;
  function buildDialog() {
    const wall = mountWall(h('div', {}));
    const tabs = h('div', { class: 'gtabs', role: 'tablist' });
    const tab = (v, label) => h('button', { type: 'button', role: 'tab', 'data-v': v, text: label, onclick: () => show(v) });
    tabs.append(tab('wall', 'The board'), tab('write', 'Write a note ✎'));
    const write = h('div', { class: 'gwrite' });
    const f = mountForm(write, { onPosted: () => { posted = true; }, done: { label: 'Back to the book', fn: () => dlg.close() } });
    const close = h('button', { type: 'button', class: 'gclose', 'aria-label': 'Close', text: '×', onclick: () => dlg.close() });
    dlg = h('dialog', { class: 'guestbook', 'aria-labelledby': 'gb-title' },
      h('header', {}, h('h2', { id: 'gb-title', text: 'Guest notes' }), close), tabs, h('div', { class: 'gpane', 'data-p': 'wall' }, wall), h('div', { class: 'gpane', 'data-p': 'write' }, write));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });   // a click on the backdrop
    dlg.addEventListener('close', () => { dispatchEvent(new CustomEvent('sb:notes-closed', { detail: { posted } })); posted = false; });
    document.body.append(dlg);
    const show = (v) => {
      dlg.dataset.view = v;
      for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.v === v));
      if (v === 'write') setTimeout(() => f.focus(), 30);
    };
    ui = { show };
  }
  function open(view = 'wall') {
    if (!dlg) buildDialog();
    ui.show(view);
    if (!dlg.open) { dlg.showModal(); load(); }
  }

  // ---- the /notes/ page -----------------------------------------------------------------------------------------------
  const page = document.getElementById('notes-page');
  if (page) {
    page.replaceChildren();
    const write = h('section', { class: 'gwrite', 'aria-label': 'Write a note' });
    mountForm(write, { done: { label: 'See the board', fn: () => document.getElementById('notes-board')?.scrollIntoView({ behavior: 'smooth' }) } });
    page.append(write, mountWall(h('section', { id: 'notes-board', 'aria-label': 'The board' })));
  }

  window.sbNotes = { open, load, get state() { return state; }, colors: COLORS };
  load();
})();
