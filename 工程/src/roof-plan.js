import {inside} from './geography.js';

// Split a measured perimeter into connected runs on its dominant axes.
// Fit all rings together. A courtyard removes cells before the runs are
// joined, so a long wing cannot bridge a light well.
export function tiledHouse(p){
 return !p.roofProfile&&(p.roof==='pitched'||p.historical&&p.style!==4&&p.heightMeters<22);
}
export function roofPlan(p){
 let a=0,b=0,perimeter=0;
 for(const ring of p.rings)for(let j=0;j<ring.length;j++){
   const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length],length=Math.hypot(x-u,z-v);
   const angle=4*Math.atan2(z-v,x-u);
   a+=Math.cos(angle)*length;b+=Math.sin(angle)*length;perimeter+=length;
 }
 const angle=Math.atan2(b,a)/4,c=Math.cos(angle),s=Math.sin(angle);
 const local=([x,z])=>[(x-p.x)*c+(z-p.z)*s,(z-p.z)*c-(x-p.x)*s];
 const rings=p.rings.map(r=>r.map(local));
 const nodes=rings.flat();
 const axis=i=>{
   const values=nodes.map(pt=>pt[i]).sort((m,n)=>m-n),cuts=[];
   for(let j=0;j<values.length;){
     let k=j+1,sum=values[j];
     while(k<values.length&&values[k]-values[j]<.219)sum+=values[k++];
     cuts.push(sum/(k-j));j=k;
   }
   return cuts;
 };
 const X=axis(0),Z=axis(1);
 const frame={angle,X,Z,rings,rects:[],point:(u,v)=>[p.x+c*u-s*v,p.z+s*u+c*v]};
 if(Math.hypot(a,b)<.91*perimeter||X.length*Z.length>250)return frame;
 function strips(reverse){
   const x=reverse?Z:X,z=reverse?X:Z,rows=[];
   let score=0;
   for(let j=1;j<z.length;j++){
     const mid=(z[j]+z[j-1])*.5;
     let start;
     for(let i=1;i<=x.length;i++){
       const u=(x[i]+x[i-1])*.5;
       if(i<x.length&&rings.reduce((n,r)=>n+inside(r,reverse?mid:u,reverse?u:mid),0)===1){
         start??=x[i-1];continue;
       }
       if(start==null)continue;
       const last=rows.find(q=>q[0]===start&&q[1]===x[i-1]&&q[3]===z[j-1]);
       if(last)last[3]=z[j];
       else rows.push([start,x[i-1],z[j-1],z[j]]);
       start=undefined;
     }
   }
   for(const [u,v,l,h] of rows)score+=Math.min(v-u,h-l)<.412?20:1+(v-u+h-l)*.04;
   return {rects:reverse?rows.map(([u,v,l,h])=>[l,h,u,v]):rows,score};
 }
 const u=strips(false),v=strips(true),best=u.score<v.score?u:v;
 if(best.score<16)frame.rects=best.rects;
 return frame;
}
