import assert from 'node:assert/strict';
import * as T from 'three';
import {angle,createMotor} from '../src/motor.js';
import {routes,westJunction} from '../src/scenic-roads.js';
import {buildTransport} from '../src/transport.js';
import {setDriver,trafficAhead} from '../src/vehicle-state.js';
import {UNIT} from '../data/site-survey.js';

const empty=new Set();
const car=createMotor(),m=car.state;
const press=(seconds,...codes)=>car.tick(seconds,new Set(codes));
assert(Math.abs(angle(2*Math.PI-.15)+.15)<1e-8);
const start=m.s;
press(1.25,'KeyW');
assert(m.s>start&&m.speed>4);
const speed=m.speed,side=m.side;
press(.46,'KeyA');
assert(m.side<side&&m.speed<speed&&m.speed>0);
press(.95,'Space');
assert.equal(m.speed,0);
const stop=m.s;
press(1.2,'KeyS');
assert(m.s<stop&&m.speed<0);
car.turn();
assert.equal(m.dir,-1);
assert.equal(m.speed,0);
m.tour=true;
press(.10,'KeyW');
assert(!m.tour,'Accelerating must take control from cruise mode');

// Match the anisotropic world conversion in night-optics before summing.
let metres=0;
for(const r of Object.values(routes)){
  const start=metres;
  for(let i=1;i<r.xyz.length;i++){
    const [a,b,c]=r.xyz[i-1],[x,y,z]=r.xyz[i];
    metres+=Math.hypot((x-a)*.97267,y-b,(z-c)*.99849)/UNIT;
  }
  assert(Math.abs(metres-start-r.metricLength/UNIT)<.001);
  assert(Math.abs(r.sample(r.length).metricStation-r.metricLength)<.001);
}
assert(metres>21500,'An avenue is missing');
const traffic=buildTransport({
 scene:new T.Scene(),TICK:[],NOINK:[],GLOW:[],put:m=>m,
 box:()=>new T.Mesh(),beam:()=>new T.Mesh(),panel:()=>{},
 mat:color=>new T.MeshStandardMaterial({color})
});
const tests=[
 // All exits at the three-way junction. The last case retains the default.
 ['north',56,-1,true,'crossing',-1],
 ['qian',westJunction+65,-1,true,'north',1],
 ['junction',westJunction-44,1,true,'north',1],
 ['north',routes.north.length-14,-1,false,'crossing',1],
 ['huang',7,1],['hongya',6,1],['south',7,1],['arch',7,1],['north',6,1],
 ['east',routes.crossing.length-7,-1],['chaotian',routes.peninsula.length-6,-1],
 ['south',routes.south.length-7,-1],['arch',routes.arch.length-7,-1]
];
let seconds=0,steps=0;
for(const [key,s,dir,swap,next,turn] of tests){
 const c=createMotor(),v=c.state;
 c.depart(key,s,dir);v.tour=true;
 setDriver(v);
 if(swap){
   assert(v.choice,'Missing exit prompt');
   c.branch();
   assert(v.alternate);
 }
 const road=v.road,dt=.10;
 const label=key+' / '+dir;
 let t=0;
 while(t<road.length/2+50){
   traffic.update(t*1000,t*1000);
   const {x,y,z}=v;
   assert(trafficAhead.gap>=0,`Negative car gap on ${label} at ${v.s}`);
   c.tick(dt,empty,trafficAhead);
   assert([v.speed,v.heading,v.x,v.y,v.z,v.side,v.spin].every(Number.isFinite),label);
   assert(Math.hypot(x-v.x,y-v.y,z-v.z)<.8,`Camera jump on ${label} at ${v.s}`);
   t+=dt;steps++;
   if(v.ended||road!==v.road)break;
 }
 seconds+=t;
 if(next){
   assert.equal(v.road.id,next,label);
   assert.equal(v.dir,turn,label);
 }else{
   assert(v.ended,'Incomplete cruise on '+label);
   for(let i=0;i<10;i++){
     const before=v.dir;
     c.tick(dt,empty);
     if(v.dir!==before)assert.equal(v.fade,1,'Visible switch during auto turn');
   }
   assert.equal(v.dir,-dir);
   c.tick(.15,empty);
   assert.equal(v.fade,0);
   assert(v.speed>0);
 }
 setDriver(null);
 traffic.update(0,0);
}
// A single-direction city circuit wraps smoothly at the centre of a
// straight. Take four laps through both seams, also checking slower traffic.
car.depart('central');
m.tour=true;
setDriver(m);
let laps=0,closest=Infinity;
for(let i=0;i<15000&&laps<4;i++){
 const {x,y,z,s}=m;
 traffic.update(i*100,i*100);
 car.tick(.1,empty,trafficAhead);
 closest=Math.min(closest,trafficAhead.gap);
 assert(Math.hypot(m.x-x,m.y-y,m.z-z)<.76,'Jump on the inner circuit at '+s);
 assert(!m.ended&&m.fade===0&&m.dir===1&&m.road.loop);
 if(m.s<s)laps++;
 seconds+=.1;steps++;
}
assert.equal(laps,4);
assert(closest>=0,'Car overlap on inner circuit '+closest);
setDriver(null);
console.log(JSON.stringify({laps,closest,routes:Object.keys(routes).length,metres:Math.round(metres),
  drives:tests.length,seconds:Math.round(seconds),steps}));
