import {buildNetwork,generateRoute} from './route-generator.js';

let network;
self.onmessage=({data})=>{
 if(data.source){
  network=buildNetwork(data.source);
  return;
 }
 if(!network)return self.postMessage(null);
 let seed=data.seed;
 let route=generateRoute(network,seed);
 // A restart must be distinguishable even when two seeds pick the same origin.
 while(route.steps[0].ja===data.previous){
  seed=(seed+1)>>>0;
  route=generateRoute(network,seed);
 }
 self.postMessage(route);
};
