// Japanese names are the network keys. Accent pairs are dusk and night.
export const landmarks=new Map([
 ['新今宮',[tsutenkaku,'#987384','#ad7187']],
 ['大阪城公園',[castle,'#497875','#387076']],
 ['大阪',[skyBuilding,'#68668d','#454c78']],
 ['京都',[kyotoTower,'#d7b5a7','#aaa6c4']],
 ['稲荷',[torii,'#b74e42','#a24444']],
 ['嵯峨嵐山',[togetsukyo,'#805567','#765472']],
 ['奈良',[pagoda,'#88434b','#663549']],
 ['元町',[portTower,'#bf5548','#b34551']],
 ['舞子',[akashi,'#b59aad','#757ca0']]
]);

const cache=new Map();
export function landmarkArt(station,theme,winter,snowCap){
 const entry=landmarks.get(station);
 if(!entry)return null;
 const night=theme.stars,key=station+night+winter;
 if(cache.has(key))return cache.get(key);
 const image=document.createElement('canvas');
 image.width=80;image.height=46;
 const g=image.getContext('2d');
 const fill=(x,y,w,h,c)=>{
  g.fillStyle=c;
  g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
 };
 function line(x,y,a,b,c,w=1){
  const n=Math.max(Math.abs(a-x),Math.abs(b-y),1);
  for(let i=0;i<=n;i++)fill(x+(a-x)*i/n,y+(b-y)*i/n,w,1,c);
 }
 const snow=(x,y,w)=>{if(winter)snowCap(x,y,w,1,fill);};
 entry[0]({fill,line,snow,ink:theme.near,shade:theme.far,lit:theme.win,
  accent:entry[night?2:1],wall:night?'#78769b':'#d7b29e',glass:night?'#6298a8':'#99839d'});
 cache.set(key,image);
 return image;
}

function tsutenkaku({fill,line,snow,ink,accent,lit,wall}){
 fill(39,2,2,10,ink);fill(39,2,2,2,lit);
 for(const s of [-1,1]){
  line(39+4*s,16,39+6*s,34,ink,2);
  line(39+6*s,34,39+14*s,45,ink,2);
  line(39+4*s,16,39+11*s,45,accent);
 }
 for(let i=0;i<3;i++){
  line(35,17+i*5,44,22+i*5,accent);
  line(44,17+i*5,35,22+i*5,accent);
 }
 fill(37,17,6,14,ink);
 for(let y=18;y<31;y+=3)fill(39,y,2,2,lit);
 for(const [y,w] of [[8,10],[12,18],[16,14],[33,22]]){
  fill(40-w/2,y,w,3,ink);fill(41-w/2,y+1,w-2,1,lit);snow(40-w/2,y,w);
 }
 fill(38,7,4,4,wall);fill(39,8,1,2,ink);
 fill(29,36,22,2,accent);fill(33,38,14,1,ink);
}

function eaves({fill,line,snow,ink,lit},y,w,c){
 const l=40-w/2;
 for(let i=0;i<4;i++)fill(l+9-3*i,y+i,w-18+6*i,1,c);
 fill(l,y+4,w,2,ink);
 for(const s of [-1,1]){
  const x=40+s*w/2;
  line(x-(s===1?1:0),y+2,x-4*s,y+4,ink);
  fill(x-(s===1?2:0),y+1,2,1,lit);
 }
 snow(l+4,y+4,w-8);
}
function castle(p){
 const {fill,line,snow,ink,accent,wall,lit}=p;
 for(let i=0;i<10;i++)fill(17-i,36+i,46+2*i,1,ink);
 for(let i=0;i<4;i++){
  const y=5+8*i,w=22+i*8;
  fill(44-w/2,y+4,w-8,6,wall);
  for(let x=46-w/2;x<35+w/2;x+=4)fill(x,y+6,2,3,ink);
  eaves(p,y,w,accent);
  if(i>0){
   for(let j=0;j<6;j++)fill(39-j,y-1+j,2+2*j,1,wall);
   line(32,y+4,39,y-2,accent,2);line(39,y-2,46,y+4,accent,2);
   fill(39,y+2,2,2,ink);
  }
 }
 fill(35,4,10,1,ink);snow(35,4,10);
 for(const x of [33,45])fill(x,2,2,3,lit);
}
function pagoda(p){
 const {fill,ink,accent,lit,shade}=p;
 fill(39,1,2,44,ink);
 for(let i=3;i<10;i+=2)fill(38,i,4,1,lit);
 for(let i=0;i<5;i++){
  const y=11+7*i,w=24+i*5;
  fill(33-i,y+3,14+i*2,6,accent);
  for(let x=35-i;x<46+i;x+=3)fill(x,y+5,1,2,lit);
  eaves(p,y,w,shade);
 }
}
function skyBuilding({fill,line,snow,ink,accent,glass,lit}){
 for(const x of [17,47]){
  fill(x,9,16,37,ink);fill(x+2,10,12,36,accent);
  for(let y=15;y<46;y+=3)for(let j=0;j<3;j++)
   fill(x+3+j*4,y,2,1,(j+y+x)%7<2?lit:glass);
 }
 fill(15,6,50,7,ink);fill(17,8,46,2,glass);
 fill(27,4,26,8,accent);fill(30,5,20,5,ink);
 fill(33,6,14,2,glass);snow(15,6,14);snow(51,6,14);snow(27,4,26);
 line(32,23,43,12,ink,2);line(35,24,46,13,lit);
 fill(32,30,16,2,accent);
}
function kyotoTower({fill,snow,ink,accent,lit}){
 fill(39,1,2,14,ink);
 for(let i=2;i<13;i+=4)fill(38,i,4,2,lit);
 for(let i=0;i<25;i++){
  const r=2+Math.floor(10*(i/24)**3);
  fill(40-r,16+i,2*r,1,accent);
 }
 fill(35,11,10,8,accent);fill(32,13,16,4,ink);
 fill(33,14,14,1,lit);snow(32,13,16);
 fill(22,39,36,7,ink);snow(22,39,36);
 for(let x=24;x<57;x+=4)fill(x,41,2,2,lit);
}
function torii({fill,line,snow,ink,accent,lit}){
 for(const s of [-1,1]){
  const x=38+s*16;
  line(x,14,x+s*2,45,accent,5);
  fill(x+s*2,39,5,7,ink);
  fill(x-2,13,9,2,ink);
 }
 fill(15,20,50,3,accent);snow(15,20,50);
 fill(11,10,58,4,accent);fill(10,8,60,3,ink);snow(10,8,60);
 for(let i=0;i<3;i++)for(const x of [8-2*i,68+2*i])fill(x,7-i,4,4,ink);
 fill(37,12,6,10,ink);fill(39,14,2,6,lit);
}
function portTower({fill,line,snow,ink,accent,lit}){
 for(let i=0;i<7;i++){
  line(29+i*3,11,51-i*4,45,accent);
  line(32+i*3,11,53-i*4,45,accent);
 }
 for(let i=0;i<35;i++){
  const r=Math.round(Math.sqrt(17+((i-15)*.65)**2));
  for(const x of [39-r,39+r])fill(x,11+i,2,1,accent);
  if(i%5===0)fill(40-r,11+i,r*2,1,lit);
 }
 fill(28,5,24,7,accent);fill(29,7,22,3,ink);
 for(let x=30;x<51;x+=3)fill(x,8,2,1,lit);
 snow(28,5,24);
}
function akashi({fill,line,snow,accent,ink,lit}){
 for(const x of [14,60]){
  for(const dx of [0,5])fill(x+dx,6,2,40,accent);
  for(const y of [8,17,26,34])fill(x,y,7,2,accent);
  snow(x,6,7);fill(x,5,1,1,lit);
 }
 for(let x=0;x<80;x++){
  const y=x<17||x>63?7+Math.abs(Math.min(x,80-x)-17)*1.35:26-19*((x-40)/23)**2;
  fill(x,y,1,2,accent);
  if(x%4===0)line(x,Math.round(y),x,34,accent);
 }
 fill(0,34,80,4,ink);snow(0,34,80);
 for(let x=2;x<80;x+=5)fill(x,35,2,1,lit);
}
function togetsukyo({fill,line,snow,ink,shade,accent,lit,glass}){
 for(let x=0;x<80;x++){
  const y=Math.min(29,9+Math.abs(x-18)*.6,15+Math.abs(x-57)*.7);
  fill(x,y,1,35-y,shade);
  if(y<13)fill(x,y,1,2,accent);
 }
 snow(13,10,11);
 for(let x=3;x<80;x+=12){
  fill(x,33,3,13,ink);fill(x,35,1,9,accent);
  line(x,40,x-6,34,accent);line(x+2,40,x+8,34,accent);
  fill(x,25,2,7,accent);fill(x,25,2,1,lit);
 }
 fill(0,27,80,2,accent);fill(0,31,80,4,ink);snow(0,31,80);
 for(let x=0;x<76;x+=12){
  fill(x+5,42,6,1,glass);
  fill(x+8,44,5,1,shade);
 }
}
