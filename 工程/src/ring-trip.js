import {network,onRing,insideRing} from './ring-contact.js';
import {metres} from './ground.js';
import {UNIT} from '../data/site-survey.js';

// Every leg follows an actual floor. Branches splice into the main ring
// at a short diagonal, never by projecting a goal onto a surface street.
const exits={hongOut:'洪崖门',tai:'太平门',dong:'东水门'};
const ramp={x:-123.342,y:6.097,z:-19.824};
const apron=3.756;
export function nearPortal(p){
 return Math.abs(p.y-ramp.y)<.308&&Math.hypot(p.x-ramp.x,p.z-ramp.z)<2.16&&p.x< -122.16;
}
function advance(path,key,start=0,end=network[key].length){
 if(end<start+.01)return;
 const last=path.at(-1);
 const at=last?.to||0;
 let gap=0,line;
 if(last&&last.key!==key){
   const a=onRing(last.key,last.end),b=onRing(key,start);
   const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y;
   gap=Math.hypot(dx,dz);
   line={...a,fx:dx/gap,fz:dz/gap,pitch:Math.atan2(dy,gap),heading:Math.atan2(dx,dz)};
 }
 path.push({key,start,end,at:at+gap,to:at+gap+end-start,line});
}
function circle(path,start,end){
 if(start>end){advance(path,'ring',start);start=0;}
 advance(path,'ring',start,end);
}
let race,stops;
function course(){
 if(race)return race;
 const a=network.hongIn,b=network.hongOut;
 const route=[];
 advance(route,'hongIn',-apron);
 circle(route,a.leave,b.enter);
 advance(route,'hongOut',0,b.length-1.726);
 const schedule=[
   [35,77,131,165,221],
   [81,128,193,259,319,392,471,526,582,656,709,781,849,886,940,996],
   [26],
   [18,63,111,145,193,221,b.length-1.726]
 ];
 stops=route.flatMap(({start,at},i)=>schedule[i].map(s=>at+s-start));
 return race=route;
}
export const ringRace={
 id:'ring',circuit:true,area:'解放碑地下环道',name:'洪崖门回环',s:0,kind:'竞速',dir:1,goal:375,
 get length(){return course().at(-1).to/UNIT;},
 get stops(){course();return stops;},
 intro:'从洪崖门进地底，沿青色主环绕行一圈，认准洪崖门出口回到江边。'
};
function sample(path,s,q={}){
 const leg=path.find(p=>p.to>=s)||path.at(-1);
 const d=s-leg.at+leg.start;
 if(s<leg.at&&leg.line){
   const a=leg.line;
   onRing(leg.key,leg.start,q);
   q.x-=a.fx*(leg.at-s);q.z-=a.fz*(leg.at-s);q.y-=Math.tan(a.pitch)*(leg.at-s);
   q.fx=a.fx;q.fz=a.fz;q.heading=a.heading;q.pitch=a.pitch;
 }else{
   // Keep the guided line left of through traffic. Blend back across
   // the running lanes before entering or leaving the right-hand fork.
   const u=leg.key==='ring'&&race===path?-.389*Math.min(1,
     leg.start===0?1:(d-leg.start)/13,leg.end===network.ring.length?1:(leg.end-d)/14):0;
   onRing(leg.key,d,q,u);
 }
 if(d<0&&leg.key==='hongIn'){
   const u=q.x-ramp.x,v=q.z-ramp.z,y=q.y-ramp.y,t=Math.min(1,-d/apron);
   q.x-=u*t;q.z-=v*t;q.y-=y*t;
   q.fx=u/apron;q.fz=v/apron;
   q.pitch=Math.atan2(y,apron);q.heading=Math.atan2(u,v);
 }
 q.s=s;q.id='ring';q.dir=1;q.road=undefined;
 return q;
}
export function ringSpot(s=0){return sample(course(),s);}
export function ringGoal(i){
 const q=ringSpot(ringRace.stops[i]);
 if(q.ring==='ring')onRing(q.ring,q.station,q);
 const finish=i===stops.length-1;
 return {...q,finish,label:finish?'洪崖门终点':'环道门 '+(i+1)};
}
function trace(path,near,end,p){
 const points=[{x:p.x,y:p.y+.027,z:p.z}];
 let distance=0,guide;
 const n=Math.max(1,Math.ceil((end-near)/1.728));
 for(let j=1;j<=n;j++){
   const q=sample(path,near+(end-near)*j/n),a=points.at(-1);
   q.y+=.024;
   distance+=metres(q.x-a.x,q.z-a.z,q.y-a.y);
   if(!guide&&distance>11)guide=q;
   points.push(q);
 }
 return {points,distance,direct:false,guide:guide||points.at(-1),near,circuit:true};
}
export function raceLine(p,goal,i){
 const path=course(),lo=i>1?stops[i-2]:0,hi=goal.s;
 // Ignore future passes under the same spot. Vertical separation matters
 // in both entrance helices. Walkers use the same trail after dismount.
 const q={};
 let best=Infinity,s0=lo;
 for(let s=lo;s<hi+.65;s+=.65){
   const t=Math.min(s,hi);
   sample(path,t,q);
   const d=(q.x-p.x)**2+(q.z-p.z)**2+(q.y-p.y)**2*2;
   if(d<best){best=d;s0=t;}
 }
 const nav=trace(path,s0,hi,p);
 if(best>23){
   nav.direct=true;nav.guide=nav.points[1];
 }else if(goal.ring==='hongOut'&&p.ring==='ring'){
   const d=Math.max(0,network.hongOut.enter-p.station);
   if(p.station<network.hongOut.enter+2)nav.next={turn:'靠右',change:.636,name:'洪崖门出口',distance:d/UNIT};
 }
 return nav;
}

// Offer the next signposted way out from any underground link. A missed
// turning continues around the circle instead of crossing the tunnel wall.
function origin(p){
 if(p.ring&&network[p.ring])return p;
 const q={};
 if(insideRing(p.x,p.z,p.y,.375,q)==null)return;
 if(q.ring.endsWith('Join')){q.ring=q.ring.slice(0,-4);q.station=q.ring==='dong'?network.dong.length:0;}
 return q;
}
export function exitTarget(p){
 const a=origin(p);
 if(!a)return;
 let key=exits[a.ring]?a.ring:null;
 if(!key){
   const l=network.ring.length,s=a.ring==='ring'?a.station:network[a.ring].leave;
   let best=Infinity;
   for(const name in exits){
     const d=(network[name].enter-s+l)%l;
     if(d<best){best=d;key=name;}
   }
 }
 const s=network[key].length-(key==='dong'?.212:.08);
 return {...onRing(key,s),exit:key,s,label:exits[key]+'出口'};
}
export function exitPath(p,goal){
 const a=origin(p);
 if(!a||exits[a.ring]&&a.ring!==goal.exit)return;
 const path=[];
 if(a.ring===goal.exit)advance(path,a.ring,a.station,goal.s);
 else{
   if(a.ring!=='ring')advance(path,a.ring,a.station);
   circle(path,a.ring==='ring'?a.station:network[a.ring].leave,network[goal.exit].enter);
   advance(path,goal.exit,0,goal.s);
 }
 if(!path.length)return;
 return trace(path,0,path.at(-1).to,p);
}
