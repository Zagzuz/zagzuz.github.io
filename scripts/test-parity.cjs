// Run from the repo root with Chrome, playwright-core and the local server.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const data = require('../data.json');
const source = require('../route.json');
const {buildNetwork, generateRoute} = require('../route-generator.js');
const network = buildNetwork(source);
const messages = require('../i18n.js');

// Sample the real painters in the test browser without changing the live
// canvas. Compare the hat brim and roof snow with their moving anchors.
function winterArt(expected) {
  const check = (ok, label) => { if (!ok) throw Error(label); };
  check(winter === expected, 'railway season');
  const saved = ch, {fillRect, drawImage} = ctx;
  const s = u * (W < 200 ? .95 : 1);
  let brim;
  ctx.save();
  try {
    ctx.resetTransform();
    ctx.drawImage = () => {};
    ctx.fillRect = (x, y, w, h) => {
      if (ctx.fillStyle === '#fff9e9' && w > h) {
        brim = new DOMPoint(x + w / 2, y + h).matrixTransform(ctx.getTransform());
      }
    };
    for (const x of [10, 33]) {
      const bottom = 60 - x;
      for (const character of chars) {
        ch = character;
        brim = null;
        drawCharacter(x, bottom, 0);
        const cx = x + (ch.id === 'rabbit' ? 10.5 : 11) * s;
        const cy = bottom - (ch.id === 'frog' ? 16 : 14) * s;
        check(expected ? brim && Math.hypot(brim.x - cx, brim.y - cy) < .01 : !brim, ch.id + ' hat');
      }
      brim = null;
      drawPassenger(x, bottom, 1);
      check(expected ? brim && Math.hypot(brim.x - x - 6, brim.y - bottom + 7) < .01 : !brim, 'passenger hat');
      let cap;
      drawTrain({x, w:50, k:1}, (left, top, w, h, color) => {
        if (color === '#bed9ed') cap = [left, top + h];
      });
      check(expected ? cap && cap[0] === x + 1 && cap[1] === roof() : !cap, 'train roof snow');
    }
  } finally {
    ch = saved;
    ctx.fillRect = fillRect;
    ctx.drawImage = drawImage;
    ctx.restore();
  }
  const hat = bokeArt('passenger').querySelector('[fill="#ef3947"]');
  check(!!hat === expected, 'passenger portrait hat');
}

// Like test-game-route, drive real physics in the test browser only.
// Start and jump through the UI before advancing to the results screen.
function advance() {
  const speeds=[0,10,30,60,90,120,180].map(t=>multiplier(t));
  if(speeds.join()!=='1,1,2,4,4,4,4'||ramp()!==1)throw Error('LOOPLINE pace');
  const [plate]=plates;
  const saved={...plate};
  const drawImage=ctx.drawImage;
  const seen=new Set();
  ctx.drawImage=function(image,x,y,w,h){
    if(x<0||x+w>W||y<0||y+h>roof()+1||!ctx.globalAlpha)throw Error('landmark bounds');
    seen.add(image);
    drawImage.call(this,image,x,y,w,h);
  };
  plate.x=center()+baseSpeed()*.5;
  for(const ja of ['新今宮','大阪城公園','大阪','京都','稲荷','嵯峨嵐山','奈良','元町','舞子']){
    plate.station={ja};
    drawLandmark(theme());
    drawLandmark(theme());
    if(!seen.has(landmarkArt(ja,theme(),winter,snowCap)))throw Error('landmark '+ja);
    const art=landmarkArt(ja,theme(),winter,snowCap);
    const pixels=art.getContext('2d').getImageData(0,0,art.width,art.height).data;
    const snow=pixels.some((v,i)=>i%4===0&&v===236&&pixels[i+1]===250&&pixels[i+2]===255);
    if(snow!==winter)throw Error('landmark snow '+ja);
  }
  if(seen.size!==9)throw Error('distinct landmark cache');
  Object.assign(plate,saved);
  ctx.drawImage=drawImage;
  for (let i = 0; stationCount < 4 && i < 1800 && state === 'running'; i++) {
    const train = grounded && supportAt(center());
    if (train && train.x + train.w - center() <= targetSpeed() * .036) jump();
    if (event && event.time >= 1.2) answer();
    update(1 / 60);
  }
  finish();
  return OsakaGame.snapshot();
}
const game = fs.readFileSync(require.resolve('../game.js'), 'utf8')
  .replace('window.OsakaGame=', 'window.winterArt = ' + winterArt + '; window.advance = ' + advance + '; window.OsakaGame=');

function street({lang, dark, winter, data, messages}) {
  const q = s => document.querySelector(s);
  const check = (ok, label) => { if (!ok) throw Error(label); };
  const visible = s => {
    const el = q(s);
    check(el?.checkVisibility({opacityProperty: true, visibilityProperty: true}) &&
      el.offsetWidth && el.offsetHeight, 'missing or hidden ' + s);
    return el;
  };
  const text = s => visible(s).innerText.replaceAll('\u00a0', ' ').trim();
  const other = lang === 'ja' ? 'en' : 'ja';
  const name = lang === 'ja' ? 'カラバリン ルスラン' : 'Ruslan Karabalin';
  check(document.documentElement.lang === lang && text('#language') === messages.language[other], 'toggle');
  check(text('#who h1') === name && !document.body.innerText.replaceAll('\u00a0', ' ')
    .includes(lang === 'ja' ? 'Ruslan Karabalin' : 'カラバリン ルスラン'), 'name');
  const heading = visible('#who h1');
  const label = visible('#who h1 > .' + lang).getBoundingClientRect();
  const sign = visible('#who').getBoundingClientRect();
  check(heading.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(heading).lineHeight)),
    'name wraps');
  check(heading.scrollWidth <= heading.clientWidth && label.left >= sign.left &&
    label.right <= sign.right && sign.left >= 0 && sign.right <= innerWidth, 'name overflow');
  check(document.title === name + ' — ~/osaka', 'page title');
  check(document.documentElement.scrollWidth <= innerWidth, 'horizontal overflow');
  check(getComputedStyle(document.documentElement).getPropertyValue('--sky1').trim() ===
    (dark ? '#07081c' : '#2b2f66') && OsakaGame.snapshot().timeOfDay === (dark ? 'night' : 'dusk'), 'theme');
  check(document.documentElement.classList.contains('winter') === winter &&
    document.querySelectorAll('.snow').length === (winter ? 2 : 0), 'season');
  if (winter) { visible('.roof .snow'); visible('.street .snow'); }
  window.winterArt(winter);
  check((getComputedStyle(q('.fallback-hat')).display !== 'none') === winter, 'loading hat');
  for (const selector of ['.board','.line-face','.postbox','.apt-roof','.marquee','.sign > .bulbrow:first-child']) {
    const cap = getComputedStyle(q(selector), '::before');
    check((cap.content === '""' && cap.backgroundColor === 'rgb(226, 245, 255)' &&
      parseFloat(cap.height) > 0) === winter, 'snow cap ' + selector);
  }

  for (const sel of ['.intro', '.cinema', '.scaffold', '#kansai', '.office', '#x-post',
    '#strip', '#strip canvas', '#hud', '.ground', '#tale', '.road']) visible(sel);
  for (const el of document.querySelectorAll('.' + lang + '[data-copy], .' + lang + ' [data-copy]')) {
    const key = el.dataset.copy;
    check(el.checkVisibility({visibilityProperty:true, opacityProperty:true}) &&
      el.innerText.replaceAll('\u00a0', ' ') === messages[key][lang], key);
  }
  check(text('.butai-desc') === messages.description[lang], 'butai description');
  const intro = [...q('.intro').querySelectorAll('.item.' + lang)].map(item => {
    const key = item.querySelector('.k');
    const colon = JSON.parse(getComputedStyle(key, '::after').content).replaceAll('\u00a0', ' ');
    return key.innerText + colon + item.querySelector('.v').innerText;
  }).join(' ' + text('.intro .' + lang + ' .sep') + ' ');
  check(intro === (lang === 'ja'
    ? '仕事：ソフトウェアエンジニア ｜ 趣味：映画・落語・漫才 ｜ 言語：ロシア語・英語・日本語'
    : 'Job: Software engineer | Hobbies: cinema, rakugo, manzai | Languages: Russian, English, Japanese'), 'intro ' + intro);
  check(text('.hoarding .value') === (lang === 'ja' ? 'butai（近日公開）' : 'butai (soon)') &&
    !q('.scaffold a, .scaffold [role=link], a .scaffold'), 'unlinked butai');
  check(text('.marquee .label') === messages.cinema[lang] && text('.office .label') === messages.code[lang], 'labels');
  check(text('#gh-repos').includes(data.github.repos[0].name), 'GitHub repos');
  const x = data.x;
  const post = x['text_' + lang] || x.text;
  check(text('#x-post') === (post.replace(/https?:\/\/t\.co\/\S+/g, '').replace(/\s+/g,' ').trim() || post.trim()), 'X post');
  const plate = q('.postbox svg.' + lang);
  check(plate.checkVisibility() && plate.getAttribute('aria-label') === messages.email[lang], 'mail plate');
  check(q('.line-sign').target === '_blank' && q('.line-sign').getAttribute('aria-label') === 'LINE', 'LINE');
  const links = {'.office a': data.github.url, '#x-link': x.url, '.postbox': 'mailto:heckfynook@gmail.com',
    '.line-sign': 'https://line.me/ti/p/QEdnSrMvsf'};
  for (const [sel, href] of Object.entries(links)) {
    const el = visible(sel);
    check(el.href === href, sel + ' destination');
    el.scrollIntoView({block:'center'});
    const r = el.getBoundingClientRect();
    check(el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), sel + ' obstructed');
  }
  const boxes = ['.theater','.scaffold .site','.office a','#x-link','.postbox','#tale','.line-sign'];
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
    const r = q(a).getBoundingClientRect(), s = q(b).getBoundingClientRect();
    check(r.right <= s.left || s.right <= r.left || r.bottom <= s.top || s.bottom <= r.top, a + ' overlaps ' + b);
  }
}

// Advance only the scenery timers. Keep real viewport intersections, media
// changes, sprite painting and game time, without waiting minutes for dusk.
function sceneryClock() {
  // Frame callbacks can run before Chrome dispatches intersection changes.
  // Record only entries actually delivered to the site's own observer.
  const delivered = new WeakMap();
  window.observeStreet = callback => new IntersectionObserver((entries, observer) => {
    callback(entries, observer);
    for (const entry of entries) delivered.set(entry.target, entry.isIntersecting);
  });
  window.streetIntersection = el => delivered.get(el);
  const pending = new Map();
  let time = 0, id = 0;
  window.streetTimer = (fn, delay) => {
    pending.set(++id, {fn, due:time + delay});
    return id;
  };
  window.cancelStreetTimer = key => pending.delete(key);
  window.advanceStreet = sample => {
    const end = time + 20000;
    for (let i = 0; i < 500; i++) {
      const next = [...pending].sort((a, b) => a[1].due - b[1].due)[0];
      if (!next || next[1].due > end) {
        time = end;
        return;
      }
      pending.delete(next[0]);
      time = next[1].due;
      next[1].fn();
      sample();
    }
    throw Error('excessive scenery updates');
  };
}
const scenery = fs.readFileSync(require.resolve('../scenery.js'), 'utf8')
  .replace('new IntersectionObserver(', 'observeStreet(')
  .replaceAll('setTimeout(', 'streetTimer(').replaceAll('clearTimeout(', 'cancelStreetTimer(');

async function idleStreet(page, winter) {
  await page.evaluate(winter => {
    const parts = [];
    function watch(el, name, read) {
      if (!el.checkVisibility({opacityProperty:true, visibilityProperty:true}) ||
          !el.offsetWidth || !el.offsetHeight || getComputedStyle(el).pointerEvents !== 'none') {
        throw Error('hidden or interactive ' + name);
      }
      const part = {el, name, read, original:read()};
      parts.push(part);
      return part;
    }
    for (const el of document.querySelectorAll('.street .cat, .street .lamp')) {
      if (!el.offsetWidth && el.closest('.ground')) continue; // Duplicate pair omitted below 1280.
      const cat = el.classList.contains('cat');
      watch(el, cat ? 'cat' : 'lamp', () => getComputedStyle(el, '::before')[cat ? 'opacity' : 'backgroundColor']);
    }
    for (const el of document.querySelectorAll('[data-prop] canvas')) {
      const id = el.parentElement.dataset.prop;
      const w = el.width, h = el.height;
      const patch = (name, y, rows) => watch(el, name, () =>
        new Uint32Array(el.getContext('2d').getImageData(0, y, w, rows).data.buffer).join());
      // Tall alleys have additional distant flats. Narrow cinema plots
      // show posters or a booth instead of the three-person queue.
      const base = {torii:w === 54 ? 60 : 72, posters:46, booth:64, queue:74,
        windows:52, balconies:72, cones:14, worker:42, bays:80, visitor:44, vending:42}[id];
      if (h > base) patch('flats', 0, h - base);
      if (id === 'torii') {
        const top = h - base;
        // Check snow at both guardian heads and plinths as well as the beam.
        // The whole snow mask must stay put through every paper and light step.
        const mask = () => {
          const pixels = el.getContext('2d').getImageData(0, top, w, base).data;
          const indices = [];
          for (let i = 0; i < pixels.length; i += 4) {
            if (pixels[i] === 226 && pixels[i+1] === 245 && pixels[i+2] === 255) indices.push(i / 4);
          }
          return indices;
        };
        const snow = mask();
        const anchors = [[0,0],[10,base-35],[w-11,base-35],[2,base-13],[w-3,base-13]];
        if (winter ? !anchors.every(([x,y]) => snow.includes(y*w+x)) : snow.length) throw Error('shrine snow');
        const shide = patch('shide', top + (w === 54 ? 20 : 26), 8);
        const original = snow.join();
        shide.checkSnow = () => {
          if (mask().join() !== original) throw Error('shrine snow moved');
        };
      }
      if (id === 'queue') patch('queue', h - 29, 23);
      if (['windows','balconies','roofs'].includes(id)) patch('windows', h - (base || h), base || h);
    }
    for (const name of ['shide','lamp','cat']) {
      if (!parts.some(p => p.name === name)) throw Error('missing ' + name);
    }
    if (!parts.some(p => ['windows','flats'].includes(p.name))) throw Error('missing apartments');
    if (innerWidth === 1920) {
      for (const name of ['queue','windows']) {
        if (!parts.some(p => p.name === name)) throw Error('missing ' + name);
      }
    }
    window.checkIdle = async reduced => {
      const remaining = new Set(parts);
      while (remaining.size) {
        const first = remaining.values().next().value;
        first.el.scrollIntoView({block:'center', behavior:'instant'});
        // Keep geometry as the independent expectation. Don't advance time
        // until the real observer has processed this scroll for every prop.
        const deadline = performance.now() + 3000;
        const onScreen = el => {
          const r = el.getBoundingClientRect();
          return r.bottom >= 0 && r.top <= innerHeight;
        };
        for (;;) {
          await new Promise(requestAnimationFrame);
          const stale = parts.find(p => streetIntersection(p.el) !== onScreen(p.el));
          if (!stale) break;
          if (performance.now() > deadline) throw Error('stale street intersection ' + stale.name);
        }
        const visible = [], away = new Map();
        for (const p of parts) {
          if (!onScreen(p.el)) away.set(p, p.read());
          else if (remaining.has(p)) visible.push(p);
        }
        if (!visible.includes(first)) throw Error('unreachable ' + first.name);
        const changed = new Set();
        const sample = () => {
          for (const [p, before] of away) {
            if (p.read() !== before) throw Error('off-screen ' + p.name);
          }
          for (const p of visible) {
            p.checkSnow?.();
            if (!changed.has(p) && p.read() !== p.original) changed.add(p);
          }
        };
        sample();
        advanceStreet(sample);
        for (const p of visible) {
          if (changed.has(p) === reduced) throw Error(p.name + ' motion, reduced=' + reduced);
          remaining.delete(p);
        }
      }
    };
  }, winter);
  for (const reducedMotion of ['reduce', 'no-preference', 'reduce']) {
    await page.emulateMedia({reducedMotion});
    await page.evaluate(reduced => checkIdle(reduced), reducedMotion === 'reduce');
  }
}

async function posters(page, lang) {
  const links = page.locator('.facade a');
  assert.equal(await links.count(), 3);
  assert.equal(data.films.items.length, 3);
  for (const [i, item] of data.films.items.entries()) {
    const link = links.nth(i);
    const label = item['title_' + lang] + ' (' + item.year + ')';
    const href = lang === 'ja' ? item.filmarks : item.letterboxd;
    assert.equal(new URL(href).hostname, lang === 'ja' ? 'filmarks.com' : 'letterboxd.com');
    assert.equal(await link.getAttribute('href'), href);
    assert.equal(await link.getAttribute('aria-label'), label);
    assert.equal(await link.locator('img').getAttribute('alt'), label);
    assert.ok(await link.locator('img').isVisible());
    await link.hover();
    const popup = page.locator('#film-popup:visible');
    assert.equal(await popup.innerText(), label);
    await page.mouse.move(1, 1);
    await page.keyboard.press('Tab');
    await link.focus();
    assert.equal(await popup.innerText(), label);
    await link.blur();
  }
}

async function railway(page, lang, dark) {
  const strip = page.locator('#strip');
  assert.equal(await strip.getAttribute('aria-label'), messages.start[lang]);
  // Give the game's IntersectionObserver a frame to resume after the posters.
  await strip.evaluate(el => el.scrollIntoView({block:'center'}));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await strip.click();
  await page.waitForFunction(() => OsakaGame.snapshot().dist > 0);
  await strip.press('Enter');
  await page.waitForFunction(() => !OsakaGame.snapshot().grounded && OsakaGame.snapshot().vy > 0);
  const run = await page.evaluate(() => window.advance());
  assert.equal(run.stationCount, 4);
  assert.equal(run.state, 'over');
  assert.ok(Number.isInteger(run.routeSeed));
  const route = generateRoute(network, run.routeSeed);
  assert.equal(run.station, route.steps[3][lang]);
  const button = page.locator('.loop-map-button');
  assert.equal(await button.innerText(), messages.map[lang]);
  await button.click();
  const dialog = page.locator('#route-map[open]');
  const slider = dialog.locator('canvas');
  assert.ok(await dialog.isVisible());
  assert.equal(await slider.getAttribute('aria-valuemax'), '4');
  const reached = route.steps.slice(0, run.stationCount);
  const cities = Object.keys(route.cities).map(city => reached.find(s => s.en === city)?.[lang]).filter(Boolean);
  const trip = dialog.locator('.map-trip span').first();
  const expectedTrip = route.steps[0][lang] + ' → ' + run.station;
  assert.ok(await trip.isVisible());
  assert.equal(await trip.textContent(), expectedTrip);
  assert.equal(await slider.getAttribute('aria-valuenow'), String(run.stationCount));
  assert.ok((await dialog.locator('.map-progress span').nth(1).innerText())
    .endsWith(' / ' + Math.round(route.stats.lengthMeters / 1000) + ' km'));
  assert.deepEqual(await dialog.locator('.map-cities span').allTextContents(), cities);
  assert.equal((await dialog.locator('.map-view').innerText()).trim(), cities.join('\n'));
  const arrows = dialog.locator('.map-picker button');
  for (const [direction, index] of [[1,3],[0,2],[0,1],[0,0],[0,0],[1,1]]) {
    // Playwright waits indefinitely for disabled buttons to become enabled.
    if (await arrows.nth(direction).isDisabled()) await arrows.nth(direction).evaluate(b => b.click());
    else await arrows.nth(direction).click();
    const controls = await arrows.evaluateAll(buttons => buttons.map(b => {
      const style = getComputedStyle(b);
      return [b.disabled, style.cursor, style.borderColor];
    }));
    for (const [i, [disabled, cursor, border]] of controls.entries()) {
      assert.equal(disabled, index === (i ? reached.length - 1 : 0));
      assert.equal(cursor, disabled ? 'not-allowed' : 'pointer');
      assert.equal(border === 'rgb(115, 121, 140)', disabled);
    }
    assert.equal(await slider.getAttribute('aria-valuenow'), String(index + 1));
    assert.ok((await slider.getAttribute('aria-valuetext')).startsWith(reached[index][lang]));
    assert.equal((await dialog.locator('output').innerText()).split(' ★')[0], reached[index][lang]);
  }
  assert.equal(await trip.textContent(), expectedTrip, 'browsing leaves the endpoint unchanged');
  const rails = await slider.evaluate((canvas, dark) => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    const grey = dark ? 0x92939e : 0xb5b5bd;
    let future = 0, traveled = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const rgb = pixels[i] << 16 | pixels[i+1] << 8 | pixels[i+2];
      if (rgb === grey) future++;
      if (rgb === 0x72faff) traveled++;
    }
    return {future, traveled};
  }, dark);
  assert.ok(rails.future > rails.traveled && rails.traveled > 0, JSON.stringify(rails));
  await dialog.locator('.loop-board-close').click();
  assert.ok(!await dialog.isVisible());
  await button.click();
  assert.equal(await slider.getAttribute('aria-valuenow'), '4');
  assert.equal(await trip.textContent(), expectedTrip);
  assert.ok(await arrows.last().isDisabled() && await arrows.first().isEnabled());
  await dialog.locator('.loop-board-close').click();
  await page.locator('.loop-board .loop-board-close').click();
  assert.equal(await strip.getAttribute('data-state'), 'idle');
  await strip.click();
  await page.waitForFunction(() => OsakaGame.snapshot().state === 'running');
  const retry = await page.evaluate(() => OsakaGame.snapshot());
  assert.notEqual(retry.routeSeed, run.routeSeed);
  assert.notEqual(retry.station, route.steps[0][lang]);
  assert.equal(retry.station, generateRoute(network, retry.routeSeed).steps[0][lang]);
}

async function version(browser, width, lang, colorScheme, season) {
  const tag = [width, lang, colorScheme, season].join('-');
  const page = await browser.newPage({viewport:{width, height:width === 390 ? 844 : 960},
    colorScheme, reducedMotion:'reduce'});
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' || m.text().includes('ResizeObserver loop')) errors.push(m.text()); });
  try {
    await page.addInitScript(() => {
      let seed = 667;
      Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    });
    // Keep external X media offline while preserving the portrait aspect ratio.
    await page.route('https://pbs.twimg.com/**', r => r.fulfill({contentType:'image/svg+xml',
      body:'<svg xmlns="http://www.w3.org/2000/svg" width="676" height="1200"/>'}));
    await page.route('**/game.js', r => r.fulfill({contentType:'text/javascript', body:game}));
    await page.addInitScript(sceneryClock);
    await page.route('**/scenery.js', r => r.fulfill({contentType:'text/javascript', body:scenery}));
    await page.goto('http://127.0.0.1:8000/?season=' + season);
    await page.waitForFunction(() => window.OsakaGame && document.querySelector('#gh-repos').textContent);
    const toggle = page.locator('#language');
    assert.equal(await page.locator('html').getAttribute('lang'), 'ja');
    await toggle.click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    await toggle.click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'ja');
    if (lang === 'en') await toggle.click();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, img => img.decode()));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const dark = colorScheme === 'dark';
    await page.evaluate(street, {lang, dark, winter:season === 'winter', data, messages});
    await idleStreet(page, season === 'winter');
    await posters(page, lang);
    await railway(page, lang, dark);
    assert.deepEqual(errors, []);
    console.log('PASS', tag);
  } catch (error) {
    throw new Error(tag + ' ' + errors.join(', '), {cause:error});
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    let count = 0;
    for (const width of [390,768,1280,1440,1920]) for (const lang of ['ja','en']) {
      for (const theme of ['light','dark']) for (const season of ['off','winter']) {
        await version(browser, width, lang, theme, season);
        count++;
      }
    }
    assert.equal(count, 40);
    console.log('All 40 versions passed');
  } finally {
    await browser.close();
  }
})();
