(() => {
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const LETTERBOXD = 'https://boxd.it/6rS0X';
  const FILMARKS = 'https://filmarks.com/users/userioFZmfK075R';
  let widgetData = null;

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

  function setPoster(img, item, label) {
    if (!img) return;
    if (item && typeof item.image === 'string' && /^(assets\/|https:\/\/)/.test(item.image)) {
      img.alt = label;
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

  const posters = document.querySelectorAll('.cinema .facade a');
  const popup = $('film-popup');
  let hovered, focused, held, timer;

  function positionPopup() {
    const link = held || hovered || focused;
    if (!link && popup.hidden) return;
    popup.hidden = !link;
    if (!link) return;
    const label = link.getAttribute('aria-label');
    if (popup.textContent !== label) popup.textContent = label;
    const rect = link.getBoundingClientRect();
    const { width, height } = popup.getBoundingClientRect();
    const left = rect.left + (rect.width - width) / 2;
    const above = rect.top - height - 8;
    const top = above >= 8 ? above : rect.bottom + 8;
    popup.style.left = Math.max(8, Math.min(left, document.documentElement.clientWidth - width - 8)) + 'px';
    popup.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + 'px';
  }

  function release() {
    clearTimeout(timer);
    held = null;
    positionPopup();
  }

  function dismissPopup() {
    hovered = focused = null;
    release();
  }

  // A second touch anywhere cancels the current hold.
  document.addEventListener('touchstart', dismissPopup, { capture: true, passive: true });
  posters.forEach(link => {
    link.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      hovered = link;
      positionPopup();
    });
    link.addEventListener('pointerleave', () => {
      if (hovered === link) hovered = null;
      positionPopup();
    });
    link.addEventListener('focus', () => {
      if (!link.matches(':focus-visible')) return;
      focused = link;
      positionPopup();
    });
    link.addEventListener('blur', () => {
      focused = null;
      positionPopup();
    });

    link.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      timer = setTimeout(() => {
        held = link;
        positionPopup();
      }, 450);
    }, { passive: true });
    link.addEventListener('touchend', e => {
      // Cancel the browser's follow-up click only for a completed hold.
      if (held === link) e.preventDefault();
      release();
    }, { passive: false });
    link.addEventListener('touchcancel', release);
    link.addEventListener('contextmenu', e => {
      if (held === link || e.pointerType === 'touch') e.preventDefault();
    });
  });
  window.addEventListener('scroll', release);
  window.addEventListener('resize', positionPopup);
  window.addEventListener('blur', dismissPopup);

  function film(data) {
    const pack = filmItems(data);
    const items = pack.placeholder ? [] : pack.items.filter((item) => item && (item.title || item.title_ja || item.title_en));
    document.querySelector('.cinema').classList.toggle('is-empty', !items.length);
    posters.forEach((link, index) => {
      const item = items[index];
      link.hidden = !item;
      if (!item) return;
      const label = filmTitle(item);
      link.href = filmHref(item);
      link.setAttribute('aria-label', label);
      setPoster(link.querySelector('img'), item, label);
    });
    positionPopup();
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

  const plot = document.querySelector('.billboard');
  const theater = document.querySelector('.theater');
  const board = plot.querySelector('.board');
  const media = board.querySelector('.x-media');
  let frame = 0;

  // Measure all variants in one isolated batch. Stand-ins reserve the same
  // aspect ratios as the photos without fetching a second set of images.
  function fitBoard() {
    frame = 0;
    const available = plot.getBoundingClientRect().width;
    const target = theater.offsetHeight - plot.querySelector('.legs').offsetHeight;
    const photos = [...media.children];
    const ratio = photos.length === 1 ? Number(photos[0].style.getPropertyValue('--ratio')) : 0;
    const portrait = ratio > 0 && ratio < .8;
    const canPair = available >= 520 && ratio > 0 && ratio <= 1.25;
    const short = [...$('x-post').textContent].length <= 40;
    // Wrap a short caption before it displaces the scenery beside a portrait.
    board.classList.toggle('short-portrait', portrait && short);
    const start = !photos.length ? (short ? 380 : 485) : portrait ? 520 : 640;
    const limit = Math.min(720, Math.round(start * 1.15));

    const probes = document.createElement('div');
    probes.className = 'probes';
    probes.setAttribute('aria-hidden', 'true');
    const variants = [];
    for (const beside of canPair ? [false, true] : [false]) {
      for (const width of new Set([Math.min(start, available), Math.min(limit, available)])) {
        const panel = board.cloneNode(false);
        panel.classList.toggle('beside', beside);
        // Let short copy and a single photo claim only their intrinsic width.
        // Galleries still share the full trial width across their tracks.
        panel.style.width = photos.length > 1 ? '100%' : 'fit-content';
        panel.style.maxWidth = width + 'px';
        const copy = board.firstElementChild.cloneNode(true);
        copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        const pictures = media.cloneNode(false);
        for (const photo of photos) {
          const box = document.createElement('span');
          box.className = 'x-photo';
          box.style.cssText = photo.style.cssText;
          pictures.append(box);
        }
        panel.append(copy, pictures);
        probes.append(panel);
        variants.push({ panel, copy, pictures, beside });
      }
    }
    plot.append(probes);
    const layouts = new Map();
    for (const variant of variants) {
      const { panel, copy, pictures, beside } = variant;
      variant.width = panel.getBoundingClientRect().width;
      variant.area = [...pictures.children].reduce((sum, box) => sum + box.offsetWidth * box.offsetHeight, 0);
      variant.textHeight = copy.querySelector('.x-post').offsetHeight;
      // Extra row height is more expensive than space already available
      // beside the theater. Keep portraits side by side when readable.
      variant.cost = panel.offsetHeight + Math.max(0, panel.offsetHeight - target)
        + (portrait && !beside ? 80 : 0);
      const smaller = layouts.get(beside);
      if (!smaller || variant.area >= smaller.area * 1.1 && variant.area > 0 ||
          variant.textHeight < smaller.textHeight || ratio > 2.2) layouts.set(beside, variant);
    }
    probes.remove();
    const stacked = layouts.get(false);
    const paired = layouts.get(true);
    const best = paired && paired.cost < stacked.cost && paired.area >= stacked.area * .9 ? paired : stacked;
    const link = $('x-link');
    const width = best.width + 'px';
    if (link.style.getPropertyValue('--width') !== width) link.style.setProperty('--width', width);
    board.classList.toggle('beside', best.beside);
  }

  function scheduleBoard() {
    if (!frame) frame = requestAnimationFrame(fitBoard);
  }

  // Ignore row-height changes caused by the board itself.
  let lastWidth;
  const observer = new ResizeObserver(entries => {
    for (const entry of entries) {
      if (entry.target === theater) scheduleBoard();
      else if (lastWidth !== entry.contentRect.width) {
        lastWidth = entry.contentRect.width;
        scheduleBoard();
      }
    }
  });
  observer.observe(plot);
  observer.observe(theater);
  document.fonts.ready.then(scheduleBoard);

  function xText(x) {
    if (!x || typeof x.text !== 'string') return;
    const translation = x['text_' + document.documentElement.lang];
    const text = typeof translation === 'string' && translation.trim() ? translation : x.text;
    const p = $('x-post');
    p.textContent = text.replace(/https?:\/\/t\.co\/\S+/g, '').replace(/\s+/g, ' ').trim() || text.trim();
    p.hidden = !p.textContent;
  }

  function xpost(x) {
    if (!x || typeof x.text !== 'string') return;
    xText(x);
    if (typeof x.date === 'string' && x.date) {
      const d = $('x-date');
      d.textContent = x.date;
      d.hidden = false;
    }
    if (typeof x.url === 'string' && /^https:\/\/(x|twitter)\.com\//.test(x.url)) $('x-link').href = x.url;

    const images = Array.isArray(x.images) ? x.images : [x.image];
    function updateMedia() {
      media.hidden = !media.childElementCount;
      const first = media.firstElementChild;
      if (first) {
        first.id = 'x-photo';
        const ratio = first.style.getPropertyValue('--ratio');
        board.style.setProperty('--photo-width', 'calc(var(--cap) * ' + ratio + ')');
      }
      scheduleBoard();
    }
    for (const src of images.slice(0, 4)) {
      if (typeof src !== 'string' || !/^https:\/\/pbs\.twimg\.com\//.test(src)) continue;
      const photo = new Image();
      photo.className = 'x-photo';
      photo.alt = '';
      photo.style.setProperty('--ratio', images.length === 1 ? 676 / 1200 : 1);
      photo.onload = () => {
        photo.style.setProperty('--ratio', photo.naturalWidth / photo.naturalHeight);
        updateMedia();
      };
      photo.onerror = () => {
        photo.remove();
        updateMedia();
      };
      media.append(photo);
      photo.src = src;
    }
    updateMedia();
  }


  fetch('data.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d) return;
      widgetData = d;
      film(d);
      github(d.github);
      xpost(d.x);
    })
    .catch(() => {});

  new MutationObserver(() => {
    if (!widgetData) return;
    film(widgetData);
    xText(widgetData.x);
    scheduleBoard();
  })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  // say hi: open the mail client with the typed text as the body
  const form = $('sayhi');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('sayhi-text').value.trim();
    const subject = document.documentElement.lang === 'en' ? 'Hello from your site' : 'サイトからこんにちは';
    const href = form.action + '?subject=' + encodeURIComponent(subject) +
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
