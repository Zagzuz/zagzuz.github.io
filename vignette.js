(() => {
  const canvas = document.getElementById('tale');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const W = canvas.width, H = canvas.height;
  const LOOP = 4.2;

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
    o:'#3f8f4a', O:'#2f6b38', h:'#f4e6c8', c:'#c9c2ea', w:'#fff6df', n:'#8b3e35',
    b:'#c4844a', B:'#8a5a32', m:'#d7b08a', f:'#e8e2d4', F:'#c45a3a', g:'#3f8f4a' };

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
        ctx.fillRect(Math.round(x) + col, Math.round(y) + row, 1, 1);
      }
    }
  }

  function oni(x, y, swing) {
    x = Math.round(x); y = Math.round(y);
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
    // Club travels through several in-between angles instead of three snaps.
    const arm = Math.round(swing * 4);
    if (arm <= 0) {
      ctx.fillRect(x + 1, y + 10, 3, 14);
      ctx.fillRect(x - 1, y + 8, 6, 4);
    } else if (arm === 1) {
      ctx.fillRect(x + 1, y + 8, 8, 3);
      ctx.fillRect(x + 7, y + 5, 4, 5);
    } else if (arm === 2) {
      ctx.fillRect(x + 2, y + 6, 12, 3);
      ctx.fillRect(x + 12, y + 4, 4, 6);
    } else if (arm === 3) {
      ctx.fillRect(x + 3, y + 10, 11, 3);
      ctx.fillRect(x + 12, y + 8, 5, 5);
    } else {
      ctx.fillRect(x + 3, y + 14, 10, 3);
      ctx.fillRect(x + 11, y + 12, 5, 5);
    }
  }

  function sword(x, y, pose) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = pal.c;
    const arm = Math.round(pose * 4);
    if (arm <= 0) {
      ctx.fillRect(x, y + 10, 2, 10);
      ctx.fillRect(x - 1, y + 9, 4, 2);
    } else if (arm === 1) {
      ctx.fillRect(x + 1, y + 7, 2, 11);
      ctx.fillRect(x, y + 6, 4, 2);
    } else if (arm === 2) {
      ctx.fillRect(x + 2, y + 4, 2, 12);
      ctx.fillRect(x + 1, y + 3, 4, 2);
    } else if (arm === 3) {
      ctx.fillRect(x + 4, y + 6, 8, 2);
      ctx.fillRect(x + 3, y + 5, 2, 4);
    } else {
      ctx.fillRect(x + 6, y + 8, 10, 2);
      ctx.fillRect(x + 5, y + 7, 2, 4);
    }
  }

  function dog(x, y, gait) {
    x = Math.round(x); y = Math.round(y + gait);
    ctx.fillStyle = pal.B;
    ctx.fillRect(x + 1, y + 3, 2, 3);
    ctx.fillRect(x + 3, y + 4, 8, 5);
    ctx.fillRect(x + 10, y + 2, 4, 4);
    ctx.fillRect(x + 11, y + 1, 2, 2);
    ctx.fillStyle = pal.b;
    ctx.fillRect(x + 4, y + 5, 6, 3);
    ctx.fillRect(x + 11, y + 3, 3, 2);
    ctx.fillStyle = pal.k;
    ctx.fillRect(x + 13, y + 3, 1, 1);
    ctx.fillStyle = pal.d;
    ctx.fillRect(x + 4, y + 9, 2, 3);
    ctx.fillRect(x + 8, y + 9, 2, 3);
  }

  function monkey(x, y, hop) {
    x = Math.round(x); y = Math.round(y - hop);
    ctx.fillStyle = pal.m;
    ctx.fillRect(x + 1, y + 3, 2, 2);
    ctx.fillRect(x + 8, y + 3, 2, 2);
    ctx.fillRect(x + 3, y + 2, 6, 6);
    ctx.fillRect(x + 4, y + 1, 4, 2);
    ctx.fillStyle = pal.s;
    ctx.fillRect(x + 4, y + 4, 4, 3);
    ctx.fillStyle = pal.k;
    ctx.fillRect(x + 5, y + 4, 1, 1);
    ctx.fillRect(x + 7, y + 4, 1, 1);
    ctx.fillStyle = pal.d;
    ctx.fillRect(x + 4, y + 8, 2, 3);
    ctx.fillRect(x + 7, y + 8, 2, 3);
    ctx.fillRect(x + 9, y + 6, 3, 1);
    ctx.fillRect(x + 11, y + 4, 1, 3);
  }

  function pheasant(x, y, flap) {
    x = Math.round(x); y = Math.round(y - flap);
    ctx.fillStyle = pal.g;
    ctx.fillRect(x, y + 4, 4, 2);
    ctx.fillRect(x + 1, y + 6, 3, 1);
    ctx.fillStyle = pal.F;
    ctx.fillRect(x + 4, y + 3, 6, 4);
    ctx.fillStyle = pal.f;
    ctx.fillRect(x + 9, y + 2, 3, 3);
    ctx.fillStyle = pal.r;
    ctx.fillRect(x + 10, y + 1, 2, 2);
    ctx.fillStyle = pal.k;
    ctx.fillRect(x + 11, y + 3, 1, 1);
    ctx.fillStyle = pal.y;
    ctx.fillRect(x + 12, y + 3, 2, 1);
    ctx.fillRect(x + 6, y + 7, 1, 2);
    ctx.fillRect(x + 8, y + 7, 1, 2);
    ctx.fillStyle = pal.g;
    ctx.fillRect(x + 5, y + 2 - Math.round(flap), 4, 2);
  }

  function ease(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function poseAt(time) {
    const u = ((time % LOOP) + LOOP) % LOOP / LOOP;
    // approach, gather, clash, recoil, settle
    if (u < 0.28) return { phase: ease(u / 0.28), clash: 0, recoil: 0 };
    if (u < 0.46) return { phase: 1, clash: ease((u - 0.28) / 0.18), recoil: 0 };
    if (u < 0.62) return { phase: 1, clash: 1, recoil: 0 };
    if (u < 0.82) return { phase: 1, clash: 1 - ease((u - 0.62) / 0.2), recoil: ease((u - 0.62) / 0.2) };
    return { phase: 1 - ease((u - 0.82) / 0.18), clash: 0, recoil: 1 - ease((u - 0.82) / 0.18) };
  }

  function draw(time) {
    const th = light();
    const p = poseAt(time);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    const momoX = 30 + p.phase * 9 - p.recoil * 5;
    const oniX = 70 - p.phase * 7 + p.recoil * 5;
    const wave = Math.sin(time * Math.PI * 2 / LOOP);
    const gait = wave * 0.7;
    const hop = Math.max(0, wave) * (0.6 + p.clash);
    const flap = (0.5 + 0.5 * Math.sin(time * Math.PI * 2 / (LOOP * 0.5))) * (0.8 + p.clash);
    ctx.fillStyle = th.shade;
    ctx.fillRect(Math.round(momoX) + 4, 40, 16, 2);
    ctx.fillRect(Math.round(oniX) + 6, 40, 16, 2);
    ctx.fillRect(8, 40, 12, 2);
    ctx.fillRect(18, 40, 12, 2);
    ctx.fillRect(54, 40, 10, 2);
    pheasant(2 + p.phase * 5, 22, flap);
    dog(16 + p.phase * 7 + p.clash * 2, 28, gait);
    blit(momo, momoX, 22);
    sword(momoX + 20, 28, p.clash);
    monkey(54 + p.phase * 3 + p.clash * 2, 27, hop);
    oni(oniX, 10, p.clash);
    if (p.clash > 0.72) {
      ctx.fillStyle = th.spark;
      ctx.fillRect(50, 28, 3, 3);
      ctx.fillRect(54, 25, 2, 2);
      ctx.fillRect(48, 32, 2, 2);
    }
  }

  function fit() {
    const pad = 8;
    const maxScale = Math.max(1, Math.floor((window.innerWidth - pad) / W));
    const want = window.innerWidth >= 760 ? 5 : 4;
    const scale = Math.max(1, Math.min(want, maxScale));
    canvas.style.width = (W * scale) + 'px';
    canvas.style.height = (H * scale) + 'px';
  }

  let raf = 0, visible = true, origin = 0, frozen = 0;
  function tick(now) {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    if (!origin) origin = now;
    draw((now - origin) / 1000);
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (reduced.matches) {
      draw(1.9);
      return;
    }
    if (!raf && visible && !document.hidden) {
      origin = performance.now() - frozen * 1000;
      raf = requestAnimationFrame(tick);
    }
  }
  function stop() {
    if (raf) {
      frozen = ((performance.now() - origin) / 1000) % LOOP;
      cancelAnimationFrame(raf);
    }
    raf = 0;
  }

  fit();
  draw(reduced.matches ? 1.9 : 0);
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
  darkQuery.addEventListener('change', () => draw(reduced.matches ? 1.9 : frozen));
})();
