import {clamp,damp,angle,spawnPoint,metres} from './ground.js';
import {UNIT,EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';
const tan=Math.tan,sin=Math.sin,cos=Math.cos,abs=Math.abs;
const sign=Math.sign;

export function chassis(ground){
 const m={speed:0,heading:0,spin:0,distance:0,steer:0,lean:0,roll:0,slip:0,travel:0,offset:0,gear:1};
 const state={speed:0,rate:0,sway:0,steer:0,impact:0};
 let kick=0,traction=0,contactTime=0,atRest=true;
 let lastSurface;
 function surface(){
   const road=ground.info(m.x,m.z,m.y,m.road);
   // Remember the branch just cleared while the contact patch still
   // overlaps two decks. At the next fork either route is available again.
   if(m.road&&road.road&&m.road!==road.road){
     m.fromRoad=m.road;m.enteredAt=m.travel;
   }
   if(m.travel-m.enteredAt>27)m.fromRoad=null;
   m.road=road.road;m.bore=road.bore??-30;m.s=road.s??m.distance*UNIT;
   m.dir=road.road&&cos(m.heading-road.q.heading)<0?-1:1;
   m.side=(road.side||0)*m.dir;m.paved=road.paved;
   m.tunnel=!!road.tunnel;m.bridge=!!road.bridge;m.name=road.name;m.turning=!m.paved;
   lastSurface=road;
 }
 function park(pos){
   Object.assign(m,{fromRoad:null,road:pos.road,id:pos.id||m.id,x:pos.x,y:pos.y,z:pos.z,heading:pos.heading,pitch:pos.pitch||0,steer:0,speed:0,
     brake:0,lean:0,roll:0,slip:0,accel:0,gear:1,boost:0,tyre:0,impact:0,spin:0});
   state.rate=state.sway=state.impact=kick=traction=contactTime=0;
   m.fx=sin(m.heading);m.fz=cos(m.heading);atRest=true;surface();
 }
 function collide(v,ratio=.13){
    if(contactTime<=0){m.impact=Math.max(m.impact,clamp(abs(v)*.062,0,1));kick=-v*.005;contactTime=.32;}
    state.sway*=.27;state.rate*=.31;
    return abs(v)<1.7?0:-v*ratio;
 }
 function advance(dt,input,traffic){
   const stick=input.turn||0,throttle=input.gas||0,brake=input.stop||0,hand=input.hand||0;
   let v=m.speed;
   const last=v,sp=abs(v),bike=m.bike;
   contactTime-=dt;traction=Math.max(0,traction-dt);kick*=Math.exp(-dt*9);
   m.impact=Math.max(0,m.impact-dt*2.7);
   const forward=throttle>0&&v>=-.25,reverse=brake>0&&v<=.25;
   const opposite=brake>0&&!reverse||throttle>0&&!forward;
   const drag=sp<=.014?0:(.24+.018*sp+.00405*v*v)*(m.paved?1:2.1);
   const target=forward?throttle*(bike?1.209:m.taxi?.776:1)*(m.tune===1?1.189:1)*(input.fast?10:7.3)/(1+(sp/27)**2):
      reverse?-brake*(bike?2.6:5.04):0;
   const slope=sp>.16||target?Math.sin(m.pitch)*8.2:0;
   const resist=(hand?(bike?11.54:12.4):opposite?(bike?12.46:13.1):drag+(target?0:.93))*dt;
   v+=dt*(target-slope);v=sign(v)*Math.max(0,abs(v)-resist);
   if(!target&&abs(v)<.095)v=0;
   const limit=m.paved?(bike?(input.fast?45:38):m.taxi?(input.fast?37:31):(input.fast?46:37)):14;
   v=clamp(v,bike?-2.12:-10,limit);
   m.brake=opposite||hand?1:forward?0:Math.min(.21,sp*.06);
   m.steer=damp(m.steer,stick,bike?(abs(stick)>.01?6.74:13.33):abs(stick)>.01?7.65:12.8,dt);
   // Bicycle steering, with a separate lateral velocity. The rear axle
   // releases under the handbrake and regains grip after it is let go.
   if(hand&&sp>5)traction=bike?(m.tune===2?.511:.228):m.tune===2?.744:.44;
   if(m.tune===2&&sp>12&&abs(m.steer)>.49)traction=Math.max(traction,.149);
   const loose=clamp(traction*3.8,0,1);
   const rack=bike?.51/(1+.0108*sp*sp):(m.taxi?.646:.592)/(1+.00495*sp*sp);
   const desired=bike?clamp(v*tan(m.steer*rack)/1.464,-1.64,1.64)*(1+.312*loose):
     clamp(v*tan(m.steer*rack)/2.71,-1.40,1.40)*(1+.48*loose);
   state.rate=damp(state.rate,desired,loose?5.3:10.8,dt);
   state.sway=damp(state.sway,clamp(-state.rate*v*(bike?.027+.193*loose:.041+.4*loose),-10,10),loose?4.5:10,dt);
   if(sp<.22){state.sway=0;state.rate=0;}
   const yaw=angle(m.heading+state.rate*dt),fx=sin(yaw),fz=cos(yaw);
   const long=v*cos(m.pitch),lat=state.sway;
   // Heading lives in the surveyed map. Scale each basis vector by
   // its true length. Component-wise scaling would drift across a lane.
   const a=long*UNIT*dt/Math.hypot(fx*EAST_SCALE,fz*NORTH_SCALE);
   const b=lat*UNIT*dt/Math.hypot(fz*EAST_SCALE,fx*NORTH_SCALE);
   const dx=fx*a+fz*b,dz=fz*a-fx*b;
   let x=m.x+dx,z=m.z+dz,y=ground.level(x,z,m.y,false,.156);
   if(abs(v)+abs(lat)>.001){
     if(y==null||!ground.legal(x,y,z,yaw,bike)){
       const a=lastSurface;
       let moved=false;
       if(a?.q){
         const q=a.q,l=dx*q.fx+dz*q.fz;
         // Let a glancing tyre contact release on bends, where even the
         // forward tangent can point into the next kerb. Remain on the
         // current side of the street and recheck walls and road height.
         const edge=a.width-abs(a.side);
         const inward=edge<.82&&edge>-.11?sign(a.side)*Math.min(.035,abs(a.side),.61*abs(l)+.0025):0;
         const x1=m.x+q.fx*l-q.fz*inward,z1=m.z+q.fz*l+q.fx*inward,y1=ground.level(x1,z1,m.y,false,.15);
         if(y1!=null&&abs(l)>UNIT*dt*abs(v)*.55&&ground.legal(x1,y1,z1,m.heading,bike)){
           x=x1;z=z1;y=y1;moved=true;state.sway=0;
           state.rate*=.47;v*=Math.exp(-3.1*dt);
           m.heading=angle(m.heading+angle(q.heading+(m.dir<0?Math.PI:0)-m.heading)*dt*5.8);
           m.impact=Math.max(m.impact,Math.min(.26,sp*.009));
         }else if(inward&&edge<.506&&abs(l)>UNIT*dt*abs(v)*.545){
           // A driveway can end at a raised kerb. Deflect back towards
           // the lane on the safe side of that corner, in small steps.
           const n=sign(inward)*Math.min(.032,1.66*dt);
           const u=m.x-q.fz*n,w=m.z+q.fx*n,h=ground.level(u,w,m.y,false,.145);
           if(h!=null&&ground.legal(u,h,w,m.heading,bike)){
             x=u;z=w;y=h;moved=true;state.sway=0;state.rate*=.46;
             m.heading=angle(m.heading+angle(q.heading+(m.dir<0?Math.PI:0)-m.heading)*dt*6.1);
             v*=Math.exp(-7.32*dt);
             m.impact=Math.max(m.impact,Math.min(.34,sp*.017));
           }
         }
       }
       if(!moved){x=m.x;y=m.y;z=m.z;v=collide(v);}
     }else m.heading=yaw;
     const distance=metres(x-m.x,z-m.z,y-m.y);
     m.distance+=distance;m.travel+=distance;m.spin=(m.spin+sign(v)*distance/(bike?.317:.344))%(2*Math.PI);
     m.x=x;m.z=z;m.y=y;
   }
   m.fx=sin(m.heading);m.fz=cos(m.heading);
   if(traffic&&sp>.1){
     const px=m.x,pz=m.z;
     v=traffic(m,v,collide,dt);
     if(m.x!==px||m.z!==pz){
       const y=ground.level(m.x,m.z,m.y,false,.151);
       if(y==null||!ground.legal(m.x,y,m.z,m.heading,bike)){m.x=px;m.z=pz;}
       else m.y=y;
       m.fx=sin(m.heading);m.fz=cos(m.heading);
     }
   }
   m.speed=v;
   const acceleration=clamp((v-last)/dt,-13,11);
   m.accel=damp(m.accel,acceleration,8,dt);
   m.lean=damp(m.lean,clamp(m.accel*.0033+kick,-.065,.049),8,dt);
   // Counter the lateral force with lean. A little steering remains
   // available at walking speed, where the rider stands the bike up.
   const bank=bike?-clamp(.749*Math.atan(state.rate*v/9.81),-.602,.602):
      clamp(state.rate*v*(m.taxi?.0068:.0046),-.083,.083);
   m.roll=damp(m.roll,bank,bike?7.34:8.2,dt);
   m.slip=Math.atan2(state.sway,Math.max(sp,3));
   m.tyre=clamp(loose*sp/11+Math.max(0,abs(state.rate)*sp-11)*.12,0,1);
   m.boost=input.fast&&forward?1:0;
   m.gear=sp<.09?0:v<0?-1:1+[8.7,15.4,21.8,29.2,37.1].filter(k=>sp>k).length;
 }
 function tick(dt,input,traffic=null){
   if(dt<=0){surface();return;}
   const steps=Math.max(1,Math.ceil(dt*110));
   for(let i=0;i<steps;i++)advance(dt/steps,input,traffic);
   surface();
   const h=m.bike?.256:.49;
   const f=ground.level(m.x+m.fx*h,m.z+m.fz*h,m.y,false,.37)??m.y;
   const b=ground.level(m.x-m.fx*h,m.z-m.fz*h,m.y,false,.37)??m.y;
   m.pitch=damp(m.pitch,clamp(Math.atan2(f-b,h*2),-.43,.43),18,dt);
   atRest=abs(m.speed)<.05;
 }
 return {m,park,tick};
}
