// Match scripts/route/rail.py: sum the LineString arcs between stations,
// then round each station-to-station leg to metres.
function arc([lon,lat],[x,y]){
 const rad=Math.PI/180;
 const h=Math.sin((y-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(y*rad)*Math.sin((x-lon)*rad/2)**2;
 return 12742000*Math.asin(Math.sqrt(h));
}

export function prepareRoute(route){
 const steps=route?.steps,points=route?.geometry?.coordinates;
 const coordinate=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
 if(!Array.isArray(steps)||steps.length<2||!Array.isArray(points)||
    !points.every(coordinate)||!steps.every((s,i)=>s?.index===i&&s.ja&&s.en&&coordinate(s.coordinates))||
    steps[0]?.point!==0||steps.at(-1)?.point!==points.length-1||
    !route.credit||!route.cities||!Object.entries(route.cities).every(([city,p])=>
     coordinate(p)&&steps.some(s=>s.en===city)))return null;
 const covered=route.stats?.covered;
 const seen=new Set(),uniqueCounts=[0];
 for(const step of steps)uniqueCounts.push(seen.add(step.ja).size);
 if(seen.size!==covered)return null;
 const end=steps.length-1,meters=[0];
 for(let i=1;i<=end;i++){
  const from=steps[i-1].point,to=steps[i]?.point;
  if(!Number.isInteger(to)||to<=from||to>=points.length)return null;
  let leg=0;
  for(let j=from;j<to;j++)leg+=arc(points[j],points[j+1]);
  if(!Number.isFinite(leg))return null;
  meters.push(meters[i-1]+Math.round(leg));
 }
 const total=meters[end];
 function stationAt(ordinal){
  const phase=ordinal%(2*end);
  return steps[phase<=end?phase:2*end-phase];
 }
 function progress(stationCount){
  // The first plate is at the origin. An endpoint belongs to the
  // arriving lap and isn't counted again when leaving it.
  const ordinal=Math.max(0,stationCount-1),current=stationAt(ordinal);
  const lap=Math.max(1,Math.ceil(ordinal/end)),reverse=lap%2===0;
  const offset=meters[current.index];
  const distance=(lap-1)*total+(reverse?total-offset:offset);
  // Return laps only retrace stations reached on the outbound trip.
  const visited=uniqueCounts[Math.min(stationCount,steps.length)];
  return {stationCount,visited,covered,current,lap,reverse,distance,total};
 }
 return {stationAt,progress};
}

// Stretch the dense Osaka junctions on the pixel grid. Apply the same projection
// to track geometry, station hit targets and city signposts.
function project([lon,lat]){
 const x=(lon-134.93)*340,y=(35.06-lat)*410;
 return {
  x:Math.round(5+x*.88+Math.min(53,Math.max(0,x-170))*.9),
  y:Math.round(2+y*.94+Math.min(60,Math.max(0,y-123))*.69)
 };
}

function landscape(ctx,night){
 const block=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const sky=night?['#0b1030','#171943','#282254','#423063']:['#443975','#714980','#ad5979','#e88a72'];
 const land=night?'#211e49':'#554579',bay=night?'#101336':'#322f63';
 sky.forEach((c,i)=>block(0,i*22,344,22,c));
 for(const [x,y] of [[12,28],[36,12],[97,21],[148,15],[163,38],[189,9],[316,69]]){
  block(x-1,y,3,1,'#ffe3a6');block(x,y-1,1,3,'#ffe3a6');
 }
 // A striped setting sun or a crescent above the street.
 for(let i=-21;i<=21;i++){
  const r=Math.round(Math.sqrt(441-i*i));
  if(night||i<4||i%4)block(66-r,46+i,2*r+1,1,night?'#fff1cf':'#ffce84');
  if(night&&i>-17&&i<17){
   const cut=Math.round(Math.sqrt(289-i*i));
   block(73-cut,40+i,2*cut+1,1,sky[Math.floor((40+i)/22)]);
  }
 }
 for(let x=0;x<198;x+=9){
  const y=58+((x*7)%17);
  block(x,y,8,85-y,night?'#151333':'#533869');
  for(let j=y+3;j<80;j+=5)block(x+2,j,3,2,'#ffb87a');
 }
 const ink=night?'#0b0b27':'#312651';
 for(const [x,y,w,h] of [[0,80,205,6],[32,48,2,34],[26,45,14,7],[28,40,10,5],[32,25,2,15],
  [30,55,6,11],[28,66,10,7],[26,73,14,7],[98,45,14,35],[102,42,6,3],[115,53,10,27]]){
  block(x,y,w,h,ink);
 }
 block(31,24,4,3,'#ff7aa8');block(28,47,10,2,'#ffe27a');
 for(let y=49;y<78;y+=6)block(101,y,8,2,'#ffc978');
 // Stepped hills and the coast of Osaka Bay.
 for(let x=0;x<344;x+=4){
  const top=Math.min(84,Math.max(0,180-x*.64+Math.sin(x/16)*5));
  block(x,Math.round(top),4,256,land);
  const shore=Math.round(202-52*Math.exp(-(((x-138)/57)**2))+Math.max(0,x-147)*2);
  block(x,shore,4,256,bay);
  if(x%24===0)for(let y=shore+10;y<255;y+=19)block(x+y%11,y,7,1,night?'#373465':'#82609a');
 }
}

function drawMap(canvas,route,run,stops,night){
 const {current,reverse,stationCount,pickups}=run;
 const ctx=canvas.getContext('2d');
 landscape(ctx,night);
 const track=route.geometry.coordinates.map(project);
 const dot=(p,r,color)=>{ctx.fillStyle=color;ctx.fillRect(p.x-r,p.y-r,2*r+1,2*r+1);};
 function trace(from,to,r,color){
  let a=track[from];
  dot(a,r,color);
  for(let i=from;i!==to;){
   i+=Math.sign(to-from);
   const b=track[i],dx=b.x-a.x,dy=b.y-a.y,n=Math.max(Math.abs(dx),Math.abs(dy));
   for(let j=1;j<=n;j++)dot({x:Math.round(a.x+dx*j/n),y:Math.round(a.y+dy*j/n)},r,color);
   a=b;
  }
 }
 const end=track.length-1,ink='#100d2d';
 trace(0,end,2,ink);
 // Once the whole track has been seen, keep it lit under the current traversal.
 trace(0,end,1,stationCount>route.steps.length?'#4098ac':'#a699c9');
 if(stationCount)trace(reverse?end:0,current.point,1,'#72faff');
 for(const stop of stops)dot(stop,pickups.has(stop.ja)?2:1,ink);
 for(const stop of stops)if(pickups.has(stop.ja))dot(stop,1,'#ffcd55');
 const {x,y}=project(current.coordinates);
 for(const [w,h,dy,c] of [[11,8,-15,ink],[7,3,-7,ink],[3,3,-4,ink],[7,5,-13,'#ff6397'],[3,3,-8,'#ff6397']]){
  ctx.fillStyle=c;ctx.fillRect(x-(w-1)/2,y+dy,w,h);
 }
 // Preserve every station's center even where adjacent outlines overlap.
 for(const stop of stops)dot(stop,0,pickups.has(stop.ja)?'#ffcd55':'#fff3d6');
}

export function showRouteMap(dialog,button,route,run){
 const {current,stationCount,collected,pickups,lap,distance,total}=run;
 const lang=document.documentElement.lang,ja=lang==='ja';
 const canvas=dialog.querySelector('canvas'),cities=dialog.querySelector('.map-cities');
 const [close,prev,next]=dialog.querySelectorAll('button');
 const [source,license]=dialog.querySelectorAll('a');
 const name=dialog.querySelector('output');
 const stops=route.steps.map(s=>({...s,...project(s.coordinates)}));
 dialog.querySelector('h2').textContent=button.textContent;
 const [trip,turn]=dialog.querySelectorAll('.map-trip span');
 trip.textContent=stops[0][lang]+' → '+stops.at(-1)[lang];
 turn.textContent=lap>1?(ja?lap+'本目':'Lap '+lap)+(run.reverse?' ←':' →'):'';
 const [unique,km,passed,plates]=dialog.querySelectorAll('.map-progress span');
 unique.textContent=(ja?'通過駅数（重複なし） ':'Unique stations ')+run.visited+' / '+run.covered;
 passed.textContent=(ja?'延べ通過駅数 ':'Stations passed ')+stationCount;
 plates.textContent=(ja?'駅名標 ':'Plates ')+collected;
 km.textContent='≈'+Math.round(distance/1000)+' km / '+Math.round(total/1000)+' km';
 source.textContent=route.credit[lang];source.href=route.credit.source;
 license.href=route.credit.license;
 close.ariaLabel=ja?'閉じる':'Close';
 prev.ariaLabel=ja?'前の駅':'Previous station';next.ariaLabel=ja?'次の駅':'Next station';
 canvas.ariaLabel=ja?'駅':'Station';
 canvas.setAttribute('aria-valuemax',stops.length);
 cities.replaceChildren();
 for(const [city,coordinates] of Object.entries(route.cities)){
  const sign=document.createElement('span'),p=project(coordinates);
  sign.textContent=route.steps.find(s=>s.en===city)[lang];
  sign.className='map-'+city;
  sign.style.left=p.x/canvas.width*100+'%';sign.style.top=p.y/canvas.height*100+'%';
  cities.append(sign);
 }
 const scheme=matchMedia('(prefers-color-scheme: dark)');
 const paint=()=>drawMap(canvas,route,run,stops,scheme.matches);
 paint();
 // A queued close event can land after a synchronous reopen.
 dialog.onclose?.();
 scheme.addEventListener('change',paint);
 let index;
 function select(i){
  index=Math.max(0,Math.min(i,stops.length-1));
  const station=stops[index],n=pickups.get(station.ja)||0;
  cities.style.setProperty('--x',station.x/canvas.width*100+'%');
  cities.style.setProperty('--y',station.y/canvas.height*100+'%');
  name.textContent=station[lang]+(n?' ★'+(n>1?'×'+n:''):'');
  canvas.setAttribute('aria-valuenow',index+1);
  canvas.setAttribute('aria-valuetext',station[lang]+(n?(ja?' 駅名標 ':' Plates ')+n:''));
 }
 select(current.index);
 function point(e){
  const box=canvas.getBoundingClientRect();
  const x=(e.clientX-box.left)*canvas.width/box.width,y=(e.clientY-box.top)*canvas.height/box.height;
  let best=14,nearest=index;
  stops.forEach((s,i)=>{
   const d=Math.hypot(s.x-x,s.y-y);
   if(d<best){best=d;nearest=i;}
  });
  if(nearest!==index)select(nearest);
 }
 canvas.onpointermove=point;
 canvas.onclick=point;
 canvas.onkeydown=e=>{
  const target={ArrowLeft:index-1,ArrowDown:index-1,ArrowRight:index+1,ArrowUp:index+1,Home:0,End:stops.length-1};
  if(Object.hasOwn(target,e.key)){e.preventDefault();select(target[e.key]);}
 };
 prev.onclick=()=>select(index-1);next.onclick=()=>select(index+1);
 close.onclick=()=>dialog.close();
 dialog.onkeydown=e=>{
  if(e.key!=='Tab')return;
  if(e.shiftKey&&document.activeElement===close){e.preventDefault();license.focus();}
  if(!e.shiftKey&&document.activeElement===license){e.preventDefault();close.focus();}
 };
 dialog.onclose=()=>{
  if(dialog.open)return;
  scheme.removeEventListener('change',paint);
  dialog.onclose=null;
  button.focus({preventScroll:true});
 };
 dialog.showModal();
}
