import {clamp,damp,angle,spawnPoint,metres} from './ground.js';
import {UNIT,EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';
const tan=Math.tan,sin=Math.sin,cos=Math.cos,abs=Math.abs;
const sign=Math.sign;

export function chassis(ground){
 const m={speed:0,heading:0,spin:0,distance:0,steer:0,lean:0,roll:0,slip:0,travel:0,offset:0,gear:1};
 const state={rate:0,sway:0,vy:0,spring:0,bob:0};
 const wheels=m.wheels=new Float32Array(4);
 let kick=0,traction=0,contactTime=0;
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
   m.ring=road.ring;m.station=road.station;
   m.tunnel=!!road.tunnel;m.bridge=!!road.bridge;m.name=road.name;m.turning=!m.paved;
   m.type=road.type||0;
   // Remember the most recent usable carriageway, including a local
   // street. Recovery must not send a long drive back to its initial spawn.
   if(road.road&&road.distance<road.width-.28){
     const q=m.safe??={};
     q.main=road.road;q.s=road.s;q.dir=m.dir;
   }else if(!road.road&&road.paved&&road.distance<road.radius*.67){
     const q=m.safe??={};q.main=null;q.open=false;q.x=m.x;q.y=m.y;q.z=m.z;
     q.heading=angle(road.heading+(cos(road.heading-m.heading)<0?Math.PI:0));
   }
   lastSurface=road;
 }
 function park(pos){
   Object.assign(m,{fromRoad:null,road:pos.road,id:pos.id||m.id,x:pos.x,y:pos.y,z:pos.z,heading:pos.heading,pitch:pos.pitch||0,steer:0,speed:0,
     brake:0,lean:0,roll:0,slip:0,accel:0,gear:1,boost:0,tyre:0,impact:0,spin:0});
   m.safe=null;m.air=m.bank=m.ride=m.bob=m.jolt=state.vy=state.spring=state.bob=0;wheels.fill(0);
   state.rate=state.sway=kick=traction=contactTime=0;
   m.fx=sin(m.heading);m.fz=cos(m.heading);surface();suspension(0);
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
   const soft=m.type===3?1:m.type===2?.74:m.type?.49:0,air=m.air>.032;
   const drag=sp<=.014?0:(.24+.018*sp+.00405*v*v)*(m.paved?1:1.24+soft*.74);
   const target=forward?throttle*(bike?1.209:m.taxi?.776:1)*(m.tune===1?1.189:1)*(input.fast?10:7.3)/(1+(sp/27)**2):
      reverse?-brake*(bike?2.6:5.04):0;
   const slope=sp>.16||target?Math.sin(m.pitch)*(soft?9.81:8.2):0;
   const resist=(hand?(bike?11.54:12.4):opposite?(bike?12.46:13.1):drag+(target?0:.93))*dt;
   if(!air){v+=dt*(target*(1.-.148*soft)-slope);v=sign(v)*Math.max(0,abs(v)-resist);}
   if(!target&&abs(v)<.095)v=0;
   const limit=m.paved?(bike?(input.fast?45:38):m.taxi?(input.fast?37:31):(input.fast?46:37)):soft?(input.fast?26:21)-soft*4:15;
   // No instantaneous loss of momentum when crossing a road edge.
   v=clamp(v,bike?-2.9:-10,Math.max(limit,last-9.6*dt));
   m.brake=opposite||hand?1:forward?0:Math.min(.21,sp*.06);
   m.steer=damp(m.steer,stick,bike?(abs(stick)>.01?6.74:13.33):abs(stick)>.01?7.65:12.8,dt);
   // Bicycle steering, with a separate lateral velocity. The rear axle
   // releases under the handbrake and regains grip after it is let go.
   if(hand&&sp>5)traction=bike?(m.tune===2?.511:.228):m.tune===2?.744:.44;
   if(m.tune===2&&sp>12&&abs(m.steer)>.49)traction=Math.max(traction,.149);
   const loose=clamp(traction*3.8+soft*.36*clamp((sp-2)/11,0,1),0,1);
   const rack=bike?.51/(1+.0108*sp*sp):(m.taxi?.646:.592)/(1+.00495*sp*sp);
   const desired=bike?clamp(v*tan(m.steer*rack)/1.464,-1.64,1.64)*(1+.312*loose):
     clamp(v*tan(m.steer*rack)/2.71,-1.40,1.40)*(1+.48*loose);
   state.rate=damp(state.rate,air?0:desired,air?1.74:loose?5.3:10.8,dt);
   state.sway=damp(state.sway,clamp(-state.rate*v*(bike?.027+.193*loose:.041+.4*loose)-soft*sin(m.bank)*1.6,-10,10),air?.35:loose?4.5:10,dt);
   if(sp<.22){state.sway=0;state.rate=0;}
   const yaw=angle(m.heading+state.rate*dt),fx=sin(yaw),fz=cos(yaw);
   const long=v*cos(m.pitch),lat=state.sway;
   // Heading lives in the surveyed map. Scale each basis vector by
   // its true length. Component-wise scaling would drift across a lane.
   const a=long*UNIT*dt/Math.hypot(fx*EAST_SCALE,fz*NORTH_SCALE);
   const b=lat*UNIT*dt/Math.hypot(fz*EAST_SCALE,fx*NORTH_SCALE);
   const dx=fx*a+fz*b,dz=fz*a-fx*b;
   const old=m.y;
   let x=m.x+dx,z=m.z+dz,y=ground.level(x,z,m.y,false,.184);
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
       if(!moved&&!a?.q&&sp>.38){
         // Slide along a wall or a steep contour if the clear component
         // still advances the car. Each candidate has to clear every wheel.
         for(let j=0;j<2;j++){
           const keepX=(abs(dx)>abs(dz))!==!!j;
           if(abs(keepX?dx:dz)<sp*UNIT*dt*.397)continue;
           const u=keepX?x:m.x,w=keepX?m.z:z,h=ground.level(u,w,m.y,false,.172);
           if(h==null||!ground.legal(u,h,w,yaw,bike))continue;
           x=u;y=h;z=w;m.heading=yaw;moved=true;
           state.sway*=.82;v*=Math.exp(-dt*4.5);break;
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
   // Inertia across crests. Keep the ground reference for collision,
   // integrating only the unsupported vertical motion in scene units.
   m.jolt=Math.max(0,m.jolt-3.8*dt);
   if((soft||m.air>0)&&abs(v)>2.5){
     const air0=m.air;
     state.vy-=3.4335*dt;
     const dy=m.y-old;
     m.air=clamp(air0+state.vy*dt-dy,0,1.31);
     if(m.air<=.001){
       if(air0>0&&state.vy<-.78){
         m.jolt=clamp(-state.vy*.25,0,1);state.spring=-.58*m.jolt;
       }
       const along=v*UNIT*sin(m.pitch);
       // An instantaneous kerb step is not a ramp. Bound the launch
       // velocity by the slope spanning the wheelbase.
       m.air=0;state.vy=clamp(dy/dt,Math.min(along-.31,-.1),Math.min(1.69,Math.max(.17,along+.19)));
     }
   }else {state.vy=m.air=0;}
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
   if(dt<=0){surface();suspension(0);return;}
   const steps=Math.max(1,Math.ceil(dt*110));
   for(let i=0;i<steps;i++)advance(dt/steps,input,traffic);
   surface();
   suspension(dt);
 }
 function suspension(dt){
   const rough=!m.road||lastSurface.distance>lastSurface.width-.46;
   const fx=m.fx,fz=m.fz;
   if(!rough||m.bike){
     const base=m.bike?.732:m.taxi?1.361:1.432;
     const h=base*UNIT*cos(m.pitch),dy=m.bike?.207:.37;
     const front=ground.level(m.x+fx*h,m.z+fz*h,m.y,false,dy)??m.y;
     const rear=ground.level(m.x-fx*h,m.z-fz*h,m.y,false,dy)??m.y;
     const goal=clamp(Math.atan2(front-rear,2*h),-.53,.53);
     m.pitch=dt?damp(m.pitch,goal,m.air>.03?3.2:18,dt):goal;
     m.bank=0;m.ride=clamp((front+rear)*.5-m.y,-.027,.051);
     // Even a smooth deck changes grade at its landings. Let the axles
     // follow the surface while the sprung mass eases into the new slope.
     const travel=clamp((front-rear)*.5/UNIT-base*sin(m.pitch),-.085,.085);
     wheels[0]=wheels[2]=-travel;wheels[1]=wheels[3]=travel;
     state.bob=state.spring=m.bob=0;return;
   }
   // Solve the slope under the four hubs. Fore/aft spacing, track and
   // radius are the model dimensions, in metres. Bank is rotation about
   // the longitudinal axis after pitch. The residual at each corner is
   // suspension travel instead of a wheel poking through the road.
   const half=m.taxi?.786:.839,base=m.taxi?1.361:1.432;
   const width=half*UNIT,length=base*UNIT;
   const dx=width*cos(m.bank),dz=length*cos(m.pitch),skew=width*sin(m.bank)*sin(m.pitch);
   for(let i=0;i<4;i++){
     const a=i<2?-dx:dx,b=(i&1?dz:-dz)+(i<2?skew:-skew);
     const y=ground.level(m.x+fx*b+fz*a,m.z+fz*b-fx*a,m.y,false,.434);
     wheels[i]=(y??m.y)-m.y;
   }
   const front=(wheels[1]+wheels[3])*.5,rear=(wheels[0]+wheels[2])*.5;
   const rise=clamp(Math.atan2(front-rear,2*dz),-.557,.557);
   const bank=clamp(Math.atan2((wheels[2]+wheels[3]-wheels[0]-wheels[1])*.5,2*dx*cos(rise)),-.51,.51);
   const centre=clamp((front+rear)*.5,-.019,.075);
   const k=dt?1-Math.exp(-dt*(m.air>.031?3.6:38)):1;
   m.pitch+=(rise-m.pitch)*k;m.bank+=(bank-m.bank)*k;
   const delta=centre-m.ride;m.ride=centre;
   const speed=Math.abs(m.speed);
   if(dt){
     state.spring-=clamp(delta*.47/dt,-.45,.45);
     const n=Math.ceil(dt*105),h=dt/n;
     for(let i=0;i<n;i++){
       state.spring-=(state.bob*187+state.spring*18)*h;
       state.bob=clamp(state.bob+state.spring*h,-.026,.036);
     }
   }
   m.bob=state.bob+(m.type?Math.min(.004,speed*.00038)*(sin(m.distance*1.64)+.42*sin(m.distance*3.46)):0);
   const long=length*sin(m.pitch),lat=width*sin(m.bank)*cos(m.pitch);
   for(let i=0;i<4;i++){
     const d=wheels[i]-m.ride-(i&1?long:-long)-(i>=2?lat:-lat);
     wheels[i]=clamp(d/UNIT,-.122,.092);
   }
 }
 return {m,park,tick};
}
