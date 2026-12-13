// Evaluated by Playwright inside the offline page. No shortcuts through the
// collision layer. Time is stepped explicitly to avoid relying on the display.
export function exerciseRoutes({stops,food}){
 const {g,m,person:p,simulate,angle,mission,jobs,action,neighbors,door,sea,ports,paint}=window.cq;
 const check=(v,msg)=>{if(!v)throw Error(msg);};
 const step=.04;
 const clamp=n=>Math.max(-1,Math.min(1,n));
 let drives=0,passages=0,walks=0;
 g.paused=false;
 // Follow each course with a lookahead that shortens before sharp corners.
 for(const def of jobs){
    if(def.sea)continue;
    mission.begin(def,true);simulate(0,{});
    const {road:r,dir,id}=def;
    for(let k=0;k<5500&&g.job;k++){
       const goal=g.aim;
       if(g.foot){
         p.yaw=Math.atan2(goal.x-p.x,goal.z-p.z);
         if(g.interact==='交付给顾客'){mission.interact();break;}
         simulate(step,{gas:1,fast:true});continue;
       }
       if(g.job.parked){check(door(),'door '+id);simulate(step,{});continue;}
       check(m.road===r,'off course '+id);
       const {s}=m,v=Math.max(.1,Math.abs(m.speed));
       const next=s+dir*Math.min(6.2,Math.max(1.82,v*.282+.86));
       const a=r.sample(next,dir*(r.loop?.55:Math.max(.62,r.widthAt(next)*.345)));
       const turn=clamp(angle(Math.atan2(a.x-m.x,a.z-m.z)-m.heading)*(2.91+v*.053));
       let max=r.loop?11.5:22.5;
       for(let j=0;j<5;j++){
         const n=s+dir*j*3;
         const bend=Math.abs(angle(r.sample(n+dir*3).heading-r.sample(n).heading));
         max=Math.min(max,Math.sqrt(58/(bend+.03)+j*96));
       }
       if(goal.parking)max=Math.min(max,Math.sqrt(Math.max(0,dir*(goal.s-s)-1.1)*48));
       for(const o of neighbors){
          const x=o.x-m.x,z=o.z-m.z,d=x*m.fx+z*m.fz,side=Math.abs(x*m.fz-z*m.fx),f=o.fx*m.fx+o.fz*m.fz;
          if(d<0||d>15||side>o.w+.412||Math.abs(o.y-m.y)>.65||f<.5)continue;
          max=Math.min(max,Math.max(.72,o.speed*f+(d-o.len-2.22)*2.4));
       }
       simulate(step,{turn,gas:+(m.speed<max-.26),stop:+(m.speed>max+1.4&&max>0),hand:+(!max)});
    }
    check(!g.job&&g.save.records[id]?.stars,'road '+id);drives++;
 }
 // Follow the same water navigation cues as the player using digital steering.
 function sail(from,to){
    if(from){sea.start(from,true);sea.navigate(to);}
    else mission.begin(jobs.find(j=>j.sea),true);
    simulate(0,{});
    const a=g.boat,before=g.save.runs;
    for(let i=0;i<7000&&g.aim;i++){
       if(to&&g.landing===to&&Math.abs(a.speed)<4.68){action('KeyE');break;}
       const aim=g.aim,q=g.path?.guide||aim;
       const err=angle(Math.atan2(q.x-a.x,q.z-a.z)-a.heading);
       const d=Math.hypot(q.x-a.x,q.z-a.z);
       let top=31;
       if(to&&q===aim)top=Math.min(31,Math.max(2.03,Math.sqrt(Math.max(0,47*(d-3.26)))));
       if(to&&q!==aim&&d<20)top=Math.min(top,Math.max(11,d*1.5));
       top=Math.min(top,Math.max(0,32-22.4*Math.abs(err)));
       const u=2.34*err-a.rate*.184;
       simulate(step,{gas:+(a.speed<top-.41),hand:+(a.speed>top+1.44),turn:+(u>.163)-(u<-.163),fast:true});
    }
    if(!to)check(g.save.runs>before,'regatta');
    else {
      check(g.foot&&Math.hypot(p.x-to.x,p.z-to.z)<.23,'sail '+from.label+' → '+to.label);
      passages++;
    }
 }
 for(const from of ports)for(const to of ports)if(from!==to)sail(from,to);
 sail();
 // Test final approach to each of the three floors, including the parked car.
 function walk(to){
   mission.waypoint(to);simulate(.04,{});
   for(let k=0;k<4200&&g.aim;k++){
      const q=g.path?.guide||to;
      p.yaw=Math.atan2(q.x-p.x,q.z-p.z);simulate(.028,{gas:1,fast:true});
   }
   check(!g.aim,'walk '+to.label);
   walks++;
 }
 for(const a of stops)for(const b of stops){
    mission.warp(...a.park);mission.waypoint(b);action('KeyF');
    check(g.foot,'disembark');walk(b);
    if(a!==b){mission.visit(a);walk(b);}
 }
 const q=food[0].place;
 mission.warp('hongya',709.2,2.064,1);
 cq.onFoot(q.x,q.y,q.z,-Math.PI/2-.333,-.091);simulate(.011,{});
 for(const s of food){
    const {x,y,z}=s.place;
    for(let k=0;k<850;k++){
       const d=Math.hypot(x-p.x,z-p.z);
       if(d<.11)break;
       p.yaw=Math.atan2(x-p.x,z-p.z);simulate(.038,{gas:1,fast:d>.47});
    }
    check(g.interact==='尝尝'+s.name&&Math.abs(y-p.y)<.038,s.name);
    action('KeyE');action('KeyC');paint(.02,{});
    for(let k=0;k<70;k++)simulate(.03,{});
    check(g.dining?.done,'dining '+s.name);
    action('KeyF');simulate(.02,{});
 }
 check(g.save.snacks===31,'snacks');
 return {drives,passages,race:true,walks,dishes:food.length};
}
