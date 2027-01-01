// Decide once per visit, before the railway loads. Language changes stay in-page.
function winterScene() {
  const season = new URLSearchParams(location.search).get('season');
  const month = new Date().getMonth();
  if (season !== 'winter' && (season === 'off' || (month >= 2 && month < 11))) return;

  document.documentElement.classList.add('winter');
  // Translate one snow.svg tile per cycle. Hold both axes on whole CSS
  // pixels, keeping the 24px sideways drift and the existing CSS clock.
  const height = 224;
  const frames = Array.from({length: height + 1}, (_, y) => {
    const x = Math.round(24 * Math.min(y, height - y) / (height / 2));
    return `${100 * y / height}% { transform:translate(${x}px,${y}px) }`;
  });
  const style = document.createElement('style');
  style.media = '(prefers-reduced-motion: no-preference)';
  style.textContent = `@keyframes streetSnow { ${frames.join('\n')} }`;
  document.head.append(style);

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('snow-paused', !entry.isIntersecting);
  });
  for (const scene of document.querySelectorAll('.roof, .street')) {
    const snow = document.createElement('div');
    snow.className = 'snow';
    snow.setAttribute('aria-hidden', 'true');
    scene.prepend(snow);
    visibility.observe(snow);
  }
  // Between the moving canvases, only the stepped street effects are visible.
  // Create the light slice only there, in sync with the existing snowfall.
  const streetSnow = document.querySelector('.street .snow');
  const visible = new Set();
  const canvases = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    const light = visible.size === 0;
    if (streetSnow.classList.contains('snow-light') === light) return;
    streetSnow.classList.toggle('snow-light', light);
    if (light) {
      const tracks = streetSnow.getAnimations({subtree:true});
      const field = tracks.find(a => a.effect.pseudoElement === '::before');
      if (!field) return;
      for (const track of tracks) {
        if (track.effect.pseudoElement !== '::after') continue;
        if (field.startTime !== null) track.startTime = field.startTime;
        else track.currentTime = field.currentTime;
      }
    }
  });
  canvases.observe(document.getElementById('strip'));
  canvases.observe(document.getElementById('tale'));
  const pause = () => document.documentElement.classList.toggle('snow-paused', document.hidden);
  document.addEventListener('visibilitychange', pause);
  pause();
}
winterScene();

// Neon sign assembly: each character of the name flickers on in turn,
// and scatters slightly away from the pointer. Text stays real text.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const h1 = document.querySelector('h1');
const sparks = new Set();
let letters = [];
function split() {
  letters = [];
  for (const span of h1.querySelectorAll(':scope > span')) {
    if (span.querySelector('.px')) continue;
    const text = span.textContent;
    span.textContent = '';
    for (const chr of text) {
      const s = document.createElement('span');
      s.className = 'px';
      s.textContent = chr === ' ' ? '\u00a0' : chr;
      span.append(s);
      letters.push(s);
    }
  }
}
function assemble() {
  for (const l of letters) l.getAnimations().forEach(a => a.cancel());
  if (reduced.matches) return;
  letters.filter(l => l.offsetParent).forEach((l, i) => {
    l.animate(
      [{opacity:0},{opacity:1},{opacity:.2},{opacity:1},{opacity:.4},{opacity:1}],
      {duration:420, delay:150 + i*70, easing:'steps(1)', fill:'backwards'});
  });
}
split();
assemble();
new MutationObserver(assemble).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
let last = 0;
function burst(event) {
  if (reduced.matches) return;
  if (event.target.closest && event.target.closest('#strip')) return;
  if (event.type === 'pointermove' && event.timeStamp - last < 40) return;
  last = event.timeStamp;
  for (const l of letters) {
    if (!l.offsetParent) continue;
    const r = l.getBoundingClientRect();
    const dx = r.left + r.width/2 - event.clientX, dy = r.top + r.height/2 - event.clientY;
    const d = Math.hypot(dx, dy);
    if (d < 90) {
      const k = (1 - d/90) * 10;
      l.animate([{transform:'translate('+(dx/(d||1))*k+'px,'+(dy/(d||1))*k+'px)', filter:'brightness(1.6)'}, {transform:'none'}],
        {duration:520, easing:'steps(4)'});
    }
  }
  if (event.type === 'pointerdown') {
    for (let i = 0; i < 12 && sparks.size < 40; i++) {
      const spark = document.createElement('i');
      spark.className = 'spark';
      spark.style.cssText = 'position:fixed;width:5px;height:5px;pointer-events:none;z-index:5;background:' + (i%2 ? '#ff7aa8' : '#7df9ff') + ';left:' + event.clientX + 'px;top:' + event.clientY + 'px';
      document.body.append(spark);
      sparks.add(spark);
      const a = spark.animate([{transform:'none'}, {transform:'translate('+(Math.random()*120-60)+'px,'+(Math.random()*120-60)+'px)', opacity:0}], {duration:560, easing:'steps(8)'});
      a.onfinish = () => { spark.remove(); sparks.delete(spark); };
    }
  }
}
window.addEventListener('pointermove', burst);
window.addEventListener('pointerdown', burst);
