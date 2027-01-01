// node --test scripts/test-route-progress.mjs (Node 22)
import test from 'node:test';
import assert from 'node:assert/strict';
import route from '../route.json' with {type:'json'};
import {prepareRoute} from '../route-map.js';

const {steps,stats}=route;
const {progress}=prepareRoute(route);

test('zero and one pass both place the marker at the origin',()=>{
 for(const stationCount of [0,1]){
  assert.deepEqual(progress(stationCount),{
   stationCount,visited:stationCount,covered:149,current:steps[0],lap:1,reverse:false,distance:0,total:stats.lengthMeters
  });
 }
});

test('each visit advances the count and follows the track through both turns',()=>{
 const visits=new Set();
 let previous=0,count=1;
 for(let lap=1;lap<=4;lap++){
  const reverse=lap%2===0;
  const path=reverse?steps.toReversed():steps;
  visits.add(path[0].ja);
  for(const step of path.slice(1)){
   const run=progress(++count);
   assert.equal(run.stationCount,count);
   assert.equal(run.current,step);
   assert.equal(run.lap,lap);
   assert.equal(run.reverse,reverse);
   assert.ok(run.distance>previous);
   assert.equal(run.distance-previous,
    progress(step.index+(reverse?2:1)).distance-progress(step.index+(reverse?1:0)).distance);
   previous=run.distance;
   visits.add(step.ja);
   assert.equal(run.visited,visits.size);
   assert.equal(run.covered,149);
   assert.ok(run.visited<=run.covered);
  }
  assert.equal(visits.size,stats.covered);
  assert.equal(count,1+lap*(stats.covered+stats.revisits-1));
  assert.equal(previous,lap*stats.lengthMeters);
 }
 assert.equal(progress(25).distance,45375);
 assert.equal(progress(25).visited,25);
 assert.equal(progress(45).visited,44);
 assert.equal(progress(168).visited,149);
 assert.equal(progress(205).visited,149);
 assert.equal(progress(205).distance,396154,'return distance');
});

test('large counts retain the endpoint and direction without replaying laps',()=>{
 const laps=1000000,count=1+laps*(steps.length-1);
 assert.equal(progress(count).distance,laps*stats.lengthMeters);
 assert.equal(progress(count).current,steps[0]);
 assert.equal(progress(count+1).current,steps[1]);
 assert.equal(progress(count+1).lap,laps+1);
 assert.equal(progress(count+1).visited,149);
});

test('missing, empty, single-stop or truncated routes disable the map',()=>{
 for(const data of [null,{}, {...route,steps:[]},{...route,steps:[steps[0]]},
  {...route,geometry:{coordinates:route.geometry.coordinates.slice(0,-1)}}]){
  assert.equal(prepareRoute(data),null);
 }
});
