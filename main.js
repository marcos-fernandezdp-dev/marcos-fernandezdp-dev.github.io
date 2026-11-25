(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero: crossfade gameplay screenshots
  const slides = [...document.querySelectorAll('.hero .slides img')];
  if (slides.length > 1 && !reduce) {
    let i = 0;
    setInterval(() => {
      slides[i].classList.remove('on');
      i = (i + 1) % slides.length;
      slides[i].classList.add('on');
    }, 6000);
  }

  // Respect reduced motion for background/gallery videos
  if (reduce) document.querySelectorAll('video[autoplay]').forEach(v => { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });

  // Hero: typed role
  const typed = document.querySelector('.typed');
  if (typed && !reduce) {
    const words = typed.dataset.words.split('|');
    let w = 0, c = words[0].length, deleting = true;
    const tick = () => {
      const word = words[w];
      if (deleting) {
        c--;
        if (c === 0) { deleting = false; w = (w + 1) % words.length; }
      } else {
        c++;
        if (c === words[w].length) { deleting = true; typed.textContent = words[w]; return setTimeout(tick, 2200); }
      }
      typed.textContent = (deleting ? word : words[w]).slice(0, c);
      setTimeout(tick, deleting ? 55 : 95);
    };
    setTimeout(tick, 2400);
  }

  // Project filters
  const buttons = document.querySelectorAll('.filters button');
  const items = document.querySelectorAll('[data-tags]');
  buttons.forEach(b => b.addEventListener('click', () => {
    buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.filter;
    items.forEach(el => { el.hidden = f !== 'all' && !el.dataset.tags.split(' ').includes(f); });
  }));

  // Recruiter dialog
  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => document.getElementById(b.dataset.open).showModal()));
  document.querySelectorAll('dialog').forEach(d => {
    d.querySelector('[data-close]')?.addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  });

  // Reveal on scroll
  const io = 'IntersectionObserver' in window && !reduce
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 })
    : null;
  document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));
})();
