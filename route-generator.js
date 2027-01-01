import {prepareRoute} from './route-map.js';

// One undirected graph, keyed by the original station names. The reference
// walk supplies most shapes, including some traversed in both directions.
export function buildNetwork(data){
 if(!prepareRoute(data)||!Array.isArray(data.links))return null;
 const stations=new Map(data.steps.map(s=>[s.ja,{ja:s.ja,en:s.en,coordinates:s.coordinates}]));
 const names=[...stations.keys()].sort(),n=names.length;
 const graph=names.map(()=>new Map()),edges=[];
 function add(a,b,line,points){
  const i=names.indexOf(a),j=names.indexOf(b);
  if(graph[i].has(j))return;
  graph[i].set(j,{line,points});
  graph[j].set(i,{line,points:points.toReversed()});
  edges.push({i,j,points});
 }
 for(let i=1;i<data.steps.length;i++){
  const a=data.steps[i-1],b=data.steps[i];
  add(a.ja,b.ja,b.line,data.geometry.coordinates.slice(a.point,b.point+1));
 }
 for(const {a,b,line,points} of data.links)add(a,b,line,points);

 // Breadth-first searches give the fewest hops between every pair. Keep
 // the first hop as well so every shortcut expands to real rail segments.
 const distance=[],next=[];
 for(let i=0;i<n;i++){
  const hops=new Uint16Array(n),first=new Uint16Array(n),queue=[i];
  for(const a of queue){
   for(const b of graph[a].keys()){
    if(b===i||hops[b])continue;
    hops[b]=hops[a]+1;
    first[b]=a===i?b:first[a];
    queue.push(b);
   }
  }
  distance.push(hops);
  next.push(first);
 }
 return {data,names,stations,graph,edges,distance,next};
}

// Mulberry32 keeps route choices independent of animation and quiz randomness.
function randomFor(seed){
 return ()=>{
  seed=(seed+0x6d2b79f5)>>>0;
  let x=Math.imul(seed^(seed>>>15),seed|1);
  x^=x+Math.imul(x^(x>>>7),x|61);
  return ((x^(x>>>14))>>>0)/4294967296;
 };
}

function walk({names,distance,next},random){
 const n=names.length,start=Math.floor(random()*n);
 let best;
 for(let attempt=0;attempt<8;attempt++){
  const order=[start],remaining=new Set(names.keys());
  remaining.delete(start);
  while(remaining.size){
   const from=distance[order.at(-1)];
   let nearest=n,ties=0,choice;
   for(const b of remaining){
    if(from[b]<nearest){nearest=from[b];ties=0;}
    // Reservoir sampling chooses uniformly among equally close stations.
    if(from[b]===nearest){
     ties++;
     if(random()*ties<1)choice=b;
    }
   }
   order.push(choice);
   remaining.delete(choice);
  }
  // Open 2-opt. Keep the random start fixed, let the finish move.
  for(;;){
   let gain=0,left,right;
   for(let i=1;i<n-1;i++){
    const a=distance[order[i-1]],b=distance[order[i]];
    for(let j=i+1;j<n;j++){
     const c=order[j],d=order[j+1];
     const saved=a[order[i]]-a[c]+(j+1<n?distance[c][d]-b[d]:0);
     if(saved>gain){gain=saved;left=i;right=j;}
    }
   }
   if(!gain)break;
   order.splice(left,right-left+1,...order.slice(left,right+1).reverse());
  }
  const path=[start];
  for(const b of order.slice(1)){
   while(path.at(-1)!==b)path.push(next[path.at(-1)][b]);
  }
  if(!best||path.length<best.length)best=path;
 }
 return best;
}

export function generateRoute(network,seed){
 const {data,names,stations,graph,edges}=network;
 const path=walk(network,randomFor(seed));
 const seen=new Set(),used=new Set(),coordinates=[stations.get(names[path[0]]).coordinates];
 const steps=path.map((id,index)=>{
  const station=stations.get(names[id]);
  const edge=index?graph[path[index-1]].get(id):graph[id].get(path[1]);
  if(index){
   used.add(edge);
   coordinates.push(...edge.points.slice(1));
  }
  const revisit=seen.has(id);
  seen.add(id);
  return {...station,index,line:edge.line,revisit,point:coordinates.length-1};
 });
 const unused=edges.filter(({i,j})=>!used.has(graph[i].get(j))&&!used.has(graph[j].get(i)))
                   .map(edge=>edge.points);
 const stats={covered:seen.size,total:names.length,revisits:path.length-seen.size};
 const route={seed,steps,stats,unused,geometry:{type:'LineString',coordinates},
              cities:data.cities,credit:data.credit,closed:false,continuation:'reverse'};
 stats.lengthMeters=prepareRoute(route).progress(0).total;
 return route;
}
