// Street props use source pixels. Each canvas is enlarged by a whole number.
(() => {
  const night = matchMedia('(prefers-color-scheme: dark)');
  const winter = document.documentElement.classList.contains('winter');
  const snow = '#e2f5ff', frost = '#aac7e4';

  // Each tier lists the minimum clear width, scene, source dimensions and scale limit.
  const pavement = [
    [64, 'vending', 22, 42, 4], [32, 'plant', 12, 20, 3], [20, 'drain', 12, 3, 2]
  ];
  const catalog = {
    billboard: [[256, 'torii', 82, 72, 5], [176, 'torii', 54, 60, 4], [112, 'visitor', 34, 44, 4]],
    cinema: [[256, 'queue', 80, 74, 5], [144, 'booth', 40, 64, 4], [64, 'posters', 24, 46, 4]],
    scaffold: [[224, 'bays', 72, 80, 5], [112, 'worker', 34, 42, 4], [48, 'cones', 18, 14, 3]],
    office: [[96, 'balconies', 42, 72, 5], [48, 'windows', 18, 52, 4]],
    post: [[112, 'bicycle', 50, 32, 5], [48, 'parcels', 20, 20, 4]],
    roof: [[96, 'antenna', 32, 26, 4]],
    skyline: [[160, 'roofs', 80, 40, 5]]
  };

  function paint(canvas, id, h, pose, panes) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const ink = '#100e24', shadow = '#09071c88', cream = '#f6e3bf', gold = '#d89955';
    const red = '#bb4650', vermilion = '#ed6a53', plum = '#58253d', wood = '#985538';
    const wall = night.matches ? '#242043' : '#403965';
    const edge = night.matches ? '#45416a' : '#655e88';
    const metal = night.matches ? '#736f95' : '#9690b0';
    const lamp = night.matches ? '#ffbb69' : '#ffd995';
    const glass = night.matches ? '#44406c' : '#686390';
    const teal = '#4e999b', mint = '#9edbd3', skin = '#f1bc8d';

    function rect(x, y, width, height, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    }
    function line(x, y, x2, y2, color, size = 1) {
      const steps = Math.max(Math.abs(x2 - x), Math.abs(y2 - y));
      for (let i = 0; i <= steps; i++) {
        rect(Math.round(x + (x2 - x) * i / steps), Math.round(y + (y2 - y) * i / steps), size, size, color);
      }
    }
    function frame(x, y, width, height, color, border = ink) {
      rect(x, y, width, height, border);
      rect(x + 1, y + 1, width - 2, height - 2, color);
    }
    function lantern(x, y) {
      rect(x + 1, y, 4, 14, ink);
      rect(x, y + 2, 6, 9, red);
      rect(x + 1, y + 2, 4, 8, vermilion);
      rect(x + 2, y + 3, 2, 6, lamp);
      rect(x, y + 5, 6, 1, plum);
      rect(x, y + 8, 6, 1, plum);
      rect(x + 2, y + 13, 2, 3, gold);
    }
    function pot(x, y) {
      frame(x + 2, y + 12, 8, 8, wood);
      rect(x + 1, y + 12, 10, 2, gold);
      for (const [dx, dy] of [[0, 6], [8, 4], [3, 0]]) {
        rect(x + dx, y + dy + 2, 4, 4, '#356456');
        rect(x + dx + 1, y + dy, 2, 4, '#6ca570');
        line(x + dx + 1, y + dy + 4, x + 5, y + 10, '#407951', 2);
      }
    }
    function machine(x, y) {
      frame(x, y, 22, 40, red);
      rect(x + 1, y + 1, 2, 37, vermilion);
      rect(x + 19, y + 1, 2, 38, plum);
      frame(x + 2, y + 3, 16, 15, cream);
      for (let j = 0; j < 2; j++) {
        const top = y + 5 + j * 6;
        for (let i = 0; i < 4; i++) {
          rect(x + 4 + i * 3, top, 2, 4, [red, teal, gold, glass][(i + j) % 4]);
          rect(x + 4 + i * 3, top + 1, 2, 1, cream);
        }
        rect(x + 3, top + 4, 14, 1, ink);
      }
      rect(x + 12, y + 19, 6, 7, ink);
      rect(x + 13, y + 20, 4, 2, mint);
      rect(x + 14, y + 23, 2, 2, lamp);
      frame(x + 4, y + 30, 12, 5, plum);
      rect(x + 5, y + 31, 10, 1, metal);
    }
    function person(x, y, coat, helmet = false, lean = 0) {
      rect(x + 2, y + 17, 7, 8, ink);
      rect(x + 5, y + 21, 1, 4, wall);
      rect(x + 1, y + 24, 4, 1, cream);
      rect(x + 6, y + 24, 4, 1, cream);
      x += lean;
      frame(x + 1, y + 8, 9, 11, coat);
      rect(x + 2, y + 11, 2, 6, shadow);
      rect(x + 7, y + 11, 2, 5, skin);
      rect(x + 7, y + 11, 2, 3, coat);
      rect(x + 1, y + 2, 9, 7, ink);
      rect(x + 2, y + 1, 7, 2, ink);
      rect(x + 4, y + 5, 6, 4, skin);
      rect(x + 8, y + 5, 1, 2, ink);
      rect(x + 2, y + 9, 8, 1, cream);
      if (helmet) {
        rect(x + 2, y, 7, 4, gold);
        rect(x + 1, y + 1, 9, 3, lamp);
        rect(x, y + 3, 12, 2, '#eeac39');
        rect(x + 3, y + 15, 6, 1, lamp);
      }
    }
    // Both guardians face the opening. Mirror the carving, then cut the
    // deeper a-gyo jaw on the right and leave the un-gyo lips together.
    function komainu(x, base, open) {
      const light = night.matches ? '#aabbd6' : '#e5dfce';
      const stone = night.matches ? '#7889aa' : '#b4b2b5';
      const shade = night.matches ? '#505c80' : '#807f97';
      const groove = night.matches ? '#303655' : '#514f6c';
      const colors = { '#': ink, o: groove, s: shade, m: stone, '+': light };
      const carving = [
        '      ###  ####',
        '     #+mm##+mmm##',
        '     #msm+mmso+mm#',
        '    #+osmso+mmsmm##',
        '    #msooomm++mmms#',
        '    #omo+osmssooo##',
        '    #+mssmmsos##m+###',
        '    #msooommsmm++mo##',
        '     #smmsssm+mmmms#',
        open ? '    #+mssmmsso#+####' : '    #+mssmmssoooooo#',
        open ? '    #msomsmmo#######' : '    #msomsmms+mmmms#',
        open ? ' ## #ommossmo######' : ' ## #ommossmmsssso#',
        '#+m##+ssmmoo+mmmms#',
        '#msosmsomsm+mmms#',
        '#ommso+mmsoommsm#',
        ' #ssm+mmmsmsosm#',
        '  #ommsosmmsmsms#',
        '  #smmossmmsmsms#',
        '  #smsmmoomsmsms#',
        '  #ossmmso+mmommm##',
        '  #sssooomsmsomsmms#',
        '   ################'
      ];
      ctx.save();
      ctx.translate(x + (open ? 22 : 0), base);
      if (open) ctx.scale(-1, 1);
      carving.forEach((row, i) => {
        for (let j = 0; j < row.length; j++) {
          if (row[j] !== ' ') rect(j + 1, i - carving.length, 1, 1, colors[row[j]]);
        }
      });

      // Stepped granite plinth with a recessed panel and a diamond relief.
      frame(2, 2, 18, 8, shade);
      frame(4, 3, 14, 6, stone, groove);
      rect(5, 4, 12, 1, shade);
      for (const y of [4, 6]) rect(10, y, 2, 1, groove);
      rect(9, 5, 4, 1, groove);
      rect(10, 5, 2, 1, light);
      for (const y of [0, 9]) {
        frame(0, y, 22, 4, shade);
        rect(1, y + 1, 20, 1, light);
        rect(2, y + 2, 15, 1, stone);
      }
      if (winter) {
        rect(6, -22, 12, 2, snow);
        rect(8, -23, 8, 1, snow);
        rect(6, -20, 4, 1, frost);
        rect(13, -20, 5, 1, frost);
        rect(0, -1, 5, 2, snow);
        rect(4, 0, 16, 1, snow);
        rect(18, -1, 4, 2, snow);
        rect(1, 1, 20, 1, frost);
      }
      ctx.restore();
    }

    function torii() {
      const compact = w === 54;
      const pillar = compact ? 15 : 21;
      const beam = compact ? 13 : 16;
      for (const x of [pillar, w - pillar - 6]) {
        frame(x, 6, 6, h - 9, red);
        rect(x + 1, 8, 1, h - 13, vermilion);
        rect(x + 4, 8, 1, h - 13, plum);
        frame(x - 1, h - 10, 8, 8, wall);
        rect(x - 1, 6, 8, 2, plum);
      }
      rect(4, beam, w - 8, 3, red);
      rect(4, beam, w - 8, 1, vermilion);
      rect(w / 2 - 3, 5, 6, beam - 4, plum);
      rect(3, 4, w - 6, 3, red);
      rect(3, 4, w - 6, 1, vermilion);
      rect(0, 2, w, 2, ink);
      for (const x of [0, w - 7]) rect(x, 1, 7, 2, ink);
      if (winter) {
        rect(0, 0, w, 1, snow);
        rect(7, 1, w - 14, 1, frost);
      }
      if (!compact) {
        frame(w / 2 - 4, 7, 8, 10, plum, gold);
        rect(w / 2 - 1, 9, 2, 6, gold);
        rect(13, beam + 3, 2, 2, ink);
        rect(w - 15, beam + 3, 2, 2, ink);
        lantern(11, beam + 3);
        lantern(w - 17, beam + 3);
      }
      const span = compact ? 7 : 14;
      for (let i = -span; i <= span; i++) {
        const y = beam + (compact ? 6 : 9) - Math.round(i * i / (compact ? 25 : 40));
        rect(w / 2 + i, y, 1, 2, gold);
        if (i % (compact ? 4 : 8) === 0) {
          const fold = compact ? 2 : 3;
          rect(w / 2 + i, y + 2, 2, fold, cream);
          if (pose < 0) rect(w / 2 + i - 1, y + 1 + fold, 1, 2, cream);
          rect(w / 2 + i - 1 + pose, y + 2 + fold, 2, fold, cream);
        }
      }
      komainu(0, h - 13, false);
      komainu(w - 22, h - 13, true);
    }
    function poster(x, y) {
      frame(x, y, 22, 37, plum);
      frame(x + 2, y + 3, 18, 27, glass, gold);
      rect(x + 4, y + 5, 14, 2, cream);
      rect(x + 10, y + 9, 7, 7, lamp);
      rect(x + 9, y + 10, 9, 5, lamp);
      for (let i = 0; i < 5; i++) rect(x + 3 + i * 3, y + 14 + i % 3 * 2, 3, 9, wall);
      rect(x + 3, y + 22, 16, 7, ink);
      rect(x + 6, y + 25, 10, 1, gold);
      rect(x + 4, y + 32, 14, 2, red);
    }
    function booth(x, y) {
      frame(x + 3, y + 4, 32, 50, plum);
      frame(x + 5, y + 12, 28, 24, lamp, wood);
      person(x + 13, y + 18, teal);
      rect(x + 4, y + 32, 30, 21, red);
      for (let i = 0; i < 3; i++) frame(x + 6 + i * 9, y + 37, 8, 14, plum, gold);
      rect(x + 1, y + 32, 36, 3, gold);
      rect(x, y + 4, 38, 9, ink);
      rect(x + 2, y + 1, 34, 4, red);
      for (let i = 0; i < 9; i++) rect(x + 1 + i * 4, y + 5, 4, 7, i % 2 ? cream : red);
      rect(x + 4, y + 13, 30, 2, shadow);
      rect(x + 25, y + 26, 5, 6, wall);
    }
    function cone(x, y) {
      for (let i = 0; i < 4; i++) rect(x + 3 - i, y + i * 3, 2 + 2 * i, 3, i === 2 ? cream : vermilion);
      rect(x, y + 11, 8, 2, ink);
    }
    function parcel(x, y) {
      frame(x, y, 11, 9, gold);
      rect(x + 7, y + 1, 3, 7, wood);
      rect(x + 3, y + 1, 2, 7, cream);
      rect(x + 2, y + 3, 4, 2, '#faf1cf');
    }
    function bike() {
      for (const x of [10, 39]) {
        for (let i = 0; i < 48; i++) {
          const a = i * Math.PI / 24;
          rect(x + Math.round(8 * Math.cos(a)), 21 + Math.round(8 * Math.sin(a)), 2, 2, metal);
        }
        rect(x, 21, 2, 2, cream);
      }
      line(10, 21, 18, 12, red, 2);
      line(10, 21, 24, 22, vermilion, 2);
      line(16, 9, 24, 22, vermilion, 2);
      line(24, 22, 34, 10, red, 2);
      line(34, 10, 39, 21, cream, 2);
      line(34, 10, 33, 5, metal, 2);
      rect(30, 4, 5, 2, cream);
      rect(14, 8, 8, 2, ink);
      rect(4, 11, 12, 2, metal);
      frame(3, 2, 12, 10, red);
      rect(6, 4, 6, 1, cream);
      rect(6, 6, 6, 1, cream);
      rect(8, 6, 2, 4, cream);
      rect(23, 21, 3, 3, gold);
    }

    function antenna(x, y) {
      rect(x, y + 2, 2, 23, metal);
      for (let i = 0; i < 3; i++) rect(x - 10 + 3 * i, y + 4 + i * 4, 22 - i * 6, 1, metal);
      rect(x, y, 2, 2, vermilion);
      rect(x - 4, y + 22, 10, 4, edge);
    }
    // The alternate sprite reverses each pane, including its shading.
    function pane(x, y, width, rows, lit) {
      panes.push([x, y, width, rows]);
      return lit !== Boolean(pose) ? lamp : glass;
    }
    function apartments() {
      frame(1, 4, w - 2, h - 4, wall);
      rect(0, 3, w, 3, edge);
      for (let y = 9; y < h - 12; y += 21) {
        for (let x = 4; x < w - 9; x += 11) {
          frame(x, y, 10, 13, pane(x + 1, rise + y + 1, 8, 11, (x + y) % 4 !== 0));
          rect(x + 5, y, 1, 12, wood);
          rect(x + 1, y + 1, 8, 3, shadow);
        }
        rect(2, y + 9, w - 4, 1, metal);
        for (let x = 3; x < w - 2; x += 4) rect(x, y + 10, 1, 5, edge);
        rect(1, y + 14, w - 2, 3, ink);
        rect(1, y + 14, w - 2, 1, metal);
        if (w > 20) {
          frame(26, y + 6, 12, 8, metal);
          rect(28, y + 8, 5, 4, edge);
          rect(29, y + 9, 3, 2, wall);
          rect(34, y + 8, 2, 1, cream);
        }
      }
    }

    // A receding block of flats behind street-level props in tall alleys.
    const rise = canvas.height - h;
    if (rise) {
      ctx.globalAlpha = .22;
      const step = Math.ceil(w / 3);
      for (let i = 0; i < 3; i++) {
        const x = i * step;
        const y = (id === 'torii' && w === 82 ? [20, 9, 15] : [12, 2, 20])[i];
        rect(x, y, step, canvas.height - y - 3, i === 1 ? edge : wall);
        rect(x + 2, y - 2, step - 5, 2, edge);
        for (let row = y + 4; row < canvas.height - 9; row += 7) {
          for (let col = x + 2; col < x + step - 2; col += 6) {
            const clear = row + 3 <= rise && col + 3 <= w;
            const lit = (col + row) % 9 === 0;
            rect(col, row, 3, 3, clear ? pane(col, row, 3, 3, lit) : lit ? lamp : glass);
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.translate(0, rise);
    }
    rect(1, h - 2, w - 2, 2, shadow);
    switch (id) {
      case 'drain':
        rect(0, 0, 12, 1, edge);
        for (let i = 1; i < 12; i += 2) rect(i, 1, 1, 2, edge);
        break;
      case 'plant': pot(0, 0); break;
      case 'vending': machine(0, 1); break;
      case 'visitor': person(0, 18, teal); machine(12, 3); break;
      case 'torii': torii(); break;
      case 'posters': poster(1, 8); break;
      case 'booth': booth(1, 9); break;
      case 'queue':
        booth(39, 18);
        poster(1, 11);
        person(4, 47, teal, false, pose === 1 ? 1 : 0);
        person(18, 45, red, false, pose === -1 ? -1 : 0);
        person(32, 48, glass, false, pose === 2 ? 1 : 0);
        for (const x of [1, 25, 48]) {
          rect(x, 61, 2, 12, metal);
          rect(x, 60, 2, 2, lamp);
        }
        rect(2, 63, 46, 1, red);
        break;
      case 'cones': cone(0, 1); cone(10, 1); break;
      case 'worker': person(11, 16, teal, true); cone(1, 28); cone(25, 28); break;
      case 'bays':
        for (const x of [3, 35]) {
          for (const y of [6, 37]) {
            line(x, y, x + 32, y + 31, edge, 2);
            line(x + 32, y, x, y + 31, metal);
          }
        }
        for (const x of [3, 35, 67]) rect(x, 1, 2, 77, metal);
        for (const y of [6, 37, 68]) {
          rect(1, y, 70, 3, edge);
          rect(1, y, 70, 1, cream);
        }
        person(45, 12, teal, true);
        cone(4, 66); cone(57, 66);
        break;
      case 'balconies':
      case 'windows': apartments(); break;
      case 'antenna': antenna(15, 0); break;
      case 'bicycle': bike(); break;
      case 'parcels': parcel(0, 10); parcel(9, 10); parcel(4, 1); break;
      case 'roofs':
        for (let i = 0; i < 5; i++) {
          const x = i * 16, y = [19, 9, 14, 4, 23][i];
          rect(x, y, 16, h - y, i % 2 ? wall : edge);
          rect(x + 3, y - 3, 8, 3, wall);
          for (let j = y + 3; j < h - 4; j += 6) {
            for (let k = 2; k < 14; k += 5) {
              rect(x + k, j, 3, 3, pane(x + k, j, 3, 3, (j + k) % 7 === 0));
            }
          }
        }
        break;
    }
  }

  // Side slots run to the pavement. The roof slot only spans the building,
  // so decorations never share space with a link or another sprite.
  function plan(shop) {
    const plot = shop.getBoundingClientRect();
    const building = shop.firstElementChild.getBoundingClientRect();
    const kind = [...shop.classList].find(name => Object.hasOwn(catalog, name));
    const sprites = [];
    function place(list, left, bottom, width, height) {
      // Grid fractions can put an integer breakpoint a subpixel below its tier.
      width = Math.round(width);
      for (const [minimum, id, w, h, max] of list) {
        if (width < minimum) continue;
        const scale = Math.min(max, Math.floor((width - 8) / w), Math.floor((height - 8) / h));
        if (scale < 1) continue;
        const x = Math.round(left + (width - w * scale) / 2);
        const spare = Math.floor((height - 8) / scale) - h;
        const rise = bottom === 0 && kind !== 'post' && w >= 18 && spare >= 32
          ? Math.min(spare - 8, 64) : 0;
        sprites.push({ id, w, h, rise, scale, x, bottom: Math.round(bottom) });
        return;
      }
    }
    const left = building.left - plot.left;
    const side = catalog[kind].concat(pavement);
    place(side, 0, 0, left, plot.height);
    place(kind === 'post' ? catalog.post.slice(1).concat(pavement) : side,
      left + building.width, 0, plot.right - building.right, plot.height);
    const above = building.top - plot.top;
    if (kind === 'office' || above >= 100) {
      place(kind === 'office' ? catalog.roof : catalog.skyline, left, building.height + 6, building.width, above - 6);
    }
    return sprites;
  }

  // Only schedule the next discrete change. A hidden sprite keeps its pose,
  // while a motion preference change restores the original drawing.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const tracks = new Map();
  function sync(track) {
    clearTimeout(track.timer);
    if (still.matches) {
      track.reset();
      track.step = 0;
    } else if (track.visible && !document.hidden) {
      const [pose, delay] = track.sequence[track.step];
      track.timer = setTimeout(() => {
        track.draw(pose);
        track.step = (track.step + 1) % track.sequence.length;
        sync(track);
      }, delay + Math.floor(Math.random() * delay * .5));
    }
  }
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      for (const track of tracks.get(entry.target) || []) {
        track.visible = entry.isIntersecting;
        sync(track);
      }
    }
  });
  function syncAll() {
    for (const group of tracks.values()) group.forEach(sync);
  }
  still.addEventListener('change', syncAll);
  document.addEventListener('visibilitychange', syncAll);
  function animate(el, sequence, draw, reset = () => draw(0)) {
    if (!tracks.has(el)) {
      tracks.set(el, []);
      visibility.observe(el);
    }
    tracks.get(el).push({sequence, draw, reset, step:0});
  }
  for (const el of document.querySelectorAll('.street .cat, .street .lamp')) {
    const blink = el.classList.contains('cat');
    animate(el, blink ? [[1, 4200], [0, 140]] : [[1, 8500], [0, 180]],
      dim => el.classList.toggle('dim', !!dim));
  }

  function scenery(canvas, id, h) {
    const {width:w, height} = canvas;
    const rise = height - h;
    const panes = [];
    const ctx = canvas.getContext('2d');
    // A prop can have both distant flats and foreground motion. Copy only
    // the changed patch so one clock never overwrites the other.
    const frames = new Map();
    function sprite(pose) {
      if (!frames.has(pose)) {
        const image = canvas.cloneNode();
        paint(image, id, h, pose, pose ? [] : panes);
        frames.set(pose, image);
      }
      return frames.get(pose);
    }
    ctx.drawImage(sprite(0), 0, 0);
    function patch(pose, [x, y, width, rows]) {
      ctx.clearRect(x, y, width, rows);
      ctx.drawImage(sprite(pose), x, y, width, rows, x, y, width, rows);
    }
    // Give the street-facing windows their own clock even in tall alleys.
    function lights(group) {
      if (!group.length) return;
      const changed = new Set();
      animate(canvas, [[1, night.matches ? 4200 : 11000]], () => {
        const pane = group[Math.floor(Math.random() * group.length)];
        if (!changed.delete(pane)) changed.add(pane);
        patch(changed.has(pane) ? 1 : 0, pane);
      }, () => {
        for (const pane of changed) patch(0, pane);
        changed.clear();
      });
    }
    lights(panes.filter(([, y]) => y < rise));
    lights(panes.filter(([, y]) => y >= rise));
    if (id === 'torii') {
      const paper = [w / 2 - 11, rise + (w === 54 ? 20 : 26), 22, 8];
      animate(canvas, [[1, 1700], [0, 460], [-1, 560], [0, 390]], pose => patch(pose, paper));
    }
    if (id === 'queue') {
      const line = [4, rise + 45, 40, 23];
      animate(canvas, [[1, 2500], [0, 1200], [-1, 3000], [0, 1600], [2, 2100], [0, 1100]],
        pose => patch(pose, line));
    }
  }

  const previous = new WeakMap();
  function render(shop, sprites) {
    const key = JSON.stringify([night.matches, sprites]);
    if (previous.get(shop) === key) return;
    previous.set(shop, key);
    const layer = shop.querySelector('.props');
    for (const canvas of layer.querySelectorAll('canvas')) {
      visibility.unobserve(canvas);
      for (const track of tracks.get(canvas) || []) clearTimeout(track.timer);
      tracks.delete(canvas);
    }
    layer.replaceChildren();
    for (const { id, w, h, rise, scale, x, bottom } of sprites) {
      const prop = document.createElement('span');
      prop.dataset.prop = id;
      prop.style.cssText = `left:${x}px;bottom:${bottom}px;width:${w * scale}px;height:${(h + rise) * scale}px`;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h + rise;
      scenery(canvas, id, h);
      prop.append(canvas);
      layer.append(prop);
    }
  }

  const shops = [...document.querySelectorAll('.street .shop')];
  let frame = 0;
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const plans = shops.map(plan);
      shops.forEach((shop, i) => render(shop, plans[i]));
    });
  }
  const observer = new ResizeObserver(schedule);
  for (const shop of shops) {
    const layer = document.createElement('div');
    layer.className = 'props';
    layer.setAttribute('aria-hidden', 'true');
    shop.append(layer);
    observer.observe(shop);
    observer.observe(shop.firstElementChild);
  }
  night.addEventListener('change', schedule);
  schedule();
})();
