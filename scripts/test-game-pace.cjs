// With the local server running, optionally pass a CSV path for the route audit.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright-core');
const {multiplier,pace}=require('../pace.js');
for(const t of [0,10,30,60,90,120,150,180]){
 assert.equal(multiplier(t,0,0,{...pace,cap:Infinity}),Math.max(1,t/15));
 assert.equal(multiplier(t),Math.min(4,Math.max(1,t/15)));
}
for(let i=1;i<=20000;i++){
 const v=multiplier(i/100),prev=multiplier((i-1)/100);
 assert.ok(v>=prev&&v-prev<.001);
}
for(const t of [10,30,58,60])assert.ok(Math.abs(multiplier(t+.001)+multiplier(t-.001)-2*multiplier(t))<1e-7);
const steps={...pace,basis:'stations'};
assert.equal(multiplier(10,12,1,steps),1);
assert.ok(multiplier(31,18,.4,steps)>multiplier(31,17,1,steps));

function audit(){
 window.simulate=async function(seeds){
  const {buildNetwork,generateRoute}=await import('./route-generator.js');
  const graph=buildNetwork(source);
  const expectedArt=new Set(['新今宮','大阪城公園','大阪','京都','稲荷','嵯峨嵐山','奈良','元町','舞子']);
  await linesReady;
  const results=[];
  for(const [seed,fixed] of seeds){
   let rng=seed+1;
   Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
   route=generateRoute(graph,seed);
   journey=prepareRoute(route);
   window.fixed=fixed;
   if(fixed){
    // Exercise both random endpoints for each gap family, with three-car
    // landing roofs. Also check the late-input allowance used in the model.
    const random=Math.random;
    for(const kind of ['short','medium','wide'])for(const edge of [0,1]){
     for(const timing of ['early','late','walk']){
      Math.random=()=>0;
      resetWorld();setState('running');
      trains=[];plates=[];
      const v=targetSpeed();
      spawnTrain(0);
      const t=trains[0];
      t.x=center()-t.w+v*.06;
      Math.random=()=>edge;
      const gap=makeGap(v,jumpAir(v,t.reach),kind);
      Math.random=()=>0;
      nextX=spawnTrain(t.x+t.w+gap);
      plates=[];
      const landing=trains[1];
      if(timing==='early')action();
      let landed=false;
      for(let frame=0;frame<100&&state==='running';frame++){
       if(timing==='late'&&frame===8)action();
       update(1/60);
       if(grounded&&supportAt(center())===landing){landed=true;break;}
      }
      if(landed!==(timing!=='walk'))throw Error([fixed,kind,edge,timing,gap/v].join());
     }
    }
    Math.random=random;
    resetWorld();setState('running');
    for(let i=0;i<240&&state==='running';i++)update(1/60);
    if(state!=='over')throw Error('ran through gap at '+fixed);
    rng=seed+1;
   }
   resetWorld();setState('running');
   if(nextBoke<9.25||nextBoke>10.75)throw Error('boke');
   const passes=[],names=new Set();
   let jumps=0,landings=0,first=0;
   const drawn=[];
   const original=ctx.fillText;
   ctx.fillText=function(text,...args){drawn.push(text);original.call(this,text,...args);};
   while(stationCount<route.steps.length&&elapsed<900&&state==='running'){
    const n=stationCount,p=plates.find(p=>!p.missed);
    if(p&&!p.checked&&p.x<W){
     drawn.length=0;drawPlates(1,1);
     if(drawn[plates.indexOf(p)]!==route.steps[n][i18n.lang])throw Error('plate order');
     p.checked=true;
    }
    if(p&&!p.artChecked&&p.x-center()<targetSpeed()*.55){
     const originalImage=ctx.drawImage;
     let art=null;
     ctx.drawImage=image=>{art=image;};
     drawLandmark(theme());
     ctx.drawImage=originalImage;
     const key=route.steps[n].ja;
     if(!!art!==expectedArt.has(key)||art!==landmarkArt(key,theme(),winter,snowCap))
      throw Error('wrong landmark at '+key);
     p.artChecked=true;
    }
    const t=grounded&&supportAt(center());
    if(t){
     const v=targetSpeed();
     const high=p&&p.lift===12*u&&p.x>center()&&p.x<t.x+t.w;
     if(t.x+t.w-center()<=v*.06||high&&p.x-center()<=v*jumpAir(v,t.reach)*.47){
      jump();jumps++;
     }
    }
    if(event&&!first)first=elapsed;
    if(event&&event.time>=1.2)answer();
    const airborne=!grounded;
    update(1/60);
    if(airborne&&grounded)landings++;
    if(stationCount!==n){
     if(!p?.checked||!p.artChecked||!p.got||stationCount!==n+1)throw Error(JSON.stringify({seed,fixed,n,p,elapsed,y,center:center(),trains}));
     names.add(p.station.ja);
     passes.push([n+1,p.station.ja,p.station.en,elapsed.toFixed(3),ramp().toFixed(4)]);
    }
   }
   ctx.fillText=original;
   if(state!=='running'||names.size!==149||first<9.25||first>10.77||jumps-landings>1)
    throw Error(JSON.stringify({seed,fixed,elapsed,stationCount,state,first,jumps,landings}));
   results.push({seed,fixed,steps:stationCount,unique:names.size,seconds:+elapsed.toFixed(3),speed:ramp(),jumps,landings,passes});
  }
  return results;
 };
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const body=fs.readFileSync('game.js','utf8')
   .replace('return multiplier(elapsed','return window.fixed || multiplier(elapsed')
   .replace('window.OsakaGame=', '('+audit+')();window.OsakaGame=');
  const seeds=Array.from({length:20},(_,i)=>[Math.imul(2654435761,i+1)>>>0,0]);
  for(const width of [390,768,1280,1440,1920]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:1080},reducedMotion:'reduce'});
   await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body}));
   await page.goto('http://127.0.0.1:8000/?season=winter');
   await page.waitForFunction(()=>window.simulate);
   const runs=await page.evaluate(a=>simulate(a),[...[2,4,8,12,20].map(v=>[101,v]),...seeds.slice(0,width===390?20:3)]);
   console.log(width,runs.slice(0,5).map(r=>[r.fixed,r.steps,r.landings]));
   if(width===390&&process.argv[2]){
    const sorted=runs.slice(5).sort((a,b)=>a.seconds-b.seconds);
    const median=sorted[9];
    const [base]=await page.evaluate(s=>simulate([[s,1]]),median.seed);
    const rows=['seed,fixed,steps,unique,seconds,speed,jumps,landings',
     ...[...sorted,base].map(({passes,...r})=>Object.values(r).join(',')),
     '','seed,pass,ja,en,seconds,speed',...median.passes.map(p=>[median.seed,...p].join(','))];
    fs.writeFileSync(process.argv[2],rows.join('\n')+'\n');
   }
   await page.close();
  }
 }finally{await browser.close();}
})();
