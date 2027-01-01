import test from 'node:test';
import assert from 'node:assert/strict';
import source from '../route.json' with {type:'json'};
import {buildNetwork,generateRoute} from '../route-generator.js';
import {prepareRoute} from '../route-map.js';

const network=buildNetwork(source);
const stations=new Map(source.steps.map(s=>[s.ja,s]));
const parts=new Map();
function link(a,b,line,points){
 parts.set(a+'-'+b,{line,points});
 parts.set(b+'-'+a,{line,points:points.toReversed()});
}
for(let i=1;i<source.steps.length;i++){
 const a=source.steps[i-1],b=source.steps[i];
 link(a.ja,b.ja,b.line,source.geometry.coordinates.slice(a.point,b.point+1));
}
for(const {a,b,line,points} of source.links)link(a,b,line,points);

test('a saved seed reproduces the same route across restarts',()=>{
 const first=generateRoute(network,0xffffffff);
 generateRoute(network,0);
 assert.deepEqual(generateRoute(network,first.seed),first);
 assert.equal(buildNetwork(null),null);
 assert.equal(buildNetwork({...source,links:null}),null);
});

test('200 seeded routes cover the network and follow the verified rail shapes',()=>{
 assert.equal(stations.size,149);
 assert.equal(parts.size,308);
 const starts=new Set(),walks=new Set(),samples=[];
 for(let seed=0;seed<200;seed++){
  const start=performance.now();
  const route=generateRoute(network,seed);
  const ms=performance.now()-start;
  const {steps,geometry,stats}=route;
  assert.equal(route.seed,seed);
  const seen=new Set(),unused=new Map(parts);
  let meters=0;
  for(const [i,s] of steps.entries()){
   const station=stations.get(s.ja);
   assert.equal(s.en,station.en);
   assert.deepEqual(s.coordinates,station.coordinates);
   assert.equal(s.index,i);
   assert.equal(s.revisit,seen.has(s.ja));
   seen.add(s.ja);
   if(!i)continue;
   const prev=steps[i-1],key=prev.ja+'-'+s.ja;
   const edge=parts.get(key);
   assert.ok(edge,key);
   assert.equal(s.line,edge.line);
   assert.deepEqual(geometry.coordinates.slice(prev.point,s.point+1),edge.points);
   unused.delete(key);
   unused.delete(s.ja+'-'+prev.ja);
   let leg=0;
   for(let j=1;j<edge.points.length;j++){
    const [x,y]=edge.points[j-1], [u,v]=edge.points[j],rad=Math.PI/180;
    const h=Math.sin((v-y)*rad/2)**2+Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((u-x)*rad/2)**2;
    leg+=12742000*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
   }
   meters+=Math.round(leg);
  }
  const shapes=new Set([...unused.values()].map(edge=>JSON.stringify(edge.points)));
  assert.equal(route.unused.length*2,unused.size);
  for(const points of route.unused){
   assert.ok(shapes.delete(JSON.stringify(points)));
   assert.ok(shapes.delete(JSON.stringify(points.toReversed())));
  }
  assert.equal(shapes.size,0);
  assert.equal(seen.size,149);
  assert.deepEqual(stats,{covered:149,total:149,revisits:steps.length-149,lengthMeters:meters});
  assert.ok(stats.revisits<=60);
  samples.push([seen.size,stats.revisits,meters/1000,ms]);
  starts.add(steps[0].ja);
  walks.add(steps.map(s=>s.ja).join('/'));
  const {progress}=prepareRoute(route),end=steps.length-1;
  for(const lap of [1,2,3,1000000]){
   const at=progress(1+end*lap),after=progress(2+end*lap);
   assert.equal(at.current,steps[lap%2?end:0]);
   assert.equal(at.distance,lap*meters);
   assert.equal(at.lap,lap);
   assert.equal(after.lap,lap+1);
   assert.equal(after.current,steps[lap%2?end-1:1]);
   assert.equal(after.visited,149);
  }
 }
 assert.ok(starts.size>=95&&walks.size>=150);
 console.log(starts.size,'origins,',walks.size,'distinct walks');
 for(const [i,label] of ['stations','revisits','km','ms'].entries()){
  const v=samples.map(row=>row[i]).sort((a,b)=>a-b);
  console.log(label,v[0],(v[99]+v[100])/2,v.at(-1));
 }
});
