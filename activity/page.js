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

  /* in-page links */
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    // the header is sticky, so scrollIntoView does nothing for it
    if (el.id === 'top') { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }));

  /* directions: a tile opens in place and shows its description, one at a time */
  const tiles = $$('.tile');
  const setOpen = (tile) => {
    tiles.forEach((t) => {
      const on = t === tile;
      t.classList.toggle('open', on);
      t.querySelector('button').setAttribute('aria-expanded', String(on));
      t.querySelector('.t-d').hidden = !on;
    });
    $('.tiles').classList.toggle('has-open', !!tile);
    if (tile) tile.scrollIntoView({ block: tile.offsetHeight > innerHeight - 100 ? 'start' : 'nearest' });
  };
  tiles.forEach((t) => t.querySelector('button').addEventListener('click', () => {
    const go = () => setOpen(t.classList.contains('open') ? null : t);
    if (document.startViewTransition && !reduce) document.startViewTransition(go); else go();
  }));

  /* a link such as #market opens that direction */
  const fromHash = () => {
    const d = document.getElementById('d-' + location.hash.slice(1));
    if (d) setOpen(d.closest('.tile'));
  };
  addEventListener('hashchange', fromHash);
  fromHash();

  /* projects: the line runs by itself, waits under the pointer or focus, and can be dragged */
  const reel = $('.reel'), track = $('.r-track');
  if (!reduce) {
    const own = [...track.children];
    own.forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.querySelector('a').tabIndex = -1;
      track.append(c);
    });
    const half = () => track.scrollWidth / 2;
    const LOOP = 90000;
    const run = track.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: LOOP, iterations: Infinity });
    const shift = (px) => { run.currentTime = (((run.currentTime || 0) + px / half() * LOOP) % LOOP + LOOP) % LOOP; };
    let over = false, focus = false, x = null, moved = 0;
    const sync = () => { if (over || focus || x !== null) run.pause(); else run.play(); };
    reel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { over = true; sync(); } });
    reel.addEventListener('pointerleave', () => { over = false; sync(); });
    reel.addEventListener('focusin', (e) => {
      if (!e.target.matches(':focus-visible')) return;
      focus = true; sync(); reel.scrollLeft = 0;
      shift(e.target.getBoundingClientRect().left - 24);
    });
    reel.addEventListener('focusout', () => { focus = false; sync(); });
    reel.addEventListener('scroll', () => { reel.scrollLeft = 0; });
    reel.addEventListener('pointerdown', (e) => { if (e.button) return; x = e.clientX; moved = 0; sync(); });
    addEventListener('pointermove', (e) => {
      if (x === null) return;
      const d = x - e.clientX;
      x = e.clientX; moved += Math.abs(d); shift(d);
      if (moved > 6) reel.classList.add('drag');
    });
    const drop = () => { if (x === null) return; x = null; reel.classList.remove('drag'); sync(); };
    addEventListener('pointerup', drop);
    addEventListener('pointercancel', drop);
    reel.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); moved = 0; } });
    reel.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); shift(e.deltaX); } }, { passive: false });
  }

  /* calendar: EVENTS comes from events.js, [date, days, title, note, link, kind or picture, picture position] */
  const MONTHS = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
  const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
  const ym = (s) => s.slice(0, 7);
  const first = ym(EVENTS[0][0]), last = ym(EVENTS[EVENTS.length - 1][0]);
  const now = new Date(), pad = (n) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  let cur = ym(today) < first ? first : ym(today) > last ? last : ym(today);
  const shift = (m, by) => { const [y, k] = m.split('-').map(Number), d = new Date(y, k - 1 + by, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };

  const card = ([date, days, title, note, link, kind, pos]) => {
    const a = el('a', 'ev'); a.href = link; a.target = '_blank'; a.rel = 'noopener';
    const from = +date.slice(8);
    if (kind === 'dl') a.classList.add('dl');
    else if (kind) {
      a.classList.add('pic');
      const img = el('img', ''); img.src = 'assets/' + kind; img.alt = '';
      if (pos) img.style.setProperty('--p', pos);
      a.append(img);
    }
    const b = el('span', 'ev-b'); b.append(el('span', 'ev-t', title), el('span', 'ev-s', note));
    a.append(el('span', 'ev-d', days > 1 ? `${from}–${from + days - 1}` : String(from)), b);
    return a;
  };
  const draw = () => {
    const [y, m] = cur.split('-').map(Number), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7, total = new Date(y, m, 0).getDate();
    const byDay = new Map(), covered = new Set(), out = [];
    EVENTS.filter((e) => ym(e[0]) === cur).forEach((e) => { const d = +e[0].slice(8); byDay.set(d, [...(byDay.get(d) || []), e]); for (let i = 0; i < e[1]; i++) covered.add(d + i); });
    const place = (n, d, span) => { n.style.setProperty('--r', Math.floor((lead + d - 1) / 7) + 1); n.style.setProperty('--c', (lead + d - 1) % 7 + 1); n.style.setProperty('--n', span); };
    for (let d = 1; d <= total; d++) {
      // the square stays under an announcement: it keeps the row square
      const c = el('div', 'day', covered.has(d) ? '' : String(d));
      if (`${cur}-${pad(d)}` === today) c.classList.add('today');
      place(c, d, 1); out.push(c);
      if (byDay.has(d)) {
        const list = byDay.get(d), span = Math.max(...list.map((e) => e[1])), w = el('div', 'evs' + (span > 1 ? ' wide' : ''));
        list.forEach((e) => w.append(card(e))); place(w, d, span); out.push(w);
      }
    }
    $('#grid').replaceChildren(...out);
    $('#month').textContent = `${MONTHS[m - 1]} ${y}`;
    $('#prev').disabled = cur <= first; $('#next').disabled = cur >= last;
  };
  $('#prev').addEventListener('click', () => { cur = shift(cur, -1); draw(); });
  $('#next').addEventListener('click', () => { cur = shift(cur, 1); draw(); });
  draw();
}
