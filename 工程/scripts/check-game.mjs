import assert from 'node:assert/strict';
import {ringSpot} from '../src/ring-trip.js';
import {fitUnderground} from '../src/ring-contact.js';
import {ringMesh} from '../src/ring-mesh.js';
import {slipPath} from '../src/shore-cut.js';
import {pathSampler,transportRoutes} from '../src/transport.js';
import {courseSpot} from '../src/lower-ride.js';
import {spawnPoint,starts} from '../src/ground.js';
import {routes,junctions,westJunction} from '../src/scenic-roads.js';
import {trailPoint,trails} from '../src/offroad.js';
import {planPath,activities,jobs,formatTime,loadProfile,persist} from '../src/contract.js';
import {itinerary} from '../src/directions.js';
import {visits,walkingPlace,walkingEntry} from '../src/visits.js';
import {setDriver} from '../src/vehicle-state.js';
import {speedLimit,pedestrian} from '../src/traffic-rules.js';
import {commuters} from '../src/streams.js';
import {marketWalks,marketWay} from '../src/market-network.js';
import {inVehicle,skirt} from '../src/parked.js';
import {stalls,sampleCount} from '../src/stalls.js';
import {ports,berth,ashore} from '../src/harbours.js';
import {channel,regatta,routeWater,destination,passage,lanes} from '../src/water-directions.js';
import {boat,clearance,hullGap,onWater} from '../src/fairway.js';
import {pins} from '../src/city-map.js';

const xyz=p=>[p.x,p.y,p.z].every(Number.isFinite);
const delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const checked=v=>{assert(Number.isFinite(v)&&v>=0);return v;};
const all=Object.values(routes);
assert(all.length>=18&&junctions.length>=50&&starts.length>=14);
assert.equal(new Set(starts.map(s=>s.id)).size,starts.length);
assert.equal(new Set(jobs.map(s=>s.id)).size,jobs.length);
assert.equal(new Set(pins.map(s=>s.id)).size,pins.length);
for(const p of pins)assert(xyz(p),p.label);
for(const v of visits)assert.equal(walkingEntry(v.label),v);
for(const alias of [...starts.map(s=>s.id),'__proto__','constructor','toString'])assert.equal(walkingEntry(alias),undefined);
for(const [name,label] of Object.entries({clock:'解放碑广场',theatre:'重庆大剧院',foyer:'大剧院观江台',
  crystal:'来福士水晶连廊',raffles:'来福士屋顶花园',gailan:'溉澜溪绿道',park:'朝天门大桥公园',
  gate:'东水门古城门',jiangbei:'江北观光梯',danzishi:'弹子石观光梯',guild:'重庆湖广会馆'}))
 assert.equal(walkingEntry(name)?.label,label);
for(const j of junctions){
 assert(all.includes(j.r)&&all.includes(j.other)&&j.r!==j.other);
 assert(j.r.junctions.includes(j));
 assert(junctions.some(u=>j.other===u.r&&j.r===u.other&&u.stop===j.at&&u.at===j.stop));
 assert(checked(j.at)<=j.r.length&&checked(j.stop)<=j.other.length);
}
// Starting inside either Chaotianmen tube should lead via its exit,
 // even when the destination would be closer through the rock.
let via=0;
for(const id of ['jiabin','changbin']){
  const a=courseSpot(id,175);a.name='朝天门隧道';
  for(const t of starts){
    const goal=spawnPoint(t.id),path=planPath(a,goal,a);
    assert(path.river&&!path.direct&&path.points.length>60&&path.points.every(xyz));
    assert(checked(path.distance)>500&&delta(a,path.guide)<9);
    for(let i=1;i<60;i++)assert(delta(path.points[i-1],path.points[i])<2.15);
    via++;
  }
}
let drives=0;
for(const a of starts)for(const b of starts){
 if(a===b)continue;
 const from=spawnPoint(a.id),to=spawnPoint(b.id);
 const route=planPath(from,to,from);
 assert(route.points.every(xyz)&&!route.direct&&checked(route.distance)>0);
 const legs=itinerary(from,to);
 assert(legs&&legs.length&&legs.length<=junctions.length);
 for(let i=0;i<legs.length;i++){
   const [r,s,t]=legs[i];
   assert(checked(s)<=r.length&&checked(t)<=r.length);
   if(r.oneWay)assert(s<=t);
   if(i){
     const [prev,,end]=legs[i-1];
     assert(r.junctions.some(j=>j.at===s&&j.other===prev&&j.stop===end));
   }
 }
 drives++;
}
// Deterministic state-machine test. The browser test separately checks
// real collisions, traffic and steering. Here move exactly to each gate.
const g={time:0,foot:false,save:loadProfile(),notice(){}},m={},p={};
const floor={
  district:{transfers:[]},stand:(_x,y)=>y,legal:()=>true,
  info:(_x,_z,_y,road)=>({road,tunnel:false,bridge:false})
};
fitUnderground(ringMesh());
function teleport(id,s,d,v){
 const t=trails.find(q=>q.id===id);
 Object.assign(m,{ring:null},id==='ring'?ringSpot(s):courseSpot(id,s)||(t?{...trailPoint(t,0,floor),road:undefined}:spawnPoint(id,s,d,v)),{distance:0,impact:0,tyre:0,speed:0});
 g.foot=false;
}
const game=activities(g,m,p,floor,teleport,()=>{g.foot=true;});
function tick(){g.time+=.04;game.tick(.04);}
for(const job of jobs.filter(j=>!j.sea)){
 assert(job.length>0&&job.goal>0);
 game.begin(job,true);
 assert.equal(m.id,job.id);
 for(let i=0;i<job.stops.length;i++){
   const goal=g.aim;
   assert.equal(goal.s,job.stops[i]);
   assert.equal(goal.road,job.road);assert.equal(g.job.index,i);
   Object.assign(m,goal,{speed:goal.parking?0:4});
   tick();
 }
 if(job.drop){
    assert(g.job.parked&&g.aim.drop);
    g.foot=true;Object.assign(p,g.aim);tick();
    game.interact();
 }
 assert(!g.job&&!g.aim,job.id);
 assert.equal(g.save.records[job.id].times,1);
 assert.equal(g.save.records[job.id].stars,3);
}
assert.equal(formatTime(59.97),'1:00.0');
let orders=0;
for(const a of starts)for(const model of [1,2]){
 game.warp(a.id);g.save.model=model;
 game.interact();
 assert(g.job&&(model===1?g.job.cab:g.job.errand),a.id);
 const {def}=g.job;
 assert.equal(g.aim,def.from);
 game.restart();assert.equal(g.job.def,def);
 Object.assign(m,def.from);
 game.interact();assert.equal(g.aim,def.to);
 if(model===1){
    assert(g.job.passenger);m.distance=def.distance;
    Object.assign(m,def.to);tick();game.interact();
 }else{
    assert(g.job.parcel);
    Object.assign(m,def.to);tick();
    assert(g.job.parked);
    g.foot=true;Object.assign(p,g.aim);tick();game.interact();
 }
 assert(!g.job&&!g.aim);orders++;
}
assert.equal(g.save.rides,starts.length);
assert.equal(g.save.parcels,starts.length);
assert(g.save.fare>0);
for(const bike of [true,false])for(const yaw of [0,1.12,-2.47]){
 const fx=Math.sin(yaw),fz=Math.cos(yaw),c={x:5.6,y:7,z:3.21,fx,fz,bike};
 const at=d=>({x:c.x+d*fz,y:c.y,z:c.z-d*fx});
 const a=at(bike?.48:.718),b=at(-1.26);
 const path=[a];
 skirt(a,b,c,q=>path.push(q));path.push(b);
 assert(path.length>=3);
 for(let j=1;j<path.length;j++){
   const u=path[j-1],v=path[j];
   for(let k=0;k<=100;k++)assert(!inVehicle(u.x+(v.x-u.x)*k/100,u.z+(v.z-u.z)*k/100,c));
 }
}
const floors=visits.filter(v=>v.levelGoal!=null);
assert.equal(floors.length,3);
for(const path of marketWalks)for(let i=1;i<path.length;i++)for(const q of floors){
 const a=path[i-1],b=path[i],from={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2};
 const line=marketWay(from,q.levelGoal);
 assert(line?.length&&delta(line.at(-1),q)<.002);
 const route=planPath(from,q,null,true);
 assert(route.walking&&!route.direct&&route.points.every(xyz));
 assert(delta(route.points.at(-1),q)<.066);
}
assert.equal(sampleCount(0),0);
assert.equal(sampleCount(31),stalls.length);
for(const s of stalls)assert.equal(sampleCount(1<<s.i),1);
for(const v of visits){
 assert(xyz(v)&&xyz(v.parking));
 if(!v.trail)continue;
 const path=planPath(v.parking,v,null,true);
 assert(path.walking&&path.distance>0,v.label);
}
import {checkQuays} from './check-quays.mjs';
checkQuays();
let passages=0;
for(const a of ports){
 const b=boat(a),p=ashore(a);
 assert(hullGap(b.x,b.z,b.heading)>0);
 assert(onWater(b.x,b.z)&&berth(a,p.x,p.z));
 for(const other of ports)if(other!==a){
    const aim=destination(other),route=routeWater(b,aim);
    assert(route.water&&route.distance>0&&route.points.every(xyz));
    assert.equal(route.points.at(-1),aim);assert.equal(route.guide,route.points[1]);
    for(let k=1;k<route.points.length;k++)assert(passage(route.points[k-1],route.points[k]));
    passages++;
 }
}
for(const p of channel)assert(onWater(p.x,p.z)&&clearance(p.x,p.z,true)>5);
for(const list of [[ports[0].launch,...regatta],...lanes.map(a=>a.map(j=>channel[j]))]){
 for(let j=1;j<list.length;j++){
    const a=list[j-1],b=list[j];
    assert(passage(a,b));
    const n=Math.ceil(delta(a,b)/1.3);
    for(let k=0;k<n;k++){
       const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n;
       assert(onWater(x,z)&&clearance(x,z,true)>0);
    }
 }
}
for(const [x,z] of [[-68.72,-5.03],[-65.97,2.69]]){
  assert.equal(walkingPlace({x,y:5.95,z}).label,'嘉滨路洪崖洞站');
}
assert.equal(walkingPlace({x:-52.47,y:5.95,z:-2.05}).label,'嘉滨路');
// Bus dwell times can alter the ordering of other vehicles across
// the city. Check contested junctions independently of traffic phase.
{
 const player={x:0,y:0,z:0,fx:0,fz:1,speed:4,dir:1,road:routes.xinhua,s:333};
 setDriver(player);
 const other={cursor:0,velocity:3,q:{dir:-1,r:routes.datong,s:101.57},
   stream:{legs:[{r:routes.datong},{r:routes.xinhua}]}};
 const proposed=()=>speedLimit(6,0,5,-1,0,other,3);
 assert.equal(proposed(),0);
 player.road=routes.datong;player.fromRoad=routes.xinhua;player.s=98.1;
 assert.equal(proposed(),0);
 player.s=104;
 assert.equal(proposed(),3);
 player.road=routes.cangWest;player.s=72;
 other.q.r=routes.cangbai;other.q.s=37.58;
 assert.equal(proposed(),0);
 player.road=routes.cangbai;
 assert.equal(proposed(),3);
 player.road=routes.crossing;player.speed=10;player.s=westJunction-8;
 other.q.r=routes.north;other.q.s=5.12;
 assert.equal(proposed(),0); // left turn into Guihua
 other.q.s=2;
 assert.equal(proposed(),3); // already crossing, clear the junction
 other.q.s=5.12;player.s=westJunction+3;
 assert.equal(proposed(),3);
 const tie=routes.crossing.junctions.find(j=>j.other===routes.datong).at;
 const left={cursor:0,velocity:2.06,q:{dir:1,r:routes.crossing,s:tie-1.62},
   stream:{legs:[{r:routes.crossing,to:tie},{r:routes.datong}]}};
 const turn=()=>speedLimit(6,0,5,1,0,left,3);
 player.s=tie+11;player.dir=-1;
 assert.equal(turn(),0);
 player.dir=1;assert.equal(turn(),3);
 player.dir=-1;player.s=tie-6;assert.equal(turn(),3);
 player.s=tie+3;left.q.s=tie-.93;assert.equal(turn(),3);
 // A rider leaving Beibin for Jianggai crosses the inner lane
 // before the bike is actually beyond the road centreline.
 const at=routes.north.junctions.find(j=>j.other===routes.jianggai).at;
 Object.assign(player,{road:routes.north,dir:1,bike:true,s:at-.7,side:1,fx:-.52,fz:.854,speed:5});
 const opposed={q:{r:routes.north,dir:-1,s:at+3.18},velocity:2.12};
 const meeting=()=>speedLimit(2.2,0,4,0,-1,opposed,3);
 assert.equal(meeting(),0);
 player.s=at+4;
 assert.equal(meeting(),3);
 player.s=at-.7;player.fx=0;player.fz=1;
 assert.equal(meeting(),3);
 player.bike=false;
 player.road=routes.qingyun;player.speed=9;
 assert(speedLimit(-3,0,2,1,0,{},3)<3);
 assert.equal(speedLimit(-.78,0,1.2,1,0,{},3),3);
}
setDriver({x:1e5,z:1e5,y:1e4});
// A vehicle yielding in front must not also stop beside a shoulder.
for(const bus of [false,true]){
 const x=0,y=23,z=0,car={bus};
 const pedestrianAt=(x,z,vz=0)=>pedestrian({x,y,z,vx:0,vz},true);
 const limit=()=>speedLimit(x,y,z,1,0,car,4);
 pedestrianAt(1.4,.16);
 assert.equal(limit(),0);
 pedestrianAt(.13,bus?.53:.4416);
 assert(limit()>0&&limit()<2);
 pedestrianAt(2.7,1.6,-1.88);
 assert(limit()<1.2);
 pedestrianAt(2.7,1.6,1.88);
 assert.equal(limit(),4);
 pedestrianAt(2.7,1.6);
 assert.equal(limit(),4);
 pedestrian(null,false);
}
const fleet=[],step=commuters(fleet,slipPath(transportRoutes,pathSampler)),calls=new Map();
const buses=fleet.filter(c=>c.bus&&c.q.r===routes.peninsula);
const ignore=()=>{};
for(let i=0;i<5100;i++){
  step(.1,.1*i,ignore);
  for(const c of buses){
     if(c.dwell>0){
       if(!calls.has(c.q.dir))calls.set(c.q.dir,{stopped:0,departed:false});
       const [x,z]=c.q.dir>0?[-69.11,-3.34]:[-65.31,.92];
       assert(Math.hypot(c.q.x-x,c.q.z-z)<.49);assert.equal(c.velocity,0);
       calls.get(c.q.dir).stopped++;
     }else if(c.served&&c.velocity>.45)calls.get(c.q.dir).departed=true;
  }
}
assert.equal(calls.size,2);
for(const v of calls.values())assert(v.stopped>=42&&v.departed);
setDriver(null);
let raw;
globalThis.localStorage={setItem(_k,s){raw=s;},getItem(){return raw;}};
assert(persist(g.save));assert.deepEqual(loadProfile(),g.save);
raw='{';assert.equal(loadProfile().points,0);
raw=JSON.stringify({model:'?',snacks:99,quality:-5,seen:[0,0,-1,null,9999]});
const save=loadProfile();
assert.equal(save.model,0);assert.equal(save.quality,0);assert.equal(save.snacks,31);assert.deepEqual(save.seen,[0]);
raw=JSON.stringify({records:{qian:{best:12.34,stars:-9},hongya:{best:0,stars:1e15,times:-3},bad:{best:1},south:{best:'22'},east:{best:-1}}});
assert.deepEqual(loadProfile().records,{qian:{best:12.34,stars:1,times:1},hongya:{best:0,stars:3,times:1}});
globalThis.localStorage={setItem(){throw Error('storage unavailable');}};
assert(!persist(save));delete globalThis.localStorage;
console.log(JSON.stringify({drives,via,jobs:jobs.length,orders,visits:visits.length,passages,ports:ports.length,gates:regatta.length,busStops:calls.size}));
