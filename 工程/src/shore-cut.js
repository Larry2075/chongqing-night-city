import {rise,lerp} from './bank.js';

// At Dongshuimen the two northbound lanes leave the hillside carriageway,
// pass beneath the pair of tunnel approaches and rejoin farther north.
// Use the real riverside way (754858721) between the two playable tapers.
export const slipStart=1466.5,slipEnd=1355.45;
export function bankLanding(id,p,r){
 const at=(s,u)=>{
   const a=r.sample(s,u);
   return [a.x,a.y+.009,a.z];
 };
 if(id===754858721){
   // Stay flush until the ramp is clear of the through carriageway.
   for(let i=39;i<=46;i++){
     const s=r.nearest(p[i][0],p[i][2]);
     const k=Math.max(0,(s-slipEnd)/15.20);
     p[i]=at(Math.max(s,slipEnd),-1.26-2.821*k*k);
   }
   // The rest of the paired trace is hidden below the main street.
   // Keep even that last joint on the correct running lane.
   for(let i=47;i<=55;i++)p[i]=at(r.nearest(p[i][0],p[i][2]),-1.26);
   p.splice(0,1,...[[slipStart,-1.26],[1464.3,-1.493],[1462.46,-2.16],
      [1460.69,-3.013],[1459.48,-3.653]].map(a=>at(...a)));
 }
 if(id===407993742){
   const end=p.at(-1);
   end[1]=r.sample(r.nearest(end[0],end[2])).y+.012;
   p.splice(0,p.length,...[[1463.64,-1.26],[1460.41,-1.569],[1457.33,-2.153]].map(a=>at(...a)),end);
 }
 if(id===176330532||id===407993740){
   // Bring the southbound ramp in along the bank-side lanes. The two
   // short links used to direct drivers across the opposing inner lane.
   for(const q of p){
     if(q[2]>-203.23)continue;
     const s=r.nearest(q[0],q[2]);
     const u=lerp(-2.724+.162*(s-1435),1.26,rise(1437.75,1459.12,s));
     const [x,y,z]=at(s,u);q[0]=x;q[1]=y;q[2]=z;
   }
 }
}
export function slipPath(roads,sampler){
 const points=roads.find(r=>r.sourcewayId===754858721).path.points.slice(0,51);
 const path=sampler(points);
 path.compact();
 const scratch={p:[0,0,0]};
 return (station,lane,q)=>{
   const d=(slipStart-station)/(slipStart-slipEnd);
   const {p,yaw,pitch}=path.sample(d*path.length,scratch);
   const fx=Math.cos(yaw),fz=-Math.sin(yaw);
   const u=(lane?1:-1)*(.594+.036*(1-rise(0,.047,Math.min(d,1-d))));
   q.x=p[0]+u*fz;q.z=p[2]-u*fx;q.y=p[1];
   q.pitch=pitch;q.heading=Math.atan2(fx,fz);q.fx=fx;q.fz=fz;
 };
}
