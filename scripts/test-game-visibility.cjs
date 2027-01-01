// Run with the same local server and Playwright setup as test-game-route.cjs.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {buildNetwork,generateRoute}=require('../route-generator.js');

// Jump just before each edge. Keep the browser clock, quiz and collisions live.
function jumpAtEdge(){
 const t=grounded&&supportAt(center());
 if(t&&t.x+t.w-center()<=targetSpeed()*.052)jump();
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:960}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  const source=fs.readFileSync('game.js','utf8').replace('// Fixed-size substeps',
   '('+jumpAtEdge+')(); // Fixed-size substeps');
  await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:source}));
  await page.goto('http://127.0.0.1:8000/?season=winter');
  await page.waitForFunction(()=>window.OsakaGame);
  await page.evaluate(()=>{
   let seed=12345;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const ctx=document.querySelector('#strip canvas').getContext('2d'),clear=ctx.clearRect;
   window.draws=0;
   ctx.clearRect=function(...args){draws++;clear.apply(this,args);};
  });
  await page.click('#strip');
  await page.waitForFunction(()=>OsakaGame.snapshot().event);
  const read=()=>page.evaluate(()=>({draws,run:OsakaGame.snapshot()}));
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await page.waitForFunction(()=>document.getElementById('strip').getBoundingClientRect().bottom<=0);
  await page.waitForTimeout(100);
  const away=await read();
  const route=generateRoute(buildNetwork(require('../route.json')),away.run.routeSeed);
  assert(away.run.event&&away.run.collected>0);
  assert.equal(away.run.station,route.steps[away.run.stationCount-1].ja);
  await page.keyboard.press('1');
  await page.waitForTimeout(4300); // Longer than a whole answer window.
  assert.deepEqual(await read(),away);
  await page.evaluate(()=>scrollTo(0,0));
  await page.waitForFunction(n=>draws>n,away.draws);
  const {run}=await read();
  assert.equal(run.state,'running');
  assert.equal(run.event.boke,away.run.event.boke);
  assert(run.elapsed-away.run.elapsed<.2);
  assert(Math.abs((run.event.time-away.run.event.time)-(run.elapsed-away.run.elapsed))<1e-6);
  await page.keyboard.press('1');
  const answered=await read();
  assert.equal(answered.run.hits,1);
  assert(answered.run.score>=away.run.score+320);
  await page.waitForFunction(n=>OsakaGame.snapshot().stationCount>n,away.run.stationCount);
  const next=(await read()).run;
  assert.equal(next.state,'running');
  assert.equal(next.station,route.steps[away.run.stationCount].ja);
  assert.deepEqual(errors,[]);
  console.log('Frozen for 4.3s',away.run.score,away.run.station,away.run.event.time);
  console.log('Answered and advanced',next.score,next.station,next.hits);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
