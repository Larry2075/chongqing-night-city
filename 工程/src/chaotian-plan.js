import {bores} from '../data/tunnel-axes.js';
import {curve,grade} from './ring-plan.js';

// The two two-lane tubes link Huguang Guild Hall to the Jialing bank.
// Elevations are inferred. The upper road (Chaoqian) and the lower river
// walk cross at identical xz positions and must keep separate clearances.
export const passageWidth=1.501;
const southern=[13.272,13.604],northern=[6.734,6.713];
export const arteries=[
 {id:59146740,sign:1,to:'嘉滨路',before:[407993742,176330529,407993744],after:[176330524]},
 {id:176330527,sign:-1,to:'长滨路',before:[672167677],after:[407993746,176330532,407993740]}
];

// Both drawings use increasing station towards the Jialing, irrespective
// of traffic. Ease the last seven units into the viaduct tangents.
export function passage(index){
 const road=arteries[index],raw=bores[road.id];
 const trace=road.sign>0?raw:raw.slice().reverse();
 const axis=curve(trace,74);
 const l=axis.l,origin=trace.at(-1);
 const delta=index?[-1.635,1.034]:[-1.511,.829],norm=Math.hypot(...delta);
 const last=axis.at(l-1),roll=delta.map((v,i)=>v/norm-(origin[i]-last[i]));
 const pos=s=>{
   const d=l-s,p=axis.at(s);
   if(d<7)for(let i=0;i<2;i++)p[i]-=roll[i]*d*(1-Math.max(0,d)/7)**2;
   return p;
 };
 const profile=[[0,southern[index],.008],[29,southern[index]-.512],
   [l-28,northern[index]+.692],[l,northern[index],-.007]];
 const frame=s=>{
   const [x,z]=pos(s),a=pos(s-.16),b=pos(s+.16),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   const fx=dx/len,fz=dz/len,y=grade(profile,s);
   return {s,x,y,z,fx,fz,at:(u,h=0,v=0)=>[x+u*fz+v*fx,y+h,z-u*fx+v*fz]};
 };
 const stations=[0,.454,1.34];
 // Fewer vertices in the long straight bore. Small rings at each portal
 // preserve both the curve and the short transition to the adjoining road.
 const n=Math.ceil((l-22)/3.63);
 for(let i=0;i<n;i++)stations.push(3+(l-24)*i/n);
 for(let i=0;i<12;i++)stations.push(l-21+1.25*i);
 for(let i=0;i<=12;i++)stations.push(l-6+.5*i);
 return {...road,index,l,frame,rows:stations.map(frame)};
}
export function riverApproach(id,p){
 if(id!==407993744&&id!==407993746)return;
 const i=+(id===407993746),points=i?p.slice().reverse():p;
 const d=[0];
 for(let k=1;k<p.length;k++){
   const [x,,z]=points[k-1],[a,,b]=points[k];
   d.push(d[k-1]+Math.hypot(x-a,z-b));
 }
 // Preserve the original landing over the pedestrian stair. Blend the
 // steep last run into the shallow grade through the hill.
 const keys=[[0,points[0][1],.071],[12,i?12.248:11.577],[d.at(-1),southern[i],.008]];
 for(let k=1;k<p.length;k++)points[k][1]=grade(keys,d[k]);
}
export function riverGates(){
 const gates=[];
 for(let i=0;i<2;i++){
   const p=passage(i);
   for(const north of [false,true]){
     const f=p.frame(north?p.l:0),dir=north?-1:1;
     const {x,y,z}=f,fx=f.fx*dir,fz=f.fz*dir;
     gates.push({x,y,z,fx,fz,north,dir,index:i,sign:p.sign,
       at:(u,h=0,s=0)=>[x+u*fz+fx*s,y+h,z-u*fx+fz*s]});
   }
 }
 return gates;
}

// Where Mianhua Street curls back over the river walk, its retaining wall
// sits on the cut-and-cover box, not on the footpath below the box.
export function vaultSeat(bores,x,z){
 let y=-Infinity;
 for(const r of bores){
   const rows=r.rows;
   for(let i=rows.length-1;i>0&&rows[i].s>r.l-32;i--){
     const b=rows[i],a=rows[i-1],dx=b.x-a.x,dz=b.z-a.z;
     const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
     if((x-a.x-t*dx)**2+(z-a.z-t*dz)**2<2.014**2)
       y=Math.max(y,a.y+(b.y-a.y)*t+2.263);
   }
 }
 return y;
}
