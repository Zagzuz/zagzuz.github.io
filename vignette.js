(() => {
  const canvas = document.getElementById('tale');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const W = canvas.width, H = canvas.height;

  // Same Momotaro colors as the LOOPLINE runner: red headband, peach skin, gold vest.
  const momo = [
    '........................',
    '.........kkkk...........',
    '........kkkkkk..........',
    '.......kkkkkkkk.........',
    '.......rrrrrrrrrr.......',
    '.......kssssssk.r.......',
    '.......ksksssksk........',
    '........ksssssk.........',
    '........ksppspk.........',
    '.......yyykkkyyy........',
    '......yyyyyyyyyyy.......',
    '.....ssyyyppyyyss.......',
    '.....k.yyyyyyyy.k.......',
    '.......rryyrrr..........',
    '........dddddd..........',
    '........ddd.dd..........',
    '........ss..ss..........',
    '.......kkk..kkk.........',
  ];
  const pal = { k:'#211c24', s:'#f6d2aa', r:'#d94b38', y:'#e8b84f', p:'#f3a2a5', d:'#56382e',
    o:'#3f8f4a', O:'#2f6b38', h:'#f4e6c8', c:'#c9c2ea', w:'#fff6df', n:'#8b3e35' };

  function light() {
    return darkQuery.matches
      ? { spark:'#ffe27a', shade:'#07081c88' }
      : { spark:'#fff3cf', shade:'#2b2f6666' };
  }

  function blit(rows, x, y) {
    for (let row = 0; row < rows.length; row++) {
      const line = rows[row];
      for (let col = 0; col < line.length; col++) {
        const ch = line[col];
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x + col, y + row, 1, 1);
      }
    }
  }

  function oni(x, y, swing) {
    ctx.fillStyle = pal.O;
    ctx.fillRect(x + 6, y + 8, 14, 16);
    ctx.fillStyle = pal.o;
    ctx.fillRect(x + 7, y + 9, 12, 12);
    ctx.fillStyle = pal.h;
    ctx.fillRect(x + 6, y + 4, 3, 5);
    ctx.fillRect(x + 17, y + 4, 3, 5);
    ctx.fillStyle = pal.k;
    ctx.fillRect(x + 9, y + 12, 2, 2);
    ctx.fillRect(x + 15, y + 12, 2, 2);
    ctx.fillStyle = pal.n;
    ctx.fillRect(x + 11, y + 16, 4, 2);
    ctx.fillStyle = pal.d;
    ctx.fillRect(x + 8, y + 24, 4, 6);
    ctx.fillRect(x + 14, y + 24, 4, 6);
    if (swing === 0) {
      ctx.fillRect(x + 1, y + 10, 3, 14);
      ctx.fillRect(x - 1, y + 8, 6, 4);
    } else if (swing === 1) {
      ctx.fillRect(x + 2, y + 6, 12, 3);
      ctx.fillRect(x + 12, y + 4, 4, 6);
    } else {
      ctx.fillRect(x + 3, y + 14, 10, 3);
      ctx.fillRect(x + 11, y + 12, 5, 5);
    }
  }

  function sword(x, y, pose) {
    ctx.fillStyle = pal.c;
    if (pose === 0) {
      ctx.fillRect(x, y + 10, 2, 10);
      ctx.fillRect(x - 1, y + 9, 4, 2);
    } else if (pose === 1) {
      ctx.fillRect(x + 2, y + 4, 2, 12);
      ctx.fillRect(x + 1, y + 3, 4, 2);
    } else if (pose === 2) {
      ctx.fillRect(x + 6, y + 8, 10, 2);
      ctx.fillRect(x + 5, y + 7, 2, 4);
    } else {
      ctx.fillRect(x + 2, y + 12, 8, 2);
      ctx.fillRect(x + 1, y + 11, 2, 4);
    }
  }

  function draw(frame) {
    const th = light();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    // 0 approach, 1 close in, 2 clash, 3 recoil, then loop.
    const momoX = [0, 8, 14, 6][frame];
    const oniX = [62, 54, 48, 56][frame];
    const pose = frame === 3 ? 3 : frame;
    ctx.fillStyle = th.shade;
    ctx.fillRect(momoX + 4, 40, 16, 2);
    ctx.fillRect(oniX + 6, 40, 16, 2);
    blit(momo, momoX, 22);
    sword(momoX + 20, 28, pose);
    oni(oniX, 10, pose === 3 ? 0 : pose);
    if (frame === 2) {
      ctx.fillStyle = th.spark;
      ctx.fillRect(42, 28, 3, 3);
      ctx.fillRect(46, 25, 2, 2);
      ctx.fillRect(40, 32, 2, 2);
    }
  }

  function fit() {
    const pad = 8;
    const maxScale = Math.max(1, Math.floor((window.innerWidth - pad) / W));
    // Previous desktop draw was 2 CSS px per art pixel. 5 is about 2.5x; 4 is 2x.
    const want = window.innerWidth >= 760 ? 5 : 4;
    const scale = Math.max(1, Math.min(want, maxScale));
    canvas.style.width = (W * scale) + 'px';
    canvas.style.height = (H * scale) + 'px';
  }

  let frame = 2, last = 0, raf = 0, visible = true;
  function tick(now) {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    if (now - last > 180) {
      frame = (frame + 1) % 4;
      last = now;
      draw(frame);
    }
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (reduced.matches) {
      draw(2);
      return;
    }
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  fit();
  draw(reduced.matches ? 2 : 0);
  window.addEventListener('resize', fit);
  if (window.IntersectionObserver) {
    new IntersectionObserver((entries) => {
      visible = entries[0] && entries[0].isIntersecting;
      if (visible) start(); else stop();
    }, { rootMargin: '40px' }).observe(canvas);
  } else {
    start();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else start();
  });
  reduced.addEventListener('change', () => { stop(); start(); });
  darkQuery.addEventListener('change', () => draw(reduced.matches ? 2 : frame));
})();
