import * as T from 'three';
import {riverwalks,qiansimenStepSegments,qianStages} from './river-route.js';
import {onParkWay} from './park-grid.js';
import {nearestWalk,bankDistance,inside,geo} from './geography.js';
import {coreHeight} from '../data/site-survey.js';
import {railDrop} from './twin-plan.js';
import {streetTrees} from './plantings.js';
import {seats,embankment} from './quay.js';

// Jiangbeizui's riverside boardwalk is on a different level from both the
// bridge and Beibin 1st Road. Keep each landing, the stair treads and the
// foot collider on the same longitudinal profile. Distances in scene units.
const path=riverwalks.qiansimenLanding;
const mix=(a,b,t)=>a+(b-a)*t;
function knot(i){
 const [x,y,z]=path[i];
 function normal(j){
   const [a,,b]=path[j-1],[c,,d]=path[j],l=Math.hypot(c-a,d-b);
   return [(d-b)/l,(a-c)/l];
 }
 const [a,b]=normal(Math.max(1,i)),[c,d]=normal(Math.min(i+1,path.length-1));
 const f=1/Math.max(1+a*c+b*d,.57);
 const at=j=>j<6?.486:j<25?.549:j<28?.82:j<=34?1.461:j<39?.882:.613;
 const {station}=qianStages[i],s=Math.floor(station),w=mix(at(s),at(s+1),station-s);
 return {x,y,z,nx:(a+c)*f,nz:(b+d)*f,w};
}
export function riverTrail({put,box,beam,mat,district}){
 const stone=mat('#787773'),cap=mat('#acaaa2'),iron=mat('#364443'),fence=mat('#666c66'),
       wood=mat('#915533'),bark=mat('#574938'),brass=mat('#ac7748'),
       led=mat('#ffe09f',{emissive:'#ffab5c',emissiveIntensity:1.26});
 const p=[],band=[],idx=[],nodes=path.map((_,i)=>knot(i));
 let seed=33171;
 const rnd=()=>((seed=seed*48271%2147483647)/2147483647);
 let distance=0;
 for(let j=1;j<path.length;j++){
   const {id:i,open}=qianStages[j];
   const a=nodes[j-1],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
   const run=Math.hypot(dx,dz),theta=Math.atan2(dx,dz);
   const width=t=>mix(a.w,b.w,t);
   const loc=(t,side,height=0,offset=0)=>{
     const d=(width(t)-offset)*side;
     return [a.x+dx*t+mix(a.nx,b.nx,t)*d,a.y+dy*t+height,a.z+dz*t+mix(a.nz,b.nz,t)*d];
   };
   // Corner mitres meet exactly. The bar positions and stone courses both
   // use walked distance, so a bend cannot restart their spacing.
   function strip(t,h,join){
     const k=p.length/3,w=width(t);
     for(const sign of [-1,1]){
       p.push(...loc(t,sign,h));
       band.push(distance+run*t,sign*w,-1-w);
     }
     if(join)idx.push(k-2,k-1,k,k,k-1,k+1);
   }
   const n=qiansimenStepSegments.has(j)?Math.max(1,Math.ceil(Math.abs(dy)/.061)):1;
   if(n>1){
     for(let j=0;j<n;j++){
       const t=j/n,u=(j+1)/n;
       district.treads.face(loc(t,-1),loc(u,-1),loc(u,1),loc(t,1),a.y+dy*(t+u)*.5);
       strip(j/n,dy/(2*n),j);
       strip((j+1)/n,-dy/(2*n),true);
     }
   }else{strip(0,0,false);strip(1,0,true);}
   // Slab and fascia under the tessellated upper face. The last landing
   // overlaps the wider apron beside the Grand Theatre.
   const base=n>1?.218:.191;
   for(const side of [-1,1]){
     const k=p.length/3;
     for(const [t,h] of [[0,0],[0,-base],[1,0],[1,-base]]){
       p.push(...loc(t,side,h));band.push(distance+run*t,h,1);
     }
     idx.push(k,k+1,k+2,k+2,k+1,k+3);
     const rail=(t,h=0,off=.057)=>loc(t,side,h,off);
     beam(rail(0,-.143),rail(1,-.143),.072,stone);
     if(side>0&&open)continue;
     const stop=side>0&&qianStages[j+1]?.open;
     for(const [h,g,m] of [[.034,.062,cap],[.123,.017,fence],[.209,.016,fence],[.281,.016,fence],[.364,.036,wood]]){
       beam(rail(0,h),rail(1,h),g,m);
     }
     const l=Math.max(1,Math.ceil((run+Math.abs(b.w-a.w))/.78));
     for(let k=0;k<l+(stop?1:0);k++){
       const t=k/l;
       box(.032,.348,.042,iron,...rail(t,.191),theta);
       box(.046,.048,.063,brass,...rail(t,.309),theta);
     }
     const [,ya]=rail(0),[,yb]=rail(1);
     if(i>1&&j<path.length-1){
       // A bounding box covering the entire sloping handrail used to
       // reach through the motor ramp passing over its lower end.
       const pieces=Math.max(1,Math.ceil(Math.abs(yb-ya)/.39));
       for(let k=0;k<pieces;k++){
         const u=k/pieces,v=(k+1)/pieces;
         const wall=[rail(u,0,.018),rail(u,0,.057),rail(v,0,.057),rail(v,0,.018)];
         const low=Math.min(wall[0][1],wall[2][1]),high=Math.max(wall[0][1],wall[2][1]);
         district.polygon([wall.map(([x,,z])=>[x,z])],low-.065,high+.52);
       }
     }
     if(j===path.length-1)box(.032,.373,.042,iron,...rail(1,.185),theta);
     for(let d=Math.floor((distance+3.6)/7.2)*7.2+3.6;d<distance+run;d+=7.2){
       const t=(d-distance)/run;
       if(i<6||(Math.floor(d/7.2)%2?1:-1)!==side)continue;
       box(.064,.401,.083,iron,...rail(t,.185),theta);
       box(.079,.056,.09,led,...rail(t,.293),theta);
       if(side>0||run<4.48||i===11||i===12)continue;
       const h=1.45;
       box(.041,h,.042,iron,...rail(t,h*.5),theta);
       box(.154,.036,.136,brass,...rail(t,h-.014),theta);
       box(.089,.176,.084,led,...rail(t,h+.083),theta);
       box(.157,.051,.143,iron,...rail(t,h+.191),theta);
     }
   }
   const sub=Math.ceil(run/1.49);
   for(let j=0;j<sub;j++){
     const t=j/sub,u=(j+1)/sub,w=width((t+u)*.5);
     district.path([loc(t,0),loc(u,0)],w*2-.157,true);
   }
   const k=p.length/3;
   for(const t of [0,1])for(const r of [-1,1]){
     p.push(...loc(t,r,-base));band.push(distance+run*t,r*width(t),1);
   }
   idx.push(k,k+1,k+2,k+2,k+1,k+3);
   // Paired posts in the park. Clear both Beibin traffic lanes and
   // underpass approaches, where the longer beam carries the stair flight.
   const supports=Math.ceil(run/5.43);
   if(run>1.7&&i!==11&&i!==12)for(let j=1;j<=supports;j++){
     const t=(j-.31)/supports;
     const [x,y,z]=loc(t,0);
     if(i<3&&t<.41||i===13&&z>244.15)continue;
     const w=width(t);
     const ground=district.soil.height(x,z)??-.729;
     if(y-ground<.249)continue;
     box(w*1.9,.13,.229,stone,x,y-base-.049,z,theta);
     for(const side of w>.7?[-1,1]:[0]){
       const d=w*.632*side;
       const px=x+dz/run*d,pz=z-dx/run*d;
       // The return crosses the roof of the metro entrance. Rest
       // the short pier on it, never drive a post into a track.
       const floor=i===5&&Math.abs(t-.5)<.231?coreHeight(27.25)-railDrop+2.098:
           (district.soil.height(px,pz)??-.729)-.22;
       const h=y-floor-base;
       if(h<.17)continue;
       box(.19,h,.196,stone,px,floor+h*.5,pz,theta);
       box(.33,.25,.34,cap,px,floor+.247,pz,theta);
       district.block(px,pz,.164,.164,floor,y-base);
     }
   }
   if(i===5){
     // Span the two galleries between the short transverse bearings.
     for(const sign of [-1,1])beam(loc(0,sign,-.262,.175),loc(1,sign,-.262,.175),.157,stone);
   }
   if(i>=10&&i<=13){
     for(const sign of [-1,1]){
       beam(loc(0,sign,-base-.021,.177),loc(1,sign,-base-.021,.177),.109,stone);
     }
   }
   if([29,30,32,33,34].includes(i))for(const k of [-1,1]){
     const t=.51+k*.541/run;
     const [x,y,z]=loc(t,-1,0,.406);
     seating(x,y,z,theta+Math.PI*.5);
   }
   distance+=run;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('band',new T.Float32BufferAttribute(band,3));g.setIndex(idx);
 const strip=put(new T.Mesh(g,embankment()),0,0,0);
 strip.userData.noMerge=true;
 function seating(x,y,z,yaw){
   const sn=Math.sin(yaw),cs=Math.cos(yaw);
   const at=(u,d,h=0)=>[x+u*cs+d*sn,y+h,z-u*sn+d*cs];
   for(const u of [-.32,.32]){
     beam(at(u,-.125,.014),at(u,.124,.014),.044,iron);
     beam(at(u,.091,.021),at(u,.107,.164),.034,iron);
     beam(at(u,-.081,.015),at(u,-.153,.35),.035,iron);
     beam(at(u,.11,.137),at(u,-.102,.137),.034,iron);
   }
   for(let j=0;j<5;j++)box(.873,.026,.037,j===2?bark:wood,...at(0,.099-j*.043,.165),yaw);
   for(let j=0;j<3;j++)box(.873,.049,.029,j===1?bark:wood,...at(0,-.093-j*.012,.235+j*.056),yaw).rotateX(-.186);
   const shape=[at(-.433,-.137),at(-.433,.117),at(.433,.117),at(.433,-.137)];
   district.polygon([shape.map(([x,,z])=>[x,z])],y-.055,y+.404);
   seats.push({x,y,z,yaw,place:'江北嘴'});
 }
 plantRiverside();
 function plantRiverside(){
   // Thin out the river-facing side, keeping the view across to Yuzhong
   // open. Varied crowns and short clumps break up the exposed foreshore.
   for(let i=18;i<path.length;i++){
     const a=nodes[i-1],b=nodes[i],dx=b.x-a.x,dz=b.z-a.z;
     const run=Math.hypot(dx,dz);
     for(const d of [-1,1])for(let s=.46;s<run;s+=.542+rnd()*.744){
       const t=s/run,off=d*(2.03+rnd()*(d===-1?9.92:4.21));
       const x=a.x+t*dx+off*dz/run,z=a.z+t*dz-off*dx/run;
       if(!inside(geo.lands.jiangbei,x,z)||bankDistance(x,z)<.822||z>242||nearestWalk(x,z).distance<1.936)continue;
       const y=district.soil.height(x,z);
       if(!(y>.23)||onParkWay(x,z,.79))continue;
       const tree=d<0&&rnd()>.74,wide=tree?1.17+rnd()*.926:.239+rnd()*.692;
       if(d===1&&rnd()<.357)continue;
       const h=tree?1.619+wide*.78:wide*.354;
       if(!streetTrees.push({x,y:y+h,z,rx:wide,ry:wide*(tree?.931:.637),rz:wide*.821}))continue;
       if(tree){
         const z2=z+rnd()*.21;
         beam([x,y-.311,z],[x,y+h,z2],.107,bark);
         for(const j of [-1,1])beam([x,y+.41*h,z],[x+.47*j,y+h*.91,z2+j*.29],.058,bark);
         district.block(x,z,.092,.092,y,y+h);
       }
     }
   }
 }
}
