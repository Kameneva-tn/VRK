{
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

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

  /* in-page links */
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    // the header is sticky, so scrollIntoView does nothing for it
    if (el.id === 'top') { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }));

  /* members */
  const KIND = { f: 'Дійсний член', a: 'Асоційований член' };
  const pic = (m) => (m.x ? `<span class="nm">${esc(m.n)}</span>` : `<img src="${LOGOS[m.id]}" alt="${esc(m.n)}">`);
  const site = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const info = (m) => `<div class="co">${m.a ? `<p>${esc(m.a)}</p>` : ''}${m.w ? `<a href="${esc(m.w)}" target="_blank" rel="noopener">${esc(site(m.w))}</a>` : ''}${m.e ? `<a href="mailto:${esc(m.e)}">${esc(m.e)}</a>` : ''}${m.t ? `<a href="tel:${esc(m.t.split(',')[0].replace(/[^+\d]/g, ''))}">${esc(m.t)}</a>` : ''}${m.a || m.w || m.e || m.t ? '' : '<p>Контактів на сайті ВРК поки немає.</p>'}</div>`;

  const wall = $('#wall'), cols = $('#cols'), list = $('#list'), q = $('#q');
  let kind = 'f', count = 0;

  const drawWall = () => {
    count = innerWidth <= 640 ? 3 : innerWidth <= 980 ? 4 : 6;
    const all = MEMBERS.filter((m) => m.k === kind);
    const row = innerWidth <= 640 ? 104 : 136;
    cols.innerHTML = Array.from({ length: count }, (_, c) => {
      const own = all.filter((_, i) => i % count === c);
      const set = [];
      while (set.length * row < 800) set.push(...own);
      const tiles = (copy) => set.map((m, i) => `<button class="lg" type="button" data-id="${m.id}"${copy || i >= own.length ? ' tabindex="-1" aria-hidden="true"' : ''}>${pic(m)}</button>`).join('');
      return `<div class="col"><div class="run" style="--d:${Math.round(set.length * row / (11 + (c % 3) * 3))}s">${tiles(false)}${tiles(true)}</div></div>`;
    }).join('');
  };
  const norm = (s) => s.toLowerCase().replace(/[’'"«»]/g, '');
  const draw = () => {
    const s = norm(q.value.trim()), showList = !!s;
    wall.hidden = showList; list.hidden = !showList;
    $$('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(!s && b.dataset.k === kind)));
    if (!showList) { drawWall(); return; }
    const found = MEMBERS.filter((m) => norm(`${m.n} ${m.w || ''}`).includes(s));
    $('#cards').innerHTML = found.map((m) => `<li><div class="pic">${pic(m)}</div><h3>${esc(m.n)}</h3><p class="kd">${KIND[m.k]}</p>${info(m)}</li>`).join('') || '<li class="none">Серед членів ВРК такої компанії немає. Перевірте назву або спробуйте латиницею.</li>';
    $('#found').textContent = `Знайдено: ${found.length}`;
  };
  $$('.seg button').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.k; q.value = ''; draw(); }));
  q.addEventListener('input', () => { draw(); (list.hidden ? $('.mem-foot') : $('#members')).scrollIntoView({ block: list.hidden ? 'nearest' : 'start' }); });
  addEventListener('resize', () => { const n = innerWidth <= 640 ? 3 : innerWidth <= 980 ? 4 : 6; if (n !== count && !wall.hidden) drawWall(); });

  const card = $('#card');
  cols.addEventListener('click', (e) => {
    const b = e.target.closest('.lg');
    if (!b) return;
    const m = MEMBERS.find((x) => x.id === b.dataset.id);
    card.innerHTML = `<div class="dlg"><button class="x" type="button" aria-label="Закрити">✕</button><div class="pic">${pic(m)}</div><h3>${esc(m.n)}</h3><p class="kd">${KIND[m.k]}</p>${info(m)}</div>`;
    wall.classList.add('stop');
    card.showModal();
  });
  card.addEventListener('click', (e) => { if (e.target === card || e.target.closest('.x')) card.close(); });
  card.addEventListener('close', () => wall.classList.remove('stop'));

  /* application: the plan buttons open the form, the address and the contacts */
  const apply = $('#apply'), copy = $('#copy');
  $$('[data-apply]').forEach((b) => b.addEventListener('click', () => {
    const full = b.dataset.apply === 'f';
    $('#ap-k').textContent = full ? 'Дійсний член, 18 000 грн / рік' : 'Асоційований член, 4 500 грн / рік';
    $('#ap-m').textContent = full ? 'дійсний' : 'асоційований';
    copy.textContent = 'Копіювати';
    apply.showModal();
  }));
  apply.addEventListener('click', (e) => { if (e.target === apply || e.target.closest('.x')) apply.close(); });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#adr').textContent); copy.textContent = 'Скопійовано'; }
    catch { getSelection().selectAllChildren($('#adr')); copy.textContent = 'Виділено, скопіюйте'; }
  });

  draw();
}
