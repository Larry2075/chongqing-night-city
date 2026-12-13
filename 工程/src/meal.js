import {localX,localDepth} from './market-route.js';
import {stalls,sampleCount} from './stalls.js';
import {bankAngle} from './bank.js';
import {angle,clamp} from './ground.js';
import {persist} from './contract.js';
import {service} from './tableware.js';
import {UNIT} from '../data/site-survey.js';

const S=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function kitchen(g,p,mountActor){
 let crockery;
 const yaw=-bankAngle;
 function find(){
   if(!g.foot||g.job||g.ride||g.elevator||g.seat||p.h>.061||Math.abs(p.y-stalls[0].place.y)>.173)return;
   for(const s of stalls){
      const {x,z}=s.place;
      if((p.x-x)**2+(p.z-z)**2<1.193)return s;
   }
 }
 function clear(){
   if(!g.dining)return;
   g.view=g.dining.restore;p.pitch=-.126;p.reset=true;
   g.redraw=true;g.dining=null;
 }
 function use(){
   if(g.dining){clear();return true;}
   const s=find();if(!s)return false;
   const {place}=s;
   g.dining={s,start:g.time,restore:g.view,done:false};
   g.view=0;g.redraw=true;
   Object.assign(p,place,{yaw,pitch:-.738,h:0,vy:0,vx:0,vz:0});
   g.hintUntil=0;
   g.notice(s.title,'切换视角看碗里　·　移动可离开',1.64);
   g.chime?.('ceramic');
   return true;
 }
 function label(){
   const s=find();
   if(!s)return;
   g.interact=g.dining?'放下碗':'尝尝'+s.name;
   g.actionKey='E';
 }
 function step(dt,ctrl){
   if(ctrl.gas||ctrl.stop||ctrl.hand){clear();return;}
   const m=g.dining;
   p.yaw=yaw+clamp(angle(p.yaw-yaw)+(ctrl.turn||0)*dt*1.31,-1.34,1.34);
   p.pitch=clamp(p.pitch,-1.129,.211);
   if(!m.done&&g.time-m.start>1.887){
     m.done=true;
     const b=1<<m.s.i,data=g.save,first=!(data.snacks&b);
     data.snacks|=b;
     const n=sampleCount(data.snacks);
     const points=first?(n===stalls.length?95:25):0;
     if(points){data.points+=points;persist(data);}
     const progress=n===stalls.length?'已尝遍四楼市集':'山城小吃  '+n+' / '+stalls.length;
     g.notice(m.s.title,progress+(first?'　+'+points+' 积分':''),2.8);
     g.chime?.(first&&n===stalls.length?'finish':'stop');
   }
 }
 function draw(){
   if(!g.foot||Math.abs(p.y-stalls[0].place.y)>2.12||Math.abs(localX(p.x,p.z)-5.5)>32.7||
      Math.abs(localDepth(p.x,p.z)-5.918)>5.65){
     if(crockery)crockery.hide();
     return;
   }
   crockery??=service(mountActor);
   crockery.show(g.time,!!g.dining);
 }
 function view(cam,walker){
   const a=g.dining,elapsed=g.time-a.start;
   const bite=S((elapsed-.666)/.986)-S((elapsed-1.932)/.738);
   const pull=S((elapsed-.41)/.422)-S((elapsed-1.95)/.582);
   const bob=.004*Math.sin(g.time*2.613);
   const tilt=angle(p.yaw-yaw);
   const bowl=crockery.bowl.set(-.056,1.163+.116*pull+bob,.463-.065*pull);
   const tip=crockery.tip.set(-.012+.078*(1.-pull)+.024*bite,
     bowl.y+.086+(.057-.057*pull)+.111*bite,
     bowl.z-.022-.103*bite-.021*(1-pull));
   const nibble=S((elapsed-.636)*9.4)-S((elapsed-1.75)*13);
   walker.taste(a.s.place,yaw,tilt,g.time,bite,bowl,tip,!!g.view,crockery.pinch);
   crockery.hold(walker.mesh,a.s.i,bite,nibble);
   const fx=Math.sin(yaw),fz=Math.cos(yaw);
   if(g.view){
     cam.fov=68;
     cam.position.set(p.x+fx*.12*UNIT,p.y+(1.632-.054*bite+bob)*UNIT,p.z+fz*.12*UNIT);
     cam.rotation.set(p.pitch,p.yaw+Math.PI,0,'YXZ');
   }else{
     const az=yaw+.516-tilt;
     const d=.563+.089*clamp((1.023-cam.aspect)*1.45,0,1);
     cam.position.set(p.x+d*Math.sin(az),p.y+.476-p.pitch*.11,p.z+d*Math.cos(az));
     cam.lookAt(p.x+fx*.084,p.y+.432,p.z+fz*.084);
     cam.fov=47;
   }
   cam.updateProjectionMatrix();return cam;
 }
 return {step,use,clear,draw,label,view};
}
