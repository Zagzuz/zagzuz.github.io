(() => {
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function film(f) {
    if (!f || typeof f.title !== 'string' || !f.title.trim()) return; // fallback: marquee + Letterboxd
    const link = $('watching');
    const title = $('film');
    title.textContent = f.title.trim() + (f.year ? ' (' + f.year + ')' : '');
    title.title = title.textContent;
    if (typeof f.url === 'string' && /^https?:\/\//.test(f.url)) link.href = f.url;
    const sub = $('film-sub');
    sub.textContent = '';
    const src = document.createElement('span');
    src.textContent = 'Letterboxd';
    sub.append(src);
    if (f.placeholder) {
      const tag = document.createElement('span');
      tag.className = 'ph';
      const ja = document.createElement('span'); ja.className = 'ja'; ja.textContent = 'サンプル';
      const en = document.createElement('span'); en.className = 'en'; en.textContent = 'placeholder';
      tag.append(ja, en);
      sub.append(tag);
    }
    if (typeof f.image === 'string' && /^(assets\/|https?:\/\/)/.test(f.image)) {
      const img = $('poster');
      img.src = f.image;
      img.hidden = false;
      img.onerror = () => { img.hidden = true; };
    }
  }

  function github(g) {
    if (!g) return;
    const m = $('gh-metrics');
    m.textContent = '';
    const bits = [];
    if (typeof g.public_repos === 'number') bits.push(g.public_repos + ' repos');
    if (typeof g.stars === 'number') bits.push('★ ' + g.stars);
    m.textContent = bits.join('  ');
    if (Array.isArray(g.languages) && g.languages.length) {
      const langs = document.createElement('span');
      langs.className = 'gh-langs';
      langs.textContent = g.languages.slice(0, 3).join(' · ');
      m.append(langs);
    }
    const list = $('gh-repos');
    list.textContent = '';
    (Array.isArray(g.repos) ? g.repos.slice(0, 3) : []).forEach((r) => {
      if (!r || typeof r.name !== 'string') return;
      const row = document.createElement('span');
      row.className = 'gh-repo';
      const n = document.createElement('span'); n.className = 'gh-name'; n.textContent = r.name;
      const meta = document.createElement('span'); meta.className = 'gh-meta';
      meta.textContent = [r.language || '', '★' + (r.stars || 0), r.updated || ''].filter(Boolean).join(' ');
      row.append(n, meta);
      list.append(row);
    });
  }

  function xpost(x) {
    if (!x || typeof x.text !== 'string' || !x.text.trim()) return; // handle-only fallback
    const p = $('x-post');
    let t = x.text.replace(/https?:\/\/t\.co\/\S+/g, '').replace(/\s+/g, ' ').trim();
    if (t.length > 90) t = t.slice(0, 88).trimEnd() + '…';
    p.textContent = t || x.text.trim();
    p.hidden = false;
    if (typeof x.date === 'string' && x.date) {
      const d = $('x-date');
      d.textContent = x.date;
      d.hidden = false;
    }
    if (typeof x.url === 'string' && /^https:\/\/(x|twitter)\.com\//.test(x.url)) $('x-link').href = x.url;
  }

  fetch('data.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d) return;
      film(d.film);
      github(d.github);
      xpost(d.x);
    })
    .catch(() => {});

  // say hi: open the mail client with the typed text as the body
  const form = $('sayhi');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('sayhi-text').value.trim();
    const href = 'mailto:heckfynook@gmail.com?subject=' + encodeURIComponent('Hello from your site') +
      (text ? '&body=' + encodeURIComponent(text) : '');
    const box = form.closest('.postwidget');
    if (!reduced.matches) {
      box.classList.remove('dropping');
      void box.offsetWidth;
      box.classList.add('dropping');
      setTimeout(() => box.classList.remove('dropping'), 900);
    }
    setTimeout(() => { window.location.href = href; }, reduced.matches ? 0 : 650);
  });

  // butai teaser: tiny pixel map of Kansai with blinking yose / theater pins
  const cv = $('kansai');
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  // Coarse land mask, 32 x 22 cells. '#' land, '.' sea.
  const land = [
    '................................',
    '.....................###########',
    '...................#############',
    '..................##############',
    '.................#########...###',
    '....##..........########.....###',
    '...####........########......###',
    '..######......#########......###',
    '.########....##########.......##',
    '.#########..###########.......##',
    '..######################......##',
    '...#####################.....###',
    '....###################......###',
    '.....###..###########........###',
    '......#....########..........##.',
    '............######...........##.',
    '............#####............#..',
    '.............:###...............'.replace(':', '#'),
    '..............##................',
    '...............#................',
    '................................',
    '................................',
  ];
  const pins = [
    { x: 17, y: 9, c: '#ff7aa8' },  // Osaka
    { x: 20, y: 7, c: '#ffe27a' },  // Kyoto
    { x: 13, y: 10, c: '#7df9ff' }, // Kobe
    { x: 19, y: 11, c: '#ffb347' }, // Nara
    { x: 17, y: 13, c: '#b9ff8a' }, // south Osaka
  ];
  function drawMap(t) {
    ctx.clearRect(0, 0, W, H);
    const s = 2;
    const ox = Math.floor((W - 32 * s) / 2), oy = Math.floor((H - 22 * s) / 2);
    for (let y = 0; y < land.length; y++) {
      for (let x = 0; x < 32; x++) {
        if (land[y][x] !== '#') continue;
        ctx.fillStyle = ((x * 7 + y * 3) % 11 === 0) ? '#3d6b4a' : '#345c41';
        ctx.fillRect(ox + x * s, oy + y * s, s, s);
      }
    }
    // bay
    ctx.fillStyle = '#1d3a5c';
    pins.forEach((p, i) => {
      const on = reduced.matches ? true : (Math.floor(t / 420) + i) % 3 !== 0;
      const px = ox + p.x * s, py = oy + p.y * s;
      if (on) {
        ctx.fillStyle = p.c;
        ctx.fillRect(px - 1, py - 1, 4, 4);
        ctx.fillStyle = '#ffffffaa';
        ctx.fillRect(px, py, 1, 1);
      } else {
        ctx.fillStyle = p.c + '55';
        ctx.fillRect(px, py, 2, 2);
      }
    });
  }
  let last = -1;
  function loop(now) {
    if (now - last > 120) { drawMap(now); last = now; }
    if (!reduced.matches) requestAnimationFrame(loop);
  }
  drawMap(0);
  if (!reduced.matches) requestAnimationFrame(loop);
})();
