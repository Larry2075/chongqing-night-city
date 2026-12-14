import {bank as creekBank} from '../src/gailan-shore.js';
import {axis,coordinates,length,level,flight,shelf,parkSquare} from '../data/science-paths.js';
import {parkSegments,creekSegments,theatreSegments,scienceSegments,parkCell} from '../src/park-grid.js';
import {bankDistance,geo,inside,nearestWalk} from '../src/geography.js';
import {rise,lerp} from '../src/bank.js';

export function seedPark(add){
 for(const v of [-2.29,-1.96,0,1.96,2.29]){
   for(let s=0;s<length;s+=.829)add(...axis(s,v));
   for(const s of [-.68,-.25,length-.24,length,length+.25,length+.58])add(...axis(s,v));
   for(let i=0;i<3;i++)for(const d of [0,flight])add(...axis(shelf*(i+1)+flight*i+d,v));
 }
 for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   add(parkSquare.x+6.42*Math.cos(a),parkSquare.z+6.42*Math.sin(a));
 }
 for(const s of parkSegments.concat(creekSegments,theatreSegments,scienceSegments)){
   const n=Math.ceil(s.d/(s.z>1000||s.x>0?.78:s.x> -63&&s.z<224?.371:s.kind===0?.834:1.42));
   for(let i=0;i<=n;i++){
     const x=s.x+s.dx*i/n,z=s.z+s.dz*i/n;
     for(const k of [0,-1,1]){
       const w=k*(s.r+.11)/s.d;
       const a=x+s.dz*w,b=z-s.dx*w;
       if(s.z>1000||inside(geo.lands.jiangbei,a,b))add(a,b);
     }
   }
 }
}

// The three routes cross the existing off-road course at grade. Shape
// the bank itself. No second slab, invisible curb or separate tyre proxy.
export function shapePark(vertices){
 for(const p of vertices){
   if(p.y<0)continue;
   if(p.z>345&&p.z<369){
     if(p.x> -90&&p.x< -66){
       const f=rise(8.716,6.966,Math.hypot(p.x-parkSquare.x,p.z-parkSquare.z));
       if(f>0)p.y=Math.round(128*lerp(p.y,parkSquare.y-.042,f))/128;
       if(f===1)continue;
     }else if(p.x> -49&&p.x< -21){
       const [s,t]=coordinates(p.x,p.z);
       // The broad stair is a built-up layer. Seat the slab continuously
       // and feather the lawn outside the clear span on either side.
       if(s>=-.32&&s<=length+.32&&Math.abs(t)<2.64){
         const fade=Math.max(0,Math.min(1,s-.14,length-.14-s));
         p.y=Math.round(128*(level(s)-.02-.112*fade))/128; p.c=0;continue;
       }
     }
   }
   const list=parkCell(p.x,p.z);
   if(!list||!list.length)continue;
   let best=0,grade=0,total=0,verge=4;
   for(const s of list){
     const a=p.x-s.x,b=p.z-s.z,k=Math.max(0,Math.min(1,(a*s.dx+b*s.dz)*s.inv));
     const dist=Math.hypot(a-k*s.dx,b-k*s.dz);
     const w=rise(s.r+(s.kind===0?3.11:2.31),s.r+.13,dist);
     if(!w)continue;
     const a2=dist*dist+.0023;
     const weight=w/(a2*Math.sqrt(a2));
     const t=s.way===1211293843&&s.x< -191?k*k*(2-k):
       s.way===1430301266&&k>.709?1-(1-k)**2*(2-(1-k)/.291)/.291:k;
     grade+=(s.kind===5?level(k*length):s.y+s.dy*t)*weight;
     best=Math.max(best,w);total+=weight;
     verge=Math.min(verge,dist-s.r);
   }
   if(!best)continue;
   const bank=p.x>0?40:p.z>1000?creekBank(p.x,p.z):bankDistance(p.x,p.z);
   // The closest toe is just 1.8 m from the low path. Keep both
   // shoulders and bend the grade down only outside the paving.
   const roll=Math.max(.389,Math.min(1.36,.22+1.18*verge));
   let h=lerp(p.y,grade/total,best*rise(.02,roll,bank));
   if(p.x> -60&&p.z<226&&verge<1.4){
     const q=nearestWalk(p.x,p.z,true);
     if(q&&q.elevated&&Math.abs(q.height-h)<.49){
       const width=p.x> -40?.86:.572;
       const lead=rise(width+.99,width,q.distance)*rise(1.21,.148,verge);
       h=lerp(h,q.height-.039,lead);
     }
   }
   p.y=Math.round(128*h)/128;
 }
}
