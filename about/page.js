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
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    // the header is sticky, so scrollIntoView does nothing for it
    if (el.id === 'top') { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }));

  /* Наглядова рада: стрічка стоїть, чотири колонки портретів безперервно пливуть повз неї, як стіна партнерів на головній.
     Під час наведення, дотику чи фокуса все плавно спиняється і відкривається картка. */
  const board = $('#board'), stage = $('.stage'), card = $('.card'), wide = matchMedia('(min-width:1101px)');
  if (board) {
    const ROW = 256, lis = $$('#board .grid li'), LEN = Math.ceil(lis.length / 4) * ROW;
    const cols = [0, 1, 2, 3].map((k) => ({ lis: lis.filter((_, i) => i % 4 === k), off: ROW + (k === 1 || k === 2 ? ROW / 2 : 0), dir: k % 2 ? 1 : -1, speed: 16 + (k % 3) * 3 }));
    let hover = null, pin = null, shown = null, run = false, mult = 1, vel = 0, lastY = scrollY, lastT = 0, raf = 0;
    const put = (col) => col.lis.forEach((li, i) => { li.style.transform = `translate3d(0,${((((i * ROW + col.off) % LEN) + LEN) % LEN - ROW).toFixed(2)}px,0)`; });
    const place = () => {
      const f = pin || hover;
      if (f !== shown) {
        shown?.classList.remove('on'); shown = f; card.classList.toggle('on', !!f);
        if (f) { f.classList.add('on'); card.innerHTML = f.querySelector('.tip').innerHTML; }
      }
      if (!f) return;
      const s = stage.getBoundingClientRect(), r = f.getBoundingClientRect(), left = r.left - s.left < s.width / 2;
      const y = Math.max(0, Math.min(r.top - s.top - 20, s.height - card.offsetHeight));
      card.style.transform = `translate(${left ? r.right - s.left + 2 : r.left - s.left - card.offsetWidth - 2}px,${y}px)`;
    };
    const tick = (t) => {
      raf = 0; if (!run) return;
      const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
      vel += ((dt ? Math.abs(scrollY - lastY) / dt : 0) - vel) * (1 - Math.exp(-dt / 0.25)); lastY = scrollY;
      const stop = pin || hover;
      mult += ((stop ? 0 : 1 + Math.min(2, vel / 700)) - mult) * (1 - Math.exp(-dt / (stop ? 0.12 : 0.45)));
      if (mult > 0.002) cols.forEach((c) => { c.off += c.dir * c.speed * mult * dt; put(c); });
      place();
      if (seen && run) raf = requestAnimationFrame(tick);
    };
    let seen = false;
    const wake = () => { if (seen && run && !raf) { lastT = 0; lastY = scrollY; raf = requestAnimationFrame(tick); } };
    const mode = () => {
      run = wide.matches && !reduce; board.classList.toggle('run', run); hover = pin = null; place();
      if (run) { cols.forEach(put); wake(); } else lis.forEach((li) => { li.style.transform = ''; });
    };
    new IntersectionObserver((en) => { seen = en[en.length - 1].isIntersecting; wake(); }).observe(stage);
    wide.addEventListener('change', mode); mode();
    const sync = () => { if (wide.matches && !raf) place(); };
    stage.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { hover = e.target.closest('.face'); sync(); } });
    stage.addEventListener('pointerleave', () => { hover = null; sync(); });
    document.addEventListener('click', (e) => { // дотик: перший відкриває картку, наступний поруч закриває
      const f = e.target.closest?.('#board .face');
      if (!wide.matches || (f && hover)) return;
      pin = f === pin ? null : f; sync();
    });
    stage.addEventListener('focusin', (e) => {
      if (!wide.matches || !e.target.matches(':focus-visible')) return;
      pin = e.target; hover = null;
      if (run) { // підвести портрет із клавіатури на середину сцени
        const li = pin.closest('li'), c = cols.find((x) => x.lis.includes(li));
        c.off = (stage.clientHeight - 216) / 2 + ROW - c.lis.indexOf(li) * ROW; put(c); stage.scrollIntoView({ block: 'center' });
      }
      sync();
    });
    stage.addEventListener('focusout', () => { pin = null; sync(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (pin || hover)) { pin?.blur(); pin = hover = null; sync(); } });
  }

  /* напрями: рух як на головній. Картки виїжджають, фонове слово пливе, фігури хитаються ±10° під час прокрутки */
  const dirs = $('.dirs'), ghost = $('.ghost'), figs = $$('.dir-img').map((el, i) => ({ el, i, a: 0 }));
  if (dirs && !reduce) {
    const prog = (el) => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))); };
    let id = 0;
    const sway = () => {
      id = 0; let more = false;
      ghost.style.transform = `translateX(${(-18 * prog(dirs)).toFixed(2)}%)`;
      figs.forEach((f) => {
        const d = 10 * Math.sin(prog(f.el) * Math.PI * 2 + f.i * 0.9) - f.a;
        f.a += d * 0.12; if (Math.abs(d) > 0.05) more = true;
        f.el.style.setProperty('--ry', f.a.toFixed(2) + 'deg');
        f.el.style.setProperty('--sx', (0.55 + 0.45 * Math.cos((f.a - 30) * Math.PI / 180)).toFixed(3));
      });
      if (more) id = requestAnimationFrame(sway);
    };
    const kick = () => { id ||= requestAnimationFrame(sway); };
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); kick();
    const io = new IntersectionObserver((en) => {
      if (!en.some((x) => x.isIntersecting)) return;
      io.disconnect();
      $$('.dir').forEach((c, i) => c.animate([{ transform: 'translateX(120px)' }, { transform: 'none' }], { duration: 1000, delay: i * 70, easing: 'cubic-bezier(.215,.61,.355,1)', fill: 'backwards' }));
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe($('.dir-track'));
  }
}
