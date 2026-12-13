import {kuixingLevel as y,kuixingLane} from './linjiang.js';

export const towers=[-190.88,-175.49];
export const southEdge=x=>-46.104+(x+190.88)*.015,
             northEdge=x=>-38.4+(x+200.37)*.02189;
export const kLift={id:'kuixing',x:-183.11,z:-38.88,low:kuixingLane+.072,high:y,
   name:'临江门 · 魁星楼观景梯',highLabel:'空中广场',lowLabel:'嘉滨路'};
export function crossing(x,t){
 const z=southEdge(x)-.093+(northEdge(x)-southEdge(x)+.28)*t;
 return [x,y+.238*(4*t*(1-t)),z];
}
export const skyBridges=towers.map(x=>Array.from({length:17},(_,i)=>crossing(x,i/16)));
const point=([x,y,z])=>({x,y,z});
export const galleryTrail=[
 [-182.14,29.52,-101.71],[-182.14,y,-96.2],[-182.14,y,-80.6],
 [-183.2,y,-69],[-188.55,y,-61.84],[-190.88,y,-56.71],
 ...skyBridges[0].slice(0,9)
].map(point);
export const galleryLoop=[
 ...skyBridges[0],[-190.88,y,-36.251],[-175.49,y,-35.99],
 ...[...skyBridges[1]].reverse(),[-175.49,y,-47.61],[-190.88,y,-47.81],skyBridges[0][0]
].map(point);


// Parallel spaces beside the lower wall. Reuse the ordinary vehicle LOD
// pool for these, but leave the lift landing and garage throat unobstructed.
export const parkingBays=[[-195.2],[-192.93],[-190.65],[-186.88],[-184.59],[-181.48],[-178.88],[-176.63],[-172.54],[-170.36],
    [-191.53,1],[-189.34,1],[-177.28,1],[-174.95,1]].map(([x,north])=>({
      x,y:kuixingLane+.055,z:north?northEdge(x)-1.236:southEdge(x)+2.128,
      yaw:north?Math.PI-.022:-.015
    }));
