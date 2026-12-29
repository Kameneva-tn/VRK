{
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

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

  /* market: each stripe is a year, the number rolls like a combination lock */
  const FORECAST = 2027, years = Object.keys(MARKET).map(Number).slice(1);
  const max = Math.max(...years.map((y) => MARKET[y][0]));
  const change = (now, was) => {
    if (now == null || was == null) return '';
    const p = Math.round((now / was - 1) * 100);
    return `<span class="${p < 0 ? 'dn' : 'up'}">${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)}%</span>`;
  };
  $('#num').innerHTML = [0, 1, 2, 3, 4].map((i) => `${i === 2 ? '<span class="gap"></span>' : ''}<span class="dg"><span style="--v:0;--i:${i}">${[...'0123456789'].map((d) => `<i>${d}</i>`).join('')}</span></span>`).join('');
  /* the stripe shows the figures, the year under it is a button with that year's report */
  const report = (y) => {
    const pdf = REPORT[y].endsWith('.pdf');
    return `<a class="get" href="${REPORT[y]}" target="_blank" rel="noopener" aria-label="${pdf ? 'Завантажити PDF' : 'Відкрити звіт на сайті ВРК'}: ${y === FORECAST ? 'прогноз на' : 'підсумки'} ${y}"><b>${y}</b><span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${pdf ? 'M8 1.5v8.6M4.2 6.6 8 10.4l3.8-3.8M2 14h12' : 'M4 12 12 4M5.5 4H12v6.5'}" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>${pdf ? 'PDF' : 'Звіт'}</span></a>`;
  };
  $('#yrs').insertAdjacentHTML('beforeend', years.map((y, i) => `<div class="yr${y === FORECAST ? ' fc' : ''}" data-y="${y}"><label><input type="radio" name="year" value="${y}" aria-label="${y}${y === FORECAST ? ', прогноз' : ''}: ${fmt(MARKET[y][0])} млн грн"><span class="bar" style="--h:${(MARKET[y][0] / max * 100).toFixed(1)};--i:${i}"><b>${(MARKET[y][0] / 1000).toFixed(1).replace('.', ',')}</b></span></label>${report(y)}</div>`).join(''));

  const show = (y) => {
    const [sum, ch] = MARKET[y], [was, chWas] = MARKET[y - 1];
    const digits = String(sum);
    $$('#num .dg>span').forEach((el, i) => el.style.setProperty('--v', digits[i]));
    $('#unit').innerHTML = `млн грн на рекламу в медіа, ${y === FORECAST ? `<b>прогноз на ${y}</b>` : `<b>${y}</b>`}&ensp;${change(sum, was)}`;
    $('#say').textContent = `${y}: ${fmt(sum)} млн грн`;
    $$('.st').forEach((dl, s) => {
      dl.innerHTML = [0, 1, 2].map((k) => k + s * 3).map((k) => `<div><dt>${CH[k]} ${change(ch[k], chWas[k])}</dt><dd>${ch[k] == null ? '—' : fmt(ch[k])}</dd></div>`).join('');
    });
  };
  const pick = (y) => { const r = $(`#yrs input[value="${y}"]`); if (!r.checked) { r.checked = true; show(y); } };
  $('#yrs').addEventListener('change', (e) => show(+e.target.value));
  /* with a mouse it is enough to run along the stripes */
  $$('.yr').forEach((el) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(+el.dataset.y); });
    el.lastElementChild.addEventListener('focus', () => pick(+el.dataset.y));
  });
  setTimeout(() => pick(2026), 60);
}
