import {trainRoutes} from './transport.js';
import {dispatch,bogieBase,carLength} from './rolling-stock.js';
import {inStation,platforms,stationOffset} from './metro-plan.js';
import {clamp} from './ground.js';
import {UNIT} from '../data/site-survey.js';
import {conductor} from './train-cab.js';

// Short playable sections of the real-time lines. The occupied car is
// part of the same consist visible from the street. Only its timetable
// is suspended. Neighbouring trains keep running in either direction.
const choices=[
 ['千厮门大桥','6 号线','江北嘴','渝中半岛','qian'],
 ['东水门大桥','6 号线','渝中半岛','南岸','east'],
 ['朝天门大桥','环线','江北','南岸','arch'],
 ['溉澜溪站','9 号线','头塘方向','五里店方向','jianggai']
];
const startS=19.418;
export const railTrips=choices.map(([label,line,from,to,road],i)=>{
 const r=trainRoutes[i*2+1],p=r.path.sample(r.stop?r.stop-carLength*2.5:r.path.length*.5).p;
 return {id:i,rail:true,label,zone:line,x:p[0],y:p[1],z:p[2],from,to,road,
   description:r.stop?'高架进站　·　开门停靠后可下车':'穿行桥梁下层　·　可切换司机室与车窗视角'};
});
export function linePreview(id){
 const {path}=trainRoutes[2*id],points=[];
 const end=path.length-startS;
 function add(d){
   const {p:[x,y,z]}=path.sample(d);
   points.push({x,y,z});
 }
 add(startS);
 for(const d of path.lengths)if(d>startS&&d<end)add(d);
 add(end);
 return {distance:(end-startS)/UNIT,points};
}
export function metroTrip(g,p,mission,onFoot,mount){
 let cab;
 function clear(){
   const a=g.train;
   if(!a)return;
   const {index:i,route:r}=a;
   // Hand the stopped train back to the schedule without a jump along
   // the platform. At the other end the whole consist enters the tunnel.
   if(r.stop){
     const clock=a.atStation?(i%2?30.32:102.6):a.s<r.stop?1.4:84.1;
     dispatch.offset[i]=clock-g.time+107*(Math.ceil(g.time/107)+1);
   }else{
     const v=(r.bridgeId==='chaotianmen'?56:48)*UNIT/3.6;
     const x=r.path.length;
     dispatch.offset[i]=(a.s-x*(i%2?.58:.62))/v-g.time+
        (x+170)/v*(1+Math.ceil(g.time*v/(x+170)));
   }
   dispatch.unit=g.train=null;g.aim=g.path=null;
   g.missionText=null;g.interact='';g.view=0;g.redraw=true;
   if(cab)cab.hide();
 }
 function station(){
   if(!g.foot||g.train||g.job||g.ride||g.elevator||!inStation(p))return;
   const side=stationOffset(p.x,p.z);
   if(Math.abs(side)<3.88)return +(side>0);
 }
 function start(site,reverse=false,board=false){
   const id=site.id,i=id*2+Number(reverse),route=trainRoutes[i];
   if(!board){
     if(route.stop)mission.warp(...platforms[i-6].park);
     else mission.warp(site.road);
   }else mission.clear();
   const s=board?route.stop:startS;
   const target=board||!route.stop?route.path.length-startS:route.stop;
   const no=route.stop?i-6:0;
   const from=reverse?site.to:site.from,to=reverse?site.from:site.to;
   dispatch.unit=g.train={index:i,route,site,from,to,no,s,target,atStation:board,depart:board,released:true,
     speed:0,throttle:0,brake:0,opening:+board,end:false,scan:0,run:0,kph:0,age:0,stopTime:0,
     cap:route.stop?68:site.id===2?78:72,range:(target-s)/UNIT,shown:-1,preview:linePreview(id)};
   const {p:[x,y,z]}=route.path.sample(s);
   onFoot(x,y,z,0,0);g.aim=g.path=g.platform=null;
   g.view=0;g.hintUntil=g.time+9;g.redraw=true;g.seat=null;
   placement(g.train);
   g.chime?.('start');
   g.notice(site.zone+'　'+site.label,g.touch?'油门发车　·　轻触视角　·　拖动环顾':
      g.pad?'RT 发车　·　LT 制动　·　X 切换视角':'按 W 发车　·　S 制动　·　C 切换视角',3.77);
 }
 function exit(){
   const a=g.train;
   if(!a)return;
   if(a.route.stop){
     const index=a.no;
     clear();
     const v=platforms[index].place;
     onFoot(v.x,v.y,v.z,v.yaw,v.pitch);
     g.notice('溉澜溪站','沿绿色出口指示乘电梯下到江溉大道',2.7);
   }else{
     mission.warp(a.site.road);g.notice(a.site.label,'已返回桥面',1.76);
   }
 }
 function use(k){
   const a=g.train;
   if(!a){
     const choice=station();
     if(k!=='KeyE'||choice==null)return false;
     start(railTrips[3],choice===1,true);return true;
   }
   if(k==='KeyC'){
     g.view=(g.view+1)%3;p.yaw=p.pitch=0;g.redraw=true;
     g.notice(['司机室','车厢','车头'][g.view],g.view===1?'拖动环顾两侧车窗':'',1.25);
   }else if(k==='KeyF')exit();
   else if(k==='KeyE'){
     if(a.end)start(a.site,a.index%2===0);
     else if(a.atStation)exit();
     else{p.yaw=p.pitch=0;g.redraw=true;}
   }else return false;
   return true;
 }
 const front={p:[0,0,0]},rear={p:[0,0,0]};
 function placement(a){
   const d=a.s-(g.view===1?carLength:0);
   const A=a.route.path.sample(d-bogieBase*.5,rear).p,B=a.route.path.sample(d+bogieBase*.5,front).p;
   const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],l=Math.hypot(x,z);
   p.x=(A[0]+B[0])*.5;p.y=(A[1]+B[1])*.5;p.z=(A[2]+B[2])*.5;
   a.heading=Math.atan2(x,z);a.pitch=Math.atan2(y,l);
   const d2=g.view===2?2.97:g.view===1?Math.PI:1.149;
   p.yaw=clamp(p.yaw,-d2,d2);p.pitch=clamp(p.pitch,-.773,.841);
   a.azimuth=a.heading+p.yaw+(g.view===1?-.5*Math.PI+.449:g.view===2?Math.PI:0);
 }
 function motion(dt,c){
   const a=g.train;
   const gas=c.fast?1:c.gas||0,brake=c.hand?1:c.stop||0;
   p.yaw+=(c.turn||0)*dt*1.8;
   if(gas<.025)a.released=true;
   if(a.atStation&&a.released&&gas>.03&&!a.closing){
     g.chime?.('start');a.closing=true;
     a.target=a.route.path.length-startS;a.range=(a.target-a.s)/UNIT;
   }
   if(a.atStation){
     a.opening=clamp(a.opening+dt*(a.closing?-1.034:.817),0,1);
     if(a.closing&&a.opening===0){a.atStation=false;a.depart=true;}
   }
   if(!a.atStation&&!a.end){
     let time=dt;
     // Physical metres and seconds, finite jerk and a braking curve into
     // each stop. Coasting is possible at all times between the portals.
     while(time>1e-7){
       const h=Math.min(.024,time),v=a.speed;
       const desired=brake>0?-1.72*brake:gas>0?1.177*gas-.175*(v/20)**2:-.046;
       a.throttle+=clamp(desired-a.throttle,-h*3.86,h*2.98);
       const approach=Math.sqrt(Math.max(0,2.29*a.range));
       const limit=Math.min(a.cap/3.6,approach);
       const speed=Math.min(limit,Math.max(0,v+a.throttle*h));
       const delta=(speed+v)*.5*h;
       a.brake=+(v>speed+.004||brake>.04);a.speed=speed;
       a.run+=delta;a.s=Math.min(a.target,a.s+delta*UNIT);
       a.range=(a.target-a.s)/UNIT;
       if(a.range<.035){
         a.s=a.target;a.range=a.speed=a.throttle=0;a.brake=1;
         a.atStation=!!a.route.stop&&!a.depart;a.end=!a.atStation;
         a.stopTime=g.time;a.opening=0;a.released=gas<.01;
         if(a.atStation){a.closing=false;g.notice('溉澜溪站',g.touch?'下车或重新踩油门发车':g.pad?'A 下车　·　RT 发车':'按 E 下车　·　按 W 关门继续',2.9);}
         else g.notice('抵达区间终点',a.site.label+'　·　行驶 '+Math.round(a.run)+' 米',3.13);
         g.chime?.('stop');g.redraw=true;break;
       }
       time-=h;
     }
   }
   a.kph=Math.round(a.speed*3.6);a.age+=dt;placement(a);
 }
 function label(){
   const a=g.train;
   if(!a){
     const side=station();
     if(side!=null){g.interact=side?'乘车往头塘':'往五里店';g.actionKey='E';}
     return;
   }
   const status=a.end?'区间终点':a.atStation?a.closing?'关门中':'停靠溉澜溪':a.route.stop&&!a.depart?'进站':a.to.replace('方向','');
   const distance=a.end||a.atStation?'':Math.ceil(a.range)+' m';
   const token=status+distance+a.kph;
   if(token!==a.shown){
     g.missionText={title:a.site.zone+'　'+a.site.label,info:status+'　'+distance,hint:a.kph+' km/h'};
     a.shown=token;
   }
   g.actionKey='E';
   g.interact=a.end?'反向行驶':a.atStation&&!a.closing?'下车':'';
 }
 function view(camera){
   cab??=conductor(mount);
   return cab.draw(camera,g.train,p,g);
 }
 return {start,use,clear,exit,label,motion,view,hide(){cab?.hide();}};
}
