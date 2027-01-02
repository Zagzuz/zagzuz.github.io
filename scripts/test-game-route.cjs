// Run from the repository root with Playwright Core, Chrome and the local
// server described in RULES-AND-VALIDATION.md: node scripts/test-game-route.cjs
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {buildNetwork,generateRoute}=require('../route-generator.js');
const network=buildNetwork(require('../route.json'));

// Inject a fixed-step driver in the test browser only. Use the actual train
// generator, drawing, collisions and end-of-run controls without waiting minutes.
function driver(){
 window.traceRun=async function(lang){
  await linesReady;
  let seed=12345;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  await start();
  cancelAnimationFrame(raf);
  raf=0;
  const expected=await window.expectedSteps(route.seed);
  const caught=new Map(),visited=new Set();
  const check=(actual,want,field)=>{
   if(actual!==want)throw Error(lang+' #'+stationCount+' '+field+': '+actual+' != '+want);
  };
  let total=0,maps=0;
  const drawn=[];
  const fillText=ctx.fillText;
  ctx.fillText=function(text,...args){
   drawn.push(text);
   fillText.call(this,text,...args);
  };
  const last=route.steps.length-1;
  const lengthKm=Math.round(route.stats.lengthMeters/1000);
  for(const step of expected){
   const before=stationCount;
   let plate;
   for(let frame=0;stationCount===before&&frame<600;frame++){
    // At high speeds a long roof can extend beyond the lookahead window.
    if(!plate&&(plate=plates.find(p=>!p.missed))){
     drawn.length=0;
     drawPlates(1,1);
     check(drawn[plates.indexOf(plate)],step[lang],'drawn plate');
    }
    const t=grounded&&supportAt(center());
    if(t&&t.x+t.w-center()<=targetSpeed()*.036)jump();
    if(event&&event.time>=1.2)answer();
    update(1/60);
   }
   check(state,'running','simulation');
   check(!!plate,true,'plate spawned and drawn');
   check(stationCount,before+1,'step');
   visited.add(step.ja);
   if(plate.got){
    total++;
    caught.set(step.ja,(caught.get(step.ja)||0)+1);
   }else check(plate.missed,true,'miss');
   hudText();
   check(hud.querySelector('.hud-station').textContent,step[lang],'HUD');
   setState('over');
   renderBoard();
   check(board.querySelector('.loop-board-head span').textContent,step[lang],'board');
   const stats=board.querySelectorAll('dd');
   check(+stats[1].textContent,before+1,'Stations');
   check(+stats[2].textContent,total,'Plates');
   // Check every station in the picker around both turns and on interior revisits.
   if(before%last<=1||before%last===last-1||[44,58,103,201,309].includes(before)){
    const slider=mapDialog.querySelector('canvas'),output=mapDialog.querySelector('output');
    const map=slider.getContext('2d'),fill=map.fillRect,track=[];
    map.fillRect=function(x,y,w,h){
     if(this.fillStyle==='#72faff')track.push([x+1,y+1]);
     fill.call(this,x,y,w,h);
    };
    board.querySelector('.loop-map-button').click();
    map.fillRect=fill;
    const [prev,next]=mapDialog.querySelectorAll('.map-picker button');
    check(prev.disabled,step.index===0,'previous arrow');
    check(next.disabled,step.index===Math.min(before,last),'next arrow');
    const [unique,km,stations]=mapDialog.querySelectorAll('.map-progress span');
    const platesStat=mapDialog.querySelector('.map-plates');
    const [trip,turn]=mapDialog.querySelectorAll('.map-trip span');
    check(trip.textContent,route.steps[0][lang]+' → '+step[lang],'map trip');
    check(unique.textContent,(lang==='ja'?'通過駅数（重複なし） ':'Unique stations ')+visited.size+' / 149','unique stations');
    check(visited.size<=route.stats.covered,true,'bounded fraction');
    check(stations.textContent,(lang==='ja'?'延べ通過駅数 ':'Stations passed ')+(before+1),'map count');
    const lap=before<=last?1:before<=2*last?2:3;
    check(turn.textContent,lap===1?'':(lang==='ja'?lap+'本目':'Lap '+lap)+(lap===2?' ←':' →'),'lap');
    if(before%last===0)check(km.textContent,'≈'+Math.round(before/last*route.stats.lengthMeters/1000)+' km / '+lengthKm+' km','distance');
    check(platesStat.textContent,(lang==='ja'?'駅名標 ':'Plates ')+total,'map plates');
    check(+slider.getAttribute('aria-valuenow'),step.index+1,'map position');
    const key=k=>slider.dispatchEvent(new KeyboardEvent('keydown',{key:k}));
    const positions=[],style=mapDialog.querySelector('.map-cities').style;
    const pixels=map.getImageData(0,0,slider.width,slider.height).data;
    const signs=Object.keys(route.cities).map(city=>route.steps.slice(0,before+1).find(s=>s.en===city)?.[lang]).filter(Boolean);
    check(mapDialog.querySelector('.map-cities').textContent,signs.join(''),'reached cities');
    key('Home');
    const visible=route.steps.slice(0,before+1);
    check(+slider.getAttribute('aria-valuemax'),visible.length,'picker limit');
    for(const s of visible){
     check(prev.disabled,s.index===0,'picker first');
     check(next.disabled,s.index===visible.length-1,'picker last');
     const n=caught.get(s.ja);
     check(output.textContent,s[lang]+(n?' ★'+(n>1?'×'+n:''):''),'map station');
     check(slider.getAttribute('aria-valuetext'),s[lang]+(n?(lang==='ja'?' 駅名標 ':' Plates ')+n:''),'accessible station');
     const x=Math.round(parseFloat(style.getPropertyValue('--x'))*slider.width/100);
     const y=Math.round(parseFloat(style.getPropertyValue('--y'))*slider.height/100);
     positions.push([x,y]);
     const offset=4*(x+y*slider.width);
     check(pixels.slice(offset,offset+3).join(),n?'255,205,85':'255,243,214','pickup pixel');
     key('ArrowRight');
    }
    check(new Set(positions.map(String)).size,visited.size,'distinct markers');
    check(+slider.getAttribute('aria-valuenow'),visible.length,'clamped arrow');
    const start=before>last&&before<=2*last?last:0;
    if(before){
     check(String(track[0]),String(positions[start]),'highlight start');
     check(String(track.at(-1)),String(positions[step.index]),'highlight end');
    }else check(track.length,0,'no track at origin');
    mapDialog.close();
    maps++;
   }
   board.hidden=true;
   setState('running');
  }
  check(total>0&&total<expected.length,true,'hits and misses');
  resetWorld();
  check(stationCount,0,'reset count');
  check(pickups.size,0,'reset pickups');
  check(stationName(plates[0].station),expected[0][lang],'retry');
  setState('over');
  renderBoard();
  for(let i=0;i<2;i++){
   board.querySelector('.loop-map-button').click();
   const slider=mapDialog.querySelector('canvas');
   check(slider.getAttribute('aria-valuenow'),'1','reset position');
   check(slider.getAttribute('aria-valuemax'),'1','reset maximum');
   check(mapDialog.querySelectorAll('.map-picker button:disabled').length,2,'reset arrows');
   check(mapDialog.querySelector('.map-cities').childElementCount,+Object.hasOwn(route.cities,expected[0].en),'reset cities');
   check(mapDialog.querySelector('output').textContent,expected[0][lang],'reset marker');
   check(mapDialog.querySelector('.map-trip span').textContent,expected[0][lang]+' → '+expected[0][lang],'reset trip');
   const [unique,km,passed]=mapDialog.querySelectorAll('.map-progress span');
   check(unique.textContent,(lang==='ja'?'通過駅数（重複なし） ':'Unique stations ')+'0 / 149','reset unique');
   check(passed.textContent,(lang==='ja'?'延べ通過駅数 ':'Stations passed ')+'0','reset count');
   check(km.textContent,'≈0 km / '+lengthKm+' km','reset distance');
   check(mapDialog.querySelector('.map-trip span:last-child').textContent,'','reset lap');
   slider.dispatchEvent(new KeyboardEvent('keydown',{key:'End'}));
   check(slider.getAttribute('aria-valuenow'),'1','reset limit');
   mapDialog.close();
  }
  setState('running');
  stationCount=23;
  const old=route,restart=start();
  check(plates.length,0,'no stale plates while loading');
  await restart;
  check(stationCount,0,'restart resets count');
  check(route.seed!==old.seed,true,'fresh seed');
  check(route.steps[0].ja!==old.steps[0].ja,true,'fresh origin');
  check(plates[0].station.ja,route.steps[0].ja,'fresh plate');
  return {plates:expected.length,collected:total,maps};
 };
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const lang of ['ja','en']){
   const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
   // Reproduce the worker's walk and concatenate laps independently of game lookup.
   await page.exposeFunction('expectedSteps',seed=>{
    const {steps}=generateRoute(network,seed);
    return [...steps,...steps.slice(0,-1).reverse(),...steps.slice(1,4)];
   });
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const source=fs.readFileSync('game.js','utf8').replace('window.OsakaGame=', '('+driver+')();window.OsakaGame=');
   await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:source}));
   await page.route('https://**',r=>r.abort());
   await page.goto('http://127.0.0.1:8000/');
   await page.waitForFunction(()=>window.OsakaGame);
   if(lang==='en')await page.click('#language');
   const result=await page.evaluate(lang=>window.traceRun(lang),lang);
   assert.deepEqual(errors,[]);
   console.log(lang,result);
   await page.close();
  }
  for(const failure of ['404','network','invalid']){
   const page=await browser.newPage({reducedMotion:'reduce'});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**',r=>r.abort());
   await page.route('**/route.json',r=>failure==='network'?r.abort():
    r.fulfill({status:failure==='404'?404:200,body:'{'}));
   await page.goto('http://127.0.0.1:8000/');
   await page.waitForFunction(()=>window.OsakaGame);
   await page.click('#strip');
   await page.waitForFunction(()=>OsakaGame.snapshot().state==='over');
   assert.equal(await page.evaluate(()=>OsakaGame.snapshot().station),'#1');
   assert.equal(await page.locator('.loop-map-button,#route-map[open]').count(),0);
   assert.deepEqual(errors,[]);
   console.log('playable without route:',failure);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
