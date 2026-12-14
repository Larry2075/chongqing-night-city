import {wallGarden} from './old-bank.js';
import {bridgePark} from './bridge-park.js';
import {fuxing,roadCrossing,parkEntry} from './fuxing-plan.js';
import {northSill,southSill,longmenSill} from './bridge-trails.js';
import {dongEast,dongWest,gateRoad,hallApproach,wallPaths} from './dong-plan.js';
import {routes} from './scenic-roads.js';
import {hallGate} from './guild-gate.js';
import {eastGate} from './east-gate.js';

// Surveyed footways, a cut-and-cover passage and a flight on the water
// side of Changbin Road. All heights are in the bridge coordinate system.
export function dongStairs(kit){
 const {district,box,beam,mat,civil}=kit;
 const iron=mat('#3b4241'),rail=mat('#90735b'),tile=mat('#8e8776'),
   teal=mat('#376564'),rock=mat('#746e64'),soot=mat('#454440'),cream=mat('#ddd5b8'),
   tread=[tile,mat('#837f76'),mat('#8f8679'),mat('#9b9485')],
   strip=mat('#efd192',{emissive:'#efaa57',emissiveIntensity:.674}),
   lamp=mat('#fff4df',{emissive:'#ffdcad',emissiveIntensity:1.386});
 function stair(path){
   const west=path===dongWest,wall=wallPaths.includes(path);
   for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],n=b[3]||0;
     const [x,y,z]=a,dx=b[0]-x,dz=b[2]-z,dy=b[1]-y,L=Math.hypot(dx,dz);
     const yaw=Math.atan2(-dz,dx),incline=Math.atan2(dy,L);
     const P=(t,h=0,k=0)=>[x+dx*t-dz*k/L,y+dy*t+h,z+dz*t+dx*k/L];
     const under=west&&i===10,bridge=west&&i>26,gate=west&&i===19;
     const w=under?1.374:gate?1.136:bridge?1.196:west?1.132:1.247;
     // Keep the same physical edge in both directions. A crosswalk has
     // no foot-only collision strip on top of the carriageway.
     if(west&&i===26)continue;
     if(path===fuxing&&roadCrossing(i)){
       const count=i===11?15:9;
       for(let j=0;j<count;j++){
         box(.148,.012,1.196,cream,...P((j+.5)/count,.016),yaw);
       }
       continue;
     }
     district.path([a,b],w-.112,true);
     const bar=(h,t,k,m,span=1,off=0)=>
       box(Math.hypot(L,dy)*span+.011,t,k,m,...P(.5+off,h),yaw).rotateZ(incline);
     bar(n?-.15:-.105,.188,w-.012,n?soot:rock);
     if(n){
       for(let j=0;j<n;j++){
         const t=(j+.5)/n,m=tread[(i+3*j+Math.floor(j/3))%4];
         const nose=-Math.sign(dy)*.47/n;
         box(L/n+.003,.139,w,m,...P(t,-.066),yaw);
         district.treads.box(...P(t,.0035),L/n+.003,w,yaw);
         district.treads.box(...P(t+nose,.0115-dy*nose),.016,w-.084,yaw);
         box(.016,.017,w-.084,j===0||j===n-1?strip:cream,...P(t+nose,.003-dy*nose),yaw);
       }
     }else{
       // Slabs and flush joints on level or gently inclined walks.
       const k=Math.ceil(L/.593);
       for(let j=0;j<k;j++){
         const t=(j+.5)/k;
         box(Math.hypot(L,dy)/k-.006,.056,w,tread[(j+2*i)&3],...P(t,-.028),yaw).rotateZ(incline);
       }
     }
     // Small load-bearing landing at a sharp turn. Never span the steps
     // themselves with a level slab.
     if(i<path.length-1&&!n&&(!west||i!==25)){
       const c=path[i+1],e=c[0]-b[0],f=c[2]-b[2],len=Math.hypot(e,f);
       if((dx*e+dz*f)/L/len<.812){
         box(w,.162,w,tile,...P(1,-.083),yaw);
         box(w*.963,.142,w*.973,soot,...P(1,-.209),yaw);
       }
     }
     // Check the actual terrain at each bearing seat. Use a wider
     // cross-head where a platform projects away from the riverbank.
     if(wall)continue;
     const supports=Math.ceil(L/(bridge?2.52:2.11));
     for(let j=0;j<supports;j++){
       const u=(j+.5)/supports,[X,Y,Z]=P(u),low=civil.soil(X,Z);
       if(low>Y-.139)continue;
       const h=Y-(n?.18:.133);
       box(.342,.203,w-.064,soot,X,h-.057,Z,yaw).rotateZ(incline);
       civil.column(X,Z,yaw,h-.086,.319,bridge?.46:.396,.334,w-.14,false,false);
     }
     if(under){
       // The roadway and the foot tunnel each own a collision layer.
       // Leave both right-angle turns open through the portal rebates.
       bar(1.206,.197,1.72,rock);
       const block=(k,half,lo,hi,margin)=>{
         const ring=[[margin,k-half],[1-margin,k-half],[1-margin,k+half],[margin,k+half]]
           .map(([t,o])=>{const [u,,v]=P(t,0,o);return [u,v];});
         district.polygon([ring],y+dy+lo,y+hi);
       };
       block(0,.821,1.112,1.285,.002);
       for(const s of [-1,1]){
         const m=.68/L;
         box(L-1.36,1.494,.18,rock,...P(.5,.492,s*.765),yaw).rotateZ(incline);
         block(s*.765,.09,-.237,1.15,m);
         for(const [h,t,M] of [[.112,.236,soot],[.236,.024,strip],[.41,.033,teal],[.985,.055,iron]]){
           beam(P(m,h,s*.66),P(1-m,h,s*.66),t,M);
         }
         for(let j=0;j<=9;j++){
           const t=m+(1-m*2)*j/9;
           box(.079,1.122,.056,soot,...P(t,.55,s*.648),yaw);
         }
         for(const t of [m,1-m]){
           box(.233,1.246,.268,tile,...P(t,.526,s*.777),yaw);
           box(.114,.832,.031,strip,...P(t,.565,s*.628),yaw);
         }
       }
       for(let j=0;j<=7;j++){
         const t=.074+.852*j/7;
         box(.146,.063,1.392,soot,...P(t,1.079),yaw);
         box(.074,.028,.794,lamp,...P(t,1.039),yaw);
       }
       // Fill the short space between tunnel roof and asphalt. Different
       // carriageways cross at different elevations.
       for(let j=0;j<12;j++){
         const t=(j+.5)/12,h=t<.34?1.759:t<.5?1.556:1.365;
         box(L/12+.012,h-1.259,1.713,soot,...P(t,(h+1.259)*.5),yaw);
       }
       continue;
     }
     if(path===hallApproach&&(i===1||i>2&&i!==7))continue;
     if(path===parkEntry||path===fuxing&&(i===1||i>=8))continue;
     if(gate||west&&i>=17&&i<=20||path===southSill||path===longmenSill||path===northSill&&i!==2)continue;
     for(const s of [-1,1]){
       // Keep the inner side of a switchback clear of railing tips.
       const k=s*(w*.5-.062);
       const room=j=>{
         if(j<=0||j+1>=path.length)return 0;
         const q=path[j-1],r=path[j],v=path[j+1];
         const A=r[0]-q[0],B=r[2]-q[2],C=v[0]-r[0],D=v[2]-r[2];
         const turn=Math.atan2(A*D-B*C,A*C+B*D)*s;
         const d=Math.tan(turn*.5)*Math.abs(k);
         return Math.max(-L*.39,Math.min(L*.45,d));
       };
       const l=room(i-1)/L,r=1-room(i)/L;
       const reaches=path===fuxing&&i===6?[[l,.473],[.642,r]]:[[l,r]];
       for(const [start,end]of reaches){
       // Where the gradient changes at a turn, terminate the handrail
       // over the landing rather than projecting it into empty air.
       const pos=(t,h)=>P(t,h-dy*(t-Math.max(0,Math.min(1,t))),k);
       const count=Math.max(1,Math.ceil((end-start)*L/.694));
       for(const [h,t,m] of [[.066,.072,soot],[.183,.018,iron],[.339,.034,iron],[.377,.043,rail]]){
         beam(pos(start,h),pos(end,h),t,m);
       }
       for(let j=0;j<=count;j++){
         const t=start+(end-start)*j/count;
         box(.032,.399,.034,iron,...pos(t,.167),yaw);
         if((n||bridge)&&j%4===0&&j<count)box(.047,.033,.047,strip,...pos(t,.317),yaw);
       }
       }
     }
   }
 }
 wallPaths.forEach(stair);
 stair(dongWest);stair(dongEast);
 stair(fuxing);stair(parkEntry);stair(hallApproach);
 bridgePark(kit);
 stair(northSill);stair(southSill);stair(longmenSill);
 const r=routes.peninsula;
 for(let j=-8;j<=8;j++){
   const q=r.sample(gateRoad,j*.307);
   box(.148,.011,1.423,cream,q.x,q.y+.035,q.z,q.heading);
 }
 eastGate(kit);hallGate(kit);wallGarden(kit);
}
