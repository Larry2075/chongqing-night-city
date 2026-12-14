import {ports} from './harbours.js';
import {riverwalks,lowerQuay} from './river-route.js';

// The north shore runs in the opposite sense to the other two banks.
// Place furniture on the promenade itself. Survey hints are only used to
// choose a segment, never as a substitute for the surface under its legs.
export function quayPoint(x,z){
 let best=Infinity,result;
 for(const v of [riverwalks.jiangbei,riverwalks.nanan,riverwalks.yuzhong,lowerQuay]){
   for(let i=1;i<v.length;i++){
     const [a,h,b]=v[i-1],[u,y,w]=v[i],dx=u-a,dz=w-b,l=Math.hypot(dx,dz);
     const f=Math.min(.499,.81/l);
     const t=Math.min(1.-f,Math.max(f,((x-a)*dx+(z-b)*dz)/(l*l)));
     const r=(a+dx*t-x)**2+(b+dz*t-z)**2;
     if(r>=best)continue;
     const k=(v===riverwalks.jiangbei?1:-1)*(v===lowerQuay||v===riverwalks.yuzhong?.609:.876)/l;
     best=r;result={x:a+dx*t-dz*k,y:h+(y-h)*t+.018,z:b+dz*t+dx*k,heading:Math.atan2(-dz,dx)+(k<0?0:Math.PI)};
   }
 }
 return result;
}
// Intersect the quay cap with each side of the boarding ramp. Its
// centre crosses the outside corner obliquely, spanning two segments.
export function quayRange(points,i,run){
  // The two Nanbin lift access points meet a marked at-grade crossing.
  const omitted=points===riverwalks.nanan&&(i===2||i===points.length-1);
  const han=points===riverwalks.yuzhong&&i===14;
  const dan=points===riverwalks.nanan&&(i===30||i===31);
  const a=dan&&i===31?1.36:0;
  const gap=points===riverwalks.jiangbei&&i===points.length-1?3.37:
    points===riverwalks.nanan&&i===1?1.12:0;
  const b=run-(han?3.239:dan&&i===30?1.36:gap||0);
  if(points===riverwalks.jiangbei&&(i===2||i===3)){
    const p=ports[2],head=p.flight[0],c=Math.cos(p.rampYaw),s=Math.sin(p.rampYaw);
    const [x,,z]=points[i-1],[X,,Z]=points[i];
    const u=(X-x)/run,v=(Z-z)/run,edge=2.45*.45;
    const start=(x+edge*v-head.x)*c-(z-edge*u-head.z)*s;
    const cut=((i===2?.737:-.737)-start)/(u*c-v*s);
    return {a:i===3?cut:a,b:i===2?cut:b,omitted};
  }
  return {a,b,omitted};
}
export function quayEdge({civil,box,beam,mat,steel,warm,slate,district}){
 const rail=mat('#52616a',{metalness:.53,roughness:.384}),bronze=mat('#85613f',{metalness:.46});
 const led=mat('#fbce87',{emissive:'#ffad56',emissiveIntensity:.795});
 const toe=mat('#706563'),stripe=mat('#a2a09a');
 function fix(x,y,z,w,d,angle){
   // A thin landing can be founded directly on the bank, or carried
   // down to the riverbed with a pile head and a separate cap.
   if(civil.soil(x,z)>=y-.024)return;
   civil.column(x,z,angle,y-.037,w*.677,d*.607,w,d,false);
   civil.section(x,z,angle,y-.179,y+.031,w*1.09,d*1.064,w*1.092,d*1.071,1);
 }
 function furniture(points,i,a,b,width,thick,omitted){
   const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i];
   const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
   const s=points===riverwalks.jiangbei?-1:1;
   const edge=s*width*.45;
   const at=(u,h=0,off=edge)=>[ax+(dx*u-dz*off)/len,ay+(by-ay)*u/len+h,az+(dz*u+dx*off)/len];
   if(points===lowerQuay||points===riverwalks.jiangbei&&i===1||points===riverwalks.yuzhong&&(i===20||i===21)||width>4){
     // Sections which cantilever beyond the projected contour or across
     // a dock must meet the river wall even where the centre still rests.
     const n=Math.ceil(len/4.7);
     const wide=width>4;
     for(let j=0;j<n;j++){
       const u=len*(j+.5)/n;
       const [x,y,z]=at(u,0,0);
       const low=Math.min(...[-.49,0,.49].flatMap(f=>[-.486,0,.486].map(k=>{
         const [x,,z]=at(u+f*len/n,0,width*k);return civil.soil(x,z);
       })));
       if(low>=y-thick-.011)continue;
       const h=y-thick;
       box(len/n+.072,wide?.39:.283,width-.082,slate,x,h-.089,z,yaw);
       if(wide){
         for(const sign of [-1,1]){
           const [X,,Z]=at(u,0,sign*width*.37);
           fix(X,h-.231,Z,.607,.534,Math.PI*.5+yaw);
         }
       }else{
          const bottom=low-.219;
          box(len/n+.052,h-bottom,width-.183,toe,x,(h+bottom)*.5,z,yaw);
          box(.192,h-bottom,width-.047,slate,x,(h+bottom)*.5,z,yaw);
       }
     }
   }
   if(omitted)return;
   const offset=j=>{
     const p=points[j-1],q=points[j],r=points[j+1];
     if(!p||!r)return;
     const f=Math.hypot(q[0]-p[0],q[2]-p[2]),g=Math.hypot(r[0]-q[0],r[2]-q[2]);
     const X=(q[0]-p[0])/f,U=(r[0]-q[0])/g,Z=(q[2]-p[2])/f,V=(r[2]-q[2])/g;
     const k=edge/Math.max(.81,1+X*U+Z*V);
     return [q[0]-(Z+V)*k,q[1],q[2]+(X+U)*k];
   };
   // Join endpoints at the angle bisector. The old parallel offsets
   // opened a gap at each turn. Preserve entrances and boarding cuts.
   function guard(l,r){
     if(r-l<.05)return;
     const A=l===0&&offset(i-1)||at(l),B=r===len&&offset(i)||at(r);
     const span=Math.hypot(A[0]-B[0],A[2]-B[2]);
     const pos=(t,h)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t+h,A[2]+(B[2]-A[2])*t];
     for(const [h,t,m] of [[.056,.086,toe],[.127,.016,rail],[.224,.021,rail],[.386,.049,bronze],[.352,.017,led]]){
       beam(pos(0,h),pos(1,h),t,m);
     }
     const n=Math.ceil(span/.89);
     for(let j=0;j<=n;j++){
       const t=j/n;
       box(.029,.363,.034,steel,...pos(t,.21),yaw);
       box(.062,.066,.071,rail,...pos(t,.079),yaw);
     }
     for(let j=4.84;j<span-1.01;j+=10.6){
       const t=j/span;
       box(.097,.479,.097,rail,...pos(t,.251));
       box(.055,1.663,.055,steel,...pos(t,.949));
       box(.284,.054,.258,rail,...pos(t,1.842));
       box(.234,.176,.213,warm,...pos(t,1.736));
       box(.263,.043,.245,bronze,...pos(t,1.644));
       box(.103,.094,.103,stripe,...pos(t,.542));
     }
   }
   if(points===riverwalks.yuzhong&&i===22){
     guard(a,len-16.715);
     guard(len-15.147,b);
   }else guard(a,b);
   if(points===riverwalks.yuzhong&&i===points.length-1){
     // The old elevator alignment now ends at a river overlook.
     for(const [h,t,m] of [[.056,.086,toe],[.127,.016,rail],[.224,.021,rail],[.386,.049,bronze],[.352,.017,led]]){
       beam(at(len,h),at(len,h,-edge),t,m);
       beam(at(len,h,-edge),at(0,h,-edge),t,m);
     }
     const n=Math.ceil(len/.89);
     for(let j=0;j<=n;j++)box(.033,.372,.035,steel,...at(len*j/n,.21,-edge),yaw);
     box(.033,.372,.035,steel,...at(len,.21,0),yaw);
   }
   if(points===riverwalks.yuzhong&&i===14)guard(len-.94,len);
 }
 return {fix,furniture};
}
