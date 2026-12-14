import {finishBuild} from './build-phase.js';
import {walkingEntry} from './visits.js';
import {ringSpot} from './ring-trip.js';
import {courseSpot} from './lower-ride.js';
import {metroTrip,railTrips} from './metro-trip.js';
import {skyDeck} from './crystal-plan.js';
import {offroadSites} from './offroad.js';
import * as T from 'three';
import {towers as bridgeLines} from './kuixing-route.js';
import {seamanship} from './seamanship.js';
import {ports} from './harbours.js';
import {cabinFrame,upperLanding} from './observation-lift.js';
import {cableTrip} from './cable-trip.js';
import {cableStops} from './platforms.js';
import {soundscape} from './engine.js';
import {controls} from './controller.js';
import {pausedPad} from './pad-menu.js';
import {menu} from './menu.js';
import {activities,loadProfile,persist,jobs,planPath} from './contract.js';
import {wayfinding} from './beacons.js';
import {finishes} from './enamel.js';
import {dashboard} from './dashboard.js';
import {mountActor,tickWorld,render,district,R,scene,roadMemory,detail} from './scene.js';
import {eachStreet,groundModel,spawnPoint,angle,damp,clamp,metres,starts} from './ground.js';
import {UNIT} from '../data/site-survey.js';
import {neighbors,resetTraffic,impact,nearTraffic,pedestrian} from './traffic-rules.js';
import {tyreWake} from './tyres.js';
import {chassis} from './physics.js';
import {cockpit} from './cockpit.js';
import {createCar} from './coupe.js';
import {inVehicle} from './parked.js';
import {createWalker} from './walker.js';
import {bikeMode,interior,carPosition,carGround,carMotion,setDriver} from './vehicle-state.js';
import {mode,lighting,setTime,skyReady} from './sun.js';
import {dusk} from './atmosphere.js';
import {routes,squareStation,qianStation,westJunction} from './scenic-roads.js';

import {kitchen} from './meal.js';
import {riversideSeats} from './bench.js';
import {motion} from './pickup.js';
const search=new URLSearchParams(location.search);
const keyset=new Set(),key=k=>keyset.has(k);
const root=document.getElementById('game'),canvas=R.domElement;
const cam=new T.PerspectiveCamera(54,innerWidth/innerHeight,.056,3600);
const floor=groundModel(district),motor=chassis(floor),{m}=motor;
const wake=tyreWake(mountActor,floor);
const hatch=upperLanding();mountActor(hatch);
const car=createCar();mountActor(car.group);
const g={time:0,paused:false,foot:false,view:0,orbit:0,lift:0,pitch:0,yaw:0,arm:2.8,drag:false,elapsed:0};
const person={x:0,y:0,z:0,yaw:0,pitch:0,vx:0,vz:0,h:0,vy:0,stairs:0,eyeBase:0,reset:true};
g.touch=matchMedia('(pointer:coarse)').matches;g.hide=search.has('hide');
g.save=loadProfile();
const dash=dashboard(g,m,person,floor,action);
const mission=activities(g,m,person,floor,teleport,door);
const cable=cableTrip(g,person,onFoot,floor);
const metro=metroTrip(g,person,mission,onFoot,mountActor);
mission.visit=site=>{
  mission.warp(...site.park);
  const v=site.place;
  onFoot(v.x,v.y,v.z,v.yaw,v.pitch);g.hintUntil=g.time+8;
};
const marks=wayfinding(mountActor),benches=riversideSeats(g,person,floor);
const food=kitchen(g,person,mountActor);
car.paint(finishes[g.save.finish].color);
if(search.has('cab'))g.save.model=1;
car.radar(dash.mini);
if(search.has('bike'))g.save.model=2;
car.choose(g.save.model);
let customer,walker,cabin,liftFrame,dt=0,frame=0,previous=0,stamp=0;
const sea=seamanship(g,person,floor,mountActor,mission,onFoot,()=>walker??=createWalker(floor),dash.mini);
g.startRace=sea.race;
await skyReady();setTime(Math.max(0,Math.min(lighting.length-1,Number.isInteger(parseInt(search.get('sky')))?parseInt(search.get('sky')):g.save.sky)));

document.getElementById('status').style.setProperty('--loaded','100%');
const sound=soundscape(g);
const enable=sound.enable;
const inputDevices=controls(g,m,root,action,mouseLook,enable);
const excursions=offroadSites(floor);
const pane=menu({g,m,floor,excursions,person,mission,metro,sea,car,action,preview,refresh,pause});
g.syncPad=pausedPad(g,pane);
function preview(angle){
  metro.hide();
  detail.value=g.save.quality;
  const lens=new T.PerspectiveCamera(39,innerWidth/innerHeight,.048,3600);
  const wide=innerWidth>680||innerWidth/innerHeight>1.24;
  const phi=m.heading+angle,bike=g.save.model===2;
  const d=(wide?clamp(5.28/lens.aspect,2.71,4.86):2.74)*(bike?.539:1);
  if(!wide)lens.fov=2*Math.atan(.627/lens.aspect)*180/Math.PI;
  lens.near=.079;lens.updateProjectionMatrix();
  lens.position.set(m.x-Math.sin(phi)*d,m.y+(bike?.461:.814)-d*Math.tan(m.pitch)*Math.cos(angle),m.z-Math.cos(phi)*d);
  lens.lookAt(m.x,m.y+.222,m.z);
  if(wide)lens.projectionMatrix.elements[8]=.323;
  else lens.projectionMatrix.elements[9]=-.376;
  lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
  interior.value=0;if(cabin)cabin.group.visible=false;car.group.visible=true;marks.group.visible=false;
  bikeMode.value=+bike;
  if(bike)car.motorcycle(m,false,g.time,false);
  const was=walker?.mesh.visible;
  if(walker)walker.mesh.visible=false;
  render(lens,g.time);
  if(walker)walker.mesh.visible=was;
}
function pause(value){
 keyset.clear();inputDevices.release();g.paused=value;g.drag=false;inputDevices.sync();sound.sync();
 if(!value){enable();paint(0,{});}
 document.getElementById('hud').hidden=!!g.hide||value;
 play();
}
function refresh(){detail.value=g.save.quality;paint(0,{});document.getElementById('hud').hidden=g.paused||!!g.hide;}
function teleport(id,s,off,dir){
 food.clear();sea.clear();g.seat=g.farewell=null;cable.leave();metro.clear();wake.reset();resetTraffic();
 const p=typeof id==='object'?id:id==='ring'?ringSpot(s):courseSpot(id,s)||excursions.find(q=>id===q.id)||spawnPoint(id,s,off,dir);
 motor.park(p);
 if(p.rough&&!p.road)m.safe={...p,open:true};
 Object.assign(g,{shelter:m.tunnel?1:0,glassDry:m.tunnel?1:0,yaw:m.heading,orbit:0,lift:0,pitch:m.pitch,foot:false,view:0,arm:2.8});
 setDriver(m);walker?.hide();g.redraw=true;
}
function onFoot(x,y,z,yaw,pitch=0){
 food.clear();
 g.seat=null;
 Object.assign(person,{x,y,z,yaw,pitch,zoom:0,vx:0,vz:0,h:0,vy:0,stairs:0,eyeBase:y,reset:true});
 const steps=district.treads;
 if(steps.near(x,y,z)&&steps.at(x,z)!=null)person.stairs=1;
 walker??=createWalker(floor);g.foot=true;g.redraw=true;g.view=0;
}
function door(){
 if(g.boat||g.elevator||g.ride||g.train||g.job?.swap)return false;
 if(g.foot){
   const p=person;if(Math.hypot(m.x-p.x,m.z-p.z,m.y-p.y)>1.68)return false;
   walker.hide();g.foot=false;g.redraw=true;g.yaw=m.heading;g.view=0;g.orbit=g.lift=0;
   return true;
 }
 if(Math.abs(m.speed)>1.55)return false;
 m.speed=m.steer=m.accel=0;
 const d=g.job?.parked||g.aim?.trail?Math.sign((g.aim.x-m.x)*m.fz-(g.aim.z-m.z)*m.fx)||1:-1;
 for(const a of m.bike?[d*.48,-d*.48,d*.786,-d*.786]:m.ring?[d*.611,-d*.611,d*.809,-d*.809]:[d*.718,-d*.718,d*1.02,-d*1.02])for(const v of [0,-.34,.25,-.84]){
   const x=m.x+a*m.fz+v*m.fx,z=m.z-a*m.fx+v*m.fz;
   const y=floor.stand(x,m.y,z,true,.65);
   if(y!=null&&!nearTraffic(x,y,z)){onFoot(x,y,z,m.heading);return true}
 }
 return false;
}
function input(){
 const look=g.foot&&!g.ride&&!g.train&&!g.seat&&!g.dining;
 const k=(a,b)=>+(key(a)||!look&&key(b));
 return {turn:k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),gas:+(key('KeyW')||key('ArrowUp')),stop:+(key('KeyS')||key('ArrowDown')),
   hand:+key('Space'),fast:key('ShiftLeft')||key('ShiftRight')};
}
function walk(dt,ctrl){
 const p=person;
 const fw=(ctrl.gas||0)-(ctrl.stop||0),side=ctrl.turn||0;
 const stair=district.treads;
 const close=!p.h&&stair.near(p.x,p.y,p.z)&&(stair.at(p.x,p.z)!=null||stair.at(p.x+p.vx*.128,p.z+p.vz*.128)!=null);
 p.stairs=damp(p.stairs||0,close?1:0,13,dt);
 const rate=ctrl.fast?6.3-3.58*p.stairs:2.18-1.076*p.stairs;
 const moveBy=UNIT*rate/Math.max(1,Math.hypot(fw,side));
 const sa=Math.sin(p.yaw),ca=Math.cos(p.yaw);
 p.vx=damp(p.vx,(sa*fw+ca*side)*moveBy,13,dt);
 p.vz=damp(p.vz,(ca*fw-sa*side)*moveBy,13,dt);
 if(ctrl.hand&&p.h===0&&p.vy===0)p.vy=1.26;
 p.vy-=dt*3.4335;p.h=Math.max(0,p.h+p.vy*dt);
 if(!p.h)p.vy=0;
 function attempt(x,z){
   const y=floor.stand(x,p.y,z,true,.167+p.h*.75);
   if(y==null||nearTraffic(x,y,z))return false;
   if(Math.abs(y-m.y)<.58&&inVehicle(x,z,m))return false;
   p.x=x;p.z=z;p.y=y;return true;
 }
 const n=Math.max(1,Math.ceil(dt*Math.hypot(p.vx,p.vz)/.047));
 for(let i=0;i<n;i++){
   const x=p.x+p.vx*dt/n,z=p.z+p.vz*dt/n;
   if(!attempt(x,z)&&!attempt(x,p.z))attempt(p.x,z);
 }
 // Keep the collider on its own floor. Damp the camera's step response
 // without following the free foot or smoothing a jump, lift or warp.
 p.eyeBase=close||p.stairs>.013?T.MathUtils.clamp(damp(p.eyeBase??p.y,p.y,14,dt),p.y-.054,p.y+.054):p.y;
}
function walkingView(){
 const p=person;
 if(g.train){walker.hide();return metro.view(cam);}
 if(g.dining)return food.view(cam,walker);
 if(g.seat)return benches.view(cam,walker);
 if(g.ride){walker.hide();return cable.view(cam);}
 const aboard=g.elevator?.glass;
 if(aboard){
   if(!liftFrame){liftFrame=cabinFrame();mountActor(liftFrame);}
   liftFrame.indicate(g.elevator,p.y);
   liftFrame.position.set(p.x,p.y,p.z);liftFrame.rotation.y=g.elevator.rotation||0;liftFrame.visible=true;
 }
 const eye=!aboard&&p.stairs>.013?T.MathUtils.clamp(p.eyeBase,p.y-.054,p.y+.054):p.y;
 cam.fov=aboard?76:g.view?72:57;cam.position.set(p.x,eye+.592+p.h,p.z);
 cam.rotation.set(p.pitch,p.yaw+Math.PI,0,'YXZ');cam.updateProjectionMatrix();
 if(aboard||g.view){
   // Looking down in first person leans the head over the rail. Keep
   // the feet behind it and leave both lateral collision strips intact.
   if(g.view&&!aboard&&p.pitch<-.36&&p.y>29.419&&p.z> -46.09&&p.z< -38.041){
     const f=Math.sin(p.yaw);
     for(const x of bridgeLines){
       const close=Math.sign(f)*(p.x-x);
       if(close<.211||close>.77)continue;
       const t=clamp((close-.211)*2.64,0,1)*clamp((-p.pitch-.36)*2,0,1);
       cam.position.x+=.238*f*t;cam.position.z+=.238*Math.cos(p.yaw)*t;
     }
   }
   walker.hide();return cam;
 }
 const follow=walker.follow(cam,p.y+p.h,g.time,p.reset,p,g.job?.def.drop||g.job?.parcel);p.reset=false;return follow;
}
function chase(dt){
 const speed=Math.min(1,Math.abs(m.speed)/32);
 g.yaw+=angle(m.heading+m.slip*.39-g.yaw)*(1-Math.exp(-dt*(7.3+speed*2)));
 g.pitch=damp(g.pitch,m.pitch,6,dt);
 if(Math.abs(m.speed)>1.6&&!g.drag&&!g.lookPad){
   g.orbit=damp(g.orbit,0,2.76,dt);g.lift=damp(g.lift,0,2.12,dt);
 }
 const back=key('KeyB')||g.lookBack?Math.PI:0;
 const yaw=g.yaw+g.orbit+back,fx=Math.sin(yaw),fz=Math.cos(yaw),level=Math.tan(g.pitch)*Math.cos(yaw-m.heading);
 const phone=Math.max(0,1.52-cam.aspect);
 car.group.visible=m.bike||g.view!==2;
 if(m.bike&&g.view===2){
   g.orbit=clamp(g.orbit,-1.51,1.51);g.lift=clamp(g.lift,-.683,.846);
   const side=-.474*Math.sin(m.roll);
   const head=-.036+.014*speed;
   cam.position.set(m.x+m.fx*head+side*m.fz,m.y+m.air+m.ride+.546-.458*(1.-Math.cos(m.roll))-.028*speed+head*m.pitch,
     m.z+m.fz*head-side*m.fx);
   const az=m.heading+g.orbit+back;
   cam.rotation.set(g.pitch*Math.cos(az-m.heading)-.245-g.lift*.674,az+Math.PI,-m.roll*.38,'YXZ');
   cam.up.set(0,1,0).applyQuaternion(cam.quaternion);
   cam.fov=76+phone*15+speed*5;
 }else if(g.view===2&&!back){
   if(!cabin){cabin=cockpit(car.paintColor,dash.mini);mountActor(cabin.group);}
   g.orbit=clamp(g.orbit,-1.42,1.42);g.lift=clamp(g.lift,-.68,.77);
   interior.value=1;cabin.update(m,g,cam,g.orbit);
 }else if(g.view===2){
   cam.position.set(m.x+m.fx*.49,m.y+.478+.49*level,m.z+m.fz*.49);
   cam.lookAt(cam.position.x+fx,cam.position.y+level-.052-g.lift*.42,cam.position.z+fz);
   cam.fov=68+phone*9+speed*4;
 }else{
   const up=g.view===1,underCover=m.road===routes.qianUp&&m.s>45&&m.s<71;
   let tail=(m.bike?(up?2.94:1.712):up?4.06:2.74)+speed*.38+phone*.93+(g.zoom||0);
   let high=clamp((m.bike?(up?1.446:.787):up?1.78:.953)+.19*speed+g.lift+phone*.301,.45,m.tunnel||underCover?1.65:3.2);
   const ramp=m.ring||m.road===routes.crossing&&m.tunnel&&m.side*m.dir>1.63&&m.s>1121&&m.s<1201;
   if(ramp){
     high=Math.min(high,1.091);
     tail=Math.min(tail,up?3.28:2.61);
   }
   let reach=tail;
   if(!m.tunnel||!m.road||ramp){
     for(let d=ramp?.263:.98;d<tail+.01;d+=ramp?.111:.23){
       const y=m.y+.31+(high-.31)*d/tail-d*level;
       if(floor.camera(m.x-fx*d,ramp?m.y+high-d*level:y,m.z-fz*d)){
         reach=Math.max(ramp?.217:!m.road&&m.tunnel?.642:1.22,d-(ramp?.113:.19));break;
       }
     }
   }
   g.arm=Math.min(reach,damp(g.arm,reach,7,dt));tail=g.arm;
   const lift=high-tail*level+m.air*.68+m.ride;
   cam.position.set(m.x-fx*tail,m.y+lift,m.z-fz*tail);
   const lead=m.bike?(up?2.74:2.182):up?4.2:4.16;
   cam.lookAt(m.x+fx*lead,m.y+(m.bike?.306:.291)+lead*level+m.air*.68+m.ride,m.z+fz*lead);
   cam.fov=(up?58:55)+speed*8+phone*14;
 }
 cam.updateProjectionMatrix();
 return cam;
}
function simulate(delta,ctrl){
 ctrl??=inputDevices.read(input(),Math.min(delta,.1));
 detail.value=g.save.quality;m.tune=g.save.tune;m.taxi=g.save.model===1;
 const bike=g.save.model===2;
 if(m.bike!==bike){
   if(!g.foot&&!g.boat)walker?.hide();
   m.bike=bike;m.roll=0;
 }
 dt=clamp(delta,0,.107);g.time+=dt;g.elapsed+=dt;
 if(g.train)metro.motion(dt,ctrl);
 else if(g.boat)sea.tick(dt,ctrl);
 else if(g.ride)cable.travel(dt,ctrl);
 else if(g.dining)food.step(dt,ctrl);
 else if(g.seat)benches.step(dt,ctrl);
 else if(g.foot){if(!mission.transfer(dt))walk(dt,ctrl);}
 else if(g.job?.swap){m.speed=m.accel=0;m.brake=1;motor.tick(dt,{hand:1},impact);}
 else motor.tick(dt,ctrl,impact);
 if(g.train)metro.label();
 else if(!g.boat){mission.tick(dt);cable.label();if(g.foot){benches.label();food.label();metro.label();}}
 const player=g.foot?person:g.boat||m;
 const enclosed=g.train&&g.view!==2||g.elevator?.glass||g.ride||g.foot&&person.x>238&&person.x<355&&person.z>96&&
    person.z<158&&Math.abs(player.y-skyDeck)<.39||!g.foot&&!g.boat&&m.bore>=0;
 const covered=enclosed||g.foot&&floor.info(player.x,player.z,player.y).tunnel||district.sheltered(player.x,player.y,player.z);
 g.shelter=damp(g.shelter||0,covered?1:0,12,dt);
 g.glassDry=damp(g.glassDry||0,covered?1:0,covered?1.77:3.69,dt);
 if(dt)sound.update(g.boat||m,person,dt);
 bikeMode.value=m.bike?(g.foot||g.boat?1:2):0;
 carGround.set(Math.tan(m.bank)/Math.cos(m.pitch),m.air,m.ride,m.type);
 carPosition.set(m.x,m.y,m.z,Math.tan(m.pitch));carMotion.set(m.fx,m.fz,m.brake,m.speed);
 pedestrian(g.foot&&!g.train?person:null,!g.ride&&!g.seat&&!g.elevator&&!g.dining);
 tickWorld(g.time);
}
function paint(delta,ctrl){
 simulate(delta,ctrl);
 wake.update(m,g,dt);
 const change=g.job?.swap?motion(m,g.job):null;
 car.move(m,g.time,g.job?.passenger,change?.hinge);car.group.visible=true;cam.aspect=innerWidth/innerHeight;
 cam.up.set(0,1,0);interior.value=g.shelter;if(cabin)cabin.group.visible=false;
 sea.draw();food.draw();dash.update();
 hatch.visible=!g.elevator?.glass;
 if(liftFrame)liftFrame.visible=false;
 const camera=g.boat?sea.view(cam,dt,key('KeyB')||g.lookBack):g.foot?walkingView():chase(dt);
 if(m.bike){
   const occupied=!g.foot&&!g.boat;
   if(occupied)walker??=createWalker(floor);
   car.motorcycle(m,occupied,g.time,occupied&&g.view===2,walker,!!g.job?.def.drop||g.job?.parcel);
 }
 if(change){
   customer??=createWalker(floor,true);customer.board(change,g.time);
 }else if(g.job?.cab&&!g.job.passenger||g.job?.errand&&!g.job.parcel){
   customer??=createWalker(floor,true);customer.wait(g.aim.wait,g.foot?person:m,g.time,!!g.job.errand);
 }else if(g.job?.parked&&g.aim?.drop){
   customer??=createWalker(floor,true);customer.wait(g.aim,g.foot?person:m,g.time);
 }else if(g.farewell&&Math.hypot((g.foot?person:m).x-g.farewell.x,(g.foot?person:m).z-g.farewell.z)<21){
   customer??=createWalker(floor,true);customer.wait(g.farewell,g.foot?person:m,g.time,g.farewell.parcel);
 }else {g.farewell=null;customer?.hide();}
 marks.update(g,g.boat||(g.foot?person:m),camera);
 render(camera,g.time);
}
// Reduce the frame rate when parked and idle.
// Inputs wake the renderer on the next animation frame. Never throttle a run.
let lastInput=0;
function active(){lastInput=performance.now();stamp=Math.min(stamp,lastInput);}
function interval(t){
 const idle=t-lastInput;
 if(idle>25000&&!g.job&&!g.ride&&!g.train&&!g.dining&&!g.elevator&&!g.drag&&!g.pad&&
    !keyset.size&&Math.abs((g.boat||m).speed)<.08&&
    (!g.foot||Math.abs(person.vx)+Math.abs(person.vz)+person.h<.01))return idle>120000?100:50;
 return 1000/(g.save.quality===1||g.touch?30:60);
}
function loop(t){
 if(g.paused||g.away||document.hidden)return;
 if(t+.66>=stamp){
   const delta=t-previous;previous=t;
   const ctrl=inputDevices.read(input(),Math.min(delta*.001,.1));
   if(g.paused)return;
   if(g.foot&&!g.ride&&!g.train&&!g.seat&&!g.dining&&!g.elevator){
      const t=Math.min(delta,100);
      person.yaw+=t*.00219*(key('ArrowRight')-key('ArrowLeft'));
      person.pitch=clamp(person.pitch+t*.00142*(key('KeyI')-key('KeyK')),-1.459,1.126);
   }
   paint(delta*.001,ctrl);const period=interval(t);stamp+=period*(1+Math.floor((t+.66-stamp)/period));
 }
 if(!g.paused&&!g.away)frame=requestAnimationFrame(loop);
}
function play(){
 g.syncPad();cancelAnimationFrame(frame);lastInput=stamp=previous=performance.now();
 if(!g.paused&&!g.away&&!document.hidden)frame=requestAnimationFrame(loop);
}
function action(k){
 if(k==='Escape'||k==='KeyM'){pane.open();return;}
 if(g.paused)return;
 if(k==='KeyL'){pane.open(0,5);return;}
 if((k==='KeyF'||k==='KeyE'||k==='KeyC')&&metro.use(k))return;
 if(k==='KeyX'){pane.open(0,4);return;}
 if(k==='KeyT'){
   if(g.job?.cab||g.job?.errand){g.notice('订单进行中','在地图结束订单后可换车。');return;}
   if(g.foot||g.boat||Math.abs(m.speed)>1.12){g.notice('请在车内停稳后换车','');return;}
   g.save.model=(g.save.model+1)%3;car.choose(g.save.model);persist(g.save);g.hintUntil=g.time+7;
   g.notice(['岚影 GT','山城出租','雾行 RS'][g.save.model],
     ['按 E 开始附近的挑战。','按 E 接客，在金色标记处停稳。','按 E 接跑腿单，按 C 切换骑手视角。'][g.save.model],2.93);
 }
 if(k==='KeyG'){sound.note('horn');}
 if(k==='KeyV'){g.save.audio=!g.save.audio;persist(g.save);sound.sync();if(g.save.audio)enable();dash.notice(g.save.audio?'声音开启':'已静音','',1.5);}
 if(k==='KeyH')g.hide=!g.hide;
 if((k==='KeyF'||k==='KeyE')&&sea.interact(k))return;
 if(k==='KeyF'&&g.dining){food.clear();return;}
 if(k==='KeyF'&&g.seat){benches.stand();return;}
 if(k==='KeyF'&&g.ride){g.notice('乘坐长江索道','按 E 可快速到站。');return;}
 if(k==='KeyF'){
   if(!door())g.notice(g.foot?'靠近车门再上车':Math.abs(m.speed)>1.55?'请先停车':'车门旁空间不足',g.foot?'按 R 可立即返回车内。':'',1.9);
   else sound.note('door');
   g.hintUntil=g.time+7;
 }
 if(k==='KeyC'){g.view=(g.view+1)%(g.foot?2:3);g.redraw=true;}
 if(k==='KeyR'){
   if(g.job)mission.restart();
   else if(g.boat){const p=g.boat.home;sea.start(p);g.notice('返回出发码头',p.label,1.7);}
   else if(g.foot){food.clear();g.seat=null;cable.leave();metro.clear();walker.hide();g.foot=false;g.elevator=null;g.view=0;g.yaw=m.heading;g.orbit=g.lift=0;}
   else{
     const saved=m.safe,road=m.road||saved?.main;
     if(road){
       const s=m.road?m.s:saved.s,dir=m.road?m.dir:saved.dir;
       const a=starts.find(d=>d.r===road.id);
       const w=road.widthAt(s)*.5;
       teleport(a?.id||road.id,s,(road.oneWay?0:road.loop?.48:w*.63)*dir,dir);
     }else if(saved){
       teleport({...saved,id:m.id,rough:!!saved.open});
     }else teleport(m.id);
     g.notice('车辆已复位',m.name,1.52);
   }
   g.redraw=true;
 }
 if(k==='KeyE'){
   if(food.use()||benches.interact())return;
   const station=cable.platform();
   if(g.ride)cable.disembark();
   else if(station)cable.start(station);
   else mission.interact();
 }
 if(k==='KeyN'){setTime((mode.value+1)%lighting.length);g.save.sky=mode.value;persist(g.save);g.redraw=true;dash.notice(lighting[mode.value].name,lighting[mode.value].time,1.68);}
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.repeat&&(e.code==='KeyM'||e.code==='Escape'))return;
 if(!e.repeat)active();
 if(pane.keyboard(e))return;
 if(!e.repeat&&e.code!=='KeyV')enable();
 if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
 if(!e.repeat)action(e.code);
 keyset.add(e.code);
});
window.addEventListener('keyup',e=>keyset.delete(e.code));
function focusChange(){
 keyset.clear();g.drag=false;inputDevices.release();sound.sync();play();
}
window.addEventListener('blur',()=>{g.away=true;focusChange();});
window.addEventListener('focus',()=>{g.away=false;focusChange();});
document.addEventListener('visibilitychange',focusChange);
window.addEventListener('pageshow',e=>{if(e.persisted){g.away=!document.hasFocus();focusChange();}});
root.addEventListener('pointerdown',active,{capture:true,passive:true});
window.addEventListener('pagehide',()=>{sound.sync();persist(g.save);});
function mouseLook(dx,dy){
 if(g.seat?.q.scope){const f=g.view?.373:.169;dx*=f;dy*=f;}
 if(g.foot){person.yaw+=dx*.006;person.pitch=clamp(person.pitch-dy*.005,-1.459,1.126);}
 else{g.orbit+=dx*.006;g.lift=clamp(g.lift+dy*.004,-.62,2.1);}
}
let activePointer=-1,lx=0,ly=0;
canvas.addEventListener('pointerdown',e=>{
 if(g.paused||g.drag)return;
 enable();g.drag=true;activePointer=e.pointerId;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(!g.drag||activePointer!==e.pointerId||g.paused)return;
 const gain=e.pointerType==='touch'?1.84:1;
 mouseLook((e.clientX-lx)*gain,(e.clientY-ly)*gain);
 lx=e.clientX;ly=e.clientY;
});
canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===activePointer){g.drag=false;activePointer=-1;}});
canvas.addEventListener('wheel',e=>{active();if(g.seat?.q.scope){g.view=Number(e.deltaY>0);g.redraw=true;}
 else if(g.foot&&!g.view)person.zoom=clamp((person.zoom||0)+e.deltaY*.0016,-.958,1.31);
 else g.zoom=clamp((g.zoom||0)+e.deltaY*.002,-.94,1.95);},{passive:true});

if(search.get('color'))car.paint('#'+search.get('color'));
const param=k=>search.has(k)?Number(search.get(k)):undefined;
const entry=search.get('place')||'hongya',firstWalk=walkingEntry(entry);
if(firstWalk)mission.visit(firstWalk);
else teleport(entry,param('s'),param('off'),param('dir'));
if(search.has('rail')){
 const line=railTrips[Number(search.get('rail'))];
 if(line)metro.start(line,search.has('reverse'));
}
if(search.has('test')){
 window.cq={Target:T.WebGLRenderTarget,render,get walker(){return walker},motor,sea,ports,metro,railTrips,cable,cableStops,g,m,scene,planPath,sound,pane,dash,mission,jobs,marks,eachStreet,neighbors,cam,car,person,floor,district,paint,simulate,door,onFoot,teleport,roadMemory,search,action,routes,
   qianStation,squareStation,westJunction,dusk,mode,setTime,R,starts,angle,freeze:()=>{g.paused=true;play()},resume:()=>{g.paused=false;play()}};
 if(search.has('still'))g.paused=true;
}
paint(0);
finishBuild();
document.getElementById('status').hidden=true;
play();
