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

  /* стрічка між портретами повертається під час прокрутки, як на головній */
  const board = $('#board'), rib = $('.rib img');
  if (rib && !reduce) {
    let q = 0;
    const turn = () => { q = 0; const r = board.getBoundingClientRect(), p = (innerHeight - r.top) / (innerHeight + r.height); if (p > 0 && p < 1) rib.style.transform = `perspective(1600px) rotateY(${(15 * Math.sin(p * Math.PI * 4)).toFixed(2)}deg)`; };
    addEventListener('scroll', () => { q ||= requestAnimationFrame(turn); }, { passive: true }); turn();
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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.activeElement?.matches('#board .face')) document.activeElement.blur(); });
}
