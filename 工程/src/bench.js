import {seats} from './quay.js';
import {angle,clamp} from './ground.js';

export function riversideSeats(g,p,floor){
 function nearest(){
   if(!g.foot||g.ride||g.elevator||g.job||p.h>.074)return;
   let best=.806,seat;
   for(const q of seats){
     if(Math.abs(q.y-p.y)>.1)continue;
     const dx=p.x-q.x,dz=p.z-q.z;
     const d=Math.hypot(dx,dz);
     if(d<best){best=d;seat=q;}
   }
   return seat;
 }
 function label(){
   const seat=g.seat?.q||nearest();
   if(seat){
     g.interact=g.seat?'起身':seat.street?'坐下休息':'坐下看江';g.actionKey='E';
   }
 }
 function stand(){
   const a=g.seat;
   if(!a)return;
   const {q,origin}=a;
   const x=q.x+.414*Math.sin(q.yaw),z=q.z+.414*Math.cos(q.yaw);
   const y=floor.stand(x,q.y,z,true,.1);
   Object.assign(p,y==null?origin:{x,y,z});
   p.reset=true;p.pitch=-.075;
   g.view=a.back;g.seat=null;g.redraw=true;
 }
 function interact(){
   if(g.seat){stand();return true;}
   const q=nearest();if(!q)return false;
   g.seat={q,origin:{x:p.x,y:p.y,z:p.z},back:g.view};
   Object.assign(p,{x:q.x,y:q.y,z:q.z,yaw:q.yaw,pitch:.042,vx:0,vz:0,h:0,vy:0});
   g.redraw=true;g.view=1;
   g.notice((q.place||'南滨路')+(q.street?' · 街角长椅':' · 江边座椅'),'拖动环顾　·　切换视角　·　前进起身',2.4);
   return true;
 }
 function step(dt,ctrl){
   if(ctrl.gas||ctrl.stop||ctrl.hand){stand();return;}
   const {yaw}=g.seat.q;
   p.yaw=yaw+clamp(angle(p.yaw-yaw)+(ctrl.turn||0)*dt*1.44,-1.53,1.53);
   p.pitch=clamp(p.pitch,-.74,1.017);
 }
 function view(camera,walker){
   const {q}=g.seat;
   const yaw=q.yaw,look=angle(p.yaw-yaw);
   const fx=Math.sin(yaw),fz=Math.cos(yaw);
   if(g.view){
     walker.hide();
     camera.position.set(q.x+fx*.082,q.y+.445+.001*Math.sin(g.time*2.78),q.z+fz*.082);
     camera.rotation.set(p.pitch,p.yaw+Math.PI,0,'YXZ');
     camera.fov=68;
   }else{
     walker.rest(q,look,g.time);
     // Keep the lens in front of adjacent planters, even at full drag.
     const a=clamp(.986-look*1.38,-1.155,1.155);
     const d=1.03+.22*Math.max(0,1.45-camera.aspect);
     camera.position.set(q.x+d*Math.sin(yaw+a),q.y+.394-p.pitch*.271,q.z+d*Math.cos(yaw+a));
     camera.lookAt(q.x+.11*fx,q.y+.287,q.z+.11*fz);
     camera.fov=50;
   }
   camera.updateProjectionMatrix();return camera;
 }
 return {label,interact,step,view,stand};
}
