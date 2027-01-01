(() => {
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const LETTERBOXD = 'https://boxd.it/6rS0X';
  const FILMARKS = 'https://filmarks.com/users/userioFZmfK075R';
  let filmData = null;

  function filmTitle(item) {
    const en = document.documentElement.lang === 'en';
    const title = en
      ? (item.title_en || item.title || item.title_ja || '')
      : (item.title_ja || item.title || item.title_en || '');
    return title.trim() + (item.year ? ' (' + item.year + ')' : '');
  }

  function filmHref(item) {
    const en = document.documentElement.lang === 'en';
    if (en) {
      if (typeof item.letterboxd === 'string' && /^https:\/\/(letterboxd\.com|boxd\.it)\//.test(item.letterboxd)) {
        return item.letterboxd;
      }
      const title = (item.title_en || item.title || item.title_ja || '').trim();
      return title ? 'https://letterboxd.com/search/films/' + encodeURIComponent(title) + '/' : LETTERBOXD;
    }
    if (typeof item.filmarks === 'string' && /^https:\/\/filmarks\.com\/movies\/\d+/.test(item.filmarks)) {
      return item.filmarks;
    }
    if (typeof item.letterboxd === 'string' && /^https:\/\/(letterboxd\.com|boxd\.it)\//.test(item.letterboxd)) {
      return item.letterboxd;
    }
    return FILMARKS;
  }

  function setPoster(img, item) {
    if (!img) return;
    if (item && typeof item.image === 'string' && /^(assets\/|https:\/\/)/.test(item.image)) {
      img.alt = filmTitle(item);
      img.hidden = false;
      img.onerror = () => { img.hidden = true; };
      img.src = item.image;
    } else {
      img.hidden = true;
      img.alt = '';
    }
  }

  function filmItems(data) {
    if (data && data.films && Array.isArray(data.films.items)) return data.films;
    if (data && data.film && !data.film.placeholder && data.film.title) {
      return { placeholder: false, items: [data.film] };
    }
    return { placeholder: true, items: [] };
  }

  function film(data) {
    filmData = data;
    const pack = filmItems(data);
    const items = pack.placeholder ? [] : pack.items.filter((item) => item && (item.title || item.title_ja || item.title_en));
    const lead = $('film-lead');
    const caption = $('film-caption');
    const title = $('film');
    const poster = $('poster');
    const cinema = document.querySelector('.cinema');
    if (!items.length) {
      if (cinema) cinema.classList.add('is-empty');
      title.textContent = '';
      title.title = '';
      const fallback = document.documentElement.lang === 'en' ? LETTERBOXD : FILMARKS;
      lead.href = fallback;
      if (caption) caption.href = fallback;
      poster.hidden = true;
      poster.alt = '';
      ['film-2', 'film-3'].forEach((id) => { const a = $(id); if (a) a.hidden = true; });
      return;
    }
    if (cinema) cinema.classList.remove('is-empty');
    const latest = items[0];
    const label = filmTitle(latest);
    title.textContent = label;
    title.title = label;
    lead.href = filmHref(latest);
    if (caption) caption.href = lead.href;
    setPoster(poster, latest);
    [1, 2].forEach((index) => {
      const link = $('film-' + (index + 1));
      const img = $('poster-' + (index + 1));
      const item = items[index];
      if (!link) return;
      if (!item) { link.hidden = true; return; }
      link.hidden = false;
      link.href = filmHref(item);
      link.title = filmTitle(item);
      setPoster(img, item);
    });
  }

  function github(g) {
    if (!g) return;
    const list = $('gh-repos');
    list.textContent = '';
    (Array.isArray(g.repos) ? g.repos.slice(0, 3) : []).forEach((r) => {
      if (!r || typeof r.name !== 'string') return;
      const row = document.createElement('span');
      row.className = 'gh-repo';
      const n = document.createElement('span'); n.className = 'gh-name'; n.textContent = r.name;
      const meta = document.createElement('span'); meta.className = 'gh-meta';
      meta.textContent = [r.language || '', r.updated || ''].filter(Boolean).join(' ');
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
    const photo = $('x-photo');
    const board = photo && photo.closest('.board');
    if (photo && typeof x.image === 'string' && /^https:\/\/pbs\.twimg\.com\//.test(x.image)) {
      photo.onload = () => {
        photo.hidden = false;
        if (board) board.classList.add('has-photo');
      };
      photo.onerror = () => {
        photo.hidden = true;
        photo.removeAttribute('src');
        if (board) board.classList.remove('has-photo');
      };
      photo.src = x.image;
    } else if (photo) {
      photo.hidden = true;
      if (board) board.classList.remove('has-photo');
    }
  }

  fetch('data.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d) return;
      film(d);
      github(d.github);
      xpost(d.x);
    })
    .catch(() => {});

  new MutationObserver(() => { if (filmData) film(filmData); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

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
