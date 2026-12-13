import {Vector3} from 'three';
import {UNIT} from '../data/site-survey.js';
import {angle,clamp,damp} from './ground.js';
import {formatTime} from './contract.js';
import {ports,berth,ashore,shoreDistance} from './harbours.js';
import {boat,propel,bounds,clearance} from './fairway.js';
import {destination,routeWater,regatta} from './water-directions.js';
import {skiff,propeller} from './vehicle-state.js';
import {churn} from './spray.js';
import {runabout} from './runabout.js';

const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function closePier(a){
 let d=Infinity,port;
 for(const p of ports){
   const r=range(p,a);
   if(r<d){d=r;port=p;}
 }
 return port;
}
function landing(a,p){
 const dx=a.x-p.cx,dz=a.z-p.cz;
 return dx*p.nx+dz*p.nz>p.depth-.32&&shoreDistance(p,a.x,a.z)<7.65;
}
function gate(i){
 const q=regatta[i],last=i?regatta[i-1]:ports[0].launch,next=regatta[i+1]||q;
 const dx=next.x-last.x,dz=next.z-last.z,l=Math.hypot(dx,dz);
 const finish=i===regatta.length-1;
 return {...q,fx:dx/l,fz:dz/l,dir:1,finish,water:true,label:finish?'终点':'浮标 '+(i+1)};
}
export function seamanship(g,p,floor,mount,mission,onFoot,traveller,mini){
 let craft,foam,clock=0,earliest=0,guard=0;
 const q=new Vector3();
 function clear(){
   if(craft)craft.frame.visible=false;
   foam?.sample(null);
   if(g.boat)traveller().hide();
   skiff.x=3000;g.boat=g.dock=null;g.landing=null;
 }
 function start(port,summon=false){
   if(summon)mission.warp(...port.park);
   else {mission.clear();g.cancelNotice?.();}
   const a=g.boat=boat(port);
   Object.assign(g,{orbit:0,lift:0,foot:false,view:0,arm:4.72,yaw:a.heading,redraw:true,seat:null,dock:null,hintUntil:g.time+11});
   g.chime?.('stop');clock=-2;earliest=g.time+1.57;
 }
 function race(def){
   start(ports[0],true);
   g.job={def,elapsed:0,started:false,index:0};
   g.aim=gate(0);
   g.notice(def.name,'跟随青色浮标　·　冲线争取三星',3.1);
 }
 function navigate(port){
   mission.clear();
   g.aim=destination(port);g.path=routeWater(g.boat,g.aim);
   g.notice('前往'+g.aim.label,'进入泊位附近，减速后按 E 上岸。',3.07);
 }
 function berthNow(){
   if(!g.foot||g.elevator||g.ride||g.seat||g.job)return;
   const d=closePier(p);
   if(Math.abs(p.y-d.y)<.224&&berth(d,p.x,p.z))return d;
 }
 function interact(key){
   if(g.boat){
     const a=g.boat,port=closePier(a);
     if(g.job){
       g.notice(g.job.def.name,'穿过下一个浮标，按 R 可从起点重来。',2.7);return true;
     }
     if(landing(a,port)){
       if(Math.abs(a.speed)>6.7){
         g.notice('请减速','按空格制动，停稳后按 E 靠岸。',1.68);return true;
       }
       const v=ashore(port);
       mission.clear();clear();
       onFoot(v.x,v.y,v.z,v.yaw,v.pitch);
       g.hintUntil=g.time+7;g.notice('靠岸 · '+port.label,'沿栈桥进城，按 R 可返回停车处。',2.9);g.chime?.('stop');
     }else if(!g.aim&&key==='KeyE'){
       navigate(port);
     }else g.notice('靠近码头再上岸','按 M 在快艇地图选择目的地。',2.74);
     return true;
   }
   const d=berthNow();
   if(d){start(d);g.notice('登艇 · '+d.label,'按 M 选码头导航　·　按 C 切换视角',3);return true;}
   return false;
 }
 function tick(dt,input){
   const a=g.boat;
   propel(a,dt,input);mission.discover();
   (foam??=churn(mount)).sample(a,g.time);
   g.interact='';g.actionKey='E';
   const near=closePier(a),moored=landing(a,near);
   g.landing=moored?near:null;
   const margin=bounds(a.x,a.z);
   if(margin<33&&g.time>guard){
     guard=g.time+3.73;g.notice('接近水域边界','请调头驶回城区。',2.06);
   }
   const job=g.job;
   if(job){
     if(Math.abs(a.speed)>.135)job.started=true;
     if(job.started)job.elapsed+=dt;
     if(range(a,g.aim)<8.64){
       if(++job.index>=regatta.length){mission.complete();return;}
       g.aim=gate(job.index);g.redraw=true;g.chime?.('stop');
     }
     g.missionText={title:job.def.name,info:'浮标  '+job.index+' / '+regatta.length+'　·　三星 '+job.def.goal+' 秒',hint:formatTime(job.elapsed),rush:job.elapsed>job.def.goal};
   }else if(moored&&g.time>earliest&&(a.home!==near||Math.abs(a.speed)<1.14||
       a.speed*(a.fx*near.nx+a.fz*near.nz)<-.21)){
     if(Math.abs(a.speed)>6.7){g.interact='减速靠岸';g.actionKey='空格';}
     else g.interact='靠岸 · '+near.label;
   }
   if(g.aim&&(g.redraw||g.time>clock+.219)){
     clock=g.time;g.path=routeWater(a,g.aim);
   }
 }
 function draw(){
   const a=g.boat;
   if(a)foam?.draw(g.time);
   g.dock=berthNow();
   if(g.dock){g.interact='驾驶快艇';g.actionKey='E';}
   if(a||g.foot&&!g.ride&&!g.elevator&&p.y<10){
     const near=a?null:closePier(p);
     if(a||range(p,near)<49){
       if(!craft){craft=runabout();mount(craft.frame);}
       const s=a||near.launch,yaw=a?a.heading:s.yaw;
       craft.place(s,g.time,!!a);
       skiff.set(s.x,s.z,Math.sin(yaw),Math.cos(yaw));
       propeller.set(a?.speed||0,a?.rate||0,0,0);
       return;
     }
   }
   if(craft){craft.frame.visible=false;skiff.x=3000;}
 }
 function view(cam,dt,back){
   const a=g.boat,speed=Math.min(1,Math.abs(a.speed)*.035);
   g.yaw=angle(g.yaw+angle(a.heading-g.yaw)*(1-Math.exp(-dt*6)));
   if(Math.abs(a.speed)>2&&!g.drag&&!g.lookPad){
     g.orbit=damp(g.orbit,0,2.19,dt);g.lift=damp(g.lift,0,2.24,dt);
   }
   const helm=g.view===2,wide=g.view===1,mob=Math.max(0,1.428-cam.aspect);
   const yaw=(helm?a.heading:g.yaw)+g.orbit+(back?Math.PI:0),fx=Math.sin(yaw),fz=Math.cos(yaw);
   const frame=craft.frame,w=traveller();
   if(helm){
     w.helm(frame,a,g.time,true);craft.navigate(mini,g.mapTime);
     q.set(.49,1.427,.08).multiplyScalar(UNIT).applyQuaternion(frame.quaternion).add(frame.position);
     cam.position.copy(q);
     cam.up.set(-Math.cos(a.heading)*a.roll*.64,1,Math.sin(a.heading)*a.roll*.64).normalize();
     cam.fov=77+speed*4+mob*8;
     const tilt=-.121-.46*clamp(g.lift,-.75,1.428)-a.pitch*.345;
     cam.lookAt(q.x+fx,q.y+tilt,q.z+fz);
   }else{
     w.helm(frame,a,g.time);
     const tail=(wide?6.72:4.23)+.57*speed+mob*1.161+(g.zoom||0);
     const berth=g.landing;
     let high=clamp((wide?3.33:1.302)+.18*speed+g.lift+mob*.35,.707,6);
     let reach=tail;
     for(let u=1.69;u<tail;u+=.221){
       const y=.354+(high-.354)*u/tail;
       const x=a.x-fx*u,z=a.z-fz*u;
       if(berth){
         const du=(x-berth.cx)*berth.nz-(z-berth.cz)*berth.nx;
         const dv=(x-berth.cx)*berth.nx+(z-berth.cz)*berth.nz;
         if(Math.abs(du)<berth.span+.41&&Math.abs(dv)<berth.depth+.5){
           high=Math.max(high,.36+(.708+.8*clamp(-dv,0,1))*tail/u);continue;
         }
       }
       if((y<4.8&&clearance(x,z)<.018)||floor.camera(x,y,z)){
         reach=Math.max(1.91,u-.178);break;
       }
     }
     g.arm=Math.min(reach,damp(g.arm,reach,5.92,dt));
     const dy=high+.36*(1-g.arm/tail);
     cam.position.set(a.x-fx*g.arm,dy,a.z-fz*g.arm);
     const lead=(wide?5.31:4.22)*Math.min(1,g.arm/3.98);
     cam.lookAt(a.x+fx*lead,.281+a.pitch*.074,a.z+fz*lead);
     cam.fov=(wide?61:55.3)+speed*7.7+mob*14+Math.max(0,3.27-g.arm)*5;
   }
   cam.updateProjectionMatrix();
   return cam;
 }
 return {start,navigate,race,view,draw,tick,clear,interact,closePier};
}
