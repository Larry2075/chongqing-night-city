import {network,onRing,insideRing} from './ring-contact.js';

// The second lane is offset in the actual cross section. At a fork the
// edge can retreat or flare, so a normal from the design axis won't do.
export function ringLane(){
 const {length}=network.ring;
 const left={},centre={},right={};
 const lane=(s,out)=>onRing('ring',(s+length)%length,out,.46);
 function sample(s,out={p:[]}){
   const a=lane(s-.482,left),b=lane(s+.482,right),q=lane(s,centre);
   out.p[0]=q.x;out.p[2]=q.z;
   out.p[1]=insideRing(q.x,q.z,q.y)??q.y-.006;
   out.yaw=Math.atan2(a.z-b.z,b.x-a.x);
   out.pitch=Math.atan2(b.y-a.y,Math.hypot(a.x-b.x,a.z-b.z));
   return out;
 }
 return {length,sample};
}
