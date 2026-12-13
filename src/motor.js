import {archDeck,bridgeZ,eastBridgeZ,riverwalks} from './river-route.js';
import {square} from './central-grade.js';
import {districtBounds as limits} from './district.js';
import {routes,streetName,squareStation,qianStation,northStation,westJunction} from './scenic-roads.js';
import {UNIT,EYE_HEIGHT,BODY_RADIUS} from '../data/site-survey.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=(v,t,k,dt)=>v+(t-v)*(1-Math.exp(-k*dt));
const pi=Math.PI;
function cruisingLine(road,s){
 const w=road.widthAt(s)*.5-.19;
 if(road.loop||road.id==='south'||road.id==='arch')return w*.5;
 if(road.id==='north')return w*(.5+.25*clamp((w-1.5)/.78,0,1));
 return w*(.5+.25*clamp((3.63-w)/1.08,0,1));
}
export function angle(v){return Math.atan2(Math.sin(v),Math.cos(v));}
export const departures={
  qian:{title:'千厮门 → 东水门',road:'crossing',s:qianStation+82,dir:1},
  central:{title:'解放碑 · 商圈环行',road:'central',s:squareStation-4,dir:1},
  huang:{title:'黄花园 → 江北城 → 千厮门',road:'crossing',s:73,dir:1},
  hongya:{title:'嘉滨路 → 朝天门',road:'peninsula',s:633,dir:1},
  arch:{title:'朝天门大桥',road:'arch',s:28,dir:1},
  south:{title:'南滨路',road:'south',s:268,dir:1},
  east:{title:'东水门 → 千厮门',road:'crossing',s:qianStation+872,dir:-1},
  junction:{title:'江北城 · 路口选线',road:'crossing',s:westJunction-70,dir:1},
  north:{title:'北滨二路',road:'north',s:northStation+120,dir:1},
  chaotian:{title:'长滨路 → 洪崖洞',road:'peninsula',s:1391,dir:-1}
};

// Judge the deck as well as the plan position. The same point may be
// on the river road, the bridge above it or the roof of a tunnel.
export function nearestDeparture(point,last){
 if(!point)return null;
 if(point.rejoin)return point.rejoin;
 const {x,y,z,yaw}=point;
 if(Math.abs(y-square.level)<2&&Math.hypot(x-square.x,z-square.z)<25)
    return {key:'central',s:squareStation-4,dir:1};
 let best=23,start=null;
 for(const [key,{road}] of Object.entries(departures)){
   const r=routes[road],s=r.nearest(x,z);
   const q=r.sample(s);
   if(q.tunnel||Math.abs(q.y-y)>3)continue;
   const score=Math.hypot(q.x-x,q.z-z,2*(q.y-y));
   if(score>=best)continue;
   best=score;
   const dir=last?.road===r&&Math.abs(last.s-s)<10?last.dir:Math.cos(q.heading-yaw)>0?-1:1;
   start={key:last?.road===r?last.place:key,s,dir};
 }
 return start;
}

// One real T junction in Jiangbeicheng. Distances are measured along each
// carriageway. The default exit from Beibin Road leads to Qiansimen.
const corner=5.1;
function approach(m){
 if(m.road===routes.north&&m.dir<0)return m.s;
 if(m.road===routes.crossing)return (westJunction-m.s)*m.dir;
 return Infinity;
}
function enterJunction(m){
 const north=m.road===routes.north;
 const to=north?routes.crossing:routes.north;
 const dir=north&&m.alternate?-1:1;
 const at=north?westJunction+dir*corner:corner;
 const side=cruisingLine(to,at);
 const a=m.road.sample(m.s,m.dir*m.side),b=to.sample(at,dir*side);
 const incoming=a.heading+(m.dir===-1?pi:0);
 const outgoing=b.heading+(dir===-1?pi:0);
 const len=Math.max(3.2,Math.hypot(b.x-a.x,b.z-a.z)*1.115);
 const c=len*.37;
 m.turning={a,b,dir,to,at,side,len,progress:0,
   x1:a.x+c*Math.sin(incoming),z1:a.z+c*Math.cos(incoming),
   x2:b.x-c*Math.sin(outgoing),z2:b.z-c*Math.cos(outgoing)};
 m.choice='';m.alternate=false;
}
function curve(m){
 const {a,b,x1,z1,x2,z2,progress,len}=m.turning;
 const t=progress/len,u=1-t;
 const blend=(a,p,q,b)=>u*u*(u*a+3*t*p)+t*t*(3*u*q+t*b);
 const rate=(a,p,q,b)=>u*u*(p-a)+2*u*t*(q-p)+t*t*(b-q);
 m.x=blend(a.x,x1,x2,b.x);m.z=blend(a.z,z1,z2,b.z);
 m.y=(a.y*u+b.y*t)+.032;
 m.heading=Math.atan2(rate(a.x,x1,x2,b.x),rate(a.z,z1,z2,b.z));
 m.fx=Math.sin(m.heading);m.fz=Math.cos(m.heading);m.pitch=Math.atan2(b.y-a.y,len);
 m.name='江北城南大街 · 桂花街口';
}

export function createMotor(){
 const m={tour:false,speed:0,brake:0,steer:0,slip:0,roll:0,lean:0,spin:0,
   distance:0,heading:0,ended:false,dir:1};
 const far={},near={},axle={};
 let transition=0;
 function reset(s,dir){
   transition=0;
   Object.assign(m,{s,dir,speed:0,steer:0,slip:0,roll:0,lean:0,brake:0,ended:false,
     side:cruisingLine(m.road,s),accel:0,fade:0,turning:null,choice:'',alternate:false});
   updatePose();
 }
 function depart(key,at,sign){
   if(!Object.hasOwn(departures,key))key='qian';
   const spec=departures[key];
   m.road=routes[spec.road];m.place=key;m.distance=0;
   if(m.road.loop)reset(Number.isFinite(at)?clamp(at,0,m.road.length):spec.s,1);
   else reset(Number.isFinite(at)?clamp(at,corner+.1,m.road.length-4):spec.s,sign===-1||sign===1?sign:spec.dir);
 }
 function turn(){
   if(m.road.loop){reset(squareStation-4,1);return;}
   reset(clamp(m.s,corner+.1,m.road.length-corner-.1),-m.dir);
 }
 function branch(){
   if(!m.choice||m.turning)return;
   m.alternate=!m.alternate;updatePose();
 }
 function updatePose(){
   if(m.turning){curve(m);return;}
   const r=m.road,a=r.sample(m.s,m.side*m.dir,axle);
   m.x=a.x;m.z=a.z;m.y=a.y+.031;m.pitch=a.pitch*m.dir;
   m.tunnel=a.tunnel;m.bore=Math.min(m.s-r.entry,r.exit-m.s);
   m.heading=a.heading+(m.dir<0?pi:0)+m.slip;
   m.fx=Math.sin(m.heading);m.fz=Math.cos(m.heading);
   m.name=streetName(r,m.s);
   m.remaining=m.dir===1?r.metricLength-a.metricStation:a.metricStation;
   const d=approach(m);
   if(d>77||d<0)m.alternate=false;
   m.choice='';
   if(d>=corner&&d<74){
     if(r===routes.north)m.choice=m.alternate?'黄花园 →':'← 千厮门';
     else if(m.alternate)m.choice=m.dir>0?'← 北滨二路':'北滨二路 →';
     else m.choice=m.dir>0?'↑ 千厮门':'↑ 黄花园';
   }
 }
 function step(dt,keys,traffic){
   const r=m.road;
   const up=keys.has('KeyW')||keys.has('ArrowUp'),down=keys.has('KeyS')||keys.has('ArrowDown');
   const hold=keys.has('Space');
   const steer=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
   const quick=keys.has('ShiftLeft')||keys.has('ShiftRight');
   if(up||down||hold)m.tour=false;
   const fork=approach(m);
   const changing=(r===routes.north||m.alternate)&&fork>=0;
   const max=r.loop?(quick?15.6:12.5):quick?26.8:21.6;
   r.sample(m.s+10*m.dir,0,far);r.sample(m.s,0,near);
   const bend=angle(far.heading-near.heading);
   const forward=changing||r.loop?Infinity:m.remaining;
   // SI units. A curve, an upcoming turn and the end of the scene each
   // have separate braking distances. A reverse manoeuvre can leave a stop.
   const stopping=Math.sqrt(Math.max(.32,(forward-1.37)*20.5));
   const turnLimit=m.turning?4.83:changing?Math.sqrt(23+Math.max(0,fork-corner)*22):max;
   const limit=Math.min(max,stopping,turnLimit,Math.sqrt(37/Math.max(.022,Math.abs(bend))));
   const cruise=Math.min(limit,r.loop?9.55:13.5);
   let a=m.tour?clamp((cruise-m.speed)*1.73,-6.4,3.91):0;
   if(hold)a=-Math.sign(m.speed)*10.3;
   else if(up)a=m.speed<-.05?6.35:(quick?6:4.91)*(1-.65*Math.max(0,m.speed)/max);
   else if(down)a=m.speed>.05?-7.6:-2.9;
   else if(!m.tour)a=-Math.sign(m.speed)*(1.29+.063*Math.abs(m.speed));
   const stop=hold||(!up&&!down&&!m.tour);
   if(Math.abs(m.speed)>.12||!stop)a-=.0021*m.speed*Math.abs(m.speed)+Math.sin(m.pitch)*7.84;
   if(traffic&&traffic.gap<20&&m.speed>=0&&traffic.speed>=0&&!m.turning){
     const clearance=traffic.gap/UNIT-4.35;
     const allowed=Math.max(0,traffic.speed+Math.min(clearance*.78,Math.sqrt(Math.max(0,14*clearance))));
     if(m.speed>allowed)a=Math.min(a,-Math.min(9,(m.speed-allowed)*2.74));
   }
   let v=clamp(m.speed+a*dt,-5.6,max);
   if((stop||down&&m.speed>.05)&&v*m.speed<=0)v=0;
   if(v>limit)v=Math.max(limit,v-8.9*dt);
   m.accel=(v-m.speed)/dt;
   m.brake=ease(m.brake,hold||down||m.accel< -2.61?1:0,14,dt);
   m.steer=ease(m.steer,m.turning?0:steer*(hold?1.15:1),8.1,dt);
   const target=clamp(m.steer*(.47-.21*Math.min(1,Math.abs(v)/22))*(v<0?-1:1),-.62,.62);
   m.slip=ease(m.slip,target,hold?2.07:5.1,dt);
   const d=v*dt*UNIT;
   if(m.turning){
     const c=m.turning;
     c.progress+=d;
     if(c.progress>=c.len){
       m.s=c.at+(c.progress-c.len)*c.dir;m.dir=c.dir;m.road=c.to;m.side=c.side;
       m.place=c.to===routes.north?'north':c.dir===1?'qian':'huang';
       m.turning=null;m.slip=0;
     }else if(c.progress<0)m.turning=null;
   }else{
     m.side+=Math.sin(m.slip)*Math.abs(d);
     if((m.tour&&!steer)||(changing&&fork<14))m.side=ease(m.side,cruisingLine(r,m.s),2.6,dt);
     const maxSide=r.widthAt(m.s)*.5-.51;
     // Taper the centre divider in the approach. A hard switch at the
     // portal used to move a car across several metres in one frame.
     const lead=clamp((m.bore+22)/20,0,1);
     const min=r.id==='arch'?.49:r.id==='crossing'?.63:lead*(.54+maxSide)-maxSide;
     if(m.side>maxSide||m.side<min){
       m.side=clamp(m.side,min,maxSide);m.slip*=-.18;v*=Math.exp(-1.45*dt);
     }
     m.s+=Math.cos(m.slip)*d*m.dir/near.metresRatio;
     if(r.loop){
       if(m.s>=r.length)m.s-=r.length;
       if(m.s<0)m.s+=r.length;
     }else{
       const lo=1.42,hi=r.length-lo;
       m.ended=m.s<=lo||m.s>=hi;
       if(m.ended){m.s=clamp(m.s,lo,hi);v=0;}
     }
     if(changing&&approach(m)<=corner&&v>0)enterJunction(m);
   }
   m.speed=v;m.distance+=Math.abs(d)/UNIT;
   m.spin+=d/(.344*UNIT);
   m.roll=ease(m.roll,(m.slip+bend*.3)*Math.min(.131,Math.abs(v)*.009),6.95,dt);
   m.lean=ease(m.lean,clamp(m.accel*.004,-.04,.029),6.4,dt);
   updatePose();
 }
 function tick(seconds,keys,traffic){
   // An end-of-route cut is deliberate. Keep the camera still while the
   // screen fades and switch lanes only after the scene is fully obscured.
   if(transition||(m.ended&&m.tour)){
     const t=transition+seconds;
     if(transition<.46&&t>=.46)turn();
     transition=t<1.04?t:0;
     m.fade=clamp(Math.min(transition/.29,(1.04-transition)/.38),0,1);
     if(transition)return m;
   }
   const n=Math.max(1,Math.ceil(seconds*120));
   if(seconds>0)for(let j=0;j<n;j++)step(seconds/n,keys,traffic);
   return m;
 }
 depart('qian');
 return {state:m,depart,turn,branch,tick};
}

// Walk only where the same level has actual traversable ground. In a
// tunnel, select the walkway by the nearest portal. Never spawn in a wall.
export function dismount(m,district){
 const road=m.road;
 const s=m.tunnel?(m.s-road.entry<road.exit-m.s?road.entry-5:road.exit+5):m.s;
 function place(q,y,label=m.name){
   const {x,z,heading}=q;
   if(x<limits.west||z<limits.inland||x>limits.east||z>limits.bank)return;
   const level=district.floors(x,z).filter(h=>Math.abs(h-y)<2)
     .sort((a,b)=>Math.abs(a-y)-Math.abs(b-y)).find(h=>!district.blocked(x,h+EYE_HEIGHT,z,BODY_RADIUS));
   if(level===undefined)return;
   return {x,y:level,z,mode:'walk',follow:true,yaw:heading+(m.dir>0?Math.PI:0),pitch:.042,
      label,description:m.tunnel?'从就近洞口步行 · 按 F 回车上':'沿路漫步 · 按 F 上车',drive:{key:m.place,s:m.s,dir:m.dir}};
 }
 // Project onto the separate pedestrian decks. The arches, rail and ramp
 // decks overlap in plan, so selecting the highest nearby floor is unsafe.
 const q=road.sample(s);
 if(road.loop&&Math.abs(s-squareStation)<8){
   const x=-32.09,z=-204.53;
   const heading=Math.atan2(square.x-x,square.z-z);
   const walk=place({x,z,heading},square.level,'邹容路 · 走向解放碑');
   if(walk)return walk;
 }
 if(road===routes.arch){
   const x=clamp(q.x,-146,327);
   const walk=place({x,z:bridgeZ(x)-7.4,heading:q.heading},archDeck(x));
   if(walk)return walk;
 }
 if(road===routes.crossing&&s>road.exit){
   const ramp=riverwalks.eastRamp,x=clamp(q.x,ramp[0][0],562);
   const i=ramp.findIndex(p=>p[0]>x);
   let z=eastBridgeZ(x)+3.65;
   if(i>0){
     const [a,,b]=ramp[i-1],[c,,d]=ramp[i];
     z=b+(d-b)*(x-a)/(c-a);
   }
   const walk=place({x,z,heading:q.heading},23,m.tunnel?'东水门桥头':m.name);
   if(walk)return walk;
 }
 if(road===routes.crossing&&s>qianStation-14&&s<road.entry){
   const deck=road.sample(clamp(s,qianStation,qianStation+276),3.04*m.dir);
   const walk=place(deck,deck.y,m.tunnel?'千厮门桥头':m.name);
   if(walk)return walk;
 }
 for(const delta of [0,2,-2,6,-6,11,-11,19,-19,33,-33,55,-55]){
   for(const offset of [.65,.36,1.15,1.61,2.5,3,3.5,4.5,6,8,10,13,15])for(const sign of [m.dir,-m.dir]){
     const p=road.sample(s+delta,(road.widthAt(s+delta)*.5+offset)*sign);
     const walk=place(p,p.y,m.tunnel?'隧道口步行':m.name);
     if(walk)return walk;
   }
 }
 return ({crossing:m.s<520?'huang':m.s>road.entry?'eastTraffic':'bridge',arch:'arch',north:'theatre',
   south:'waterfrontLongmen',peninsula:'river'})[road.id];
}
