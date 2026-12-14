import {routes} from '../src/scenic-roads.js';
import {avenueStrips} from '../src/avenue-strips.js';
import {gridCoordinates} from '../src/grid-position.js';
import {faceIndex} from './road-cut.mjs';

// Only the faces over which tyres or shoes can travel, in actual strip
// order. Omit vertical skirts and the interiors of the two bored tunnels.
export function cutAvenues(vertices,tris,apply=true,hit){
 const {add,cut}=faceIndex();
 function register(positions,coords,columns,r,resolution,breaks=[]){
   const {array:v,center:c,scale:k}=gridCoordinates(positions,resolution);
   const points=Array.from({length:v.length/3},(_,i)=>({
     x:c[0]+v[3*i]*k,y:c[1]+v[3*i+1]*k,z:c[2]+v[3*i+2]*k
   }));
   const surfaces=columns===2?[0]:columns===4?[1]:[1,3,5];
   for(let i=1;i<points.length/columns;i++){
     if(breaks.includes(i))continue;
     const s=coords[(i-1)*columns*3+1],t=coords[i*columns*3+1];
     if(s>=r.entry&&t<=r.exit)continue;
     for(const j of surfaces){
       const a=(i-1)*columns+j,b=a+1,d=a+columns;
       const meta=hit&&{route:r.id,s,t,side:j===1||j===5?Math.sign(coords[a*3]):0};
       add(points[a],points[b],points[d],meta);
       add(points[b],points[d],points[d+1],meta);
     }
   }
 }
 const {carriage,paving}=avenueStrips(register);
 for(const r of Object.values(routes)){
   carriage(r,r);
   if(r!==routes.qianUp)paving(r,r);
 }
 return cut(vertices,tris,apply,hit);
}
