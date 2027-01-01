import test from 'node:test';
import assert from 'node:assert/strict';
import route from '../route.json' with {type:'json'};
import {bindPicker,drawMap,prepareRoute,reachedStops,stationPicker} from '../route-map.js';

test('grey rails end at the first turn and never reappear on later laps',()=>{
 const {progress}=prepareRoute(route);
 const all=reachedStops(route,route.steps.length),end=all.length-1;
 const xy=({x,y})=>[x,y];
 for(const night of [false,true]){
  for(const count of [0,1,25,all.length,all.length+1,205,2*end+1,2*end+2,10*end+43]){
   const run={...progress(count),pickups:new Map()},stops=reachedStops(route,count);
   const grey=night?'#92939e':'#b5b5bd',base='#4098ac',active='#72faff';
   const lines=new Map();
   const canvas={clientWidth:344,clientHeight:256,getContext:()=>ctx};
   const ctx={canvas,save(){},restore(){},translate(){},fillRect(x,y){
    if(![grey,base,active].includes(this.fillStyle))return;
    if(!lines.has(this.fillStyle))lines.set(this.fillStyle,[]);
    lines.get(this.fillStyle).push([x+1,y+1]);
   }};
   drawMap(canvas,route,run,stops,night);
   const bounds=color=>{
    const points=lines.get(color);
    return points?[points[0],points.at(-1)]:[];
   };
   assert.deepEqual(bounds(grey),count<=end?[xy(stops.at(-1)),xy(all[end])]:[]);
   assert.deepEqual(bounds(base),count>end+1?[xy(all[0]),xy(all[end])]:[]);
   assert.deepEqual(bounds(active),count<2?[]:[xy(all[run.reverse?end:0]),xy(stops[run.current.index])]);
  }
 }
});

test('zero, first, intermediate and latest selections disable only blocked arrows',()=>{
 for(const count of [0,1,4]){
  const stops=reachedStops(route,count);
  let disabled;
  const picker=stationPicker(stops,(_,i,{first,last})=>{disabled=[first,last];});
  picker.select(0);
  assert.deepEqual(disabled,[true,count<=1]);
  picker.key({key:'End',preventDefault(){}});
  assert.deepEqual(disabled,[count<=1,true]);
  if(count>1){
   picker.step(-1);
   assert.deepEqual(disabled,[false,false]);
   picker.point(stops[0].x,stops[0].y);
   assert.deepEqual(disabled,[true,false]);
  }
 }
});

test('all outbound prefixes, return and later laps constrain every input',()=>{
 const {progress}=prepareRoute(route);
 const all=reachedStops(route,route.steps.length);
 for(let count=0;count<=2*all.length+3;count++){
  const stops=reachedStops(route,count);
  const last=Math.max(0,Math.min(count,all.length)-1);
  assert.deepEqual(stops,all.slice(0,last+1));
  let selected;
  const picker=stationPicker(stops,s=>{selected=s.index;assert.ok(selected<=last);});
  const key=key=>picker.key({key,preventDefault(){}});
  picker.select(progress(count).current.index);
  assert.equal(selected,progress(count).current.index);
  key('End');key('ArrowUp');key('ArrowRight');
  assert.equal(picker.step(1),false);
  assert.equal(selected,last);
  key('Home');key('ArrowLeft');key('ArrowDown');
  assert.equal(picker.step(-1),false);
  assert.equal(selected,0);
  for(const s of all){
   picker.point(s.x,s.y);
   if(s.index<=last)assert.equal(all[selected].ja,s.ja);
  }
 }
});

function controls(t,limit=100){
 t.mock.timers.enable({apis:['setTimeout']});
 globalThis.window=new EventTarget();
 const dialog={open:true},prev=new EventTarget(),next=new EventTarget();
 prev.hasPointerCapture=next.hasPointerCapture=()=>false;
 let value=0;
 const close=bindPicker(dialog,prev,next,direction=>{
  value+=direction;
  return Math.abs(value)<limit;
 });
 t.after(()=>{close();delete globalThis.window;});
 const send=(type,props={},target=next)=>target.dispatchEvent(
  Object.assign(new Event(type,{cancelable:true}),{button:0,isPrimary:true,...props}));
 return {send,prev,dialog,close,tick:ms=>t.mock.timers.tick(ms),check:n=>assert.equal(value,n)};
}

test('press steps immediately, waits 350 ms, then accelerates from 120 to 50 ms',t=>{
 const {send,tick,check}=controls(t);
 send('pointerdown');check(1);
 let n=1;
 for(const delay of [350,120,120,120,120,50,50]){
  tick(delay-1);check(n);tick(1);check(++n);
 }
 send('pointerup');send('click',{detail:1});tick(500);check(n);
 assert.equal(send('contextmenu'),false);
});

for(const stop of ['pointerup','pointerleave','pointercancel','blur','window blur','close','cleanup','limit']){
 test('repeat stops on '+stop,t=>{
  const {send,dialog,close,tick,check}=controls(t,stop==='limit'?2:100);
  send('pointerdown');tick(350);check(2);
  if(stop==='window blur')send('blur',{},window);
  else if(stop==='close')dialog.open=false;
  else if(stop==='cleanup')close();
  else if(stop!=='limit')send(stop);
  tick(1000);check(2);
 });
}

test('single pointer press, assistive click and held Enter or Space',t=>{
 const {send,prev,tick,check}=controls(t);
 send('pointerdown');send('pointerup');send('click',{detail:1});tick(500);check(1);
 send('click',{detail:0},prev);check(0);
 for(const key of ['Enter',' ']){
  assert.equal(send('keydown',{key}),false);check(1);
  send('keydown',{key,repeat:true});tick(349);check(1);
  tick(1);check(2);
  assert.equal(send('keyup',{key}),false);tick(500);check(2);
  send('click',{detail:0},prev);send('click',{detail:0},prev);check(0);
 }
});
