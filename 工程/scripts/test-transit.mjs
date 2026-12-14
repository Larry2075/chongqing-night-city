import {platforms,stationFloor,stationYaw,shaftT,coping} from '../src/metro-plan.js';
export async function transit(ev){
 return ev(({platforms,stationFloor:H,stationYaw,shaftT,edges})=>{
   const {g,m,simulate,paint,cam,railTrips,metro,mission,person:p,floor:f,onFoot,action,door}=cq;
   const ok=(v,msg)=>{if(!v)throw Error('Metro • '+msg);};
   const c=Math.cos(stationYaw),s=Math.sin(stationYaw);
   const at=(u,t)=>[-253.75+c*u+s*t,1254.52-s*u+c*t];
   const move=(u,t)=>{
     const [x,z]=at(u,t);
     for(let i=0;i<275;i++){
       const dx=x-p.x,dz=z-p.z;
       if(Math.hypot(dx,dz)<.038)break;
       p.yaw=Math.atan2(dx,dz);
       simulate(.038,{gas:1});
     }
     for(let i=0;i<17;i++)simulate(.036,{});
     ok(Math.hypot(p.x-x,p.z-z)<.103,'cannot reach '+u+' '+t+' from '+[p.x,p.y,p.z]);
   };
   const empty={},go={gas:1};
   function wait(n,ctrl=empty){for(let i=0;i<n;i++)simulate(.10,ctrl);}
   const stats={decks:0,lifts:0,boarded:0,finished:0,stations:0,views:0,steps:0};
   const prior=g.paused;g.paused=false;
   for(let i=0;i<platforms.length;i++){
     const a=platforms[i],{side,lift:L}=a;
     mission.warp(...a.park);
     // Exit through the kerb-side door and use the actual steps.
     g.aim={...a.place,trail:a.trail,exit:a.exit,lift:L};
     ok(door(),'cannot leave parked car');
     move(5.59*side,shaftT);ok(Math.abs(p.y-L.low)<.012,'street landing '+i);
     g.aim=null;action('KeyE');
     ok(g.elevator?.glass,'lift up');wait(39);stats.lifts++;
     ok(Math.abs(p.y-H)<.005&&!g.elevator,'top landing');
     move(2.764*side,shaftT);
     for(let t=-25;t<=25;t+=.125){
       for(const u of [Math.abs(edges[i])+.289,2.753,3.769]){
         const [x,z]=at(u*side,t);
         ok(Math.abs(f.stand(x,H,z)-H)<.015,'inaccessible '+i+' '+u+' '+t);
         stats.decks++;
       }
       const [x,z]=at(edges[i]-.35*side,t);
       ok(f.stand(x,H,z)==null,'can walk onto track');
     }
     action('KeyE');ok(g.train?.atStation&&g.train.index===6+i,'board on correct side');
     wait(5,go);ok(!g.train.speed&&g.train.closing,'train moved with doors open');
     wait(15,go);ok(g.train.speed>0&&!g.train.opening,'departure');stats.boarded++;
     action('KeyF');ok(!g.train&&g.foot&&Math.abs(p.y-H)<.01,'exit');
     move(2.763*side,shaftT);move(side*5.59,shaftT);
     action('KeyE');wait(39);
     ok(Math.abs(p.y-L.low)<.012,'return landing');stats.lifts++;
     move(side*(side<0?3.76:2.97),shaftT);
     ok(Math.abs(p.y-10.38)<.035,'street exit');
   }
   for(let i=0;i<8;i++){
      metro.start(railTrips[i>>1],!!(i%2));
      const a=g.train;
      ok(a.index===i&&g.foot&&!g.job&&!g.ride,'start '+i);
      const origin=a.s;
      wait(40,go);const peak=a.speed;
      wait(45,{stop:1});
      ok(a.speed===0&&a.s>origin&&peak>3.5,'manual brake '+i);
      for(let j=0;j<3;j++){
        paint(0,empty);ok(g.view===j&&cam.position.toArray().every(Number.isFinite),'camera '+i+' '+j);
        action('KeyC');stats.views++;
      }
      let last=a.s,station=false;
      for(let step=0;step<1550&&!a.end;step++){
         simulate(.103,go);stats.steps++;
         ok(a.s>=last&&a.speed>=0&&a.kph<=a.cap&&a.range>=0,'motion '+i+' '+step);
         last=a.s;
         if(a.atStation&&!station){
            const d=a.s;
            wait(23,go);
            ok(d===a.route.stop&&d===a.s&&!a.speed&&a.opening===1,'platform stop '+i);
            wait(2);wait(19,go);
            ok(a.speed>0&&!a.atStation&&!a.opening,'restart '+i);
            station=true;stats.stations++;
         }
      }
      ok(a.end&&a.speed===0&&a.range===0&&a.s<a.route.path.length,'terminus '+i);
      stats.finished++;
      action('KeyE');ok(g.train.index===(i^1)&&!g.train.speed,'reverse');
      action('KeyR');ok(!g.train&&!g.foot&&Math.abs(m.speed)<.05,'reset');
   }
   mission.warp('hongya');g.paused=prior;
   return stats;
 },{platforms,stationFloor,stationYaw,shaftT,edges:[coping(-1),coping(1)]});
}
