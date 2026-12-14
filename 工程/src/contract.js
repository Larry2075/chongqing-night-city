import {ringRace,nearPortal,ringGoal,raceLine,exitTarget,exitPath} from './ring-trip.js';
import {lowerRace,riverRaces,courseGoal,nearbyCourse,coursePlan,leaveTunnel} from './lower-ride.js';
import {trails,trailPoint} from './offroad.js';
import {sprint} from './water-directions.js';
import {courier} from './errands.js';
import {dispatch} from './taxi.js';
import {routes,streetName,westJunction} from './scenic-roads.js';
import {clamp,metres,primary,spawnPoint,starts} from './ground.js';
import {pins,distanceLabel} from './city-map.js';
const STORE='cq.street.save.2';
const titles=[
 ['qian','千厮门飞驰',[959,1022,1082],34,0,'掠过桥塔，穿过三道计时门。'],
 ['hongya','吊脚楼的外卖',[662,695],39,4.98,'把一份小面送到洪崖洞楼下。','吊脚楼下'],
 ['central','八一路的花束',[467,493],41,1.818,'沿八一路停车，步行把花交给街边的顾客。','八一路口',440],
 ['bay','江北嘴起跑',[703,764,838,945,1048],70,0,'穿过江北城，抢在最后一束阳光之前抵达大桥南端。'],
 ['south','南岸来信',[311,354.8],51,-4.463,'在斑马线前停车，步行过街，把信送到江边。','龙门浩江边'],
 ['arch','红桥追风',[199,295,397,449],50,0,'从江北向南岸冲刺，沿桥面纵贯长江。'],
 ['east','双桥隧道赛',[1546,1418,1312,1212,1121,1010,887],117,0,'由东水门向江北，途经隧道和千厮门大桥。'],
 ['north','北滨弯道',[418,491,575,648,739],74,0,'沿着江岸转弯，下坡时提早减速。'],
 ['huang','黄花园之晨',[179,286,377,443,534],78,0,'过桥后右转，沿江北城西大街抵达终点。'],
 ['marina','两江交汇',[1331,1227,1128,1048,958],91,0,'沿长江滨江路驶向朝天门，绕过来福士。'],
 ['jianggai','列车进站',[445,495,553,612,655],48,0,'沿江溉大道穿过车站，在路口右转进入凤澜路。'],
 ['xinhua','新华路夜班',[88,163,234,293,319],56,0,'经过长江索道北站，沿新华路驶向打铜街。'],
 ['qingyun','国金中心的请柬',[121,192,268],76,4.64,'从聚贤街开上商场平台，停车下车，把请柬交给客人。','国金中心'],
 ['minzu','棉花街回旋',[55,105,156,196,233,283,345],82,0,'经过沧白路，沿着连续弯道下到朝天门。'],
];
export const jobs=titles.map(([id,name,stops,goal,drop,intro,recipient,from],index)=>{
 const a=starts.find(o=>o.id===id);
 const road=routes[a.r],s=from??a.s;
 const length=metres(0,0,Math.abs(stops.at(-1)-s));
 const dir=a.dir||1;
 return {id,name,stops,goal,drop,intro,recipient,index,road,s,dir,length,area:a.title,kind:drop?'配送':'竞速'};
});
sprint.index=jobs.length;jobs.push(sprint);
for(const q of trails){q.index=jobs.length;jobs.push(q);}
lowerRace.index=jobs.length;jobs.push(lowerRace);
ringRace.index=jobs.length;jobs.push(ringRace);
for(const q of riverRaces){q.index=jobs.length;jobs.push(q);}
export const unlock=[0,0,0,0,150,300,600,900];
export let canSave=true;
export function loadProfile(){
 let raw={};
 let value;
 try{value=localStorage.getItem(STORE)}catch{canSave=false;}
 try{raw=JSON.parse(value)||{}}catch{}
 const max=(a,b)=>clamp(Number.isFinite(a)?Math.floor(a):0,0,b);
 // Only restore actual challenges. Invalid or unbounded star counts must
 // never reach the menu's star display, even with a partially written save.
 const records={};
 for(const job of jobs){
    const r=raw.records?.[job.id];
    if(!r||!Number.isFinite(r.best)||r.best<0||r.best>1e8)continue;
    records[job.id]={best:r.best,stars:max(r.stars,3)||1,times:max(r.times,1e8)||1};
 }
 return {points:max(raw.points,1e8),snacks:max(raw.snacks,31),runs:max(raw.runs,1e7),
   seen:Array.isArray(raw.seen)?[...new Set(raw.seen.filter(n=>Number.isInteger(n)&&n>=0&&n<pins.length))]:[],
   records,
   model:max(raw.model,2),rides:max(raw.rides,1e7),parcels:max(raw.parcels,1e7),fare:max(raw.fare,1e9),
   finish:max(raw.finish,7),sky:raw.sky==null?2:max(raw.sky,3),audio:raw.audio!==false,
   quality:max(raw.quality,2),tune:max(raw.tune,2),progress:max(raw.progress,1e9)};
}
export function persist(data){
 try{localStorage.setItem(STORE,JSON.stringify(data));canSave=true;}catch{canSave=false;}
 return canSave;
}
export const formatTime=t=>{
 const value=Math.round(t*10);
 return Math.floor(value/600)+':'+(Math.floor(value/10)%60).toString().padStart(2,'0')+'.'+value%10;
};
function roadStop(def,index,drop=false){
 const {road,dir,stops}=def,s=drop&&def.id==='south'?359.62:stops[index];
 const end=index===stops.length-1;
 const w=road.widthAt(s)*.5;
 const x=road.oneWay?0:road.loop?.51:Math.min(w*.735,w-.489);
 const p=road.sample(s,drop?def.drop:dir*x);
 p.y+=drop?(def.id==='south'?.081:.069):.034;
 return {...p,road,s,dir,drop,parking:end&&!!def.drop&&!drop,
   finish:end&&!def.drop,label:drop?def.recipient:end?(def.drop?'停车交付':'终点'):'检查点 '+(index+1)};
}
import {planPath as streetPlan} from './directions.js';
export function planPath(a,goal,position,foot=false,force=0){
 if(!foot&&goal?.road&&!position?.road&&!goal.drop&&a?.name){
   const via=leaveTunnel(a,goal,streetPlan);
   if(via)return via;
 }
 return streetPlan(a,goal,position,foot,force);
}

export function activities(g,m,p,floor,teleport,door){
 let lastPath=-1,warpTime=0,release='',oldSeen=null,returnSpot=null;
 const data=g.save;
 function stop(def,index,drop=false){
   if(def.circuit)return ringGoal(index);
   if(def.course)return courseGoal(def,index);
   if(!def.rough)return roadStop(def,index,drop);
   const q=trailPoint(def,def.stops[index],floor);
   q.finish=index+1===def.stops.length;
   q.label=q.finish?'终点':'越野门 '+(index+1);return q;
 }
 const nearTrail=()=>trails.find(t=>Math.abs(m.x-t.path[0][0])<8&&Math.abs(m.z-t.path[0][1])<8);
 const taxi=dispatch(g,m,p,floor,target,clear,persist);
 const runner=courier(g,m,p,taxi.stands,target,clear,persist,door);
 function report(t,s,time){g.notice(t,s,time);}
 function target(a){
   g.aim=a;g.path=null;g.redraw=true;lastPath=-1;
 }
 function clear(){
   target(null);g.job=null;g.interact='';g.missionText=null;g.path=null;g.autoCue=null;
 }
 function warp(id,s,off,dir){
   clear();g.cancelNotice?.();g.elevator=null;teleport(id,s,off,dir);warpTime=g.time;oldSeen=null;returnSpot=null;
   g.hintUntil=g.time+6;
 }
 function begin(def,fromMenu=false){
   if(def.sea)return g.startRace(def);
   if(fromMenu)warp(def.id,def.s);
   const job=g.job={def,index:0,elapsed:0,started:Math.abs(m.speed)>1.1,parked:false};
   target(stop(def,0));
   report(def.name,def.intro,3.3);g.hintUntil=g.time+.9;
   g.chime?.('start');
 }
 function localStart(){
   if(nearPortal(m)){begin(ringRace,true);return;}
   if(m.ring){
     const q=exitTarget(m);
     if(q)waypoint(q);
     return;
   }
   const run=nearbyCourse(m);
   if(run){begin(run,true);return;}
   const trail=nearTrail();
   if(trail){begin(trail);return;}
   if(g.save.model===1){taxi.order();return;}
   if(g.save.model===2){runner.order();return;}
   const base=jobs.find(k=>k.id===m.id);
   const road=m.road;
   if(!road){report('先回到主路','按 R 返回公路，或在地图选择任务。');return;}
   const def=jobs.find(k=>k.road===road&&k.dir===m.dir&&Math.abs(k.s-m.s)<17&&k.dir*(k.stops[0]-m.s)>6);
   if(def){begin(def);return;}
   const dir=m.dir,span=Math.min(298,road.loop?231:dir>0?road.length-m.s-8:m.s-8);
   if(span<48){report('前方到达城区边界','掉头后按 E 开始反向挑战。');return;}
   const stops=[.3,.641,1.].map(k=>(road.length+m.s+k*span*dir)%road.length);
   const s=m.s,start=base||jobs[0];
   begin({...start,road,s,dir,id:'roam',name:'街头挑战',stops,goal:Math.ceil(span/(road.loop?3.35:5.5)+10),
     intro:'连续穿过三道计时门，刷新本段成绩。',drop:0});
 }
 function restart(){
   if(!g.job)return;
   const {def}=g.job;
   if(g.job.cab||g.job.errand){const route=g.job.cab?taxi:runner;warp(...def.origin);route.begin(def);return;}
   if(def.id!=='roam'){begin(def,true);return;}
   const a=starts.find(x=>routes[x.r]===def.road);
   warp(a?.id||def.road.id,def.s,def.dir*(def.road.oneWay?0:def.road.link?.56:.88),def.dir);begin(def);
 }
 function complete(){
   const {def,elapsed}=g.job;
   const stars=elapsed<=def.goal?3:elapsed<=def.goal*1.44?2:1;
   const prev=data.records[def.id];
   const best=!prev||elapsed<prev.best;
   const value=(def.id==='roam'?24:60)+stars*22+(def.drop?24:0)+(best&&def.id!=='roam'?35:0);
   if(def.id!=='roam')data.records[def.id]={best:best?elapsed:prev.best,stars:Math.max(prev?.stars||0,stars),times:(prev?.times||0)+1};
   data.points+=value;data.runs++;
   persist(data);g.chime?.('finish');
   report((def.drop?'已送达':'冲线')+'  '+formatTime(elapsed),'★'.repeat(stars)+'   '+(best&&def.id!=='roam'?'个人最佳   ':'')+'+'+value+' 积分',5.3);
   clear();g.hintUntil=g.time+5;
 }
 function transfer(a){
   const elevator=g.elevator;if(!elevator)return false;
   elevator.d+=a;
   const f=clamp(elevator.d/(elevator.duration||3.74),0,1);
   p.y=elevator.start+(elevator.end-elevator.start)*f*f*(3-2*f);p.x=elevator.x;p.z=elevator.z;p.h=p.vy=p.vx=p.vz=0;
   // The passenger only crosses the sill once the cabin is level.
   if(elevator.door&&f>=1){
     const {x,z,yaw}=elevator.door;
     p.x=x;p.z=z;p.yaw=yaw;p.pitch=.041;
   }
   if(f>=1){p.reset=true;g.elevator=null;report(elevator.label,'已抵达',2.1);g.chime?.('stop');}
   return true;
 }
 function interact(){
   if(g.elevator)return;
   const job=g.job;
   if(g.foot){
     if(job?.errand&&job.parked&&g.interact==='交给收件人'){runner.interact();return;}
     if(job?.parked&&!job.errand&&distanceTo(g.aim,p)<4.1){complete();return;}
     const lift=nearLift();if(lift){
       const down=Math.abs(p.y-lift.high)<.75;
       const glass=lift.glass||lift.id==='kuixing'||lift.id==='crystal';
       if(glass){p.yaw=lift.yaw??(down?2.19:4.18);p.pitch=lift.yaw?-.197:down?-.293:.163;p.x=lift.x;p.z=lift.z;}
       g.elevator={id:lift.id,name:lift.name,glass,duration:lift.duration,rotation:lift.rotation,door:down?lift.lowerDoor:lift.upperDoor,x:lift.x,z:lift.z,start:p.y,d:0,end:down?lift.low:lift.high,label:down?lift.lowLabel:lift.highLabel};
       report(lift.name.split(' · ').at(-1),'前往'+g.elevator.label,2.8);g.chime?.('stop');return;
     }
     if(nearCar())door();else report('步行探索','小地图上的黄色小车是你的停车位置。',2.5);
     return;
   }
   if(job){
      if(job.errand){runner.interact();return;}
      if(job.cab){taxi.interact();return;}
      if(job.parked){door();return;}
      report(job.def.name,job.def.intro+'　按 M 查看路线。',2.75);return;
   }
   localStart();
 }
 function nearCar(){return Math.hypot(p.x-m.x,p.y-m.y,p.z-m.z)<1.68}
 function nearLift(){
   let near,r=1.64*1.64;
   for(const t of floor.district.transfers){
     const high=Math.abs(p.y-t.high),low=Math.abs(p.y-t.low);
     if(Math.min(high,low)>=.76)continue;
     const door=high<low?t.upperDoor:t.lowerDoor;
     let d=(p.x-t.x)**2+(p.z-t.z)**2;
     // Reach the call button from the pavement beside an outboard
     // elevator. Score the two doors separately on twin installations.
     if(door)d=Math.min(d,1.653+(p.x-door.x)**2+(p.z-door.z)**2);
     if(d<r){near=t;r=d;}
   }
   return near;
 }
 function distanceTo(a,b){return metres(a.x-b.x,a.z-b.z,a.y-b.y);}
 function discover(){
   const a=g.boat||(g.foot?p:m);
   if(g.time-warpTime<1.4)return;
   for(const pin of pins){
     if(data.seen.includes(pin.id)||Math.abs(a.y-pin.y)>1.36||Math.hypot(pin.x-a.x,pin.z-a.z)>8.1)continue;
     data.seen.push(pin.id);data.points+=25;persist(data);
     if(!g.job){report(pin.label,'城市足迹  '+data.seen.length+' / '+pins.length+'     +25 积分',2.83);g.chime?.('stop');}
   }
 }
 function tick(dt){
   g.interact='';g.actionKey='E';
   let a=g.foot?p:m,job=g.job;
   const aim=g.aim;
   if(aim&&(lastPath<0||g.time-lastPath>.118||g.redraw)){
     lastPath=g.time;
     const path=job?.def.circuit?raceLine(a,aim,job.index):job?.def.course?coursePlan(a,aim,job):
       aim.exit?exitPath(a,aim):null;
     g.path=path||planPath(a,aim,m,g.foot,job?.def.dir);
   }
   discover();
   if(job?.errand)runner.tick(dt);
   else if(job){
     if(job.cab){taxi.tick(dt);return;}
     const {def}=job;
     if(!job.started&&(Math.abs(m.speed)>.24||g.foot))job.started=true;
     if(job.started)job.elapsed+=dt;
     const dist=distanceTo(aim,a);
     const cross=!g.foot&&Math.abs(m.y-aim.y)<1.11&&Math.abs((m.x-aim.x)*aim.fx+(m.z-aim.z)*aim.fz)<2.72&&
       (def.circuit?aim.ring===m.ring&&Math.hypot(m.x-aim.x,m.z-aim.z)<1.701:def.course?Math.hypot(m.x-aim.x,m.z-aim.z)<2.426:def.rough?Math.abs((m.x-aim.x)*aim.fz-(m.z-aim.z)*aim.fx)<3.73:
        !aim.road||Math.hypot(m.x-aim.x,m.z-aim.z)<aim.road.widthAt(aim.s)*.84+1.);
     if(job.parked){
       if(g.foot&&dist<4.1)g.interact='交付给顾客';
       else if(!g.foot){g.interact='下车交付';g.actionKey='F';}
     }else if(aim.parking){
       if(dist<18&&Math.abs(m.speed)<.81&&distanceTo(aim,m)<19.6){
          job.parked=true;target(stop(def,job.index,true));
          g.chime?.('stop');report('车辆停稳','下车后走向标记，按 E 交付。',2.83);
       }else if(dist<45&&!g.foot){g.interact='在标记内停车';g.actionKey='空格';}
     }else if(cross){
       if(job.index+1===def.stops.length){complete();return;}
       job.index++;target(stop(def,job.index));g.chime?.('stop');
     }
     const tail=job.parked?'步行至'+def.recipient:g.aim?.parking?'靠边停车':'检查点  '+job.index+' / '+def.stops.length;
     g.missionText={title:def.name,info:tail+'　·　三星 '+def.goal+' 秒',hint:formatTime(job.elapsed),rush:job.elapsed>def.goal};
   }else if(aim&&distanceTo(aim,a)<(aim.exit?3.52:g.foot?aim.levelGoal!=null?1.83:5.26:14.3)){
     if(aim.walkTarget){
       report('已到达附近','停车后按 F 下车，步行到'+aim.walkTarget.label,3.74);target(aim.walkTarget);
     }else{report('抵达目的地',aim.label);target(null);}
     g.chime?.('stop');
   }
   if(!g.foot&&!g.job&&!g.aim&&Math.abs(m.speed)<1.3){
     const t=nearTrail();if(t)g.interact='越野计时 · '+t.name;
     if(nearPortal(m))g.interact='地下竞速 · 洪崖门回环';
     else if(m.ring){
       const q=exitTarget(m);
       if(q)g.interact='导航至'+q.label;
     }
     const run=nearbyCourse(m);
     if(run)g.interact=(run.river?'隧道':'下层')+'竞速 · '+run.name;
   }
   if(g.foot&&!g.interact&&!g.elevator){
     const elevator=nearLift();
     if(elevator)g.interact='乘电梯去'+(Math.abs(p.y-elevator.high)<.75?elevator.lowLabel:elevator.highLabel);
     else if(nearCar()){g.interact='上车';g.actionKey='F';}
   }
 }
 function waypoint(destination){
   clear();target(destination);
   report(destination.label,'已在地图标记目的地',2.7);
 }
 return {tick,begin,interact,warp,restart,clear,discover,transfer,waypoint,nearLift,nearCar,complete};
}
