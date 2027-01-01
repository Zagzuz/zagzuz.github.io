// Momotaro on the pavement. All coordinates below are in source pixels.
(() => {
  const canvas = document.getElementById('tale');
  if (!canvas) return;
  const street = canvas.getContext('2d');
  let ctx = street;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const W = canvas.width, H = canvas.height, floor = 55;
  const challenge = 2, clash = 3.5, combo = 6, finish = 9, surrender = 11, reset = 13, loop = 14;
  const slam = clash + 1, yank = combo + .3, peck = combo + 1.15, bite = combo + 2;
  const drawBlade = challenge + .85, apex = finish + .75, cut = finish + 1.3;
  const steps = [.48, 1.12, 1.76];
  const impacts = [...steps, slam];
  const standoff = challenge - .04;
  const { round, sin, cos, PI } = Math;
  let t = 0, lastTime = 0;
  const mix = (a, b, u) => a + (b - a) * u;
  const phase = (start, end) => Math.max(0, Math.min(1, (t - start) / (end - start)));
  function ease(start, end) {
    const u = phase(start, end);
    return u * u * (3 - 2 * u);
  }
  const pulse = (start, peak, end) => ease(start, peak) - ease(peak, end);
  const arc = (start, end) => 4 * phase(start, end) * (1 - phase(start, end));
  // Whole cycles keep secondary motion continuous across the loop boundary.
  const wave = (cycles, offset = 0) => sin(2 * PI * cycles * t / loop + offset);
  // Alternating time/value keys. Hold the first and last poses outside the track.
  function track(...keys) {
    for (let i = 2; i < keys.length; i += 2) {
      if (t <= keys[i]) return mix(keys[i - 1], keys[i + 1], ease(keys[i - 2], keys[i]));
    }
    return keys[keys.length - 1];
  }

  // Ink, cloth, skin, lacquer, iron and jade. Cache the hand-drawn parts once.
  const pal = {
    k:'#100e24', i:'#292039', v:'#494263', l:'#817ba2', c:'#c9c2ea', w:'#fff6df',
    h:'#f4e6c8', s:'#f6d2aa', m:'#d7a078', b:'#c4844a', B:'#8a4933', d:'#563043',
    r:'#d94b38', R:'#922f42', a:'#ff795a', p:'#f3a2a5', y:'#e8b84f', Y:'#ffe27a',
    g:'#3f8f4a', G:'#286047', o:'#193d3d', j:'#8ac65b', f:'#c45a3a', e:'#4e999b'
  };
  function sprite(...rows) {
    const part = document.createElement('canvas');
    part.width = Math.max(...rows.map(row => row.length));
    part.height = rows.length;
    const brush = part.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        brush.fillStyle = pal[row[x]];
        brush.fillRect(x, y, 1, 1);
      }
    });
    return part;
  }
  function stamp(part, x, y) {
    ctx.drawImage(part, round(x), round(y));
  }
  // Assemble the acrobats on a small transparent tile. Rotate the finished
  // pixels with nearest-neighbor sampling so individual limbs never blur.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 32;
  const brush = tile.getContext('2d');
  brush.translate(16, 16);
  function beginPose() {
    ctx = brush;
    ctx.clearRect(-16, -16, 32, 32);
  }
  function endPose(x, y, rotation, mirror = false) {
    ctx = street;
    ctx.save();
    ctx.translate(round(x), round(y));
    if (mirror) ctx.scale(-1, 1);
    ctx.rotate(rotation);
    stamp(tile, -16, -16);
    ctx.restore();
  }
  function box(x, y, w, h, color) {
    ctx.fillStyle = pal[color] || color;
    ctx.fillRect(round(x), round(y), w, h);
  }
  function line(x, y, X, Y, color, size = 1) {
    const n = Math.max(1, round(Math.max(Math.abs(X - x), Math.abs(Y - y))));
    const r = size >> 1;
    ctx.fillStyle = pal[color];
    for (let i = 0; i <= n; i++) {
      ctx.fillRect(round(mix(x, X, i / n)) - r, round(mix(y, Y, i / n)) - r, size, size);
    }
  }
  function limb(x, y, X, Y, color, size) {
    line(x, y, X, Y, 'k', size + 2);
    line(x, y, X, Y, color, size);
  }
  function star(x, y, r) {
    const light = dark.matches ? 'Y' : 'w';
    box(x - r, y, 2 * r + 1, 1, light);
    box(x, y - r, 1, 2 * r + 1, light);
    box(x - 1, y - 1, 3, 3, 'w');
  }
  function shadow(x, y, r) {
    box(x - r, y, r * 2, 2, dark.matches ? '#050314d9' : '#07061ab8');
  }

  const crest = sprite(
    '.....R.....',
    '....RapR...',
    '..RRappprR.',
    '.RppppppprR',
    'RpwwppprppR',
    'RpwpprppprR',
    '.RpppprrrR.',
    'jjRrrrrRjj.',
    '.ggjggjjg..',
    '...GGGG....'
  );
  function banner() {
    const x = 40;
    box(x - 1, 10, 3, 45, 'k');
    box(x, 10, 1, 44, 'b');
    box(x - 1, 9, 3, 3, 'y');
    box(x, 9, 1, 1, 'w');
    for (let i = 1; i <= 16; i++) {
      const y = 13 + i / 12 + wave(12, -i * .35) * i / 12;
      box(x - i, y, 1, 18, 'R');
      box(x - i, y + 1, 1, 15, i > 13 ? 'h' : 'w');
      box(x - i, y + 2, 1, 1, 'y');
      box(x - i, y + 14, 1, 1, 'y');
    }
    stamp(crest, x - 14, 17 + wave(12, -2.8));
    box(x - 2, 51, 5, 3, 'v');
  }

  const head = sprite(
    '...kkkk........',
    '..kivvik.......',
    '..kiikkkkkkk...',
    '...kkiiiiiiik..',
    '..kiivviikkkik.',
    '.kiiiiiikkkiiik',
    '.kraaaaarrrwwrk',
    'kRrrrrrrRrwwwrk',
    '.kkikssssssssk.',
    '.kmskskkssskkk.',
    '.kmssswkssswkk.',
    '..kksspkssspkk.',
    '....ksssssssk..',
    '.....kkmmmkk...'
  );
  const vest = sprite(
    '.kyywhhhwyk.',
    'kYYywwkwyyyk',
    'kybyywkwwybk',
    '.kyybywwyyk.',
    '.kyyybyyyyk.',
    '.kRRrrYYrRk.',
    'kyybiiikkiyk',
    'kbbkkiiikkbk'
  );
  function sword(x, y, angle, length) {
    const dx = cos(angle), dy = sin(angle);
    line(x, y, x - dx * 4, y - dy * 4, 'R', 2);
    const gx = x + dx * 2, gy = y + dy * 2;
    line(gx - dy * 2, gy + dx * 2, gx + dy * 2, gy - dx * 2, 'y', 2);
    const X = gx + length * dx, Y = gy + length * dy;
    line(gx + dx, gy + dy, X, Y, 'c', 2);
    line(gx + dx, gy + dy, X - dy, Y + dx, 'w');
    if ((lastTime < drawBlade && t >= drawBlade && t < drawBlade + .1) || (t >= apex && t < apex + .12)) {
      star(X, Y, 3);
    }
  }
  function hero() {
    const duck = ease(clash + .45, slam - .2) - ease(slam + .48, combo - .2);
    const jump = ease(finish + .21, apex) - ease(apex + .27, cut + .08);
    const crouch = pulse(finish, finish + .21, finish + .38) + pulse(cut, cut + .1, cut + .53);
    const x = round(track(0,51, challenge,53, clash,53, slam,36, combo,44, bite,44,
      finish,48, apex,62, apex + .27,64, cut + .1,72, surrender + .6,57, reset,55, loop,51));
    const y = floor - round(21 * jump);
    const hip = y - 8 + round(5 * duck + 2 * crouch + jump + .55 * wave(8));
    shadow(x, floor, 10 - round(5 * jump));
    for (const dir of [-1, 1]) {
      const foot = x + dir * round(5 + 3 * duck + 2 * crouch + 2 * jump);
      const fy = y - round((dir === 1 ? 5 : 2) * jump);
      limb(x + dir * 2, hip, foot, fy - 2, 'i', 3);
      box(foot - 1, fy - 3, 3, 2, 'h');
      box(foot - 2, fy - 1, 5, 1, 'b');
    }
    const torso = x + round(4 * duck + 2 * crouch);
    const shoulder = hip - 7 + round(2 * duck);
    const hx = torso + 1 + round(2 * duck);
    const hy = shoulder - 13 + round(2 * duck + crouch);
    // The scabbard stays on the belt. The free arm trails the lunge.
    limb(torso - 1, hip - 2, torso - 12, hip + 1, 'v', 2);
    limb(torso - 4, shoulder, torso - 8, shoulder + 3 - 5 * duck - 4 * jump, 'y', 3);
    box(torso - 10, shoulder + 2 - 5 * duck - 4 * jump, 3, 3, 's');
    stamp(vest, torso - 6, shoulder - 1);
    for (let i = 0; i < 13; i++) {
      const k = i / 12, flutter = wave(21, -i * .32);
      box(hx - 6 - i, hy + 6 + k * (flutter * 2 - 3 + jump * 6), 1, 2, 'r');
      if (i < 10) box(hx - 6 - i, hy + 7 + k * (flutter * 2 + 3 + jump * 7), 1, 2, 'R');
    }
    const drawn = ease(challenge + .48, drawBlade) - ease(surrender + .12, surrender + .7);
    const raised = ease(finish + .15, apex) - ease(apex + .26, cut);
    const handX = torso + 5 + round(drawn * 5 + raised);
    const handY = shoulder + 5 - round(6 * drawn - 5 * duck - 3 * crouch);
    const angle = track(challenge + .48,-.25, drawBlade,-1.03, clash,-.55, slam - .2,.05,
      slam + .85,.05, combo,-.58, bite,-.94, finish,-.34, apex,-1.68, apex + .26,-1.65, cut,.45,
      surrender,-.32, surrender + .7,-.25);
    limb(torso + 3, shoulder + 1, handX, handY, 'y', 3);
    sword(handX, handY, angle, 1 + drawn * (13 - 8 * duck - 2 * raised));
    box(handX - 1, handY - 1, 3, 3, 's');
    stamp(head, hx - 7, hy);
    if (t % 3.5 > 3.39 || duck > .9) {
      box(hx, hy + 10, 6, 2, 's');
      box(hx, hy + 11, 2, 1, 'k');
      box(hx + 4, hy + 11, 2, 1, 'k');
    }
  }

  const mask = sprite(
    '....w...........w....',
    '....wh.........hw....',
    '....hhy.......yhh....',
    '...kyyykkkikkkyyyk...',
    '..kiibbivvivvibbiik..',
    '.kiviiikkkiikkkiivik.',
    '.kiikkgjjjjjjjggkiik.',
    'kkiigggggggggggggGik.',
    'kgkggkkggggggkkggGkgk',
    'kGjggwYkkggkkYwggGjGk',
    '.kGggwkwggggwkwggGGk.',
    '..kggjjggjjggjjggGk..',
    '..kgggggGoogGggggGk..',
    '..kGgghggggggghggGk..',
    '...kGgwhkkkkkhwgGk...',
    '...kGggwRRRRRwggGk...',
    '....kGgggggggggGk....',
    '.....koGGGGGGGok.....'
  );
  const chest = sprite(
    '...kkkkkkkkk...',
    '.kkYyyyyyyyYkk.',
    'kyrYaaaaaarYryk',
    'kyRYrrrrrrrYRyk',
    'kYYYYYkkkYYYYYk',
    'kybybbYkYbbybyk',
    'kyRyrryyyrryRyk',
    'kyRyRRRRRRRyRyk',
    '.kYYYYYYYYYYYk.',
    '..kkkkkkkkkkk..'
  );
  const belt = sprite(
    'kiiiRRRyyyRRRiiik',
    'kYkkYYYkyykYYkkYk',
    'kYYkkYYyykyykkYyk',
    'kkyYkYykkyyykyykk',
    'kykyyyykkyyyyykyk',
    'kbyyyykkyyyyyyybk',
    '.kkbbbkbbkbbbkkk.'
  );
  function club(x, y, angle) {
    const dx = cos(angle), dy = sin(angle);
    const along = (a, b, color, width, offset = 0) => {
      line(x + dx*a - dy*offset, y + dy*a + dx*offset,
        x + dx*b - dy*offset, y + dy*b + dx*offset, color, width);
    };
    along(-3, 19, 'k', 4);
    along(-3, 8, 'B', 2);
    along(8, 19, 'k', 7);
    along(8, 19, 'v', 5);
    along(8, 19, 'l', 1, -2);
    along(6, 6, 'y', 4);
    along(-3, -3, 'y', 3);
    for (let i = 9; i <= 19; i += 5) {
      for (const side of [-3, 0, 3]) {
        along(i, i, 'i', 3, side);
        along(i, i, 'c', 2, side);
      }
    }
  }
  function oniPose() {
    let x = 93, lift = 0, foot = 0;
    for (const [i, step] of steps.entries()) {
      x -= 3 * ease(step - .42, step);
      const stride = arc(step - .42, step);
      lift += 2 * stride - 2 * pulse(step - .06, step + .04, step + .25);
      foot += (i % 2 ? 1 : -1) * stride;
    }
    const stagger = pulse(yank - .1, yank + .28, peck) + pulse(peck, peck + .24, bite);
    const hop = arc(bite, bite + .44) + arc(bite + .44, finish);
    const kneel = ease(surrender, surrender + .3) - ease(reset, reset + .54);
    const bow = ease(surrender + .24, surrender + .78) - ease(reset, reset + .32);
    const offer = ease(surrender + .26, surrender + .96) - ease(reset, reset + .34);
    const roar = pulse(challenge, challenge + .38, clash);
    const reach = ease(clash + .56, slam) - ease(combo + .3, peck);
    x += track(combo,0, yank + .22,6, peck,4, peck + .25,9, bite,6, finish,9,
      cut,7, cut + .32,15, surrender,13, reset,13, loop,9);
    x = round(x);
    const y = floor - round(6 * hop + lift + 3 * arc(cut, cut + .65));
    const body = x + round(4 * stagger - 3 * reach - 4 * bow);
    const hip = y - 10 + round(4 * kneel + 2 * reach);
    const shoulder = hip - 12 + round(.7 * wave(7) + 3 * bow - 2 * roar);
    const hx = body - 1 - round(2 * bow + 3 * pulse(combo, yank, yank + .28));
    const hy = shoulder - 16 + round(3 * bow - 2 * roar + 2 * stagger);
    const ankle = y - 3 - round(5 * (ease(bite - .05, bite + .1) - ease(finish - .09, finish)));
    // The hand drives the club until the cut. It falls handle-first within reach.
    const gripX = body + track(clash,8, clash + .38,11, clash + .66,1, slam,-8,
      combo,-8, peck,-10, bite,9, finish,8, cut,-4, cut + .23,-2, cut + .5,4,
      surrender,5, reset,5, loop,8);
    const gripY = track(clash,43, clash + .35,28, clash + .59,26, slam,45, combo,45,
      peck,39, bite,32, finish,34, cut,30, cut + .23,24, cut + .43,15,
      cut + .6,36, surrender,51, surrender + .08,48, surrender + .2,51, reset,51, loop,43);
    const angle = track(clash,.46, clash + .35,-.74, clash + .6,-1.62, slam,-3.52,
      slam + .09,-3.42, slam + .2,-3.52, combo,-3.52, peck,-3.68, bite,-5.24,
      finish,-5.2, cut,-4.2, cut + .23,-1.67, cut + .43,.28, cut + .6,3.86,
      surrender,2*PI, reset,2*PI, loop,2*PI + .46);
    return { x, y, hip, body, shoulder, hx, hy, ankle, foot, kneel, bow, roar, offer,
      gripX:round(gripX), gripY:round(gripY), angle };
  }

  function oni(p) {
    const { x, y, hip, body, shoulder, hx, hy, ankle, foot, kneel, bow, roar, offer, gripX, gripY, angle } = p;
    shadow(x, floor, 14);
    for (const dir of [-1, 1]) {
      const ax = x + dir * 6;
      const ay = (dir < 0 ? ankle : y - 3) - round(5 * Math.max(0, foot * dir));
      limb(x + dir * 4, hip, ax, ay, 'G', 5);
      box(ax - 2, ay - 2, 3, 3, 'g');
      box(ax - 4, ay, 7, 3, 'G');
      for (let i = 0; i < 3; i++) box(ax - 4 + i * 2, ay + 1, 1, 2, 'h');
    }
    const tossed = t >= cut && t < reset;
    const behind = t < clash + .55 || t >= surrender;
    if (behind) club(gripX, gripY, angle);
    const palmX = body - 12 - round(3 * roar + 3 * offer);
    const palmY = shoulder + 8 - round(9 * roar);
    limb(body - 7, shoulder, palmX, palmY, 'G', 5);
    box(palmX - 3, palmY - 1, 6, 5, 'g');
    box(palmX - 3, palmY - 2, 6, 1, 'y');
    box(palmX - 2, palmY + 2, 4, 1, 'G');
    limb(body, shoulder + 2, x, hip, 'G', 14);
    box(body - 8, shoulder, 16, 8, 'g');
    box(body - 6, shoulder + 7, 10, 3, 'g');
    box(body - 6, shoulder + 3, 4, 1, 'j');
    box(body - 1, shoulder + 3, 4, 1, 'j');
    box(body - 2, shoulder + 4, 1, 2, 'G');
    box(body - 6, shoulder + 6, 9, 1, 'G');
    stamp(belt, x - 8, hip - 3);
    const release = ease(cut, cut + .22) - ease(reset - .14, reset);
    const armX = mix(gripX, body + 10 - 15 * offer, release);
    const armY = mix(gripY, shoulder + 9 - 15 * arc(cut, surrender), release);
    limb(body + 7, shoulder, armX, armY, 'g', 5);
    line(body + 6, shoulder - 2, armX - 1, armY - 2, 'j');
    line(armX, armY, mix(armX, body + 7, .32), mix(armY, shoulder, .32), 'y', 5);
    if (!behind && !tossed) club(gripX, gripY, angle);
    box(armX - 3, armY - 3, 7, 7, 'k');
    box(armX - 2, armY - 2, 5, 5, 'g');
    box(armX - 2, armY - 2, 4, 1, 'j');
    box(armX - 2, armY + 1, 3, 1, 'G');
    stamp(mask, hx - 10, hy);
    if (tossed && !behind) club(gripX, gripY, angle);
    if (roar > .25) {
      box(hx - 5, hy + 13, 11, 6, 'k');
      box(hx - 3, hy + 17, 7, 2, 'r');
      for (const side of [-1,1]) {
        box(hx + side * 4, hy + 13, 2, 3, 'w');
        box(hx + side * 3, hy + 17, 1, 2, 'h');
      }
    }
    if (kneel || t % 4.5 > 4.36 || Math.abs(t - peck) < .18 || Math.abs(t - yank) < .2) {
      for (const side of [-1,1]) {
        box(hx + side * 4 - 2, hy + 8, 5, 3, 'g');
        box(hx + side * 4 - 1, hy + 10, 3, 1, 'k');
      }
    }
    if (bow > .25) {
      box(hx - 7, hy + 12, 3, 1, 'p');
      box(hx + 5, hy + 12, 3, 1, 'p');
    }
    if (offer > 0) {
      const cx = x - round(4 + 19 * offer), cy = floor - round(9 * offer);
      stamp(chest, cx - 7, cy - 7);
      if (offer === 1) star(cx + 4, cy - 7, 1 + round(wave(35)));
    }
  }

  const pup = sprite(
    '.k....k....',
    'kbk..kbk...',
    'kbbkkbbk...',
    'kbybbbbbk..',
    'kbbhhbkhkkk',
    '.kbwhbkhwwk',
    '.kbhhhhhhkk',
    '..krrrrrrk.'
  );
  function dog(p) {
    const run = ease(peck, bite) - ease(finish, finish + .58);
    const latch = ease(bite - .1, bite) - ease(finish - .1, finish + .06);
    const gait = wave(49) * (arc(peck, bite) + arc(finish, finish + .58) + arc(0, challenge));
    const retreat = ease(clash + .4, slam) - ease(slam + .73, combo);
    const x = round(mix(29 + 3 * (ease(0, challenge) - ease(reset, loop)) - 12 * retreat, p.x - 16, run));
    const y = round(mix(floor + 2 - Math.abs(gait * 2), p.ankle + 4, latch));
    const growl = pulse(challenge, drawBlade, clash);
    const tail = t > surrender && t < reset ? wave(70) : wave(21);
    shadow(x, floor + 2, 8);
    limb(x - 5, y - 6, x - 9, y - 9 + tail * 2, 'b', 2);
    line(x - 9, y - 9 + tail * 2, x - 8 + tail * 2, y - 12 + tail, 'h', 2);
    for (const side of [-1, 1]) {
      const paw = x + side * (4 + 2 * gait);
      limb(x + side * 3, y - 4, paw, y - 1, 'b', 2);
      box(paw - 1, y - 2, 3, 2, 'h');
    }
    box(x - 6, y - 9, 12, 6, 'k');
    box(x - 5, y - 8, 11, 5, 'b');
    box(x - 4, y - 5, 10, 2, 'h');
    const hy = y - 14 + round((3 + wave(75)) * growl + .6 * wave(10) + 4 * latch);
    stamp(pup, x + 1, hy);
    if (growl > .45 || latch) box(x + 9, hy + 7, 3, 1, 'w');
    if (t > surrender && t < reset) box(x + 9, hy + 7, 2, 2, 'p');
  }

  const ape = sprite(
    '....kkkkk...',
    '...kbbbybk..',
    '.kkbbbbbBbkk',
    'kbBbsmsmssbk',
    'kpmsskspskmk',
    '.kBsskspskk.',
    '..kBsssmssk.',
    '...kBsssskk.',
    '....krrryk..',
    '....kbssbk..',
    '....kbssbk..',
    '....kBBbbk..'
  );
  function monkey(p) {
    const leap = slam - .44, land = combo - 1;
    const climb = ease(land, combo);
    const pull = pulse(combo, yank, yank + .35);
    const release = yank + .34, back = peck + .6;
    const flip = arc(surrender + .46, reset - .25);
    const run = wave(56) * (arc(land, combo) + arc(0, challenge));
    const start = 12 + 2 * (ease(0, challenge) - ease(reset, loop));
    // Land on the studded end, follow the grip up to the near horn, then vault clear.
    const horn = p.hx - 11 - 3 * pull;
    let x = mix(start, 56, ease(leap, land));
    let y = floor - 25 * arc(leap, land) - 7 * ease(leap, land);
    x = mix(x, horn, ease(land, combo - .18));
    y = mix(y, p.hy + 5, climb * climb);
    x = mix(x, start, ease(release, back));
    y = mix(y, floor, ease(release, back)) - 11 * arc(release, back);
    y -= 19 * flip + 2 * Math.abs(run);
    shadow(x, floor, 6);
    beginPose();
    const tail = wave(14) * 1.5;
    line(-2, 2, -8, 3 + tail, 'b', 2);
    line(-8, 3 + tail, -10, -2 + tail, 'b', 2);
    line(-10, -2 + tail, -7, -4 + tail, 'b', 2);
    box(-7, -4 + tail, 2, 2, 's');
    for (const side of [-1,1]) {
      const foot = side * (2 + 2 * run + flip);
      limb(side * 2, 3, foot, 7, 'B', 2);
      box(foot - 1, 6, 3, 2, 's');
      const hold = ease(combo - .18, combo) - ease(release, release + .12);
      const hand = mix(side * (5 + run), 5 + 3 * pull, hold);
      const up = mix(3 - 8 * flip - 6 * arc(leap, land), 3 + side * 2, hold);
      limb(side * 2, 1, hand, up, 'b', 2);
      box(hand - 1, up - 1, 2, 2, 's');
    }
    stamp(ape, -6, -8 + .55 * wave(10));
    endPose(x, y - 8, -2 * PI * ease(surrender + .46, reset - .25));
  }

  const bird = sprite(
    '...........kk.k.',
    '..........kgggk.',
    '.........kgrrrk.',
    '........kggwkkky',
    '.....kkkkgggryYY',
    '..kkkggggghhk...',
    '.kgggeeefrrrk...',
    'kGGGgeefaaRk....',
    '.kkkGffffRk.....',
    '....kkkkkk......'
  );
  function pheasant(p) {
    const takeoff = ease(challenge, clash) - ease(reset, loop);
    const dive = ease(combo + .55, peck) - ease(peck, peck + .47);
    const orbit = 2 * PI * phase(surrender, reset);
    const cx = track(0,16, challenge,14, clash,15, slam,57, combo,106, peck,104, bite,111,
      finish,110, cut,106, surrender,51, reset,51, loop,16);
    const cy = track(0,24, challenge,26, clash,10, combo,10, peck,11, bite,14, finish,17,
      cut,11, surrender,16, reset,16, loop,24);
    const x = round(mix(cx + 15 * (1 - cos(orbit)), p.hx + 7, dive));
    const y = round(mix(cy + 5 * sin(orbit) + 1.3 * wave(10), p.hy + 1, dive));
    const flap = wave(46) * (1 - dive);
    const left = (t > combo && t < surrender) || (orbit > PI && t < loop - .23);
    beginPose();
    line(-4, 2, -12, 5 + wave(14), 'e', 2);
    line(-4, 3, -11, 7 + wave(14), 'G', 2);
    for (const i of [-2, 1]) line(i, 3, i - 2 * takeoff, 6, 'y');
    line(1, 0, 4, -3 - flap * 4, 'G', 3);
    stamp(bird, -7, -5);
    for (let i = 0; i <= 7; i++) {
      const h = round((3 + flap * 4) * i / 7);
      box(-i, -h, 2, 4 - Math.floor(i / 3), i < 4 ? 'g' : 'e');
      box(-i, -h, 1, 1, i < 4 ? 'j' : 'c');
    }
    endPose(x, y, dive * 1.02, left);
  }

  function dust(at, x, count, spread) {
    const u = phase(at, at + .48);
    if (!u || u === 1) return;
    for (let i = 0; i < count; i++) {
      const dir = i % 2 ? 1 : -1;
      const h = 2 + (i * 7 % 5);
      const size = u < .54 ? 2 : 1;
      box(x + dir * (2 + spread * u * (1 - i / count)), floor - h * arc(at, at + .48),
        size, size, i % 3 ? 'l' : 'h');
    }
  }
  // Sweep a short, tapered highlight along a quadratic weapon path.
  function sweep(start, end, x, y, cx, cy, X, Y, color) {
    if (t <= start || t >= end) return;
    const u = phase(start, end);
    for (let i = 0; i < 40; i++) {
      const k = 1.6 * u - .6 * i / 40;
      if (k < 0 || k > 1) continue;
      const px = mix(mix(x, cx, k), mix(cx, X, k), k);
      const py = mix(mix(y, cy, k), mix(cy, Y, k), k);
      const size = i < 20 ? 2 : 1;
      box(px, py, size, size, color);
    }
  }
  function effects(p) {
    steps.forEach((step, i) => dust(step, 90 - 3 * i + (i % 2 ? 6 : -6), 6, 9));
    dust(slam - .3, 48, 10, 17);
    dust(slam, 55, 14, 24);
    dust(finish + .24, 48, 8, 13);
    dust(cut + .06, 72, 10, 18);
    dust(surrender + .26, 97, 8, 14);
    if (t > challenge && t < clash) {
      for (let i = 0; i < 6; i++) {
        const u = phase(challenge + .16 + i * .12, challenge + .86 + i * .12);
        if (!u || u === 1) continue;
        const x = p.hx - 2 - 15 * u, y = p.hy + 12 - (i % 2 ? 18 : 11) * u;
        const r = 1 + round(7 * u * (1 - u));
        ctx.globalAlpha = 1 - u;
        box(x - r, y - r + 1, 2 * r + 1, 2 * r - 1, 'w');
        box(x - r + 1, y - r, 2 * r - 1, 2 * r + 1, 'w');
      }
      ctx.globalAlpha = 1;
    }
    sweep(slam - .4, slam + .13, 86, 5, 50, 8, 54, 53, 'c');
    if (t > slam && t < slam + .36) {
      const u = phase(slam, slam + .36);
      for (let i = 0; i < 64; i++) {
        const a = i * PI / 32;
        box(55 + cos(a) * u * 24, 55 + sin(a) * u * 4, 2, 1, u < .5 ? 'w' : 'l');
      }
      for (let i = 0; i < 7; i++) {
        const y = floor - (9 + i % 4 * 3) * arc(slam, slam + .36);
        const x = 55 + (i - 3) * u * 6;
        box(x, y, 2, 2, 'v');
        box(x, y, 1, 1, 'c');
      }
    }
    for (const [at, x, y] of [[yank,p.hx-6,p.hy+2],[peck,p.hx,p.hy+6],[bite,p.x-7,p.ankle]]) {
      if (t >= at && t < at + .12) star(x, y, 2);
    }
    if (t > peck && t < finish + .35) {
      const u = phase(peck, finish + .35);
      const x = 82 - u * 17 + wave(16) * 4, y = 20 + u * 34 - 7 * arc(peck, finish);
      line(x, y, x + 3 * wave(11), y - 4, 'e', 2);
      box(x, y, 1, 2, 'h');
    }
    sweep(cut - .22, cut + .18, 74, 6, 101, 11, 99, 52, 'w');
    sweep(cut - .19, cut + .15, 78, 5, 105, 12, 101, 47, 'Y');
    if (t >= cut && t < cut + .06) {
      // Flash only the sprites. The transparent street stays transparent.
      ctx.globalCompositeOperation = 'source-atop';
      box(0, 0, W, H, '#ffffffd0');
      ctx.globalCompositeOperation = 'source-over';
      star(87, 37, 7);
    }
    if (t > reset) {
      const u = phase(reset, loop);
      const x = 122 - 127 * u, y = 8 + 30 * u + 4 * wave(26);
      box(x, y, 3, 3, 'p');
      box(x + 2, y - 1, 2, 2, 'w');
      box(x - 1, y + 2, 2, 2, 'r');
    }
  }

  function draw(time) {
    lastTime = t;
    t = time % loop;
    ctx.clearRect(0, 0, W, H);
    const hit = impacts.find(at => t >= at && t < at + .16);
    ctx.save();
    if (hit) ctx.translate(0, round(1.5 * sin((t - hit) * PI * 12.5)));
    const pose = oniPose();
    banner();
    oni(pose);
    hero();
    monkey(pose);
    dog(pose);
    pheasant(pose);
    effects(pose);
    ctx.restore();
  }

  function fit() {
    const scale = Math.max(1, Math.min(innerWidth >= 760 ? 4 : 3, Math.floor((innerWidth - 8) / W)));
    canvas.style.width = W * scale + 'px';
    canvas.style.height = H * scale + 'px';
  }

  let visible = !window.IntersectionObserver, raf = 0, elapsed = 0, origin = 0;
  function tick(now) {
    elapsed = Math.max(elapsed, (now - origin) / 1000);
    draw(elapsed);
    raf = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(raf);
    if (reduced.matches) draw(standoff);
    else if (visible && !document.hidden) {
      origin = performance.now() - elapsed * 1000;
      raf = requestAnimationFrame(tick);
    }
  }

  ctx.imageSmoothingEnabled = false;
  fit();
  window.addEventListener('resize', fit);
  if (window.IntersectionObserver) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  dark.addEventListener('change', () => draw(reduced.matches ? standoff : elapsed));
  sync();
})();
