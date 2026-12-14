import {passengerHall} from './hongya-port.js';
import {ports,freeboard,mooring} from './harbours.js';

// Geometry, signs and guardrails share the street instance buffers. The
// collision ramp uses the mid-height of each riser, including the landings.
const xyz=({x,y,z})=>[x,y,z];
export function harbours({mat,box,beam,district,panel}){
 const dark=mat('#2d3541'),tyres=mat('#181b21'),brass=mat('#ba8b4c',{metalness:.73}),cream=mat('#ddd9bc'),
   rib=mat('#63727a'),silver=mat('#bcbeb9',{metalness:.63}),sea=mat('#177272'),red=mat('#cf4a26'),
   stone=mat('#76797a'),tile=mat('#776b5e'),teak=mat('#935939'),wood=mat('#875339'),
   warm=mat('#ffefd1',{emissive:'#ffb85e',emissiveIntensity:1.41}),
   cool=mat('#a2edeb',{emissive:'#56eeea',emissiveIntensity:1.33}),
   glass=mat('#284252',{emissive:'#ffc173',emissiveIntensity:.24});
 const solid=(ring,lo,hi)=>district.polygon([ring.map(([x,,z])=>[x,z])],lo,hi);
 function gangway(points,width=1.525,top=false){
   district.path(points.map(xyz),width-.125,true);
   for(let j=1;j<points.length;j++){
     const a=points[j-1],b=points[j],dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y;
     const len=Math.hypot(dx,dz),fx=dx/len,fz=dz/len,phi=Math.atan2(fx,fz);
     const t=(s,u=0,h=0)=>[a.x+fx*s+fz*u,a.y+dy*s/len+h,a.z+fz*s-fx*u];
     const part=(s,u,h,w,d,l,m)=>box(w,d,l,m,...t(s,u,h),phi);
     const tilt=-Math.atan2(dy,len),d=Math.hypot(len,dy);
     const sloped=(u,h,w,b,m)=>part(len*.5,u,h,w,b,d+.039,m).rotateX(tilt);
     const stairs=Math.abs(dy)>.161*len;
     sloped(0,stairs?-.153:-.117,width,.202,top?stone:dark);
     if(stairs){
       const n=Math.ceil(Math.abs(dy)/.0605);
       for(let i=0;i<n;i++){
         const s=(i+.5)*len/n;
         part(s,0,-.045,width-.083,.089,len/n+.004,i%4===0?tile:stone);
         district.treads.box(...t(s,0,-.0005),width-.083,len/n+.004,phi);
         if(i%5===0){
           part(s,0,.003,width-.187,.013,.023,warm);
           district.treads.box(...t(s,0,.0095),width-.187,.023,phi);
         }
       }
     }else{
       sloped(0,-.052,width-.084,.107,tile);
       for(let i=.184;i<len;i+=.284)part(i,0,.004,width-.105,.016,.021,rib);
     }
     const mouth=j===1&&points===ports[0].flight?2.279:len;
     const junction=points[0]===ports[1].trail[0]&&j===points.length-1;
     if(junction){
       // Shared landing. The paired rails turn toward the pontoon, but
       // pedestrians must also be able to exit onto the promenade.
       box(2.234,.182,1.794,stone,273.875,3.421,181.711,.0);
       district.terrain([[272.758,180.814],[274.992,180.814],[274.992,182.608],[272.758,182.608]],3.512);
     }
     for(const sign of [-1,1]){
       const u=(width/2-.038)*sign;
       const from=points===ports[1].flight&&j===1&&sign>0?1.152:0;
       const run=junction&&sign>0?mouth-1.038:mouth;
       const link=(s,e,h,w,m,off=0)=>beam(t(s,u+off,h),t(e,u+off,h),w,m);
       for(const [h,w,m] of [[-.086,.138,rib],[.019,.072,cream],[.147,.018,silver],[.246,.021,rib],[.365,.044,brass]])link(from,run,h,w,m);
       link(from,run,-.119,.032,warm,.072*sign);
       const posts=Math.ceil((run-from)/.909);
       for(let i=0;i<=posts;i++){
         const s=from+i*(run-from)/posts,lamp=i%5===0;
         part(s,u,.169,.042,.371,.046,rib);
         if(lamp)part(s,u,.292,.057,.056,.097,warm);
       }
       if(!top&&j>1&&d>3.39){
         const n=2*Math.ceil(d/3.1);
         for(let i=0;i<n;i++){
           const s=i*len/n,q=(i+1)*len/n;
           beam(t(s,u,i%2?-.084:-.504),t(q,u,i%2?-.504:-.084),.043,cream);
         }
         link(0,run,-.496,.067,sea);
       }
       const w=u-sign*.061;
       solid([t(from,w),t(from,u),t(run,u),t(run,w)],Math.min(a.y,b.y)-.04,Math.max(a.y,b.y)+.49);
     }
     if(j+1<points.length&&b.y>.63||len>6){
       const n=Math.ceil(len/8.64);
       for(let i=1;i<=n;i++){
         if(i===n&&j===points.length-1)break;
         const s=i*len/n,h=a.y+dy*s/len-.16;
         for(const u of [-.53,.53])part(s,u,-h*.5-.33,.174,h+.32,.216,stone);
         part(s,0,-.28,width+.165,.182,.31,stone);
         if(h>1)part(s,0,-h-.064,width-.12,.534,.579,stone);
       }
     }
   }
 }
 passengerHall({mat,box,beam,panel,district});
 for(const p of ports){
   const {span:w,depth:d,rotation:phi,stand:seat,bay}=p;
   const pos=(u,v,h=0)=>xyz(mooring(p,u,v,freeboard+h));
   const slab=(u,v,h,a,b,c,m)=>box(a,b,c,m,...pos(u,v,h),phi);
   const rail=(u,v,s,t,h,m,g=.034)=>beam(pos(u,v,h),pos(s,t,h),g,m);
   slab(0,0,-.31,w*2,.534,d*2,dark);
   slab(0,0,-.171,w*2+.068,.089,d*2+.068,sea);
   slab(0,0,-.083,w*2+.113,.072,d*2+.103,cream);
   slab(0,0,-.027,w*2,.052,d*2,wood);
   const boards=Math.ceil(2*d/.129);
   for(let j=0;j<boards;j++)slab(0,-d+(j+.5)*2*d/boards,-.013,2*w-.117,.036,2*d/boards-.011,j%3===0?wood:teak);
   for(const k of [-1,1]){
     slab(0,k*(d-.117),.012,w*2-.12,.015,.067,brass);
     slab(0,k*(d+.043),-.129,w*2-.12,.024,.023,warm);
   }
   const edge=(u,v,s,t)=>{
     const n=Math.ceil(Math.hypot(u-s,v-t)/.864);
     for(const [h,g,m] of [[.116,.017,rib],[.244,.016,silver],[.377,.041,brass]])rail(u,v,s,t,h,m,g);
     for(let i=0;i<=n;i++){
       const x=u+(s-u)*i/n,z=v+(t-v)*i/n;
       slab(x,z,.181,.033,.364,.049,rib);
       if(!(i%6))slab(x,z,.28,.051,.044,.058,warm);
     }
     solid([pos(u-.031,v+.031),pos(u+.031,v-.031),pos(s+.031,t-.031),pos(s-.031,t+.031)],freeboard-.05,freeboard+.468);
   };
   for(const sign of [-1,1]){
     edge(w*sign,-d+.033,w*sign,d-.033);
     edge(w*sign,-d+.033,bay+sign*1.115,-d+.033);
     edge(w*sign,d-.033,seat+sign*2.181,d-.033);
     // Navigation lantern, timber rubbing strakes and rubber fenders.
     const a=sign*(w-.198);
     slab(a,d-.161,.567,.062,1.13,.071,dark);
     slab(a,d-.161,1.081,.263,.067,.225,brass);
     slab(a,d-.161,1.217,.121,.221,.121,sign===1?cool:warm);
     slab(a,d-.161,1.33,.193,.045,.194,sea);
     for(let u=1.896;u<w;u+=2.9){
       const x=sign*u;
       slab(x,d-.173,.074,.082,.129,.081,dark);
       slab(x,d-.173,.139,.197,.033,.086,rib);
       slab(x,d+.094,-.191,.181,.338,.109,tyres);
       slab(x,d+.154,-.219,.182,.048,.016,cream);
     }
   }
   // Open river shelter, boarding gate and a sign readable from the water.
   const width=Math.min(w-.75,5.59),x=bay>1.1?-w+width*.5+.55:w-width*.5-.55;
   const z=-d+.914;
   for(const v of [-.727,.727])for(const u of [-.46,.0,.46]){
     slab(x+width*u,z+v,.576,.065,1.17,.071,sea);
     slab(x+width*u,z+v,.108,.106,.209,.106,silver);
   }
   for(const v of [-1,1]){
     slab(x,z+v*.447,1.248,width+.381,.065,.976,sea).rotateX(v*.151);
     slab(x,z+v*.911,1.169,width+.439,.076,.063,cream);
     slab(x,z+v*.885,1.117,width+.41,.039,.04,warm);
   }
   slab(x,z-.714,.503,width*.917,.947,.038,glass);
   slab(x,z-.714,.175,width*.917,.322,.041,cream);
   slab(x,z-.422,.165,width*.847,.073,.266,teak);
   slab(x,z-.429,.082,width*.817,.161,.188,rib);
   solid([pos(x-width*.463,z-.79),pos(x+width*.463,z-.79),pos(x+width*.463,z-.26),pos(x-width*.463,z-.26)],freeboard-.12,freeboard+1.);
   slab(x,z+.914,1.064,width-.161,.579,.083,sea);
   panel(p.label+'码头',...pos(x,z+.964,1.068),width-.219,.52,{angle:phi,bg:'#135566',fg:'#fff6de',subtitle:p.call+'   ·   0'+(1+p.i)});
   // Bright life rings and the turquoise cross at the boarding position.
   for(const a of [-.33,.33]){
     for(let i=0;i<12;i++){
       const f=i*Math.PI/6;
       slab(x+a*width+.111*Math.sin(f),z-.653,.622+.111*Math.cos(f),.066,.043,.042,i%3===0?cream:red).rotateZ(-f);
     }
   }
   for(const offset of [-1,1]){
     slab(seat+1.765*offset,d-.318,.019,.067,.021,.391,cool);
     slab(seat+1.602*offset,d-.157,.019,.388,.018,.062,cool);
   }
   district.path([pos(-w+d,0),pos(w-d,0)],2*d-.112,true);
   if(p.i===1)gangway([...p.trail.slice(0,4),p.flight[0]],1.615,true);
   if(p.i===3)gangway([p.trail[0],p.flight[0]],1.661,true);
   gangway(p.flight,p.i===4?1.39:1.55);
   const {x:ax,y:ay,z:az}=p.flight[0],yaw=p.rampYaw,dx=Math.sin(yaw),dz=Math.cos(yaw);
   for(const s of [-1,1]){
     box(.068,1.57,.077,sea,ax+s*.804*dz,ay+.785,az-s*.804*dx,yaw);
   }
   box(2.07,.458,.112,sea,ax,ay+1.423,az,yaw);
   box(2.148,.04,.147,brass,ax,ay+1.189,az,yaw);
   panel(p.label+'码头',ax+dx*.062,ay+1.42,az+dz*.062,1.95,.4,{angle:yaw,bg:'#135566',fg:'#fff6de',subtitle:p.call+'   ·   0'+(1+p.i)});
   box(2.09,.044,.171,warm,ax,ay+1.67,az,yaw);
   panel('快艇登船口',ax-dx*.062,ay+1.42,az-dz*.062,1.95,.4,{angle:Math.PI+yaw,bg:'#165c5e',fg:'#fff4d2',subtitle:'RIVER   ·   '+p.call});
 }
}
