import {approachTubes} from '../src/duishan-plan.js';
import {rise,lerp} from '../src/bank.js';

export function seedDuishan(add){
 for(const {frame,inner,exit,length} of approachTubes()){
   for(const [portal,s] of [[inner,1],[exit,-1]]){
     for(const w of [-16,-13,-10,-8,-6,-4.5,-3,-1.75,-1,-.24,.07,.58,1.31,1.73,2.1,2.59,3.38,5,8,12,17]){
       const d=portal+s*w;
       if(d<-.5||d>length+.33)continue;
       const row=frame(d);
       for(const u of [-2.42,-1.527,-1.25,-1.11,-.964,-.47,0,.47,.964,1.11,1.25,1.527,2.42]){
         const [x,,z]=row.at(u);add(x,z);
       }
     }
   }
 }
}
// A cut-and-cover transition. Above the middle section the original
// hillside and streets remain intact, including their walkable surface.
export function shapeDuishan(vertices){
 for(const {rows,inner,exit,length} of approachTubes()){
   for(const p of vertices){
     if(p.x< -323||p.x> -194||p.z<864||p.z>898)continue;
     let best=3,y,d;
     for(let j=1;j<rows.length;j++){
       const a=rows[j-1],b=rows[j];
       if(a.d>inner+23&&b.d<exit-22)continue;
       const dx=b.x-a.x,dz=b.z-a.z;
       const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
       const l=Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);
       if(l<best){best=l;y=lerp(a.y,b.y,t);d=lerp(a.d,b.d,t);}
     }
     if(d===undefined)continue;
     const t=Math.min(d-inner,exit-d),edge=d>exit-11?1.56:2.532;
     const weight=rise(edge,1.092,best)*rise(20,6,t);
     if(weight<=0)continue;
     const lower=Math.min(p.y,y-.202),upper=Math.max(p.y,y+2.114);
     const lip=lerp(lower,upper,rise(.5,2.16,t));
     p.y=Math.round(128*lerp(p.y,lip,weight))/128;
     if(t<1)p.c=0;
   }
 }
}
