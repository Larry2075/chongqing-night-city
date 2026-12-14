import {strict as assert} from 'node:assert';
import {exercise as drive} from './test-grid.mjs';
import {loggiaSeats} from '../src/theatre-loggia.js';
import {theatrePaths} from '../data/theatre-paths.js';
import {creekPaths} from '../data/creek-paths.js';
import {science,meadowStop,creekStop,visits} from '../src/visits.js';
import {axis,length,level,sciencePaths} from '../data/science-paths.js';
import {parkPaths} from '../data/park-paths.js';
import {riverwalks} from '../src/river-route.js';
import {benchStops,creekSeats,scienceSeats} from '../src/river-garden.js';

export async function parkChecks(ev){
 const tests=sciencePaths.slice();
 for(const side of [-1.61,1.61]){
   const p=[];
   for(let s=-.35;s<length+.46;s+=.246){
     const [x,z]=axis(s,side);
     p.push([x,level(s,true),z]);
   }
   tests.push({p,way:'science stairs '+side});
 }
 return {science:await exercise(ev,science,tests,[],scienceSeats()),
   beach:await exercise(ev,meadowStop,parkPaths,riverwalks.qiansimenLanding,benchStops()),
   gailan:await exercise(ev,creekStop,creekPaths,[],creekSeats()),
   ramp:await ramp(ev),
   theatre:await exercise(ev,visits.find(v=>v.theatreDoor),theatrePaths,[],loggiaSeats())};
}
function exercise(ev,stop,paths,landing,seats){
 const {x,y,z,place,label,park,trail}=stop;
 return ev(({v,paths,landing,seats})=>{
   const {g,person:p,onFoot,simulate,mission,action,planPath,floor,car,district}=cq;
   const check=(ok,s)=>{if(!ok)throw Error(s+' at '+[p.x,p.y,p.z]);};
   let runs=0,steps=0,nodes=0,worst=0,benches=0,junctions=0;
   g.paused=false;g.save.model=0;car.choose(0);
   function run(path,label,terrace=false){
     for(const a of path){
       const x=a.x??a[0],z=a.z??a[2],y=a.y??a[1];
       for(let i=0;i<2250;i++){
         const d=Math.hypot(x-p.x,z-p.z);
         if(d<.042)break;
         const old=p.y;
         p.yaw=Math.atan2(x-p.x,z-p.z);
         simulate(.032,{gas:1,fast:d>.418});
         const inc=Math.abs(p.y-old);
         steps++;
         if(terrace)worst=Math.max(worst,inc);
       }
       check(Math.hypot(x-p.x,z-p.z)<.043&&Math.abs(y-p.y)<(terrace?.124:.099),label+' target '+[x,y,z]);
       nodes++;
     }
   }
   if(!v.theatreDoor){
     mission.warp(...v.park);mission.waypoint(v);simulate(.024,{});
     action('KeyF');simulate(.018,{});
     check(g.foot,v.label+' door');
     const guide=planPath(p,v,cq.m,true);
     check(!guide.direct&&guide.walking,'park guidance');
     run(guide.points,'river park');
     run(v.trail.slice(0,-1).reverse(),'return to bridge');
   }
   mission.warp('hongya');
   for(const {p:route,way} of paths)for(const sign of [1,-1]){
     const w=sign>0?route.slice():route.slice().reverse();
     // Walk through the four gaps in the handrail from both sides.
     for(const i of [w.length-1,0]){
       const a=w[i];
       const k=landing.findIndex(q=>Math.hypot(q[0]-a[0],q[2]-a[2])<.015);
       if(k<1)continue;
       junctions++;
       if(!i)w.unshift(landing[k-1],landing[k]);
       else w.push(landing[k],landing[k+1]);
     }
     const [x,y,z]=w[0],level=floor.stand(x,y,z,true,.167);
     check(Number.isFinite(level),'park trailhead '+way);
     onFoot(x,level,z,0);run(w,way+' '+sign,true);runs++;
   }
   check(worst<.069&&junctions===(landing.length?8:0),'step '+worst+' or missing access '+junctions);
   if(paths[0].way==='station'){
     // Both the driver and walker reject the underwater height. The
     // high bridge remains a valid road at the same map coordinates.
     let wet=0,road=0;
     for(let x=-403;x< -185;x+=1.39)for(let z=1170;z<1250;z+=1.11){
       const h=district.soil.height(x,z);
       if(h>=3.42)continue;
       for(const walk of [true,false]){
         check(floor.level(x,z,h,walk,.112)==null,'submerged ground '+[x,h,z]);
       }
       wet++;
     }
     for(let t=423;t<457;t+=.231){
       const q=cq.routes.jianggai.sample(t,1.32);
       if(district.soil.height(q.x,q.z)>3.48)continue;
       const level=floor.stand(q.x,q.y,q.z,false,.17);
       check(Math.abs(level-q.y)<.11,'overwater deck '+t);road++;
     }
     check(wet>1000&&road>20,'creek samples '+[wet,road]);
   }
   for(const {x,z,y,yaw} of seats){
     const a=x+.461*Math.sin(yaw),b=z+.461*Math.cos(yaw);
     const h=floor.stand(a,y??district.soil.height(x,z),b,true,.174);
     check(Number.isFinite(h),'park seat approach');
     onFoot(a,h,b,yaw);simulate(.02,{});action('KeyE');
     check(g.seat?.q.place===v.label,'park seat');
     action('KeyE');
     check(!g.seat&&Math.hypot(a-p.x,b-p.z)<.031,'stand up');
     benches++;
   }
   mission.warp('hongya');
   return {runs,junctions,nodes,steps,worst,benches};
 },{v:{x,y,z,place,label,park,trail,theatreDoor:stop.theatreDoor},paths,landing,seats});
}

async function ramp(ev){
 const trips=[];
 function add(name,way){
   trips.push({id:585364865,name,way,kind:'in'},{id:585364865,name,way:way.slice().reverse(),kind:'out'});
 }
 // Probe the shoulders and diagonal, then take two swept approaches
 // from the service road, between the rows of parked cars and back.
 for(let x of [79,80.47,81.91]){
 add('cut'+x,[[x,10.94-.044*(x-80.74),276.1],[x,10.94-.044*(x-80.74),274.78],[x,10.826,272.31],[x,10.826,269.536]])
 }
 add('entry',[[70,11.3,275.4],[76.36,11.1,275.4],[78.17,11.04,275.315],[79.72,10.979,274.84],[80.352,10.932,273.547],[80.17,10.826,271.647],[79.311,10.826,270.283],[77.136,10.826,269.25],[74.169,10.826,268.462],[60.808,10.826,268.515]])
 add('exit',[[60.808,10.826,268.515],[74.169,10.826,268.462],[77.136,10.826,269.25],[79.311,10.826,270.283],[80.17,10.826,271.647],[80.352,10.932,273.547],[79.72,10.979,275.67],[78.17,11.04,276.582],[76.36,11.1,276.63],[70,11.3,276.63]])
 const rows=await ev(drive,{trips,models:[0,1,2]});
 assert.equal(rows.length,30);
 for(const row of rows){
   const [,,,,,arrived,off,delta,air,impact]=row;
   assert(arrived&&Number.isFinite(off)&&delta<.22&&!air&&!impact,'theatre ramp '+row);
 }
 return rows.length;
}
