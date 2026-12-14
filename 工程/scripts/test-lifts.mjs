import {bridgeVisits} from '../src/visits.js';
import {slipLine,slipPoint} from '../src/dong-merge.js';
import {stayPlan} from '../src/twin-plan.js';
import {corners} from '../src/bridge-aprons.js';
import {transportRoutes} from '../src/transport.js';
import {routes} from '../src/scenic-roads.js';
import {riverwalks,archDeck,bridgeZ} from '../src/river-route.js';
import {dongWest,hallApproach,hallMarker,wallEast,wallWest,gateLane} from '../src/dong-plan.js';
import {circuit,lanePoint,parkEntry,court} from '../src/fuxing-plan.js';

function crossings(){
 const road=transportRoutes.find(t=>t.sourcewayId===533423647);
 const plan=stayPlan(true),r=routes.longmen;
 const ramp=slipLine(road,plan,-1).filter(q=>q.s>279.5).map(q=>slipPoint(plan,-1,q,-.615));
 const turn=side=>{
   const p=corners(plan,true,side).map(a=>a.mid);
   for(const s of [7,9,12]){
      const q=r.sample(s,-side*(r.widthAt(s)*.5+.383));
      p.push([q.x,q.y+.077,q.z]);
   }
   return p;
 };
 const east=[...ramp];
 for(let x=318;x<556;x+=14) east.push(plan.frame(x,-3.341,.072));
 east.push(...turn(-1),...turn(1).reverse(),plan.frame(556.56,3.413,.072));
 const arch=[];
 for(let x=-124.664;x<245;x+=17)arch.push([x,archDeck(x),bridgeZ(x)-7.4]);
 arch.push([247.862,archDeck(247.862),bridgeZ(247.862)-7.4]);
 return {east,arch};
}
// Each replay starts at the vehicle, exits through a real door, rides
// the lift and runs the whole span. No teleport between the landings.
export async function lifts(ev){
 const pin=bridgeVisits.map(({x,y,z,place,label,park,trail})=>({x,y,z,place,label,park,trail}));
 const dock=dongWest.slice(25).concat(riverwalks.yuzhong.slice(22));
 const loop=Array.from({length:101},(_,i)=>lanePoint((12.922+circuit*i/100)%circuit));
 const seats=[1,4].flatMap(i=>[-1.66,1.66].map(v=>court(4.129+i*.767,v,.119*(i+1))));
 return ev(({pin,east,arch,dock,loop,parkEntry,seats,forecourt,wallEast,wallWest,gateLane})=>{
   const {mission,m,g,car,person:p,action,simulate,paint,floor,onFoot,planPath}=cq;
   const initial=[g.save.model,m.id],check=(cond,msg)=>{if(!cond)throw Error(msg)};
   g.paused=false;g.save.model=0;car.choose(0);
   let steps=0,rides=0,worst=0,visits=0;
   function walk(path,tag){
     for(let j=0;j<path.length;j++){
       const a=path[j],x=a.x??a[0],y=a.y??a[1],z=a.z??a[2];
       let d=Infinity;
       for(let i=0;i<1160;i++){
         d=Math.hypot(p.x-x,p.z-z);
         if(d<.049)break;
         p.yaw=Math.atan2(x-p.x,z-p.z);
         simulate(.023,{gas:1,fast:d>.387});
       }
       const gap=Math.abs(p.y-y);
       if(!(d<.049&&gap<.061)){
         const cars=cq.neighbors.filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<4).map(o=>
           [o.id,o.x,o.y,o.z,o.fx,o.fz,o.len,o.w,o.speed]);
         throw Error(tag+' '+j+' target '+[x,y,z]+' reached '+[p.x,p.y,p.z]+
            ' time '+g.time+' ground '+floor.stand(p.x,p.y,p.z)+' actors '+JSON.stringify(cars));
       }
       worst=Math.max(worst,gap);steps++;
     }
     simulate(.061,{});
   }
   function lift(id,down){
     const near=mission.nearLift();
     check(near?.id===id,id+' landing '+nearest());
     action('KeyE');
     check(g.elevator?.id===id,'lift did not start '+id);
     const goal=down?near.low:near.high;
     const prev=p.y;
     for(let i=0;i<301&&g.elevator;i++){
       simulate(.024,{});
       if(g.elevator){
         check(Math.hypot(p.x-near.x,p.z-near.z)<.003,'cabin left guide rails');
         if(i===70){
           check(Math.abs(p.y-prev)>.16,'lift did not move');paint(.01,{});
         }
       }
     }
     check(!g.elevator&&Math.abs(p.y-goal)<.01,'lift '+id+' failed to reach floor');
     check(Math.abs(floor.stand(p.x,p.y,p.z)-goal)<.041,'unsupported threshold '+id+' '+nearest());
     rides++;
   }
   function nearest(){return [mission.nearLift()?.id,p.x,p.y,p.z]}
   function enter(i){
     const v=pin[i];
     mission.warp(...v.park);mission.waypoint(v);simulate(.02,{});
     action('KeyF');simulate(.02,{});
     check(g.foot,'blocked car door '+v.label);
     const path=planPath(p,v,m,true);
     check(!path.direct&&path.walking,'no guided foot route '+v.label);
     walk(v.trail,v.label);
     visits++;
   }
   for(const [a,b,name,path] of [[1,2,'east',east],[3,4,'arch',arch]]){
     const one=name+'-north',two=name+'-south';
     enter(a);lift(one,false);walk(path,name+' out');lift(two,true);
     walk(pin[b].trail.slice(0,-1).reverse(),name+' descend');
     enter(b);lift(two,false);walk(path.slice().reverse(),name+' back');lift(one,true);
     walk(pin[a].trail.slice(0,-1).reverse(),name+' return');
   }
   for(const q of floor.district.transfers.filter(t=>t.id?.endsWith('-2')&&t.upperDoor)){
     mission.warp('qian');onFoot(q.lowerDoor.x,q.low,q.lowerDoor.z,0);
     lift(q.id,false);lift(q.id,true);
   }
   enter(0);walk(pin[0].trail.slice(0,-1).reverse(),'gate return');
   mission.warp('east');onFoot(...dock[0],0);
   walk(dock.concat(dock.slice(0,-1).reverse()),'riverside lookout');
   enter(6);walk(forecourt,'guild hall gate');walk(forecourt.slice().reverse(),'hall exit');
   walk(pin[6].trail.slice(0,-1).reverse(),'hall return');
   enter(7);
   for(const [name,lane]of [['wall stairs',wallWest],['wall to forecourt',[...wallEast,...gateLane]]]){
     walk(lane,name);
     walk(lane.slice(0,-1).reverse(),name+' return');
   }
   walk(pin[7].trail.slice(0,-1).reverse(),'city wall to Changbin Road');
   enter(5);walk(parkEntry,'to park');
   walk(loop,'fitness loop');
   for(const [x,y,z] of seats){
     onFoot(x,y,z,0);simulate(.02,{});action('KeyE');
     check(g.seat?.q.place==='朝天门大桥公园','park seat');action('KeyE');
   }
   g.save.model=initial[0];car.choose(initial[0]);mission.warp(initial[1]);simulate(.02,{});
   return {steps,visits,rides,courts:2,benches:seats.length,worst};
 },{...crossings(),dock,loop,parkEntry,pin,seats,wallEast,wallWest,gateLane,forecourt:hallApproach.slice(hallMarker)});
}
