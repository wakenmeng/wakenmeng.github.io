// Chapter pages: heading anchors, the "In this chapter" bookmark (built from the h2 / h3), code cards with a language
// label and a copy button. Plain script, no dependencies.
(() => {
  const prose = document.querySelector('.prose');
  if (!prose) return;
  const slug = (t) => t.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
  const heads = [...prose.querySelectorAll('h2, h3')];
  const toc = document.getElementById('toc');
  heads.forEach((h) => {
    const text = h.textContent.trim();
    if (!h.id) h.id = slug(text);
    h.dataset.title = text;
    const a = document.createElement('a'); a.className = 'anchor'; a.href = '#' + h.id; a.setAttribute('aria-label', 'Link to this section'); a.textContent = '#';
    h.append(a);
  });
  if (toc && heads.length > 1) {
    const ol = toc.querySelector('ol');
    const links = heads.map((h) => {
      const li = document.createElement('li'); li.className = h.tagName.toLowerCase();
      const a = document.createElement('a'); a.href = '#' + h.id; a.textContent = h.dataset.title;
      li.append(a); ol.append(li); return a;
    });
    toc.hidden = false;
    if (matchMedia('(max-width: 1180px)').matches) toc.open = false;
    // the bookmark follows the reader: the section on screen is underlined
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { const i = heads.indexOf(e.target); links.forEach((a, k) => a.classList.toggle('here', k === i)); }
    }, { rootMargin: '0px 0px -70% 0px' });
    heads.forEach((h) => io.observe(h));
  }
  prose.querySelectorAll('div.highlighter-rouge').forEach((card) => {
    const lang = ([...card.classList].find((c) => c.startsWith('language-')) || '').slice(9);
    const head = document.createElement('div'); head.className = 'card-head';
    const label = document.createElement('span'); label.textContent = lang && lang !== 'plaintext' ? lang : 'text';
    const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'copy';
    btn.addEventListener('click', async () => {
      const code = card.querySelector('.rouge-code pre') || card.querySelector('code');
      try { await navigator.clipboard.writeText(code.innerText.replace(/\n$/, '')); btn.textContent = 'copied ✓'; } catch { btn.textContent = 'press ⌘C'; }
      setTimeout(() => { btn.textContent = 'copy'; }, 1500);
    });
    head.append(label, btn); card.prepend(head);
  });
})();
