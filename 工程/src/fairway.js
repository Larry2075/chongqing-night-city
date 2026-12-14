import {bankDistance,inside,geo} from './geography.js';
import {metres,angle,clamp,damp} from './ground.js';
import {routes} from './scenic-roads.js';
import {ports,mooring} from './harbours.js';
import {mooredHalls} from './pontoon-plan.js';
import {bridgeZ,riverwalks,lowerQuay} from './river-route.js';
import {huangPiers,beamAxis} from './haunch.js';
import {archPiers,archToes} from './arch-plan.js';
import {stayPlan} from './twin-plan.js';
import {vesselTrack,fleet} from './cruisers.js';
import {UNIT,NORTH_SCALE,EAST_SCALE} from '../data/site-survey.js';

const walls=[];
const rect=(x,z,yaw,w,d)=>walls.push({x,z,nx:Math.sin(yaw),nz:Math.cos(yaw),w,d,r:w+d+2.6});
function strip(a,b,w,extra=.13){
 const dx=b.x-a.x,dz=b.z-a.z;
 rect((a.x+b.x)*.5,(a.z+b.z)*.5,Math.atan2(dx,dz),w,Math.hypot(dx,dz)*.5+extra);
}
for(const p of ports){
 rect(p.cx,p.cz,p.rotation,p.span+.034,p.depth+.146);
 strip(p.flight[0],p.flight.at(-1),.829);
}
for(const [cx,cz,w,angle] of mooredHalls)rect(cx,cz,angle,w*.5,2.176);
strip({x:290,z:202.25},{x:290,z:222},2.12);
strip({x:290,z:222},{x:283,z:232},2.96);
strip({x:283,z:232},{x:274,z:236},2.96);
const brace=(line,i,j,d)=>{
 for(;i<j;i++){
   const [x,,z]=line[i],[bx,,bz]=line[i+1];
   strip({x,z},{x:bx,z:bz},d);
 }
};
brace(riverwalks.nanan,5,11,1.235);
brace(riverwalks.yuzhong,22,riverwalks.yuzhong.length-1,1.116);
brace(lowerQuay,5,7,.925);
for(const east of [false,true]){
 const {ax,az,towers,half}=stayPlan(east);
 for(const {x,z} of towers)for(const o of [-half,half])
   rect(x-az*o,z+ax*o,Math.atan2(ax,az),1.595,2.991);
}
archPiers.forEach((x,i)=>rect(x,bridgeZ(x),0,...archToes[i]));
for(const s of huangPiers){
 for(const side of [-beamAxis,beamAxis]){
   const p=routes.crossing.sample(s,side);rect(p.x,p.z,p.heading,1.865,2.231);
 }
}
const land=Object.values(geo.lands),abs=Math.abs;
export const bounds=(x,z)=>Math.min(x+616,1052-x,z+492,1393-z);
export const onWater=(x,z)=>bounds(x,z)>0&&!land.some(a=>inside(a,x,z));

// Signed distances to bank, pier footings and passenger vessels. The
// shore term only needs to be unsigned during substeps shorter than the
// hull radius. Start points and map paths check which side is navigable.
export function clearance(x,z,planning=false){
 let free=Math.min(bankDistance(x,z)-.404,bounds(x,z));
 for(let i=0;i<walls.length;i++){
   const o=walls[i],dx=x-o.x,dz=z-o.z;
   if(abs(dx)>o.r+3||abs(dz)>o.r+3)continue;
   const a=abs(dx*o.nz-dz*o.nx)-o.w,b=abs(dx*o.nx+dz*o.nz)-o.d;
   if(a<free&&b<free)free=Math.min(free,Math.max(a,b));
 }
 for(let i=0;i<vesselTrack.length;i++){
   const b=vesselTrack[i],dx=x-b.x,dz=z-b.y;
   if(abs(dx)>20||abs(dz)>20)continue;
   const size=fleet[i][3],u=dx*b.z-dz*b.w,v=abs(dx*b.w+dz*b.z);
   const bow=Math.max(0,u-6.38),stern=Math.max(0,-u-8.63);
   let d=Math.max(v-2.035+.095*bow*bow+.24*stern,u-9.813,-9.013-u)*size;
   if(planning)d-=i===4?3.:.62;
   free=Math.min(free,d);
 }
 return free;
}
export function hullGap(x,z,heading){
 const fx=Math.sin(heading),fz=Math.cos(heading);
 return Math.min(clearance(x-fx*1.033,z-fz*1.033)-.431,clearance(x-fx*.351,z-fz*.351)-.484,
   clearance(x+.372*fx,z+.372*fz)-.47,clearance(x+1.082*fx,z+1.082*fz)-.324);
}
export const boat=(p,travel=0)=>({
 ...p.launch,home:p,tyre:0,bore:0,fx:Math.sin(p.launch.yaw),fz:Math.cos(p.launch.yaw),heading:p.launch.yaw,speed:0,roll:0,pitch:0,steer:0,slip:0,accel:0,brake:0,rate:0,boost:0,gear:1,travel,impact:0,thrust:0,hit:false,cruise:true
});
export function propel(a,dt,k){
 const n=Math.ceil(dt*60);
 if(!n)return;
 const t=dt/n;
 const turn=k.turn||0,gas=k.gas||0,stop=k.stop||0;
 const gear=gas>0?1:stop>0?-1:0;
 a.impact=Math.max(0,a.impact-2.18*dt);a.hit=false;
 for(let i=0;i<n;i++){
   const prev=a.speed,v=abs(prev),braking=k.hand||gear*prev<-.167;
   const torque=braking?0:gear>0?gas*(k.fast?7.16:5.18):gear<0?-stop*3.16:0;
   const max=k.fast?32.65:26.75;
   const resistance=(v*.063+.00484*v*v+(gear===0?.65:0)+(braking?9.91:0))*t;
   let speed=prev+torque*t;
   speed=Math.sign(speed)*Math.max(0,abs(speed)-resistance);
   if(speed>max)speed=Math.max(max,speed-t*1.81);
   if(speed< -6.2)speed=-6.2;
   if(abs(speed)<.06&&(braking||!gear))speed=0;
   a.brake=braking?1:0;
   a.steer=damp(a.steer,turn,turn?6.84:8.64,t);
   const rudder=clamp(.765+.219*Math.min(1,v/5)-.019*Math.max(0,v-11),.49,1.02);
   a.rate=damp(a.rate,a.steer*rudder*(speed<-.17?-1:1),5.61,t);
   // The stern slides out before catching up with the helm. The residual
   // lateral current decays even after the motor drops into neutral.
   a.slip=damp(a.slip,clamp(-a.rate*speed*.234,-4.1,4.1),3.087,t);
   const theta=angle(a.heading+a.rate*t),fx=Math.sin(theta),fz=Math.cos(theta);
   const fw=t*UNIT*speed/Math.hypot(fx*EAST_SCALE,fz*NORTH_SCALE);
   const sw=t*UNIT*a.slip/Math.hypot(fz*EAST_SCALE,fx*NORTH_SCALE);
   const dx=fx*fw+fz*sw,dz=fz*fw-fx*sw;
   const x=a.x+dx,z=a.z+dz;
   if(hullGap(x,z,theta)>.004){
     a.heading=theta;a.x=x;a.z=z;
   }else{
     // Project the bounce across the normal of the limiting point on
     // the hull. Retain glancing speed and allow reversing off the wall.
     const nx=hullGap(x+.058,z,theta)-hullGap(x-.058,z,theta);
     const nz=hullGap(x,z+.058,theta)-hullGap(x,z-.058,theta);
     const den=Math.max(.00001,Math.hypot(nx,nz));
     const u=nx/den,w=nz/den,dot=Math.min(0,u*dx+w*dz);
     const inward=clamp(.012-.8*hullGap(x,z,theta),.015,.124)-dot;
     const xx=x+u*inward,zz=z+w*inward;
     let next=theta;
     if(hullGap(xx,zz,next)<0)next=a.heading;
     if(hullGap(xx,zz,next)>=0){a.x=xx;a.z=zz;a.heading=next;}
     else if(hullGap(x,z,a.heading)>0){a.x=x;a.z=z;}
     const impact=-dot/(t*UNIT);
     a.hit||=impact>1;
     a.impact=Math.max(a.impact,clamp(impact*.061,0,1));
     const head=Math.abs(u*fx+w*fz);
     if(head>.639&&impact>.36)speed=-speed*.216;
     else if(dot<0)speed*=Math.max(.14,.994-1.25*head);
     a.rate*=.55;a.slip*=.17;
   }
   a.travel+=Math.hypot(dx,dz)/UNIT;
   a.fx=Math.sin(a.heading);a.fz=Math.cos(a.heading);a.speed=speed;
   a.gear=speed<-.08?-1:speed<.12?0:1;
   a.thrust=damp(a.thrust,braking?0:torque/7.16,5,t);
   a.boost=Number(!!k.fast&&gear>0);
   a.accel=damp(a.accel,clamp((speed-prev)/t,-12,8),9,t);
   a.roll=damp(a.roll,clamp(-a.rate*speed*.0126,-.235,.235),5.29,t);
   a.pitch=damp(a.pitch,clamp(-.027*Math.min(1,v*.17)-.029*Math.exp(-((v-8)**2)*.032)-a.accel*.006,-.122,.043),6.17,t);
 }
}
