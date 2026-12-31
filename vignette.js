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

  function scene() {
    const night = darkQuery.matches;
    return night
      ? { sky:'#07081c', hill:'#15143a', ground:'#0d0c22', spark:'#ffe27a' }
      : { sky:'#7a4f86', hill:'#e08a78', ground:'#3a3262', spark:'#fff3cf' };
  }

  function blit(rows, x, y, flip) {
    for (let row = 0; row < rows.length; row++) {
      const line = rows[row];
      for (let col = 0; col < line.length; col++) {
        const ch = line[col];
        if (ch === '.' || !pal[ch]) continue;
        const px = flip ? x + (line.length - 1 - col) : x + col;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(px, y + row, 1, 1);
      }
    }
  }

  function oni(x, y, swing) {
    // Original oni: green body, cream horns, wooden club. Not copied from a game or anime.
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
    ctx.fillStyle = pal.d;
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
    } else {
      ctx.fillRect(x + 6, y + 8, 10, 2);
      ctx.fillRect(x + 5, y + 7, 2, 4);
    }
  }

  function draw(frame) {
    const th = scene();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = th.sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = th.hill;
    ctx.fillRect(0, 38, W, 10);
    ctx.fillStyle = th.ground;
    ctx.fillRect(0, 48, W, 16);

    const clash = frame === 2 || frame === 3;
    const momoX = frame === 0 ? 38 : frame === 1 ? 44 : 48;
    const oniX = frame === 0 ? 92 : frame === 1 ? 88 : 84;
    blit(momo, momoX, 28, false);
    sword(momoX + 20, 36, frame === 0 ? 0 : frame === 1 ? 1 : 2);
    oni(oniX, 26, frame === 0 ? 0 : frame === 1 ? 1 : 2);
    if (clash) {
      ctx.fillStyle = th.spark;
      ctx.fillRect(74, 40, 3, 3);
      ctx.fillRect(78, 37, 2, 2);
      ctx.fillRect(72, 44, 2, 2);
    }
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

  draw(reduced.matches ? 2 : 0);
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
