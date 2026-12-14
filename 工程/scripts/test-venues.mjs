import {across,edge,offset,top,rows} from '../src/flower-stair.js';
import {sightseers} from '../src/sightseers.js';
import {square} from '../src/central-grade.js';
import {beachStep,lowPaths,crown,toe,stairHeight} from '../src/tidal-plan.js';
import {gateAt} from '../src/chaotianmen.js';
import {theatreWalk} from '../src/theatre-approach.js';
import {bridgeBay,here,liftU,liftV,skyDeck,towerLift} from '../src/crystal-plan.js';
import {here as skyPoint,lift as cabin} from '../src/wfc-plan.js';
import {trade,deck,well,starlight} from '../src/trade-plan.js';
import {waterfrontRecords} from '../src/waterfront-model.js';
import {visits,blossoms,huixian,skyline} from '../src/visits.js';
import {first,last,point,bearing} from '../src/gateway-plan.js';
import {levels,UNIT} from '../data/site-survey.js';

// Deliberately use the in-game avatar, handrail collisions, action button
// and route guidance. Reaching a marker via the map alone is not a test.
export async function venues(ev){
 const high=visits.find(v=>v.lift===towerLift);
 const destinations=visits.filter(v=>v.park===high.park||v.theatreDoor||v===blossoms||v===huixian||v===skyline).map(({label,place,park,x,y,z,trail,exit,lift,theatreDoor})=>
   ({label,place,park,x,y,z,trail,exit,lift,theatreDoor}));
 const east=[{x:327.63,y:3.5,z:199.575},{x:327,y:3.5,z:198},{x:321,y:9.1,z:183},{x:320.4,y:9.1,z:181.5}];
 const left=[{x:295.51,y:3.5,z:202.12},{x:296,y:3.5,z:201},{x:303,y:9.1,z:185},{x:303.73,y:9.1,z:183.33}];
 const ascent=[-1.837,0,1.837].map(u=>[-17,first,8.006,15.306,last,27.52,39.62,46.047].map(t=>{
   const y=t<=first?levels.square:t>=last?levels.rafflesPodium:null;
   const [x,,z]=point(u,y,t);return {x,y,z};
 }));
 const gate=[-.685,0,.685].map(u=>[7,2.09,.06,-1.98,-3.4,-5.64,-6.764].map(d=>{
   const [x,y,z]=gateAt(u,d);return {x,y,z};
 }));
 const steps=[east,left,...ascent];
 for(let i=1;i<lowPaths.length;i++){
   const path=[-.038,.241,.547,.912,1.073,1.135].map(v=>beachStep(i,v));
   path.at(-1).y=null;
   steps.push(path);
 }
 const heights=Array.from({length:507},(_,n)=>stairHeight(n/507));
 const arrivals=[here(liftU,0),here(-50.936,0)];
 const spans=[];
 for(const d of [-1,1]){
    const u=d*bridgeBay;
    spans.push(here(u,0),here(u,4.39),here(u,18.91),here(u,4.39),here(u,0));
 }
 const bench=[here(-28.62,0),here(-28.62,3.116),here(-32.3525,3.116)];
 const turn=[here(50.936,0),here(liftU,0),here(liftU,liftV+.79)];
 const hill={label:blossoms.label,place:blossoms.place,back:blossoms.trail.slice(1,-1).reverse(),
   benches:[-1,1].map(k=>{
      const [x,y,z]=across(edge+1.268,offset+k*1.623,top);
      return {x,y,z};
   }),steps:[]};
 const line=rows();
 for(let j=1;j<line.length;j++){
   const [d,u,h]=line[j-1],[s,v,y,n]=line[j];
   if(n===1)continue;
   for(let i=0;i<n;i++){
      const t=(i+.5)/n;
      const [x,,z]=across(d+t*(s-d),u+t*(v-u),0);
      hill.steps.push({x,z,y:h+(i+1)*(y-h)/n});
   }
 }
 const wfc={
    sit:skyPoint(-2.034,7.57),watch:skyPoint(2.52,6.253),
    loop:[[-4.61,5.26],[-5.119,0],[-4.733,-5.15],[4.974,-5.053],[5.24,0],[cabin,0]].map(p=>skyPoint(...p)),
    walls:[[8.11,0],[0,8.124],[-8.11,0],[0,-8.11],[6.623,6.6],[-6.593,6.62],[-6.63,-6.593],[6.633,-6.61],[0,0]].map(p=>skyPoint(...p))
 };
 const ledge=waterfrontRecords.get('1430534886').rings[0],rim=[];
 for(const [i,[x,z]] of ledge.entries()){
    const [X,Z]=ledge[(i+1)%ledge.length];
    for(let j=0;j<60;j++){
      const pt=[x+(X-x)*j/60,z+(Z-z)*j/60],[u,v]=trade.local(pt);
      if(Math.abs(v)<.106&&Math.abs(u)<.841)continue;
      rim.push({x:pt[0],z:pt[1],y:deck});
    }
 }
 const rooftop=(u,v)=>trade.site(u,v,deck);
 const terrace={rim,center:rooftop(0,well),
   corners:starlight.map(([u,v])=>rooftop(u,v)),path:[
      [-3.418,-1.7],[-5.1,-1.7],0,[-5.1,-1.7],[-6.5,-2.84],2,[-6.5,-2.84],
      [-4.58,-7.116],[1.553,-9.161],[4.98,-7.616],[6.429,-3.094],3,[6.197,-3.137],
      [4.76,-1.58],1,[4.76,-1.58],[0,-1.58],[0,well]
   ].map(v=>typeof v==='number'?v:rooftop(...v))};
 const result=await ev(({unit,terrace,wfc,hill,destinations,steps,gate,theatreWalk,arrivals,bench,spans,turn,bearing,skyDeck,towerLift,block,heights,crown,toe,tours,square})=>{
   const {g,person:p,simulate,action,mission,paint,district,floor,onFoot,routes,setTime,cam,R}=window.cq;
   const check=(yes,msg)=>{if(!yes)throw Error(msg+' @ '+[p.x,p.y,p.z].map(n=>n.toFixed(3)).join('/'));};
   let guided=0,elevators=0,galleries=0,driven=0,benches=0;
   g.paused=false;
   function walk(seq){
     for(const {x,y,z} of seq){
       let d=Infinity;
       for(let k=0;k<2600;k++){
         d=Math.hypot(x-p.x,z-p.z);
         if(d<.068)break;
         p.yaw=Math.atan2(x-p.x,z-p.z);
         simulate(.029,{gas:1,fast:d>.474});
       }
       check(d<.068,'blocked along '+x+'/'+z);
       if(y!=null)check(Math.abs(p.y-y)<.088,'floor '+y);
       p.vx=p.vz=0;
     }
   }
   let placements=0;
   function clear(x,y,z){
     const h=floor.stand(x,y,z,true,.1);
     check(h!=null&&Math.abs(h-y)<.016,'visitor placement '+[x,y,z,h]);
     placements++;
   }
   for(const {p:site} of tours.stops)clear(...site);
   for(const {a,b,r} of tours.walks){
     const dx=b[0]-a[0],dz=b[2]-a[2],L=Math.hypot(dx,dz);
     for(let u=-r;u<L+r+.001;u+=.1)for(const k of [-r,r]){
        clear(a[0]+(dx*u-dz*k)/L,a[1],a[2]+(dz*u+dx*k)/L);
     }
   }
   for(let i=0;i<200;i++)for(let r=3.66;r<13.18;r+=.281){
     const x=square.x+r*Math.sin(i*.107),z=square.z+r*Math.cos(i*.107);
     const y=square.level+.076;
     check(Math.abs(floor.level(x,z,y,true,.08)-y)<.0002,'square '+[x,z]);
   }
   // Sweep the rendered height field across every tread and landing.
   // Walking through props is deliberately tested only in the clear aisles.
   let samples=0;
   for(let i=0;i<4;i++){
      const point=(n,v)=>crown[n].map((a,k)=>a+(toe[n][k]-a)*v);
      for(let j=0;j<heights.length;j++){
         const v=j/heights.length,y=heights[j],a=point(i,v),b=point(i+1,v);
         for(let k=0;k<90;k++){
           const u=(k+.5)/90,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
           const ground=district.soil.height(x,z);
           check(ground==null||ground<y-.003,'bank above tread '+i+'/'+j);
           check(Math.abs(floor.level(x,z,y,true,.09)-y)<.001,'mismatched tread '+i+'/'+j);
           samples++;
         }
      }
   }
   for(const trail of steps){
     const {x,y,z}=trail[0];
     mission.warp('marina',996,-2.476,-1);
     onFoot(x,y,z,bearing-Math.PI);paint(.012,{});
     walk(trail.slice(1));walk(trail.slice(0,-1).reverse());
   }
   for(const path of gate){
     const [first]=path;
     onFoot(first.x,first.y,first.z,0);
     walk(path);check(g.shelter>.95,'covered passage');
     walk([...path].reverse());check(g.shelter<.05,'open plaza');
   }
   // Sweep both traffic lanes, both directions beneath the entrance.
   for(let s=930;s<=1152;s+=.219)for(const side of [-2.16,-.674,.674,2.16]){
      const a=routes.peninsula.sample(s,side);
      for(const h of [.36,.894,1.378])
        check(!floor.solid(a.x,a.y+h,a.z,.184),'mall underpass '+s+' offset '+side);
      const y=floor.level(a.x,a.z,a.y,false,.189);
      check(y!=null&&Math.abs(y-a.y)<.08,'wrong road floor');
      driven++;
   }
   for(const v of destinations){
     mission.warp(...v.park);mission.waypoint(v);action('KeyF');simulate(.016,{});
     check(g.foot,'unable to leave vehicle');
     // Use the surveyed run of each flight, not the flat-ground sprint
     // speed across all the steps between the bridge and the river.
     const dt=.028,stairs=district.treads;
     let expected=0;
     for(let i=1;i<v.trail.length;i++){
       const a=v.trail[i-1],b=v.trail[i];
       const length=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(length/.208);
       for(let j=0;j<n;j++){
         const t=(j+.5)/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t;
         const slow=stairs.near(x,y,z)&&stairs.at(x,z)!=null;
         expected+=length/(n*unit*(slow?2.72:6.3));
       }
     }
     const frames=720+Math.ceil(expected/dt*1.21);
     let oldX=p.x,oldZ=p.z,last=0;
     for(let i=0;i<frames&&g.aim;i++){
       if(g.elevator||Math.hypot(p.x-oldX,p.z-oldZ)>.384){
         oldX=p.x;oldZ=p.z;last=i;
       }
       check(i-last<178,'stalled approaching '+v.label);
       if(v.lift&&g.interact?.includes('乘电梯')&&Math.abs(p.y-v.lift.low)<.4){
         action('KeyE');check(g.elevator?.end===v.y,'call elevator');elevators++;
       }
       const q=g.path?.guide||v;
       p.yaw=Math.atan2(q.x-p.x,q.z-p.z);
       simulate(dt,{gas:1,fast:true});
     }
     check(!g.aim&&Math.abs(p.y-v.y)<.12,'venue '+v.label);guided++;
     if(v.theatreDoor){
        walk([{x:87,y:17.64,z:288.12}]);
        check(floor.solid(87,p.y+.29,288.52,.098),'theatre lobby');
        walk([...theatreWalk].reverse());
        walk([{x:99,y:8.05,z:252}]);
     }
     if(v.label===hill.label){
        walk([v.place]);
        for(const [i,seat] of hill.benches.entries()){
          if(i)walk([hill.back[0],{x:seat.x+.475,y:seat.y,z:seat.z+.044}]);
          walk([seat]);simulate(.024,{});
          action('KeyE');check(g.seat?.q.flower,'flower terrace seat');benches++;
          paint(.019,{});action('KeyC');paint(.017,{});action('KeyE');
          check(!g.seat,'leave flower terrace seat');
          if(!i)walk([hill.place]);
        }
        for(const a of hill.steps)clear(a.x,a.y,a.z);
        walk(hill.back);
     }
     if(v.lift?.id==='shimao'){
        walk([v.place]);check(g.shelter<.044,'outdoor sky terrace');
        for(const q of terrace.rim)check(floor.solid(q.x,q.y+.32,q.z,.04),'open roof perimeter '+[q.x,q.z]);
        for(const q of terrace.path){
           if(typeof q!=='number'){walk([q]);continue;}
           const {x,y,z}=terrace.corners[q];
           check(Math.hypot(p.x-x,p.z-z)<1.58,'viewpoint');
           walk([{x:x+(p.x-x)*.31,y,z:z+(p.z-z)*.31}]);
           simulate(.018,{});action('KeyE');check(g.seat?.q.outdoor,'rooftop seat');benches++;
           paint(.013,{});action('KeyC');paint(.022,{});action('KeyE');
           check(!g.seat,'leave terrace seat');
        }
        const t=terrace.center;
        check(floor.stand(t.x,t.y,t.z)===t.y,'roof landing');
        action('KeyE');check(g.elevator?.end===v.lift.low,'return to Zourong Road');elevators++;
        for(let j=0;j<325;j++){
           simulate(.03,{});
           if(g.elevator&&j%37===4){paint(.022,{});check(Math.abs(cam.position.y-p.y-.592)<.007,'lift camera');}
        }
        check(!g.elevator&&g.shelter>.9&&Math.abs(v.lift.low-p.y)<.004,'return to lobby');
        walk(v.trail.slice(1,-1).reverse());continue;
     }
     if(v.lift?.id==='huixian'){
        walk([v.place]);
        for(const [tag,spot] of [['scope',wfc.watch],['sky',wfc.sit]]){
          walk([spot]);simulate(.021,{});
          action('KeyE');check(g.seat?.q[tag],'window '+tag);
          paint(.018,{});action('KeyC');paint(.016,{});
          if(tag==='scope'){
            check(cam.fov===12,'viewfinder zoom');
            // Aim at the far cable bridge. A negative exponent sign on
            // the upper quay used to blow out the right half of the span.
            setTime(2);
            const dx=430-cam.position.x,dz=-167-cam.position.z;
            p.yaw=Math.atan2(dx,dz);p.pitch=Math.atan2(34-cam.position.y,Math.hypot(dx,dz));
            paint(.016,{});
            const gl=R.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
            const size=Math.floor(w*.134),pixels=new Uint8Array(size*4);
            gl.readPixels(Math.floor(w*.616),Math.floor(h*.493),size,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
            let hot=0;
            for(let i=0;i<size;i++)if(pixels[i*4]>244&&pixels[i*4+1]>234)hot++;
            check(hot<size*.54,'riverside lighting overflow');
          }
          action('KeyE');
          check(!g.seat,'leave window '+tag);benches++;
          if(tag==='scope')walk([v.place]);
        }
        for(const {x,y,z} of wfc.walls){
          check(floor.solid(x,y+.356,z,.067),'observation perimeter');
          galleries++;
        }
        walk(wfc.loop);
        action('KeyE');check(g.elevator?.end===v.lift.low,'return to Minzu Road');elevators++;
        for(let j=0;j<260;j++)simulate(.03,{});
        check(Math.abs(p.y-v.lift.low)<.002&&!g.elevator,'return to street');
        walk(v.trail.slice(1,-1).reverse());continue;
     }
     if(!v.lift)continue;
     walk(arrivals);
     walk(bench);
     simulate(.023,{});action('KeyE');simulate(.019,{});
     check(g.seat?.q.sky,'observation bench');
     action('KeyC');paint(.017,{});action('KeyE');simulate(.023,{});
     check(!g.seat,'stand');walk(bench.slice(0,-1).reverse());
     walk(spans);walk(turn);paint(.017,{});
     for(const {x,z} of block){
        check(floor.solid(x,skyDeck+.39,z,.088),'lobby door');galleries++;
     }
     action('KeyE');check(g.elevator?.end===towerLift.low,'return lift');elevators++;
     for(let j=0;j<211;j++)simulate(.03,{});
     check(Math.abs(p.y-towerLift.low)<.01&&!g.elevator,'return to park');
   }
   return {guided,elevators,galleries,benches,flowerSteps:hill.steps.length,steps:steps.length,gate:gate.length,underpass:driven,samples,placements};
 },{unit:UNIT,terrace,wfc,hill,destinations,steps,gate,theatreWalk,arrivals,bench,spans,turn,bearing,skyDeck,towerLift,
   heights,crown,toe,tours:sightseers(),square,block:[here(bridgeBay,19.273),here(-bridgeBay,19.273)]});
 return result;
}
