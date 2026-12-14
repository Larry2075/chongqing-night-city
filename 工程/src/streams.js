import {slipStart,slipEnd} from './shore-cut.js';
import {routes,northStation} from './scenic-roads.js';
import {clamp} from './ground.js';
import {speedLimit} from './traffic-rules.js';
import {UNIT} from '../data/site-survey.js';
import {signalLimit} from './signals.js';

// Long itineraries rather than individual road fragments. A car entering a
// bridge or turning onto another road keeps its speed, colour and identity.
// Endpoints of open itineraries are outside the playable junctions.
function lane(r,s,i){
  const w=r.widthAt(s)*.5-.19;
  if(r.loop)return w*(i===0?-.5:.5);
  if(r.oneWay)return 0;
  if(r===routes.tenglong&&s<134)return w*(.50+.06*clamp((s-94)/40,0,1));
  if(r.link)return w*.56;
  if(r===routes.north)return w*(.5+(i===0?-.25:.25)*clamp((s-northStation+4)/14,0,1));
  if(r===routes.arch||r===routes.south)return w*(i+.5)/3;
  return w*(i===0?.248:.75);
}
function fromLane(r,s,i,dir,q){
  r.sample(s,dir*lane(r,s,i),q);
  q.fx*=dir;q.fz*=dir;q.pitch*=dir;
  q.heading=Math.atan2(q.fx,q.fz);
  q.r=r;q.s=s;q.dir=dir;q.lane=i;
  return q;
}
function circuit(plan,fast,terminal){
  const legs=[];
  let length=0,enter=null;
  for(let j=0;j<plan.length;j++){
    const [key,lane]=plan[j],r=routes[key],next=plan[j+1];
    const end=next?r.junctions.find(a=>a.other===routes[next[0]]):null;
    const start=enter?.stop??(terminal[0]<0?r.length:0);
    const stop=end?.at??(terminal[1]<0?0:r.length);
    enter=end;
    function leg(s,t){
      const d=Math.abs(t-s);
      if(d<.001)return;
      const pace=(r.loop?29:r.link?33:r===routes.crossing||r===routes.arch?50:42)+(fast?6:0);
      legs.push({r,from:s,to:t,dir:Math.sign(t-s),i:lane,start:length,end:length+d,speed:pace*UNIT/3.6});
      length+=d;
    }
    if(r.loop&&start>stop){leg(start,r.length);leg(0,stop);}
    else leg(start,stop);
  }
  // Round a turn using a cubic tangent to both kerb-offset lane centrelines.
  // This is cheaper than holding a second copy of every road polyline.
  for(let i=1;i<legs.length;i++){
    const a=legs[i-1],b=legs[i];
    if(a.r===b.r)continue;
    const u=fromLane(a.r,a.to,a.i,a.dir,{}),v=fromLane(b.r,b.from,b.i,b.dir,{});
    const dot=u.fx*v.fx+u.fz*v.fz;
    const t=Math.min(6.2,(a.end-a.start)*.4,(b.end-b.start)*.4,3.92+Math.abs(dot)*1.72);
    const x=fromLane(a.r,a.to-a.dir*t,a.i,a.dir,{}),y=fromLane(b.r,b.from+b.dir*t,b.i,b.dir,{});
    const arm=Math.hypot(y.x-x.x,y.z-x.z)*(.338+.126*(1-dot));
    a.turn=b.entry={t,x,y,arm,max:dot>.78?3.57:2.07};
  }
  const loop=legs.length===1&&legs[0].r.loop,gate=loop?0:9;
  return {legs,gate,length,cycle:length+gate*2};
}
function evaluate(car,slip){
  const {stream,cursor,at}=car,{legs}=stream;
  let i=cursor;
  if(at<legs[i].start)i=0;
  while(i+1<legs.length&&at>legs[i].end)i++;
  car.cursor=i;
  const k=legs[i];
  const s=k.from+(at-k.start)*k.dir;
  const q=fromLane(k.r,s,k.i,k.dir,car.q);
  if(slip&&k.r===routes.peninsula&&k.dir<0&&s<slipStart&&s>slipEnd)slip(s,k.i,q);
  const d=k.end-at,e=at-k.start;
  let speed=k.speed;
  if(k.r.bends)for(const b of k.r.bends){
    const d=Math.max(s-b.to,b.from-s);
    if(d<12)speed=Math.min(speed,Math.sqrt(1.42/b.k)+Math.max(0,d-1)*.27);
  }
  if(k.r===routes.north&&s>97&&s<175)speed=Math.min(speed,1.79);
  if(k.turn)speed=Math.min(speed,k.turn.max+Math.max(0,d-k.turn.t)*.34);
  if(k.entry)speed=Math.min(speed,k.entry.max+Math.max(0,e-k.entry.t)*.35);
  const a=k.turn&&d<k.turn.t?k.turn:k.entry&&e<k.entry.t?k.entry:null;
  if(a){
    const {x,y,t,arm}=a;
    const f=.5+.5*(a===k.turn?-d:e)/t,v=1-f;
    const l=v*v*(1+2*f),h=1-l;
    const m=arm*3*v*f;
    q.x=l*x.x+h*y.x+m*(v*x.fx-f*y.fx);q.z=l*x.z+h*y.z+m*(v*x.fz-f*y.fz);
    const dx=2*v*f*(y.x-x.x)+arm*((v-2*f)*v*x.fx+(f-2*v)*f*y.fx);
    const dz=2*v*f*(y.z-x.z)+arm*((v-2*f)*v*x.fz+(f-2*v)*f*y.fz);
    const mag=Math.sqrt(dx*dx+dz*dz)||1;
    q.fx=dx/mag;q.fz=dz/mag;q.heading=Math.atan2(dx,dz);
    // The tarmac is flattened at a crossing, but each grade ramps into it.
    if(Math.abs(q.y-(l*x.y+h*y.y))>.18)q.y=l*x.y+h*y.y;
  }
  q.active=at>=0&&at<stream.length;
  q.turn=!!a;
  car.cruise=speed*car.factor;
}

export function commuters(cars,slip){
  let seq=0;
  const groups=new Map();
  function run(parts,spacing,first=1,last=1,express=false,buses=false){
    const plan=parts.split(' ').map(item=>[item.slice(0,-1),Number(item.at(-1))]);
    const route=circuit(plan,express,[first,last]);
    const n=Math.max(2,Math.round(route.length/spacing));
    const seed=++seq*.618034%1;
    for(let i=0;i<n;i++){
      const index=cars.length,phase=(i+.5+(.374*Math.sin(i*2.84+seq*4.61)+.067*seed))/n;
      const bus=buses&&index%9===0;
      cars.push({index,stream:route,cursor:0,phase,at:phase*route.cycle-route.gate,
        q:{x:NaN,y:NaN,z:NaN,fx:NaN,fz:NaN,pitch:NaN,heading:NaN,s:NaN,
          metricStation:NaN,metresRatio:NaN,tunnel:false,r:null,dir:1,lane:0,turn:false,active:true},
        cruise:NaN,factor:.96+.067*Math.sin(i*6.952+seq),length:bus?1.86:.826,
        velocity:NaN,bus,wait:0,next:NaN,stop:false,delayed:false,colour:null,taxi:false});
    }
  }
  for(const dir of [-1,1]){
    run('peninsula0',130,dir,dir,true);
    run('peninsula1',192,dir,dir,false,true);
    run('south0',151,dir,dir,true);
    run('south1',189,dir,dir,false,true);
    run('south2',232,dir,dir);
  }
  run('central0',103,1,1,true);run('central1',127);
  run('north1 wujiang0 arch1 tenglong0 south2',119,-1,-1);
  run('south2 tenglong0 arch1 wujiang0 north1',118,1,1);
  run('south2 longmen0 crossing1 north1',124,1,1);
  run('north1 crossing1 longmen0 south2',123,-1,-1);
  run('north0 crossing0 beiqu0 central1 minzu0 peninsula1',197,-1,1,true);
  run('peninsula1 minzu0 cangWest0 cangbai0 central1 beiqu0 crossing0 north0',178,-1,1,true);
  run('north1 crossing1 cangbai0 central1 minzu0 datong0 crossing1 longmen0 south2',221,-1,1);
  run('south2 longmen0 crossing1 datong0 minzu0 central1 cangbai0 crossing1 north1',207,-1,1);
  run('north1 crossing1 datong0 xinhua0 central1 beiqu0 crossing0 north0',243,-1,1);
  run('south2 longmen0 crossing1 cangbai0 central1 xinhua0 datong0 crossing1 longmen0 south2',271,-1,-1);
  run('north0 crossing0 longmen0 south1',239,-1,-1,true);
  run('south1 longmen0 crossing0 north0',234,1,1,true);
  run('north0 crossing0 beiqu0 central1 minzu0 cangWest0 cangbai0 central1 minzu0 qianUp0 crossing1 north1',306,-1,1);
  run('north1 jianggai0 wujiang0 north1 crossing1 longmen0 south2',247,-1,-1);
  run('south2 longmen0 crossing1 north1 wujiang0 jianggai0 north1',239,1,1);
  run('north1 qingyun0 crossing1 longmen0 south2',289,-1,-1);
  run('south1 longmen0 crossing1 qingyun0 north1',267,1,1);
  const count=cars.length;
  // Reuse one ordered list per carriageway. Passing traffic on another level
  // never enters a queue and cars in the same lane keep a gap at red lights.
  const queues=[];
  for(const r of Object.values(routes)){
    const lanes=[];
    for(let j=0;j<6;j++){
      const row={n:0,cars:[]};
      queues.push(row);lanes.push(row);
    }
    groups.set(r,lanes);
  }
  for(const c of cars){
    evaluate(c,slip);c.velocity=c.cruise;
  }
  function move(dt,seconds,draw){
    for(let j=0;j<queues.length;j++)queues[j].n=0;
    for(let i=0;i<count;i++){
      const c=cars[i],q=c.q;
      if(!q.active)continue;
      const k=q.r===routes.north&&q.s<northStation-6?0:q.lane;
      const queue=groups.get(q.r)[(q.dir>0?0:3)+k],row=queue.cars;
      // Insert by station. Cars are visited in index order, preserving
      // the tie-break at a merge without allocating a new sort buffer.
      let j=queue.n++;
      while(j&&(row[j-1].q.s-q.s)*q.dir>0){row[j]=row[j-1];j--;}
      row[j]=c;
    }
    for(let i=0;i<queues.length;i++){
      const {n,cars:row}=queues[i];
      for(let j=0;j<n;j++){
        const c=row[j],q=c.q;
        let v=c.cruise;
        const other=j+1<n?row[j+1]:q.r.loop&&n>1?row[0]:null;
        if(other){
          const separation=(other.q.s-q.s)*q.dir;
          const gap=separation+(separation<0?q.r.length:0)-c.length-other.length;
          if(gap<10)v=Math.min(v,Math.max(0,Math.min(gap*1.51,other.velocity+.94*(gap-1.49))));
        }
        // OSM stop positions 14246875721/2, projected on the road axis.
        // The dwell is timed from the complete stop, even if a player
        // previously held up the queue. Keep both lane directions independent.
        if(c.bus&&q.r===routes.peninsula){
          const gap=((q.dir===1?614.954:619.719)-q.s)*q.dir;
          if(gap>8)c.served=false;
          if(!c.served&&gap<8&&gap>-.26){
             if(gap<.082){
                v=0;
                if((c.dwell=(c.dwell||0)+dt)>4.3){c.served=true;c.dwell=0;}
             }else v=Math.min(v,Math.sqrt(2.76*gap),gap*4.86);
          }
        }
        v=signalLimit(c,seconds,v);
        v=speedLimit(q.x,q.y,q.z,q.fx,q.fz,c,v);
        c.next=clamp(v,c.velocity-5.21*dt,c.velocity+1.55*dt);
        if(v<.57)c.next=Math.min(c.next,v);
      }
    }
    for(let i=0;i<count;i++){
      const c=cars[i];
      c.velocity=c.q.active?c.next:c.cruise;
      c.at=(c.at+c.stream.gate+c.velocity*dt)%c.stream.cycle-c.stream.gate;
      if(c.wait>0)c.wait-=dt;
      c.stop=c.velocity<c.cruise-.38;
      evaluate(c,slip);
      if(c.q.active)draw(i,c,c.q);
    }
  }
  return move;
}
