import {approach} from './trails.js';
import {routes,streetName,junctions} from './scenic-roads.js';
import {angle,metres,clamp,primary} from './ground.js';

// Collapse roads into directed edges between surveyed junctions. A full
// district search fits in two tiny arrays. The same entrance on different
// levels requires an explicit connection, so no path jumps off a bridge.
const hops=junctions.map(j=>{
 const back=junctions.find(k=>j.r===k.other&&j.other===k.r&&j.at===k.stop&&j.stop===k.at);
 return {from:j,exit:junctions.indexOf(back)};
});
const n=hops.length,dist=new Float32Array(n),previous=new Int16Array(n),seen=new Uint8Array(n);
export function leg(r,s,t,force=0){
 if(!r.loop)return t-s;
 if(!force&&t<s&&s-t<5.5)return 0;
 return force===-1?(t-s-r.length)%r.length:(t-s+r.length)%r.length;
}
export function itinerary(at,goal){
 const start=at.road,end=goal.road;
 if(start===end)return [[start,at.s,goal.s]];
 let best=Infinity,last=-1;
 dist.fill(Infinity);seen.fill(0);previous.fill(-1);
 function branch(r,t,price,index,enter){
    // The Cangbai ramp only carries traffic onto the northbound
    // carriageway. Its far end cannot connect across the median.
    const north=index>=0&&junctions[index].other===routes.qianUp&&r===routes.crossing;
    const west=index>=0&&junctions[index].other===routes.cangWest&&r===routes.cangbai;
    if(r===end&&(!north||goal.s<=t)&&(!west||goal.s>=t)){
      const score=price+Math.abs(leg(r,t,goal.s));
      if(score<best){best=score;last=index;}
    }
    for(const j of r.junctions||[]){
      const h=junctions.indexOf(j),next=hops[h].exit;
      if(seen[next]||h===index||next<0)continue;
      if(r.oneWay&&j.at<t-.01||j.other.oneWay&&j.stop>0||north&&j.at>t||west&&j.at<t)continue;
      const l=leg(r,t,j.at);
      // Exiting the westbound flyover, keep following the near lane
      // towards Linjiang. The two curbs leave no space for a U-turn.
      if(index===-1&&r===routes.cangbai&&enter>0&&t>29&&l< -4)continue;
      if(j.other.oneWay&&l< -3.5&&
         (index>=0||l< -9||at.dir<0||at.side>-.1))continue;
      const penalty=index!==-1?0:at.fromRoad===j.other&&Math.abs(l)<11?340:
        enter&&l*enter< -5.2?30:0;
      const value=price+Math.abs(l)+penalty+3.35;
      if(value<dist[next]){dist[next]=value;previous[next]=index;}
    }
 }
 branch(start,at.s,0,-1,at.dir);
 for(let count=0;count<n;count++){
    let min=best,k=-1;
    for(let i=0;i<n;i++)if(!seen[i]&&dist[i]<min){min=dist[i];k=i;}
    if(k<0)break;
    seen[k]=1;
    const j=junctions[k];
    branch(j.r,j.at,min,k,0);
 }
 if(last<0)return null;
 const plan=[];
 let to=goal.s;
 for(let i=last;i>=0;i=previous[i]){
   const j=junctions[i];
   plan.push([j.r,j.at,to]);
   to=j.stop;
 }
 plan.push([start,at.s,to]);
 return plan.reverse();
}
const offset=(r,s,dir)=>{
   if(r.oneWay)return 0;
   const w=r.widthAt(s)*.5;
   return dir*(r.loop?.472:r.link||w<1.92?(w-.19)*.5:Math.min(w*.69,w-.497));
};
// A turn starts before the axes meet and finishes after them. Routing via
// both centreline ends produces a short backwards segment in right turns.
function lane(r,s,dir){
 s=r.loop?(s+r.length)%r.length:clamp(s,0,r.length);
 const p=r.sample(s,offset(r,s,dir));
 p.y+=.065;
 return p;
}
function curve(A,B){
 const p=lane(A.road,A.end-A.dir*A.exit,A.dir),q=lane(B.road,B.start+B.dir*B.entry,B.dir);
 const d=Math.hypot(q.x-p.x,q.z-p.z);
 const h=clamp(.422*d,.36,3.43),steps=Math.max(4,Math.ceil(d/.71));
 const points=[p];
 for(let i=1;i<steps;i++){
   const t=i/steps,v=1-t;
   const mix=t*t*(3-2*t),u=3*t*v*h;
   const x=p.x+(q.x-p.x)*mix+u*(v*p.fx*A.dir-t*q.fx*B.dir);
   const z=p.z+(q.z-p.z)*mix+u*(v*p.fz*A.dir-t*q.fz*B.dir);
   const level=p.y+(q.y-p.y)*mix;
   const at=primary(x,z,level),y=at&&Math.abs(at.h-level)<.18?at.h+.039:level;
   const a=points.at(-1),dx=x-a.x,dz=z-a.z,l=Math.hypot(dx,dz)||1;
   points.push({x,y,z,fx:dx/l,fz:dz/l,pitch:Math.atan2(y-a.y,l)});
 }
 points.push(q);
 return points;
}
function progress(arc,position){
 let score=Infinity,index=0;
 for(let j=1;j<arc.length;j++){
   const a=arc[j-1],b=arc[j],dx=b.x-a.x,dz=b.z-a.z;
   const t=clamp(((position.x-a.x)*dx+(position.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
   const d=(position.x-a.x-t*dx)**2+(position.z-a.z-t*dz)**2;
   if(d<score){score=d;index=j+(t>.83?1:0);}
 }
 return index;
}
export function planPath(a,goal,position,foot=false,force=0){
 if(!goal)return null;
 if(foot&&goal.trail){
   const access=approach(a,goal,position);
   if(access)return access;
 }
 const points=[{x:a.x,y:a.y+.036,z:a.z}],r=position?.road;
 const plan=goal.drop||!r||!goal.road||foot?null:itinerary(position,goal);
 let next=null,range=0,guide=goal;
 function add(p){
   const q=points.at(-1);
   const d=metres(p.x-q.x,p.z-q.z,p.y-q.y);
   if(d<.025)return;
   if(range<21&&range+d>=21)guide=p;
   range+=d;points.push(p);
 }
 if(plan){
   const stages=plan.map(([road,start,end],i)=>{
     const span=leg(road,start,end,plan.length===1?force:0);
     const dist=Math.abs(span);
     const dir=dist<3.7&&!i&&plan.length>1?(road.loop?1:position.dir||1):Math.sign(span)||position.dir||1;
     const length=!i&&!road.loop&&span*dir<0?0:dist;
     const entry=i?Math.min(3.73,dist*.44):0;
     const exit=i===plan.length-1?0:i?Math.min(3.55,dist*.44):3.55;
     return {road,start,end,dir,length,entry,exit};
   });
   // Once the car has reached the branch, project onto the outgoing lane
   // even if both road surfaces still claim the same patch of asphalt.
   const first=stages[0],second=stages[1];
   if(second&&!first.road.loop&&first.length<12){
     const junction=first.road.sample(first.end);
     const b=second.road.sample(second.start);
     const x=position.x-junction.x,z=position.z-junction.z;
     const along=(x*b.fx+z*b.fz)*second.dir;
     const toward=(b.fx*position.fx+b.fz*position.fz)*second.dir;
     if(along>1.6&&toward>.724&&Math.abs(x*b.fz-z*b.fx)<second.road.widthAt(second.start)*.5+.62){
       first.length=0;
       second.entry=Math.max(second.entry,Math.min(along,second.length-.1));
     }
   }
   for(let i=0;i<stages.length;i++){
     const stage=stages[i],{road,start,end,dir,length,entry,exit}=stage;
     const left=length-entry-exit;
     const N=Math.max(1,Math.ceil(left/3.16));
     for(let j=1;j<=N&&left>0;j++){
       const s=start+dir*(entry+left*j/N);
       if(goal.kerb&&i===stages.length-1){
         // Sweep gradually to a numbered kerb space. Ending at the
         // centreline first puts a 90 degree turn in the last two metres.
         const gap=left*(1.-j/N);
         if(gap<6.6){
           if(j===N){add(goal);continue;}
           const w=clamp(1.-gap/6.6,0,1),k=w*w*(3.-2.*w);
           const shift=offset(road,s,dir);
           const q=road.sample(s,shift+(goal.off-shift)*k);
           q.y+=.059;add(q);continue;
         }
       }
       add(lane(road,s,dir));
     }
     if(i===stages.length-1)break;
     const b=stages[i+1];
     const arc=curve(stage,b);
     const k=!i&&left<=0?progress(arc,position):1;
     if(!i){
       const change=angle(b.road.sample(b.start).heading+(b.dir<0?Math.PI:0)-road.sample(end).heading-(dir<0?Math.PI:0));
       const turn=Math.abs(change)<.225?'直行':Math.abs(change)>2.58?'掉头':change<0?'左转':'右转';
       const distance=range+Math.max(0,Math.min(3.55,length))*2.8;
       next={distance,turn,change,name:streetName(b.road,clamp(b.start+b.dir*8,0,b.road.length))};
     }
     for(let j=k;j<arc.length;j++)add(arc[j]);
   }
   if(position.dir&&first.length>5.2&&first.dir!==position.dir){
      next={distance:0,turn:'掉头',change:Math.PI,name:streetName(r,position.s)};
   }
   if(points.length===1||goal.parking)add(goal);
 }else{
   points.push(goal);range=metres(a.x-goal.x,a.z-goal.z,a.y-goal.y);
 }
 return {points,distance:range,direct:!plan,guide,next};
}
