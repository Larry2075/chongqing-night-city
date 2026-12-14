import {qiansimenX} from './river-route.js';
import {coreHeight} from '../data/site-survey.js';

function smooth(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
// Side is signed against the ONE continuous Huanghuayuan → Jiangbei →
// Qiansimen → tunnel → Dongshuimen highway. Only the shoulder opens.
// Keep the central reservation and the inaccessible outer edges intact.
export function mouth(s,q,side){
 if(s<410)return side>0?s>39&&s<71:s>50&&s<86;
 if(q.z>0)return q.z>185&&q.z<232;
 return q.x>269&&q.x<309;
}
export const northEdges=[184,190,196,202,208,214,220,226,232,238,244,250,256,262,267,270,273,276,279,282,285.3];
export const northTurn=s=>3.247+4.127*smooth(184,238,s)*smooth(285.3,267,s);
const drift=qiansimenX(1)-qiansimenX(0),norm=Math.hypot(1,drift);
export function walkway(s,side){
 const o=side*northTurn(s);
 return [qiansimenX(s)-o/norm,coreHeight(27.25)+.074,s+o*drift/norm];
}
export function medianOffset(r,x,z){
 const s=r.nearest(x,z),q=r.sample(s);
 return {s,q,o:(x-q.x)*q.fz-(z-q.z)*q.fx};
}
const links=new Set([345984418,345984424,39933918,43546530,176330525,533423647,533423652]);
// Fit the final merge to the wearing course, after the bridge solver.
// The far end retains its fitted junction level. Both rendered meshes
// and the wheel sampler consume this same profile.
export function landRamp(id,r,points,fit){
 if(!links.has(id))return;
 const row=points.map(([x,y,z],j)=>{
   if(fit)y=fit[j]/512;
   const {s,q,o}=medianOffset(r,x,z),target=q.y+.021;
   let t=0;
   if(id===345984418||id===345984424)t=smooth(250,217,q.z);
   if(id===39933918)t=smooth(14.11,5.36,Math.abs(o));
   if(id===43546530)t=smooth(13.86,5.32,Math.abs(o));
   if(id===176330525)t=smooth(31.1,53.1,s);
   if(id===533423647)t=smooth(278,288,q.x);
   if(id===533423652)y=Math.min(y,target+.098*Math.max(0,279-q.x));
   return Math.round((y+(target-y)*t)*512);
 });
 if(id===39933918||id===43546530)for(const dir of [-1,1]){
   for(let i=dir===1?1:row.length-2;i>=0&&i<row.length;i+=dir){
     const a=points[i],b=points[i-dir],d=Math.hypot(a[0]-b[0],a[2]-b[2]);
     row[i]=Math.max(row[i],row[i-dir]-Math.floor(.154*512*d));
   }
 }
 return row;
}
