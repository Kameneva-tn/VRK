{
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* menu */
  const menu = $('#menu'), opener = $('.top [data-open]');
  const toggle = (open) => {
    menu.hidden = !open;
    opener.setAttribute('aria-expanded', String(open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
    (open ? $('.menu-list a') : opener).focus({ preventScroll: true });
  };
  opener.addEventListener('click', () => toggle(true));
  menu.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) toggle(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) toggle(false); });

  /* one template, any news item: the id after # picks the item from news.js */
  const NEWS = window.NEWS, STEP = 10;
  const ar = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  const tri = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const MON = 'січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня'.split(' ');
  const setDate = (d) => { const [a, b, c] = d.split('.'); return `<time datetime="${c}-${b}-${a}">${+a} ${MON[b - 1]} ${c}</time>`; };
  /* short prepositions do not hang at the end of a line */
  const nb = (s) => s.replace(/(^|[\s(«])([А-ЯІЇЄҐа-яіїєґ]{1,2}) (?=\S)/g, '$1$2\u00a0').replace(/ –/g, '\u00a0–').replace(/ & /g, '\u00a0&\u00a0').replace(/ &amp; /g, '\u00a0&amp;\u00a0');

  const card = (n) => `<li><a class="card" href="#${n.id}"><div class="ph"><img src="${n.img[0]}" alt="" loading="lazy"><img src="${n.img[0]}" alt="" loading="lazy"></div><div><h3>${esc(nb(n.title))}</h3><p>${setDate(n.date)}${n.video ? `<span>${tri}Відео</span>` : ''}</p></div></a></li>`;

  const render = () => {
    const i = Math.max(0, NEWS.findIndex((n) => '#' + n.id === location.hash)), n = NEWS[i];
    const [src, w, h] = n.img;
    const t = $('#title'); t.textContent = nb(n.title);
    t.className = n.title.length < 60 ? 's' : n.title.length > 100 ? 'l' : '';
    const d = $('.hero time'); d.outerHTML = setDate(n.date);
    const pic = `<img src="${src}" width="${w}" height="${h}" alt="">`, v = $('#visual');
    v.className = 'hero-i' + (w / h > 1.2 ? ' wide' : '');
    v.innerHTML = n.video ? `<a href="${esc(n.video)}" target="_blank" rel="noopener">${pic}</a>` : `<div>${pic}</div>`;
    if (v.firstChild.href) v.firstChild.setAttribute('aria-label', 'Дивитися відео на YouTube');
    const w8 = $('#watch'); w8.hidden = !n.video; w8.href = n.video || '#'; w8.innerHTML = tri + 'Дивитися відео';
    $('#lead').innerHTML = nb(n.lead);
    $('#body').innerHTML = n.body + (n.files ? '<div class="files">' + n.files.map(([name, kind, url]) => `<a class="file" href="${esc(url)}" target="_blank" rel="noopener"><b>${esc(nb(name))}</b><span>${esc(kind)}</span>${ar}</a>`).join('') + '</div>' : '');

    /* long tables open with the first ten rows */
    $$('.tb').forEach((box) => {
      const rows = [...box.querySelectorAll('tbody tr')];
      if (rows.length <= STEP + 2) return;
      rows.slice(STEP).forEach((r) => r.classList.add('hid'));
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-line all'; b.textContent = `Показати всі ${rows.length}`;
      b.addEventListener('click', () => { rows.forEach((r) => r.classList.remove('hid')); b.remove(); });
      box.after(b);
    });

    const u = encodeURIComponent(n.url), q = encodeURIComponent(n.title);
    $('#share').innerHTML = [['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u], ['Telegram', `https://t.me/share/url?url=${u}&text=${q}`], ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + u]]
      .map(([k, l]) => `<a class="btn btn-line" href="${l}" target="_blank" rel="noopener" aria-label="Поділитися: ${k}">${k}</a>`).join('') + '<button class="btn btn-line" type="button" aria-live="polite">Копіювати посилання</button>';
    const c = $('#share button');
    c.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(n.url); c.textContent = 'Скопійовано'; } catch { c.textContent = 'Не вдалося скопіювати'; }
      setTimeout(() => { c.textContent = 'Копіювати посилання'; }, 2000);
    });

    const m = $('#more'); m.innerHTML = [1, 2, 3].map((k) => card(NEWS[(i + k) % NEWS.length])).join(''); m.scrollLeft = 0;
  };
  render();
  addEventListener('hashchange', () => {
    if (location.hash === '#top') return;
    render(); scrollTo(0, 0); $('#title').focus({ preventScroll: true });
  });
  $$('a[href="#top"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }));
}
