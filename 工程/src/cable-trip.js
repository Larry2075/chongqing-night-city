import {cableStops,cableYaw} from './platforms.js';
import {service} from './ropeway.js';
import {ropeAxis,ropePoint} from './rope-route.js';
import {clamp} from './ground.js';

// A manually controlled crossing in the same physical cabin visible from
// the streets. A rider can look out, change view or finish the ride early.
export function cableTrip(g,p,onFoot,floor){
 const place=cableStops.map(s=>s.place);
 function platform(){
   if(!g.foot||g.ride||g.elevator||g.job)return;
   return cableStops.find(({place:q})=>Math.hypot(q.x-p.x,q.z-p.z)<3.56&&Math.abs(q.y-p.y)<.39);
 }
 function leave(){
   if(!g.ride)return;
   const to=g.ride.to;
   // Resume at the far platform, just before normal service reverses.
   service.offset=(to===1?204:422)-115-g.time+.01;
   service.position=null;service.rider.value=0;
   g.ride=null;g.missionText=null;g.interact='';g.view=0;g.redraw=true;
 }
 function disembark(){
   const end=g.ride.to,{x,y,z,yaw}=place[end];
   leave();onFoot(x,y,z,yaw,-.078);
   g.notice(cableStops[end].name+'站','乘车结束　·　转身出站，或按 R 返回车内',3.4);
   g.chime?.('stop');g.hintUntil=g.time+8;
 }
 function start(stop){
   const from=stop.i,dir=stop.dir,to=1-from;
   g.ride={from,to,dir,d:0,phase:0,centre:ropePoint(from,1),sway:0};
   g.chime?.('start');g.platform=null;g.aim=null;g.path=null;g.view=0;g.redraw=true;
   p.yaw=place[from].yaw;p.pitch=-.064;p.vx=p.vz=p.h=p.vy=0;
   service.position=from;service.rider.value=1;
   g.notice('长江索道','拖动环顾　·　C 切换视角　·　按住前进加速',3.72);
 }
 function travel(dt,ctrl){
   const a=g.ride;
   if(!a)return;
   const speed=ctrl.fast?5:ctrl.gas?2.8:1;
   p.yaw+=dt*1.54*(ctrl.turn||0);
   a.d+=dt*speed;
   const t=clamp(a.d/53,0,1);
   const f=t<.1?t*t/.18:t>.9?1-(1-t)**2/.18:(t-.05)/.90;
   a.phase=f;
   service.position=a.from+f*a.dir;
   const q=ropePoint(service.position,1,0,a.centre);
   a.sway=Math.sin(g.time*2.88)*.009*Math.sin(f*Math.PI);
   const delta=.44*a.dir;
   p.x=q.x+Math.sin(cableYaw)*delta-Math.cos(cableYaw)*.174;
   p.z=q.z+Math.cos(cableYaw)*delta+Math.sin(cableYaw)*.174;
   p.y=q.y+.118;
   if(t>=1)disembark();
 }
 function label(){
   if(g.ride){
      const a=g.ride,{name}=cableStops[a.to];
      g.interact='快速到站';g.actionKey='E';
      g.missionText={title:'长江索道',info:'开往'+name+'站',hint:Math.floor(a.phase*100)+'%'};
   }else{
      const s=platform();g.platform=s;
      if(s)g.interact='乘索道去'+cableStops[1-s.i].name;
   }
 }
 function view(camera){
   const a=g.ride,q=a.centre;
   let dist=0;
   if(g.view===1){
     const d=clamp(Math.min(a.phase,1-a.phase)*ropeAxis.length-6,0,5.41);
     for(let i=1.68;i<d;i+=.37){
       if(floor.camera(q.x-Math.sin(p.yaw)*i,q.y+.97+i*.27,q.z-Math.cos(p.yaw)*i))break;
       dist=i;
     }
   }
   if(dist>1.64){
      camera.fov=61;service.rider.value=0;
      const altitude=clamp(.237-p.pitch,-.339,.95);
      camera.position.set(q.x-Math.sin(p.yaw)*dist,q.y+.924+dist*altitude,q.z-Math.cos(p.yaw)*dist);
      camera.lookAt(q.x,q.y+.81,q.z);
   }else{
      service.rider.value=1;
      camera.position.set(p.x,p.y+.585,p.z);
      camera.fov=camera.aspect<1?88:73;
      camera.rotation.set(p.pitch,p.yaw+Math.PI,a.sway,'YXZ');
   }
   camera.updateProjectionMatrix();return camera;
 }
 return {platform,start,travel,view,label,leave,disembark};
}
