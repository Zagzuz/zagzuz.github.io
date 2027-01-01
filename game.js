import {prepareRoute,showRouteMap} from './route-map.js';
import {multiplier} from './pace.js';
import {landmarkArt} from './landmarks.js';

export function init(source){
const sprites = {"tanuki":["........................","........................","........................",".........hhhh...........",".......hhhhhhhh.........",".....kkhhhhhhhhkk.......","......khhhhhhhhk........",".....kkkkkkkkkkkk.......","......kbbbbbbbbk........",".....kbddbbbbddbk.......",".....kbdwbbbbdwbk.......",".....kbbbbccbbbbk.......","....kdbbbccccbbbk.......","...kddbbbccccbbbk.......","...kddbbbccccbbbk.......","....kddbbccccbbk........",".....kddbccccbdk........","......kdbbbbbdk.........",".......kkkkkkk..........",".......kk...kk.........."],"rabbit":["........................","..........kk...kk.......",".........kwwk.kwk.......",".........kw.k.kwk.......",".........kw.k.kwk.......",".........kw.k.kwk.......",".........kw.kkwk........","..........kwwwwk........",".........kwwwwwwk.......",".........kwwkwwwk.......","......kkkkwwwwwwk.......",".....kwwwwwwwwwwk.......","....kwwwwwwwwwwwk.......","....kwwwwwwwwwwk........","....kwwwwwwwwwwk........",".....kwwwwwwwwk.........",".....kwwkwwwwk..........","......kkkkkkkk..........","......kk....kk..........","........................"],"frog":["........................","........................","........................","........................",".......kkk..kkk.........","......kwwwkkwwwk........","......kwkwkkkwkwk.......",".....kkggggggggkk.......",".....kggggggggggk.......",".....kgllllllllgk.......","......kgllllllgk........","......kggggggggk........",".....kgkggggggkgk.......",".....kg.kggggk.gk.......","....kgg.kgllgk.ggk......","....kGk.kgllgk.kGk......",".....k..kgllgk..k.......","........kggggk..........",".......kGgk.kGgk........",".......kkk...kkk........"],"momo":["........................","........................","........................",".........kkkk...........","........kkkkkk..........",".......kkkkkkkk.........",".......rrrrrrrrrr.......",".......kssssssk.r.......",".......ksksssksk........","........ksssssk.........","........ksppspk.........",".......yyykkkyyy........","......yyyyyyyyyyy.......",".....ssyyyppyyyss.......",".....k.yyyyyyyy.k.......",".......rrryyrrr.........","........dddddd..........","........ddd.dd..........","........ss..ss..........",".......kkk..kkk........."]};

const chars = ['tanuki','rabbit','frog','momo'].map(id=>({id}));
// Keep the idle strip's original station signs. Each run replaces them atomically.
const preview=prepareRoute(source);
let route=null,journey=preview,starting=false;
// Warm the graph off the main thread. A missing asset or unavailable worker
// keeps the existing numbered-plate fallback playable.
let worker,resolveRoute;
function routeFailed(){
 worker?.terminate();
 worker=null;
 resolveRoute?.(null);
}
if(preview){
 try{
  worker=new Worker(new URL('./route-worker.js',import.meta.url),{type:'module'});
  worker.onerror=routeFailed;
  worker.onmessageerror=routeFailed;
  worker.onmessage=({data})=>resolveRoute(data);
  worker.postMessage({source});
 }catch{routeFailed();}
}
function nextRoute(){
 if(!worker)return null;
 const seed=crypto.getRandomValues(new Uint32Array(1))[0];
 return new Promise(resolve=>{
  resolveRoute=resolve;
  worker.postMessage({seed,previous:route?.steps[0].ja});
 });
}
function stationAt(ordinal){
 if(journey)return journey.stationAt(ordinal);
 const number='#'+(ordinal+1);
 return {ja:number,en:number};
}
function stationName(step){return step[i18n.lang];}
let stationCount=0,lastPass=0;
const pickups=new Map();
function currentStation(){return stationAt(Math.max(0,stationCount-1));}
const pal={k:'#211c24',b:'#98633e',d:'#56382e',c:'#f3dfb5',h:'#e7c77b',s:'#f6d2aa',r:'#d94b38',y:'#e8b84f',p:'#f3a2a5',m:'#8b3e35',g:'#5cb85c',G:'#2f7d3a',l:'#b9e08a'};
const darkQuery=matchMedia('(prefers-color-scheme: dark)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let winter=document.documentElement.classList.contains('winter');
const strip=document.getElementById('strip');
const rail=strip.closest('.rail');
const canvas=strip.querySelector('canvas');
const hud=document.getElementById('hud');
const ctx=canvas.getContext('2d');
const {tr}=i18n;
const sceneLight={far:'#5a4a86',near:'#463a70',front:'#221d45',rail:'#2a2550',win:'#ffd98a',stars:false};
const sceneDark={far:'#1d1b40',near:'#161433',front:'#0e0c26',rail:'#15132f',win:'#ffc978',stars:true};

let cssW=390,cssH=180,S=2,W=195,H=90,ground=80,u=1,dpr=1;
let state='idle',ch=chars[Math.floor(Math.random()*chars.length)],timeOfDay='dusk';
let raf=0,last=0,amb=0,overAt=0;
let inView=false;
function visible(){return inView&&!document.hidden;}
let trains=[],plates=[],particles=[],stationsBg=[];
let idleTrains=null;
let y=0,vy=0,grounded=true,coyote=0,jumpBuffer=0,jumpHeld=false,cutJump=false;
let elapsed=0,travel=0,dist=0,speed=100,slow=1,topSpeed=0;
let bonus=0,collected=0,combo=0,bestCombo=0,hits=0,asked=0;
let nextBoke=0,event=null,burst=null,lines=[];
let squash=0,shake=0,tumble=0,runPhase=0,lastVariant=-1,startFx=0;
let bgTrainX=null,bgTrainWait=2.5;
const bestKey='ruslan-osaka-loopline-best';
let bests={score:0,distance:0,plates:0,combo:0,topSpeed:0};
try{ const saved=JSON.parse(localStorage.getItem(bestKey)||'null'); if(saved&&typeof saved==='object')bests={...bests,...saved}; }catch(e){}

const pick=a=>a[Math.floor(Math.random()*a.length)];
const rand=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const theme=()=>darkQuery.matches?sceneDark:sceneLight;
function syncScene(){timeOfDay=darkQuery.matches?'night':'dusk';strip.dataset.time=timeOfDay;}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let deck=[];

const linesReady=fetch('lines.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(d=>{
 if(Array.isArray(d))lines=d.filter(l=>l&&typeof l.boke==='string'&&typeof l.tsukkomi==='string');
 deck=shuffle(lines.slice());
}).catch(()=>{});

function el(tag,cls,parent){const e=document.createElement(tag);if(cls)e.className=cls;if(parent)parent.append(e);return e;}
const layer=el('div','loop-layer',rail);
const vignette=el('div','loop-vignette',layer); vignette.setAttribute('aria-hidden','true');
const eventBox=el('div','loop-event',layer);eventBox.hidden=true;
const bokeBox=el('div','loop-boke',eventBox);bokeBox.setAttribute('aria-live','polite');
const choices=el('div','loop-choices',eventBox);
const burstBox=el('div','loop-burst',layer);burstBox.hidden=true;burstBox.setAttribute('aria-live','polite');
const board=el('div','loop-board',layer);board.hidden=true;board.setAttribute('aria-live','polite');
const mapDialog=document.getElementById('route-map');

function playerX(){return W<300?Math.max(6,W*.055):Math.max(14,Math.min(W*.18,110));}
function center(){return playerX()+10.5*u;}
function roof(){return ground-20*u;}
function baseSpeed(){
 // Logical units/s. Desktop moves faster in physical pixels, with a floor for mobile.
 const css=cssW<760?clamp(cssW*.64,210,300):clamp(300+(cssW-760)*.30,300,560);
 return css/S;
}
function ramp(){
 return multiplier(elapsed,stationCount,elapsed-lastPass);
}
function targetSpeed(){return baseSpeed()*ramp();}
function scoreNow(){return Math.floor(dist/25)+bonus;}
function kmh(v){return Math.round(v*S*.22);}

function makeSprite(id,variant){
 const a=sprites[id],ink=id==='rabbit';
 const c=document.createElement('canvas');c.width=28;c.height=20;
 const g=c.getContext('2d');
 const fill=ink?(theme().stars?'#e8dfc9':'#fff6df'):'#fff8e6';
 for(let row=0;row<a.length;row++){
  const line=a[row],lo=line.search(/[^.]/);if(lo<0)continue;
  let hi=line.length-1;while(hi>=0&&line[hi]==='.')hi--;
  if(ink){g.fillStyle=fill;g.fillRect(lo+2,row,hi-lo+1,1);}
  for(let col=lo;col<=hi;col++){
   const p=line[col];if(p==='.')continue;
   let dx=0;
   if(row>=a.length-3&&variant===1)dx=col<12?-2:2;
   if(row>=a.length-2&&variant===2)dx=col<12?1:-1;
   g.fillStyle=p==='w'?fill:pal[p];g.fillRect(col+2+dx,row,1,1);
  }
 }
 return c;
}
// Same folded cap in sprite, scene and portrait coordinates, anchored at the brim.
function santaHat(fill,x,y,k){
 const patch=(dx,dy,w,h,c)=>fill(x+dx*k,y+dy*k,w*k,h*k,c);
 patch(-4,-4,8,3,'#ae2440');
 patch(-3,-6,6,4,'#ef3947');
 patch(-1,-7,6,2,'#ef3947');
 patch(4,-6,2,2,'#ae2440');
 patch(-5,-2,10,2,'#fff9e9');
 patch(5,-5,2,2,'#fff9e9');
}
const spriteCache={};
function drawCharacter(x,bottom,variant,opts={}){
 const key=ch.id+'-'+variant+'-'+(theme().stars?1:0);
 const img=spriteCache[key]||(spriteCache[key]=makeSprite(ch.id,variant));
 const s=u*(W<200?.95:1);
 ctx.save();
 ctx.translate(x+12*s,bottom);
 if(opts.rotate){ctx.translate(0,-8*s);ctx.rotate(opts.rotate);ctx.translate(0,8*s);}
 if(opts.sx)ctx.scale(opts.sx,opts.sy);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(img,-14*s,-20*s,28*s,20*s);
 if(winter){
  if(ch.id==='rabbit'){
   // Perch the folded cap on the left ear, leaving the other upright.
   ctx.scale(-1,1);
   santaHat(rect,1.5*s,-14*s,.7*s);
  }else{
   // Rest on Momotarō's headband, the tanuki's straw hat or the frog's brow.
   const brim=ch.id==='frog'?-16:-14;
   santaHat(rect,-s,brim*s,s);
  }
 }
 ctx.restore();
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}

let trainSerial=0;
function spawnTrain(x,initial=false){
 const count=initial?4:3+Math.floor(Math.random()*4);
 const id=++trainSerial;
 // Limit the artwork to the strip height. Car lengths still guarantee
 // at least .66 s of roof per train, even at arbitrarily high speed.
 const k=initial?u:u*Math.pow(Math.min(ramp(),1.8),.72);
 const spd=targetSpeed();
 const reach=92*k,air=jumpAir(spd,reach);
 // Reserve a landing and another takeoff, including an optional hop for
 // the raised mid-roof plate. The artwork limit never limits roof length.
 const roofTime=Math.max(.72,air*(id%6===3?2.5:1.65));
 const cars=[];
 let w=0;
 for(let i=0;i<count;i++){
  const cw=Math.max(rand(34,48)*k, spd*rand(.22,.30),spd*roofTime/count);
  cars.push(cw);
  w+=cw;
 }
 trains.push({x,w,id,k,cars,reach});
 const gap=makeGap(spd,air,initial?'medium':null);
 if(initial){
  addPlate(x+w*.42,0);
 }else if(id%2===0){
  addPlate(x+w+gap/2,14*u);
 }else{
  addPlate(x+w*.55,id%3===0?12*u:4*u);
 }
 return x+w+gap;
}
let nextX=0;
function addPlate(x,lift){
 // Look ahead past pending plates without advancing the run when the view widens.
 const pending=plates.filter(p=>!p.got&&!p.missed).length;
 plates.push({x,station:stationAt(stationCount+pending),lift,got:false});
}
function fillTrack(){
 while(nextX<W+100)nextX=spawnTrain(nextX);
}
function resetWorld(){
 idleTrains=null;
 trains=[];plates=[];particles=[];stationCount=0;pickups.clear();trainSerial=0;gapSerial=0;
 elapsed=0;lastPass=0;travel=0;dist=0;slow=1;speed=baseSpeed();topSpeed=0;
 nextX=spawnTrain(-20,true);
 fillTrack();
 // Start near the middle of the first car, not at its end.
 const c=center();
 const first=trains[0];
 if(first&&first.cars&&first.cars.length){
  const shift=c-(first.x+first.cars[0]/2);
  for(const t of trains)t.x+=shift;
  for(const p of plates)p.x+=shift;
  nextX+=shift;
 }
 // Guarantee a roof under the starting character.
 if(!supportAt(c)){trains.unshift({x:c-40*u,w:100*u,id:0,k:u,cars:[50*u,50*u],reach:92*u});}
 y=0;vy=0;grounded=true;coyote=0;jumpBuffer=0;jumpHeld=false;cutJump=false;lastReach=first.reach;
 bonus=0;collected=0;combo=0;bestCombo=0;hits=0;asked=0;
 squash=0;shake=0;tumble=0;runPhase=0;
 event=null;burst=null;eventBox.hidden=true;burstBox.hidden=true;board.hidden=true;
 deck=shuffle(lines.slice());
 // Introduce the first boke around ten seconds into each run.
 nextBoke=rand(9.25,10.75);
}
function bodyW(){return 16*u;}
// Sweep the player's center through a box in the track's end-of-step
// coordinates. Test height only during the horizontal overlap.
function crosses(c,dx,fromY,toY,left,right,low,high){
 if(c<left||c-dx>right)return false;
 const dy=toY-fromY;
 const enter=dx?fromY+dy*Math.max(0,1-(c-left)/dx):fromY;
 const exit=dx?toY-dy*Math.max(0,(c-right)/dx):toY;
 return Math.min(enter,exit)<=high&&Math.max(enter,exit)>=low;
}
function supportAt(c,dx=0,fromY=0,toY=0){
 // 30% body overlap allows the center 20% of a body beyond either edge.
 const margin=bodyW()*.20;
 return trains.find(t=>crosses(c,dx,fromY,toY,t.x-margin,t.x+t.w+margin,-8*u,0));
}
function jumpHeight(){return clamp(ground*.36,21,32);}
function jumpAir(spd,reach){return clamp(reach/spd,.44,.82);}
function jumpGravity(air){return 8*jumpHeight()/(air*air);}
let gapSerial=0;
function makeGap(spd,air,force){
 // Gaps sit between whole trains. Short hops clear the short ones; wide
 // gaps need a held jump. Every gap is too wide to run across and still
 // clearable with a full jump at the current speed.
 const grav=jumpGravity(air);
 const landWindow=8*u;
 // Walking off starts inside the softened apex. Bound the whole fall by
 // that weaker gravity and allow one frame for detecting the missing roof.
 const fallT=Math.sqrt(2*landWindow/(grav*.58))+1/60;
 // 30% overlap forgives about 0.4 body-widths across a gap, so keep every
 // gap wider than that. A run must still jump.
 const minGap=Math.max(spd*fallT+9*u, bodyW()*.45+8*u);
 // Reserve at least 90 ms for an early takeoff, including integration error.
 const maxGap=spd*(air-.11);
 const kind=force||(['short','medium','wide','medium'][gapSerial++%4]);
 const fraction=kind==='short'?rand(0,.46):kind==='wide'?rand(.9,1):rand(.56,.82);
 return minGap+(maxGap-minGap)*fraction;
}

function resize(){
 const w=strip.clientWidth,h=strip.clientHeight;
 if(!w||!h)return;
 const oldS=S,oldCenter=center(),oldBase=baseSpeed(),oldU=u;
 cssW=w;cssH=h;
 S=w<760?2:(h>=180?2.75:2.4);
 if(h<145)S=Math.max(1.5,h/72);
 W=w/S;H=h/S;
 dpr=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 ground=H-Math.max(7,Math.round(H*.10));
 u=clamp((ground-8)/66,.78,1.12);
 if(state==='idle'){
  resetWorld();
 }else{
  // Preserve time to each edge and jump duration, even if a long gap
  // temporarily leaves no trains on screen. Artwork follows strip height.
  const ratio=baseSpeed()/oldBase,scale=u/oldU,nc=center();
  const move=x=>nc+(x-oldCenter)*ratio;
  for(const t of trains){
   t.x=move(t.x);t.w*=ratio;t.reach*=ratio;t.k*=scale;
   t.cars=t.cars.map(cw=>cw*ratio);
  }
  for(const p of plates){p.x=move(p.x);p.lift*=scale;}
  nextX=move(nextX);
  lastReach*=ratio;speed*=ratio;topSpeed*=oldS/S;
 }
 fillTrack();
 placeChoice();
 draw();
}

function setState(s){state=s;strip.dataset.state=s;rail.dataset.state=s;}
async function start(){
 if(starting)return;
 starting=true;
 if(state!=='idle')ch=pick(chars);
 board.hidden=true;
 board.replaceChildren();
 setState('idle');
 journey=null;
 plates=[];
 draw();hudText();
 route=await nextRoute();
 journey=prepareRoute(route);
 starting=false;
 syncScene();resetWorld();setState(document.hidden?'paused':'running');
 topSpeed=speed;
 startFx=reduced.matches?0:1.3;
 kick();
}
let activeG=370;
let lastReach=0;
function jump(){
 const t=supportAt(center());
 if(t)lastReach=t.reach;
 const height=jumpHeight();
 // Longer air time and a lower arc keep the hop light, while a short
 // press still cuts the rise so the jump stays snappy.
 const air=jumpAir(targetSpeed(),lastReach);
 activeG=jumpGravity(air);
 vy=4*height/air;
 grounded=false;coyote=0;jumpBuffer=0;jumpHeld=true;cutJump=false;
 if(!reduced.matches){squash=-1;dust(3);}
}
function releaseJump(){
 if(!visible())return;
 jumpHeld=false;
 if(!grounded&&vy>0){vy=Math.max(vy*.72,vy-18*u);cutJump=true;}
}
function dust(n){
 if(reduced.matches)return;
 for(let i=0;i<n&&particles.length<40;i++){
  particles.push({x:center()+rand(-6,6)*u,y:roof()-1,vx:rand(-28,8)*u,vy:rand(-18,-5)*u,life:rand(.25,.48),max:.48,size:rand(1.2,2.5)*u,c:i%2?'#e8dcc5':'#b8aac8'});
 }
}
function addCombo(){combo++;bestCombo=Math.max(bestCombo,combo);}

function bokeArt(kind){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 32 30');svg.setAttribute('aria-hidden','true');
 svg.setAttribute('class','loop-boke-art');svg.setAttribute('shape-rendering','crispEdges');
 const add=(x,y,w,h,c)=>{const r=document.createElementNS(ns,'rect');for(const [k,v] of Object.entries({x,y,width:w,height:h,fill:c}))r.setAttribute(k,v);svg.append(r);};
 if(kind==='passenger'){
  add(0,0,32,30,'#f08a32');add(2,2,28,23,'#ffe7a8');
  add(10,8,12,12,'#f0c9a4');
  if(winter)santaHat(add,16,11,1);
  else add(8,5,16,5,'#3f8f78');
  add(12,12,2,2,'#211c24');add(18,12,2,2,'#211c24');add(15,17,3,2,'#8b3e35');
  add(8,21,16,7,'#d94b6a');add(24,12,3,10,'#f0c9a4');add(0,27,32,3,'#d96d22');
 }else if(kind==='poster'){
  add(0,0,32,30,'#f08a32');add(2,3,28,23,'#fff1d6');add(4,5,24,19,'#3f8f88');
  add(7,9,8,8,'#ffe27a');add(17,9,8,2,'#fff6df');add(17,14,6,2,'#fff6df');add(7,20,18,2,'#fff6df');
 }else{
  add(0,1,32,4,'#5e557f');add(5,5,2,25,'#5e557f');add(25,5,2,25,'#5e557f');
  add(1,6,30,19,'#f4e6c8');add(3,8,26,15,'#e98b70');add(6,11,8,9,'#ffe27a');
  add(16,11,10,2,'#fff6df');add(16,16,8,2,'#fff6df');add(0,27,32,3,'#77708e');
 }
 return svg;
}
function renderBoke(){
 if(!event){eventBox.hidden=true;return;}
 eventBox.hidden=false;
 eventBox.dataset.kind=event.kind;
 const l=event.line;
 bokeBox.textContent='';
 bokeBox.append(bokeArt(event.kind));
 const content=el('span','loop-boke-content',bokeBox);
 const tag=el('span','loop-boke-tag',bokeBox);
 tag.textContent=event.kind==='passenger'?tr('passenger'):event.kind==='poster'?tr('trainAd'):tr('stationPoster');
 const b=el('strong','loop-boke-text',content);b.lang='ja';b.textContent=l.boke;
 if(i18n.lang==='en'&&l.en){const e=el('small','loop-gloss',content);e.lang='en';e.textContent=l.en;}
 const timer=el('span','loop-timer',bokeBox);timer.setAttribute('aria-hidden','true');
 choices.textContent='';
 // Only the correct tsukkomi, as one big button.
 const btn=el('button','loop-choice',choices);btn.type='button';
 const txt=el('span','loop-choice-text',btn);
 const j=el('span','',txt);j.lang='ja';j.textContent=l.tsukkomi;
 if(i18n.lang==='en'&&l.tsukkomi_en){const e=el('small','loop-gloss',txt);e.lang='en';e.textContent=l.tsukkomi_en;}
 btn.addEventListener('mousedown',e=>e.preventDefault());
 let pd=null;
 btn.addEventListener('pointerdown',e=>{pd={x:e.clientX,y:e.clientY};e.stopPropagation();});
 btn.addEventListener('pointerup',e=>{
  e.stopPropagation();
  if(pd&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>14){pd=null;btn.dataset.swiped='1';return;}
  pd=null;
 });
 btn.addEventListener('click',e=>{
  e.stopPropagation();
  if(btn.dataset.swiped){delete btn.dataset.swiped;return;}
  if(visible())answer();
 });
 btn.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')e.stopPropagation();});
 placeChoice();
}
function rectsOverlap(a,b,pad){
 return a.left<b.right+pad&&a.right>b.left-pad&&a.top<b.bottom+pad&&a.bottom>b.top-pad;
}
function placeChoice(){
 if(!event)return;
 const btn=choices.querySelector('.loop-choice');
 if(!btn)return;
 btn.style.fontSize='';
 const area=layer.getBoundingClientRect();
 const mobile=cssW<760;
 btn.style.fontSize=(mobile?Math.min(22,Math.max(17,cssW*.05)):28)+'px';
 const bw=btn.offsetWidth,bh=btn.offsetHeight;
 const m=6;
 const minX=m,maxX=Math.max(m,area.width-bw-m);
 const minY=m,maxY=Math.max(m,area.height-bh-m);
 // Obstacles: the boke bubble and the character (including its jump arc).
 const obstacles=[];
 const bb=bokeBox.getBoundingClientRect();
 obstacles.push({left:bb.left-area.left,right:bb.right-area.left,top:bb.top-area.top,bottom:bb.bottom-area.top});
 const cr=canvas.getBoundingClientRect();
 const kx=cr.width/W,ky=cr.height/H;
 const s=u*(W<200?.95:1);
 const cx0=cr.left-area.left+(playerX()-2*s)*kx;
 const cx1=cr.left-area.left+(playerX()+26*s)*kx;
 const feet=cr.top-area.top+roof()*ky;
 const apex=Math.max(19,Math.min(28,ground*.32))+22*s;
 obstacles.push({left:cx0,right:cx1,top:feet-(apex+4)*ky,bottom:feet+3*ky});
 if(winter&&event.kind==='passenger'){
  // Reserve the hatted passenger's window through its slow drift after entry.
  const x=cr.left-area.left+(bokeTarget()+23*u)*kx;
  obstacles.push({left:x-event.limit*1.5*kx,right:x+20*u*kx,
   top:feet-21*u*ky,bottom:feet-2*u*ky});
 }
 const fits=(x,y)=>{
  const r={left:x,right:x+bw,top:y,bottom:y+bh};
  return obstacles.every(o=>!rectsOverlap(r,o,6));
 };
 let spot=null;
 if(event.spot){
  const x=minX+event.spot.fx*(maxX-minX),y=minY+event.spot.fy*(maxY-minY);
  if(fits(x,y))spot={x,y};
 }
 // Localized text can take more placement attempts. Keep those retries
 // from changing the next train, gap or boke.
 for(let i=0;i<80&&!spot;i++){
  const x=minX+(maxX-minX)*hash(2*i,event.spotSeed);
  const y=minY+(maxY-minY)*hash(2*i+1,event.spotSeed);
  if(!fits(x,y))continue;
  // Prefer a spot that is clearly somewhere else than last time.
  if(lastSpot&&Math.hypot(x-lastSpot.x,y-lastSpot.y)<Math.max(bw,bh)*.9&&i<60)continue;
  spot={x,y};
 }
 if(!spot){
  // Fall back to the valid spot farthest from the obstacles' centers.
  let best=-1;
  for(let gx=0;gx<=12;gx++)for(let gy=0;gy<=8;gy++){
   const x=minX+(maxX-minX)*gx/12,y=minY+(maxY-minY)*gy/8;
   if(!fits(x,y))continue;
   const d=Math.min(...obstacles.map(o=>Math.hypot(x+bw/2-(o.left+o.right)/2,y+bh/2-(o.top+o.bottom)/2)));
   if(d>best){best=d;spot={x,y};}
  }
 }
 if(!spot)spot={x:maxX,y:maxY};
 event.spot={fx:maxX>minX?(spot.x-minX)/(maxX-minX):0,fy:maxY>minY?(spot.y-minY)/(maxY-minY):0};
 lastSpot=spot;
 btn.style.left=spot.x.toFixed(1)+'px';
 btn.style.top=spot.y.toFixed(1)+'px';
 btn.classList.remove('pop');void btn.offsetWidth;btn.classList.add('pop');
}
let lastSpot=null;
let eventCount=0;
function startBoke(){
 if(event||state!=='running')return false;
 if(!deck.length)return false;
 const line=deck.pop();
 if(!deck.length){
  deck=shuffle(lines.slice());
  // The next draw comes from the end. Keep the last joke out of that slot.
  const last=deck.length-1;
  if(last>0&&deck[last]===line){
   const i=Math.floor(Math.random()*last);
   [deck[i],deck[last]]=[deck[last],deck[i]];
  }
 }
 const kinds=['passenger','poster','station'];
 let vi=Math.floor(Math.random()*kinds.length);
 if(vi===lastVariant)vi=(vi+1)%kinds.length;
 lastVariant=vi;
 event={line,kind:kinds[vi],time:0,limit:4,appear:0,spot:null,spotSeed:Math.random()};
 asked++;eventCount++;
 renderBoke();
 return true;
}
function renderBurst(){
 const {result,line,points}=burst;
 const good=result==='good';
 burstBox.textContent='';burstBox.hidden=false;burstBox.dataset.kind=good?'good':'miss';
 el('strong','',burstBox).textContent=good?tr('success'):
  result==='timeout'?tr('timeout'):tr('miss');
 el('small','',burstBox).textContent=good?'+'+points:
  tr('answer')+(i18n.lang==='en'&&line.tsukkomi_en||line.tsukkomi);
}
function answer(){
 if(!event||state!=='running')return;
 endBoke('good');
}
function endBoke(result){
 if(!event)return;
 burst={result,line:event.line,time:0,life:result==='good'?1.25:1};
 event=null;eventBox.hidden=true;
 if(result==='good'){
  hits++;addCombo();
  burst.points=300+Math.min(combo,5)*20;bonus+=burst.points;
 }else{
  combo=0;
 }
 renderBurst();
 burstBox.classList.remove('play');void burstBox.offsetWidth;burstBox.classList.add('play');
 nextBoke=rand(15,25);
 hudText();
}

function update(dt){
 if(state!=='running')return;
 elapsed+=dt;
 if(startFx>0)startFx=Math.max(0,startFx-dt);
 if(event){
  event.time+=dt;
  if(event.time>=event.limit)endBoke('timeout');
 }else{
  // If lines.json is still loading, keep the first event due.
  nextBoke=Math.max(0,nextBoke-dt);
  if(nextBoke===0&&deck.length)startBoke();
 }
 // Smoothly ease toward the slowdown and back; never pause the trains.
 const wanted=event?Math.min(1,(baseSpeed()*.78)/targetSpeed()):1;
 slow+=(wanted-slow)*(1-Math.exp(-dt*(event?3.2:1.8)));
 speed=targetSpeed()*slow;
 topSpeed=Math.max(topSpeed,speed);
 const dx=speed*dt;
 travel+=dx;
 dist+=dx/u*0.16;
 for(const t of trains)t.x-=dx;
 for(const p of plates)p.x-=dx;
 nextX-=dx;
 fillTrack();
 const c=center(),prevY=y,wasGrounded=grounded;
 if(grounded){
  // A step is at most 1/60 s. Even the shortest gap takes more than
  // .44 * sqrt(2*u/jumpHeight()) seconds to cross after overlap.
  const t=supportAt(c);
  if(t)lastReach=t.reach;
  else{
   grounded=false;coyote=.10;vy=0;
   activeG=jumpGravity(jumpAir(targetSpeed(),lastReach));
  }
  runPhase+=dt*(9+5*clamp((speed/baseSpeed()-1),0,1));
 }
 if(!grounded){
  coyote-=dt;
  let g=activeG;
  // Soften the apex so the hop floats without becoming sluggish.
  if(Math.abs(vy)<22*u)g*=.58;
  if(cutJump&&vy>0)g*=1.18;
  // Gaps use targetSpeed(). Slow the arc with the trains, even if a
  // boke starts or ends mid-jump, so a hold covers the same distance.
  const jumpDt=dt*slow;
  vy-=g*jumpDt;
  y+=vy*jumpDt;
  // Don't land again on the roof we just walked off.
  if(!wasGrounded&&vy<=0&&y<=0&&supportAt(c,dx,prevY,y)){
   y=0;vy=0;grounded=!!supportAt(c);jumpHeld=false;cutJump=false;
   if(!grounded)coyote=.10;
   squash=0;shake=0;
   if(jumpBuffer>0)jump();
  }
 }
 trains=trains.filter(t=>t.x+t.w>-30);
 jumpBuffer=Math.max(0,jumpBuffer-dt);
 for(const p of plates){
  if(p.got||p.missed)continue;
  const plateY=16*u+p.lift;
  if(crosses(c,dx,prevY,y,p.x-17*u,p.x+17*u,plateY-24*u,plateY+7*u)){
   p.got=true;collected++;addCombo();bonus+=50;
   if(journey)pickups.set(p.station.ja,(pickups.get(p.station.ja)||0)+1);
   if(!reduced.matches)for(let i=0;i<6&&particles.length<40;i++)particles.push({x:p.x,y:roof()-plateY,vx:rand(-30,30),vy:rand(-35,-10),life:.4,max:.4,size:1.5*u,c:'#ffe27a'});
  }else if(p.x<c-20*u){
   p.missed=true;combo=0;
  }else continue;
  stationCount++;
  lastPass=elapsed;
 }
 plates=plates.filter(p=>p.x>-60&&!p.got);
 updateFx(dt);
 if(y<-20*u)finish();
}
function updateFx(dt){
 squash+=(0-squash)*(1-Math.exp(-dt*13));
 shake=Math.max(0,shake-dt*4.5);
 for(const p of particles){p.life-=dt;p.x+=p.vx*dt-(state==='running'?speed*.35*dt:0);p.y+=p.vy*dt;p.vy+=45*dt;}
 particles=particles.filter(p=>p.life>0);
 if(burst){burst.time+=dt;if(burst.time>=burst.life){burst=null;burstBox.hidden=true;}}
}

function saveBest(){
 const cur={score:scoreNow(),distance:Math.floor(dist),plates:collected,combo:bestCombo,topSpeed:kmh(topSpeed)};
 for(const k of Object.keys(cur))bests[k]=Math.max(Number(bests[k])||0,cur[k]);
 try{localStorage.setItem(bestKey,JSON.stringify(bests));}catch(e){}
}
function finish(){
 if(state!=='running')return;
 // An unanswered event ends with the run.
 if(event){event=null;eventBox.hidden=true;combo=0;}
 setState('over');overAt=performance.now();tumble=0;
 saveBest();renderBoard();hudText();
}
function dismissBoard(){
 if(state!=='over')return;
 const keep=ch;
 journey=preview;
 resetWorld();
 ch=keep;
 setState('idle');
 board.hidden=true;
 kick();
}
function renderBoard(){
 if(state!=='over'){board.hidden=true;return;}
 board.hidden=false;board.textContent='';
 const head=el('div','loop-board-head',board);
 const title=el('strong','',head);title.textContent=tr('end');
 const st=el('span','',head);
 st.textContent=stationName(currentStation());
 const close=el('button','loop-board-close',head);
 close.type='button';
 close.textContent='×';
 close.setAttribute('aria-label',tr('close'));
 close.addEventListener('pointerdown',e=>{e.stopPropagation();});
 close.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();dismissBoard();});
 const list=el('dl','loop-board-grid',board);
 const rows=[
  [tr('distance'),Math.floor(dist)+' m'],
  [tr('stations'),String(stationCount)],
  [tr('plates'),String(collected)],
  [tr('tsukkomi'),hits+'/'+asked],
  [tr('bestCombo'),String(bestCombo)],
  [tr('topSpeed'),kmh(topSpeed)+' km/h'],
  [tr('score'),String(scoreNow())],
  [tr('best'),String(bests.score)]
 ];
 for(const [k,v] of rows){const d=el('div','',list);const dt=el('dt','',d);dt.textContent=k;const dd=el('dd','',d);dd.textContent=v;}
 const foot=el('div','loop-board-foot',board);foot.textContent=tr('retry');
 if(!journey)return;
 const map=el('button','loop-map-button',foot);
 map.type='button';map.textContent=tr('map');
 map.setAttribute('aria-haspopup','dialog');
 map.addEventListener('pointerdown',e=>e.stopPropagation());
 map.addEventListener('click',()=>{
  showRouteMap(mapDialog,map,route,{...journey.progress(stationCount),collected,pickups});
 });
}

function hash(n,s){const v=Math.sin(n*127.1+s*311.7)*43758.5453;return v-Math.floor(v);}
function skyline(th,layerIdx,color,off,base,height){
 const step=(layerIdx?27:36)*Math.max(1,u);
 const first=Math.floor(off/step);
 for(let i=-1;i<W/step+2;i++){
  const n=first+i,v=hash(n,layerIdx+1),v2=hash(n+91,layerIdx+4);
  const h=height*(.35+v*.65),x=i*step-(off-first*step);
  rect(x,base-h,step-(layerIdx?2:0)+.3,h,color);
  if(v2>.78)rect(x+step*.35,base-h-5,2,5,color);
  ctx.fillStyle=th.win;
  for(let wy=base-h+4;wy<base-3;wy+=7)
   for(let wx=4;wx<step-5;wx+=7)
    if((Math.floor(wx+wy)+Math.abs(n))%3===0)ctx.fillRect(x+wx,wy,2,2);
 }
}
function snowCap(x,y,w,k,fill=rect){
 fill(x+k,y-k,w-2*k,k,'#bed9ed');
 fill(x+w*.08,y-2*k,w*.34,k,'#ecfaff');
 fill(x+w*.61,y-2*k,w*.22,k,'#ecfaff');
}
// Normalized positions avoid lines of flakes at widths divisible by a fixed stride.
const flakes=Array.from({length:64},(_,i)=>({x:hash(i,21),y:hash(i,22)}));
function drawSnow(){
 const time=reduced.matches?0:amb;
 ctx.fillStyle='rgba(232,248,255,.7)';
 for(let i=0;i<Math.min(flakes.length,W/10);i++){
  const x=(flakes[i].x*W+5*Math.sin(time*.8+i)+6)%W;
  const y=(flakes[i].y*ground+time*(6+i%5))%ground;
  ctx.fillRect(Math.floor(x),Math.floor(y),1,1);
 }
}
function drawLandmark(th){
 if(state==='idle'||!journey)return;
 const next=plates.find(p=>!p.missed&&!p.got);
 const age=elapsed-lastPass;
 const still=reduced.matches;
 // Keep a fixed skyline anchor. Crossfade only at adjacent landmark stops.
 const prior=stationCount&&age<.35&&!still?
  landmarkArt(currentStation().ja,th,winter,snowCap):null;
 const eta=next?(next.x-center())/targetSpeed():Infinity;
 const upcoming=eta<1.45?landmarkArt(next.station.ja,th,winter,snowCap):null;
 if(!prior&&!upcoming)return;
 const size=Math.max(1,Math.floor(roof()*S/46))/S;
 const x=Math.round(W*S*.64)/S-40*size;
 const y=Math.round(roof()*S)/S-46*size;
 const fade=clamp(age/.35,0,1);
 function paint(image,alpha){
  ctx.globalAlpha=.83*alpha;
  ctx.drawImage(image,x,y,80*size,46*size);
 }
 if(prior)paint(prior,1-fade);
 if(upcoming)paint(upcoming,still?1:Math.min(fade,clamp((1.45-eta)/.55,0,1)));
 ctx.globalAlpha=1;
}
function drawScene(){
 const th=theme(),rm=reduced.matches;
 const off=travel;
 // High clouds: three distant layers moving at different fractions of travel.
 ctx.fillStyle=th.stars?'#ffffff12':'#ffe5d044';
 const cloudOff=off*.06;
 for(let i=-1;i<W/150+2;i++){
  const n=Math.floor(cloudOff/150)+i,x=i*150-(cloudOff%150)+hash(n,8)*35;
  const cy=12+hash(n,9)*Math.max(8,ground*.22);
  rect(x,cy,24,3,th.stars?'#ffffff12':'#ffe5d044');
  rect(x+5,cy-3,12,3,th.stars?'#ffffff12':'#ffe5d044');
 }
 skyline(th,0,th.far,off*.18,ground-3,Math.min(ground*.48,40));
 skyline(th,1,th.near,off*.43,ground-3,Math.min(ground*.37,31));
 drawLandmark(th);
 if(winter)drawSnow();

 if(bgTrainX!==null&&state==='idle'){
  for(let car=0;car<4;car++){
   const q=bgTrainX+car*38*u;
   rect(q,ground-23*u,36*u,16*u,'#30305b');
   if(winter)snowCap(q,ground-23*u,36*u,u);
   for(let j=0;j<4;j++)rect(q+(3+j*8)*u,ground-20*u,5*u,5*u,th.win);
  }
 }
 // Keep the overhead wires behind the passenger's winter window.
 const frontWindow=winter&&event?.kind==='passenger';
 if(!frontWindow)drawBokeScene();

 const spacing=96;
 const po=((off*.78)%spacing+spacing)%spacing;
 const poleH=ground*.65;
 for(let x=-po;x<W+spacing;x+=spacing){
  rect(x,ground-poleH,2,poleH,th.front);
  rect(x-5,ground-poleH+3,12,1.2,th.front);
  rect(x-4,ground-poleH+8,10,1.2,th.front);
 }
 ctx.strokeStyle=th.front;ctx.lineWidth=.8;ctx.beginPath();
 for(let x=-po-spacing;x<W+spacing;x+=spacing){
  ctx.moveTo(x+1,ground-poleH+4);
  ctx.quadraticCurveTo(x+spacing/2,ground-poleH+16,x+spacing+1,ground-poleH+4);
 }
 ctx.stroke();
 if(frontWindow)drawBokeScene();
 rect(0,ground-2,W,2,th.front);
 rect(0,ground,W,H-ground,th.rail);
 const ro=((off%16)+16)%16;
 for(let x=-ro-16;x<W+16;x+=16)rect(x,ground+1,3,H-ground-1,'#6e625e');
 rect(0,ground,W,1.2,'#e4d5b8');
 rect(0,ground+(H-ground)*.6,W,1,'#82919c');
 if(rm)return;
}

function drawPassenger(x,b,k){
 // Original passenger: round face, green cap, waving arm.
 const windowHeight=(winter?13:10)*k;
 rect(x,b-windowHeight,13*k,windowHeight,'#ffe7a8');
 rect(x+3*k,b-8*k,6*k,6*k,'#f0c9a4');
 if(winter)santaHat(rect,x+6*k,b-7*k,.7*k);
 else rect(x+2*k,b-9*k,8*k,2*k,'#3f8f78');
 rect(x+4*k,b-6*k,1*k,1*k,'#211c24');
 rect(x+7*k,b-6*k,1*k,1*k,'#211c24');
 rect(x+5*k,b-4*k,2*k,1*k,'#8b3e35');
 rect(x+2*k,b-2*k,9*k,2*k,'#d94b6a');
 const wave=!reduced.matches&&Math.floor(amb*4)%2;
 rect(x+10*k,b-(wave?8:6)*k,2*k,4*k,'#f0c9a4');
}
function bokeTarget(){return W<300?W*.62:W*.58;}
function drawBokeScene(){
 if(!event)return;
 const k=u;
 const enter=reduced.matches?1:1-Math.pow(1-clamp(event.time/.55,0,1),3);
 const target=bokeTarget();
 const x=target+(W-target+10)*(1-enter)-event.time*1.5;
 const b=ground-30*u;
 if(event.kind==='station'){
  // Passing station platform behind the tracks.
  rect(x-28*k,b+13*k,100*k,5*k,'#77708e');
  if(winter)snowCap(x-28*k,b+13*k,100*k,k);
  rect(x-3*k,b-25*k,3*k,40*k,'#4c456e');
  rect(x+65*k,b-25*k,3*k,40*k,'#4c456e');
  rect(x-12*k,b-28*k,90*k,4*k,'#5e557f');
  if(winter)snowCap(x-12*k,b-28*k,90*k,k);
  rect(x+5*k,b-22*k,52*k,25*k,'#f4e6c8');
  rect(x+8*k,b-19*k,46*k,19*k,'#e98b70');
  rect(x+12*k,b-15*k,12*k,12*k,'#ffe27a');
  rect(x+28*k,b-15*k,22*k,2*k,'#fff6df');
  rect(x+28*k,b-10*k,17*k,2*k,'#fff6df');
 }else{
  const top=b-14*k;
  rect(x-30*k,top,118*k,28*k,'#d97932');
  rect(x-30*k,top,118*k,2*k,'#f2b47c');
  if(winter)snowCap(x-30*k,top,118*k,k);
  for(let j=0;j<6;j++)rect(x-25*k+j*19*k,top+5*k,13*k,13*k,'#3d3858');
  if(event.kind==='passenger')drawPassenger(x+23*k,top+(winter?23:20)*k,1.5*k);
  else{
   rect(x+8*k,top+4*k,56*k,19*k,'#fff1d6');
   rect(x+10*k,top+6*k,52*k,15*k,'#4a9c9a');
   rect(x+14*k,top+9*k,10*k,9*k,'#ffe27a');
   rect(x+28*k,top+9*k,27*k,2*k,'#fff6df');
   rect(x+28*k,top+14*k,20*k,2*k,'#fff6df');
  }
 }
}
function drawWheel(cx,cy,r,spin,fill){
 fill(cx-r,cy-r,r*2,r*2,'#1b1b24');
 fill(cx-r+1,cy-1,r*2-2,2,'#8d8698');
 const a=spin, dx=Math.cos(a)* (r-1), dy=Math.sin(a)*(r-1);
 fill(cx+dx-0.6,cy+dy-0.6,1.4,1.4,'#d9d0c4');
 fill(cx-dx-0.6,cy-dy-0.6,1.4,1.4,'#d9d0c4');
}
function drawTrain(t,fill=rect){
 const k=t.k||u,b=ground,top=roof();
 if(t.x>W+2||t.x+t.w<-2)return;
 const cars=t.cars&&t.cars.length?t.cars:[t.w];
 const spin=reduced.matches?0:travel*0.18;
 let x=t.x;
 for(let i=0;i<cars.length;i++){
  const cw=cars[i], head=i===0, tail=i===cars.length-1;
  const bob=reduced.matches?0:Math.sin(travel*.07+i*1.3)*.45*k;
  const bodyTop=top+bob;
  fill(x-0.7*k,bodyTop-0.4*k,cw+1.4*k,18.2*k,'#2a160e');
  fill(x,bodyTop,cw,17*k,'#f08a32');
  fill(x,bodyTop+2.5*k,cw,1*k,'#d96d22');
  fill(x,bodyTop+4*k,cw,7*k,'#f39a45');
  const lit=theme().stars?'#f4d99e':'#ffe7a8';
  const dim=theme().stars?'#6d5a3a':'#c9844a';
  // Long cars can span many screens. Visit only visible windows.
  const stride=11*k,skip=Math.max(0,Math.floor((-x-5*k)/stride));
  for(let j=5*k+skip*stride;j<cw-9*k&&x+j<W;j+=stride){
   const pass=Math.floor((travel+x+j)/18)%3;
   fill(x+j,bodyTop+4.5*k,7*k,6*k,'#2a3148');
   fill(x+j+1*k,bodyTop+5.5*k,5*k,4*k,pass===0?lit:dim);
  }
  fill(x,bodyTop+12*k,cw,1.5*k,'#fff0d2');
  fill(x,bodyTop+15*k,cw,2*k,'#b95728');
  if(head){
   fill(x,bodyTop,3.2*k,17*k,'#3a1c10');
   fill(x+0.6*k,bodyTop+3*k,2.4*k,12*k,'#ffd2a1');
   fill(x+1*k,bodyTop+6*k,4*k,4*k,'#2a3148');
   fill(x+1.5*k,bodyTop+7*k,2.5*k,2.5*k,lit);
  }
  if(tail){
   fill(x+cw-3.2*k,bodyTop,3.2*k,17*k,'#3a1c10');
   fill(x+cw-3*k,bodyTop+3*k,2.4*k,12*k,'#c85d25');
   fill(x+cw-5*k,bodyTop+6*k,3.5*k,4*k,'#2a3148');
  }
  // Dark seams between cars so each roof edge stays readable.
  if(!tail){
   fill(x+cw-0.8*k,bodyTop,1.6*k,17*k,'#2a160e');
  }
  if(winter)snowCap(x,bodyTop,cw,k,fill);
  drawWheel(x+8*k,b-2.2*k,2.3*k,spin+i,fill);
  drawWheel(x+cw-8*k,b-2.2*k,2.3*k,spin+i+.8,fill);
  if(!tail){
   const gx=x+cw;
   fill(gx-1.2*k,top+5*k,2.4*k,9*k,'#3a3348');
   fill(gx-.6*k,top+6*k,1.2*k,7*k,'#6d657c');
   fill(gx-1.6*k,b-5*k,3.2*k,1.4*k,'#81778a');
  }
  x+=cw;
 }
 // Continuous roof so the joins stay runnable, with a hard edge under it.
 fill(t.x-1.1*k,top-0.6*k,t.w+2.2*k,3.4*k,'#2a160e');
 fill(t.x,top,t.w,2.4*k,'#ffe0b0');
 fill(t.x,top+2.2*k,t.w,1.15*k,'#6a3014');
 fill(t.x-1.4*k,top-0.4*k,2.2*k,18.4*k,'#24140e');
 fill(t.x+t.w-0.8*k,top-0.4*k,2.2*k,18.4*k,'#24140e');
}
// Blending a translucent cached edge over the skyline rounds colors twice.
// Cache only whole backing pixels covered by opaque train rectangles. Replay
// exposed rectangles in paint order, then stamp their detailed interiors.
function cacheTrains(sx,sy){
 const image=document.createElement('canvas');
 image.width=canvas.width;image.height=canvas.height;
 const g=image.getContext('2d'),commands=[],edges=[],solid=[];
 function record(x,y,w,h,c){
  const part={x,y,w,h,c};
  commands.push(part);
  const l=x*sx,r=(x+w)*sx,t=y*sy,b=(y+h)*sy;
  if(solid.some(s=>l>=s.left&&r<=s.right&&t>=s.top&&b<=s.bottom))return;
  edges.push(part);
  const left=Math.ceil(l),right=Math.floor(r),top=Math.ceil(t),bottom=Math.floor(b);
  if(right>left&&bottom>top){
   solid.push({left,right,top,bottom});
   g.rect(left,top,right-left,bottom-top);
  }
 }
 for(const t of trains)drawTrain(t,record);
 g.clip();
 g.setTransform(sx,0,0,sy,0,0);
 for(const p of commands){g.fillStyle=p.c;g.fillRect(p.x,p.y,p.w,p.h);}
 return {image,edges};
}
function drawTrains(sx,sy){
 if(state!=='idle'){
  for(const t of trains)drawTrain(t);
  return;
 }
 if(!idleTrains)idleTrains=cacheTrains(sx,sy);
 for(const p of idleTrains.edges)rect(p.x,p.y,p.w,p.h,p.c);
 ctx.save();ctx.resetTransform();ctx.drawImage(idleTrains.image,0,0);ctx.restore();
}
function startLightPhase(){
 const fade=startFx>0.28?1:startFx/0.28;
 const t=1-startFx/1.3;
 // Lamps come on from the left, so the cast shadow leans the other way and then settles.
 const lean=(0.5-t)*14;
 return {fade,t,lean,flick:1};
}
function lightPhase(){
 if(reduced.matches){
  if(state==='idle'||state==='over')return {fade:1,t:1,lean:0,flick:1};
  return null;
 }
 if(state==='idle'){
  const flick=0.90+0.10*Math.sin(amb*3.1);
  return {fade:1,t:1,lean:0,flick};
 }
 if(startFx>0){
  const phase=startLightPhase();
  phase.flick=0.72+0.28*Math.sin(phase.t*Math.PI*10);
  return phase;
 }
 return null;
}
function drawStartShadows(phase){
 const {fade,lean}=phase;
 for(const tr of trains){
  if(tr.x>W||tr.x+tr.w<0)continue;
  ctx.globalAlpha=0.22*fade;
  rect(tr.x+lean-4,ground+0.1,tr.w+8,3.6,'#07060f');
  ctx.globalAlpha=0.38*fade;
  rect(tr.x+lean,ground+0.5,tr.w,1.8,'#07060f');
 }
 const sx=playerX()+2+lean*0.45;
 ctx.globalAlpha=0.22*fade;
 rect(sx-3,roof()-y-0.4,22*u,3.0,'#1a120c');
 ctx.globalAlpha=0.40*fade;
 rect(sx,roof()-y+0.2,17*u,1.8,'#1a120c');
 ctx.globalAlpha=1;
}
function drawHeadlight(hx,hy,fade,t,flick){
 const sweep=state==='idle'?0:Math.sin(t*Math.PI)*14;
 ctx.globalAlpha=fade*flick;
 rect(hx-2.2,hy-1.6,6.4,5.2,'#fff8d8');
 ctx.globalAlpha=0.28*fade*flick;
 ctx.fillStyle='#fff4cc';
 ctx.beginPath();
 ctx.moveTo(hx,hy+1.4);
 ctx.lineTo(hx-46-sweep,hy-16);
 ctx.lineTo(hx-46-sweep,hy+22);
 ctx.closePath();
 ctx.fill();
 ctx.globalAlpha=1;
}
function drawStartLights(phase){
 const {fade,t,flick}=phase;
 const lamps=W<300?3:4;
 for(let i=0;i<lamps;i++){
  const x=18+i*(W/(lamps+0.15));
  const on=state==='idle'||reduced.matches||t>0.05+i*0.1;
  rect(x,2,2.6,22,'#2c2a52');
  rect(x-1.6,0.6,5.8,2.4,'#2c2a52');
  if(!on)continue;
  ctx.globalAlpha=0.98*fade*flick;
  rect(x-6.2,18.5,15,6.4,'#ffe7a1');
  rect(x-3.6,19.8,9.8,3.6,'#fff8d8');
  ctx.globalAlpha=0.26*fade*flick;
  rect(x-15,23,32,22,'#ffe7a1');
  ctx.globalAlpha=1;
 }
 let lit=false;
 const hy=roof()+6.5*u;
 for(const train of trains){
  const nose=train.x+1.5;
  if(train.x+train.w<0||nose>W+6)continue;
  if(nose<-10)continue;
  drawHeadlight(Math.max(nose,4),hy,fade,t,flick);
  lit=true;
 }
 // Keep a short beam on screen after the first nose has scrolled off.
 if(!lit){
  const passing=trains.find(tr=>tr.x<8&&tr.x+tr.w>18);
  if(passing)drawHeadlight(3.2,hy,fade*0.85,t,flick);
 }
}
function drawPlates(sx,sy){
 if(starting)return;
 ctx.save();
 ctx.font='700 '+Math.max(6.5,11/S)+'px "BIZ UDGothic","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';
 const h=Math.max(10,16/S);
 for(const p of plates){
  // Snap only the scrolling origin in backing pixels. Keep physics and local metrics fractional.
  const x=p.x*sx;
  ctx.setTransform(sx,0,0,sy,state==='running'?Math.round(x):x,(roof()-16*u-p.lift)*sy);
  const name=stationName(p.station);
  const w=ctx.measureText(name).width+7;
  rect(-w/2-.7,-h/2-.7,w+1.4,h+1.4,'#211c32');
  rect(-w/2,-h/2,w,h,'#f4f1e6');
  rect(-w/2,-h/2,w,1.6,'#e87532');
  if(winter)snowCap(-w/2,-h/2-.7,w,1);
  ctx.fillStyle='#1d1a33';ctx.fillText(name,0,.8);
 }
 ctx.restore();
}

const streaks=Array.from({length:18},(_,i)=>({x:hash(i,3),y:hash(i,7),len:.4+hash(i,11)}));
function draw(){
 if(!visible())return;
 const sx=canvas.width/W,sy=canvas.height/H;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.setTransform(sx,0,0,sy,0,0);
 ctx.imageSmoothingEnabled=false;
 drawScene();

 const intensity=state==='running'&&!reduced.matches?clamp((speed/baseSpeed()-1.05)/.65,0,1):0;
 if(intensity>0){
  ctx.fillStyle='rgba(255,244,220,'+(.12+.30*intensity).toFixed(3)+')';
  for(const s of streaks){
   const x=((s.x*W-travel*(1.3+s.len))%(W+80)+(W+80))%(W+80)-40;
   ctx.fillRect(x,4+s.y*(ground-12), (12+30*s.len)*(.5+intensity),.8);
  }
  // Light trailing smear behind each moving train.
  for(const t of trains){
   if(t.x>W||t.x+t.w<0)continue;
   rect(t.x+t.w,roof()+3*u,Math.min(12,8*intensity+3),10*u,'rgba(240,138,50,'+(.20*intensity).toFixed(3)+')');
  }
 }
 vignette.style.opacity=intensity.toFixed(3);

 drawTrains(sx,sy);
 const lights=lightPhase();
 if(lights){drawStartShadows(lights);drawStartLights(lights);}
 for(const p of particles){
  ctx.globalAlpha=clamp(p.life/p.max,0,1);
  rect(p.x,p.y,p.size,p.size,p.c);
 }
 ctx.globalAlpha=1;
 drawPlates(sx,sy);

 const rm=reduced.matches;
 let variant=0,opts={};
 let bottom=roof()-y;
 if(state==='idle'){
  if(!rm&&Math.floor(amb*2)%2)bottom-=.6;
 }else if(state==='over'){
  const p=rm?1:Math.min(1,tumble/.5);
  opts.rotate=p*Math.PI*.85;
  bottom=roof()-Math.min(0,Math.max(y,-12*u));
 }else if(!grounded){
  variant=2;
 }else if(!rm){
  variant=Math.floor(runPhase)%2;
  if(variant)bottom-=.5;
 }
 if(!rm&&state==='running'){
  opts.sx=1+squash*.16;
  opts.sy=1-squash*.18;
 }
 if(state==='idle'&&rm)variant=0;
 drawCharacter(playerX(),bottom,variant,opts);
 if(event){
  const timer=bokeBox.querySelector('.loop-timer');
  if(timer)timer.style.transform='scaleX('+clamp(1-event.time/event.limit,0,1)+')';
 }
 ctx.setTransform(1,0,0,1,0,0);
}

function hudText(){
 const name=tr(ch.id);
 let s;
 if(state==='idle')s='<span class="dollar">$</span> play <span class="hint">▸ '+tr('hint')+'</span>';
 else{
  s=name+' '+scoreNow()+' <span class="hint">/ '+tr('hudBest')+' '+Math.max(bests.score,scoreNow())+'</span>';
  if(combo>=2&&state!=='over')s+=' <span class="hint"> · '+combo+tr('combo')+'</span>';
  s+=' <span class="hud-station">'+stationName(currentStation())+'</span>';
  if(state==='paused')s+=' <span class="retry">‖ '+tr('paused')+'</span>';
 }
 if(hud.innerHTML!==s)hud.innerHTML=s;
 const label=state==='idle'?tr('start'):
  name+' '+scoreNow()+' '+stationName(currentStation())+(state==='over'?tr('retryLabel'):
   state==='paused'?tr('resumeLabel'):'');
 if(strip.getAttribute('aria-label')!==label)strip.setAttribute('aria-label',label);
}

function loop(now){
 raf=0;
 if(!visible())return;
 const raw=Math.max(0,(now-last)/1000);last=now;
 const dt=Math.min(raw,.25);
 amb+=dt;
 if(state==='running'){
  // Fixed-size substeps keep jumps stable across refresh rates.
  const n=Math.max(1,Math.ceil(dt/(1/60)));
  for(let i=0;i<n&&state==='running';i++)update(dt/n);
 }else if(state==='idle'&&!reduced.matches){
  if(bgTrainX===null){
   bgTrainWait-=dt;
   if(bgTrainWait<=0)bgTrainX=W+4;
  }else{
   bgTrainX-=dt*55;
   if(bgTrainX<-160*u){bgTrainX=null;bgTrainWait=4;}
  }
 }else if(state==='over'){
  tumble+=dt;updateFx(dt);
 }
 draw();hudText();schedule();
}
function schedule(){
 if(raf||!visible()||state==='paused')return;
 if(reduced.matches&&(state==='idle'||(state==='over'&&tumble>.5)))return;
 raf=requestAnimationFrame(loop);
}
function kick(){
 last=performance.now();
 draw();hudText();schedule();
}
// Scroll suspends the whole clock, including pickups and quiz deadlines.
// A hidden tab still needs an explicit resume, even after scrolling back.
function syncVisibility(){
 if(visible())kick();
 else{cancelAnimationFrame(raf);raf=0;}
}
function setInView(value){
 if(inView===value)return;
 inView=value;
 syncVisibility();
}

function action(){
 if(!visible())return;
 if(state==='idle'){start();return;}
 if(state==='over'){if(performance.now()-overAt<650)return;start();return;}
 if(state==='paused'){setState('running');kick();return;}
 if(grounded||coyote>0)jump();
 else jumpBuffer=.11;
}

function tapSurface(surface){
 surface.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  // Keep the release even when a mouse leaves the strip during a jump.
  surface.setPointerCapture(e.pointerId);
  e.stopPropagation();
  action();
 });
 surface.addEventListener('lostpointercapture',releaseJump);
}
tapSurface(strip);tapSurface(board);

// During a run, a press anywhere else on the page jumps too. Interactive
// controls keep their own behavior, and a drag that becomes a scroll cuts the hop.
const jumpSkip='a,button,input,textarea,label,select,[role=button],#language,.loop-choice';
let pageJump=null;
function cutPageJump(id){
 if(!pageJump||(id!=null&&pageJump.id!==id))return;
 pageJump=null;
 if(!visible())return;
 jumpBuffer=0;
 releaseJump();
}
document.addEventListener('pointerdown',e=>{
 if(!visible()||state!=='running')return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 if(e.target.closest&&e.target.closest(jumpSkip))return;
 pageJump={x:e.clientX,y:e.clientY,id:e.pointerId};
 if(grounded||coyote>0)jump();
 else jumpBuffer=.11;
});
document.addEventListener('pointermove',e=>{
 if(!pageJump||pageJump.id!==e.pointerId)return;
 if(Math.hypot(e.clientX-pageJump.x,e.clientY-pageJump.y)>10)cutPageJump(e.pointerId);
});
document.addEventListener('pointerup',e=>{
 if(!pageJump||pageJump.id!==e.pointerId)return;
 pageJump=null;
 releaseJump();
});
document.addEventListener('pointercancel',e=>cutPageJump(e.pointerId));
strip.addEventListener('click',e=>{if(e.detail===0)action();});
strip.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(event&&state==='running')return;action();}});
strip.addEventListener('keyup',e=>{if(e.key==='Enter')releaseJump();});

window.addEventListener('keydown',e=>{
 if(!visible()||mapDialog.open||e.ctrlKey||e.metaKey||e.altKey)return;
 const a=document.activeElement;
 const editing=a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.tagName==='SELECT'||a.isContentEditable);
 if(editing)return;
 if(a&&a.closest('a,button')&&e.key==='Enter')return;
 if(event&&state==='running'&&(e.key==='Enter'||e.code==='Digit1'||e.code==='Numpad1'||e.key==='1')){
  e.preventDefault();
  if(!e.repeat)answer();
  return;
 }
 if(e.key==='Escape'&&state==='over'){e.preventDefault();dismissBoard();return;}
 if(e.code!=='Space'&&e.key!==' ')return;
 if(a&&a!==document.body&&a!==document.documentElement&&a!==strip)return;
 e.preventDefault();
 if(!e.repeat)action();
});
window.addEventListener('keyup',e=>{
 if(e.code==='Space'||e.key===' ')releaseJump();
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&state==='running'){setState('paused');hudText();}
 syncVisibility();
});
new IntersectionObserver(entries=>{
 const {intersectionRatio}=entries[entries.length-1];
 setInView(intersectionRatio>0);
},{threshold:[0,Number.EPSILON]}).observe(strip);
// Scroll events precede rAF, but intersection notifications can arrive after it.
// Protect the last step of a jump or a quiz on that frame too.
window.addEventListener('scroll',()=>{
 if(state!=='running')return;
 const box=strip.getBoundingClientRect();
 setInView(box.bottom>0&&box.top<innerHeight);
});
if(window.ResizeObserver)new ResizeObserver(()=>resize()).observe(strip);
else window.addEventListener('resize',resize);
reduced.addEventListener('change',()=>{idleTrains=null;kick();});
darkQuery.addEventListener('change',()=>{idleTrains=null;syncScene();draw();});
new MutationObserver(records=>{
 const snowy=document.documentElement.classList.contains('winter');
 if(snowy===winter&&!records.some(r=>r.attributeName==='lang'))return;
 winter=snowy;
 idleTrains=null;
 hudText();renderBoard();
 if(event)renderBoke();
 if(burst)renderBurst();
 draw();
}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','class']});

rail.classList.add('loopline');
window.OsakaGame={
 play(){if(mapDialog.open)return;if(state==='idle'||state==='over')start();else if(state==='paused')action();},
  dismiss(){if(mapDialog.open)mapDialog.close();else dismissBoard();},
  snapshot:()=>({
  mode:'loopline',state,routeSeed:state==='idle'?null:route?.seed,character:ch.id,timeOfDay,score:scoreNow(),best:bests.score,
  y,vy,grounded,coyote,jumpBuffer,jumpHeld,speed,speedCss:speed*S,baseCss:baseSpeed()*S,slow,elapsed,dist,
  stationCount,station:stationName(currentStation()),collected,combo,bestCombo,hits,asked,nextBoke,W,H,S,center:center(),bodyW:bodyW(),
  trains:trains.map(t=>({x:t.x,w:t.w,cars:t.cars?t.cars.length:1})),plates:plates.map(({station,...p})=>({...p,name:stationName(station)})),
  event:event?{boke:event.line.boke,kind:event.kind,time:event.time,tsukkomi:event.line.tsukkomi}:null
 })
};
syncScene();
strip.hidden=false;
resize();hudText();
linesReady.then(()=>{if(!asked&&!event)deck=shuffle(lines.slice());});
}
