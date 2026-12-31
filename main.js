// Renders the portfolio from content/site.json and content/projects.json.
// Edit the content through Pages CMS (app.pagescms.org); this file only handles layout and behaviour.
(async () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);

  // ---------- helpers ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = u => /^(https?:|mailto:|\/|#|[\w.-]+\.(html|pdf))/i.test(String(u || '').trim()) ? String(u).trim() : '#';
  // **bold**, _italic_, [text](url)
  const md = s => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])_(.+?)_(?=[\s.,;:!?)]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${esc(safeUrl(u))}">${t}</a>`);
  const paras = s => String(s || '').split(/\n\s*\n/).filter(p => p.trim()).map(p => `<p>${md(p.trim())}</p>`).join('');
  const list = a => Array.isArray(a) ? a.filter(x => x !== null && x !== undefined && x !== '') : [];
  const media = (m, cls = '') => {
    if (!m || (!m.image && !m.video)) return '';
    const inner = m.video
      ? `<video src="${esc(m.video)}" ${m.image ? `poster="${esc(m.image)}"` : ''} autoplay muted loop playsinline preload="metadata"></video>`
      : `<img src="${esc(m.image)}" alt="${esc(m.caption || '')}" loading="lazy">`;
    return `<figure class="${cls}">${inner}${m.caption ? `<figcaption>${md(m.caption)}</figcaption>` : ''}</figure>`;
  };
  // Component cards: a short description plus the controls a designer gets
  const cards = xs => list(xs).length ? `<div class="parts">${list(xs).map(c => `<article class="part"><h3>${esc(c.title)}</h3><p>${md(c.text)}</p>${list(c.controls).length ? `<div class="meta">${list(c.controls).map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}</article>`).join('')}</div>` : '';
  const gallery = items => {
    const xs = list(items).filter(m => m.image || m.video);
    if (!xs.length) return '';
    // Full-width items take a whole row; an odd one out among half-width items is widened too.
    const halves = xs.filter(m => !m.wide).length;
    let seen = 0;
    return `<div class="gallery">${xs.map(m => {
      if (m.wide) return media(m, 'wide');
      seen++;
      return media(m, halves % 2 && seen === 1 ? 'wide' : '');
    }).join('')}</div>`;
  };
  const load = async p => { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };

  let site, projects;
  try {
    [site, { projects }] = await Promise.all([load('content/site.json'), load('content/projects.json')]);
  } catch (e) {
    document.querySelector('main').innerHTML = `<div class="wrap" style="padding:120px 0"><p class="mono">Couldn't load the portfolio content.</p><p>${esc(e.message)}</p></div>`;
    return;
  }
  projects = list(projects);
  const cvTech = site.cv?.technical || '#';
  document.querySelectorAll('[data-cv]').forEach(a => a.href = cvTech);
  const footer = $('footer .wrap');
  if (footer) footer.innerHTML = `<span class="mono">© ${new Date().getFullYear()} ${esc(site.hero?.name_line_1)} ${esc(site.hero?.name_line_2)}</span><a class="mono" href="mailto:${esc(site.contact?.email)}">${esc(site.contact?.email)}</a>`;

  const page = document.body.dataset.page;
  if (page === 'home') renderHome(); else if (page === 'project') renderProject();
  afterRender();

  // ---------- home ----------
  function renderHome() {
    const h = site.hero || {};
    document.title = site.meta?.title || document.title;
    $('meta[name="description"]')?.setAttribute('content', site.meta?.description || '');
    const words = list(h.role_words);
    $('#hero').innerHTML = `
      ${h.background_video ? `<video src="${esc(h.background_video)}" ${h.background_poster ? `poster="${esc(h.background_poster)}"` : ''} autoplay muted loop playsinline aria-hidden="true"></video>`
        : h.background_poster ? `<img class="hero-img" src="${esc(h.background_poster)}" alt="">` : ''}
      <span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span>
      <div class="wrap">
        <p class="eyebrow mono">${esc(h.eyebrow)}</p>
        <h1>${esc(h.name_line_1)}<br>${esc(h.name_line_2)}</h1>
        <p class="role"><span class="typed" data-words="${esc(words.join('|'))}">${esc(words[0] || '')}</span><span class="caret"></span> ${esc(h.role_suffix)}</p>
        <div class="status">${list(h.status).map(s => `<div><span>${esc(s.label)}</span><strong>${esc(s.value)}</strong></div>`).join('')}</div>
      </div>`;

    $('#stats').innerHTML = `<div class="wrap">${list(site.stats).map(s => `<div class="stat"><b>${esc(s.value)}</b><span>${md(s.label)}</span></div>`).join('')}</div>`;

    const w = site.work || {};
    const big = projects.filter(p => p.card_size !== 'small');
    const small = projects.filter(p => p.card_size === 'small');
    const href = p => p.has_page ? `project.html?p=${encodeURIComponent(p.slug)}` : null;
    const card = p => {
      const link = href(p), tag = link ? 'a' : 'article';
      return `<${tag} class="card ${p.card_size === 'featured' ? 'big' : ''} reveal" ${link ? `href="${link}"` : ''} data-tags="${esc(list(p.filters).join(' '))}">
        <div class="thumb">${p.cover ? `<img src="${esc(p.cover)}" alt="${esc(p.title)}" loading="lazy">` : `<span class="thumb-text">${esc(p.cover_text || p.title)}</span>`}${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}</div>
        <div class="body">
          <div class="meta">${list(p.tags).map(t => `<span>${esc(t)}</span>`).join('')}</div>
          <h3>${esc(p.title)}</h3>
          <p>${md(p.summary)}</p>
          ${p.role_line ? `<p>${md(p.role_line)}</p>` : ''}
          ${link ? '<span class="more">' + (list(p.page?.decisions).length ? 'Read the case study' : 'See what I do there') + ' →</span>' : ''}
        </div></${tag}>`;
    };
    const mini = p => `<article class="mini reveal" data-tags="${esc(list(p.filters).join(' '))}">
        <div class="meta">${list(p.tags).map(t => `<span>${esc(t)}</span>`).join('')}</div>
        <h4>${p.has_page ? `<a href="${href(p)}">${esc(p.title)}</a>` : esc(p.title)}</h4><p>${md(p.summary)}</p></article>`;
    $('#work .wrap').innerHTML = `
      <p class="label mono">${esc(w.label)}</p><h2>${esc(w.title)}</h2><p class="intro">${md(w.intro)}</p>
      <div class="filters" role="group" aria-label="Filter projects">
        <button type="button" aria-pressed="true" data-filter="all">All</button>
        <button type="button" aria-pressed="false" data-filter="team">Team games</button>
        <button type="button" aria-pressed="false" data-filter="tech">Programming</button>
        <button type="button" aria-pressed="false" data-filter="design">Design</button>
      </div>
      <div class="grid">${big.map(card).join('')}</div>
      ${small.length ? `<div class="minis">${small.map(mini).join('')}</div>` : ''}`;

    const x = site.experience || {};
    $('#experience .wrap').innerHTML = `<p class="label mono">${esc(x.label)}</p><h2>${esc(x.title)}</h2>` +
      list(x.items).map(i => `<div class="xp reveal"><div class="when mono">${esc(i.when)}</div><div>
        <h3>${esc(i.title)}</h3><p class="where mono">${esc(i.where)}</p>
        ${list(i.bullets).length ? `<ul>${list(i.bullets).map(b => `<li>${md(b)}</li>`).join('')}</ul>` : ''}
        ${list(i.tags).length ? `<div class="ips">${list(i.tags).map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      </div></div>`).join('');

    const a = site.about || {};
    $('#about .wrap').innerHTML = `<div class="reveal"><p class="label mono">${esc(a.label)}</p><h2>${esc(a.title)}</h2>${paras(a.text)}</div>
      <ul class="skills reveal">${list(a.skills).map(s => `<li><span class="mono">${esc(s.label)}</span>${md(s.text)}</li>`).join('')}</ul>`;

    const c = site.contact || {};
    $('#contact .wrap').innerHTML = `<p class="label mono">${esc(c.label)}</p><h2>${esc(c.title)}</h2><p class="intro">${md(c.intro)}</p>
      <div class="contact-links">
        ${c.email ? `<a class="btn" href="mailto:${esc(c.email)}">Email me</a>` : ''}
        ${list(c.links).map(l => `<a class="btn ghost" href="${esc(safeUrl(l.url))}">${esc(l.label)}</a>`).join('')}
        ${site.cv?.technical ? `<a class="btn ghost" href="${esc(site.cv.technical)}">CV · Technical</a>` : ''}
        ${site.cv?.game_design ? `<a class="btn ghost" href="${esc(site.cv.game_design)}">CV · Game design</a>` : ''}
      </div>`;
  }

  // ---------- project page ----------
  function renderProject() {
    const slug = new URLSearchParams(location.search).get('p');
    const withPages = projects.filter(p => p.has_page);
    const idx = withPages.findIndex(p => p.slug === slug);
    const p = withPages[idx];
    if (!p) {
      $('main').innerHTML = `<div class="wrap" style="padding:140px 0 80px"><p class="label mono">404</p><h2>Project not found</h2><p><a href="index.html#work">← Back to all work</a></p></div>`;
      return;
    }
    const g = p.page || {};
    document.title = `${p.title} – ${site.hero?.name_line_1} ${site.hero?.name_line_2}`;
    $('meta[name="description"]')?.setAttribute('content', g.intro || p.summary || '');
    const prev = withPages[idx - 1], next = withPages[idx + 1];
    const decisions = list(g.decisions);
    $('main').innerHTML = `
      <section class="cs-hero" style="padding:0">
        ${g.hero_image || p.cover ? `<img src="${esc(g.hero_image || p.cover)}" alt=""${{ top: '50% 0', bottom: '50% 100%', left: '15% 50%', right: '85% 50%' }[g.hero_focus] ? ` style="object-position:${{ top: '50% 0', bottom: '50% 100%', left: '15% 50%', right: '85% 50%' }[g.hero_focus]}"` : ''}>` : ''}
        <div class="wrap">
          <a class="back mono" href="index.html#work">← All work</a>
          ${g.eyebrow ? `<p class="mono" style="color:#e3a487;margin:0 0 12px">${esc(g.eyebrow)}</p>` : ''}
          <h1>${esc(p.title)}</h1>
          <p>${md(g.intro || p.summary)}</p>
        </div>
      </section>
      ${list(g.facts).length ? `<div class="wrap"><div class="facts">${list(g.facts).map(f => `<div><span class="mono">${esc(f.label)}</span><strong>${esc(f.value)}</strong></div>`).join('')}</div></div>` : ''}
      <section class="cs"><div class="wrap cs-cols"><div>
        ${g.overview_title || g.overview ? `<p class="label mono">Overview</p>${g.overview_title ? `<h2>${esc(g.overview_title)}</h2>` : ''}${paras(g.overview)}` : ''}
        ${g.feature_media && (g.feature_media.image || g.feature_media.video) ? `<div class="gallery">${media(g.feature_media, 'wide')}</div>` : ''}
        ${list(g.did).length ? `<p class="label mono">What I did</p><ul class="did">${list(g.did).map(d => `<li>${md(d)}</li>`).join('')}</ul>` : ''}
        ${decisions.length ? `<p class="label mono" style="margin-top:40px">Design decisions</p><h2>How it works</h2>` + decisions.map((d, i) => `
          <article class="decision"><header><span class="mono">${String(i + 1).padStart(2, '0')}</span><h3>${esc(d.title)}</h3></header>
            <div class="pdo"><div><span class="mono">Problem</span><p>${md(d.problem)}</p></div><div><span class="mono">Decision</span><p>${md(d.decision)}</p></div><div><span class="mono">Outcome</span><p>${md(d.outcome)}</p></div></div>
          </article>`).join('') : ''}
        ${gallery(g.gallery)}
        ${list(g.sections).map(s => `${s.label ? `<p class="label mono" style="margin-top:40px">${esc(s.label)}</p>` : ''}${s.title ? `<h2>${esc(s.title)}</h2>` : ''}${paras(s.text)}${cards(s.cards)}${gallery(s.media)}`).join('')}
      </div>
      <aside class="aside">
        ${list(g.links).length ? `<h4 class="mono">Links</h4>${list(g.links).map(l => `<a href="${esc(safeUrl(l.url))}">${esc(l.label)} ↗</a>`).join('')}` : ''}
        ${list(g.tools).length ? `<h4 class="mono" style="margin-top:20px">Tools</h4><div class="meta">${list(g.tools).map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      </aside></div></section>
      <div class="wrap next">
        ${prev ? `<a class="mono" href="project.html?p=${encodeURIComponent(prev.slug)}">← ${esc(prev.title)}</a>` : `<a class="mono" href="index.html#work">← All work</a>`}
        ${next ? `<a class="mono" href="project.html?p=${encodeURIComponent(next.slug)}">Next: ${esc(next.title)} →</a>` : `<a class="mono" href="index.html#work">All work →</a>`}
      </div>`;
  }

  // ---------- behaviour ----------
  function afterRender() {
    // Clips play while they are on screen; a click pauses or resumes them.
    const clips = [...document.querySelectorAll('video')];
    clips.forEach(v => { v.muted = true; });
    if (reduce) clips.forEach(v => { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });
    else {
      const start = v => { if (!v.dataset.stopped) v.play().catch(() => { if (!v.closest('.hero')) v.controls = true; }); };
      const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start(e.target) : e.target.pause()), { threshold: .15 });
      clips.forEach(v => {
        seen.observe(v);
        v.addEventListener('canplay', () => { const r = v.getBoundingClientRect(); if (v.paused && r.bottom > 0 && r.top < innerHeight) start(v); });
        if (!v.closest('.hero')) v.addEventListener('click', () => { if (v.controls) return; if (v.paused) { delete v.dataset.stopped; start(v); } else { v.dataset.stopped = '1'; v.pause(); } });
      });
    }

    const typed = $('.typed');
    if (typed && !reduce) {
      const words = typed.dataset.words.split('|').filter(Boolean);
      if (words.length > 1) {
        let w = 0, c = words[0].length, deleting = true;
        const tick = () => {
          const word = words[w];
          if (deleting) { c--; if (c === 0) { deleting = false; w = (w + 1) % words.length; } }
          else { c++; if (c === words[w].length) { deleting = true; typed.textContent = words[w]; return setTimeout(tick, 2200); } }
          typed.textContent = (deleting ? word : words[w]).slice(0, c);
          setTimeout(tick, deleting ? 55 : 95);
        };
        setTimeout(tick, 2400);
      }
    }

    const buttons = document.querySelectorAll('.filters button');
    const items = document.querySelectorAll('[data-tags]');
    buttons.forEach(b => b.addEventListener('click', () => {
      buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const f = b.dataset.filter;
      items.forEach(el => { el.hidden = f !== 'all' && !el.dataset.tags.split(' ').includes(f); });
    }));

    const io = 'IntersectionObserver' in window && !reduce
      ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 })
      : null;
    document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
})();
