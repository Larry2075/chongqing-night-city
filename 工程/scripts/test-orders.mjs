// Optional slow test. Start on each main street at seven successive order
// numbers. Follow the public navigation cues using throttle, brake and
// steering inputs only, including walking the final steps to the recipient.
export function tryOrder({id,model,sequence}){
 const {g,m,person,action,simulate,mission,neighbors,angle,planPath}=window.cq;
 const bike=model===2,dt=.04;
 const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
 const assert=(v,why)=>{if(!v)throw Error(why+' near '+[m.road?.id,m.s,person.x,person.z].join(' '));};
 g.paused=false;
 mission.warp(id);
 g.save[bike?'parcels':'rides']=sequence;
 assert(g.save.model===model,'wrong vehicle');
 mission.interact();simulate(.03,{});
 assert(bike?g.job?.errand:g.job?.cab,'missing order');
 const {from,to}=g.job.def;
 const describe=s=>s.label+' '+Math.round(s.s*s.dir);
 let steps=0,hits=0,walk=0,last=Infinity,slow=0;
 for(;steps<17500&&g.job;steps++){
    if(bike&&g.job.parked){
       if(!g.foot){action('KeyF');assert(g.foot,'door');simulate(.032,{});}
       if(g.interact==='交给收件人'){action('KeyE');assert(!g.job,'handoff');break;}
       const h=g.path?.guide||g.aim,dx=h.x-person.x,dz=h.z-person.z;
       person.yaw=Math.atan2(dx,dz);
       simulate(.025,{gas:1,fast:Math.hypot(dx,dz)>.235});walk++;
       assert(walk<6100,'walk timeout');
       continue;
    }
    const v=Math.max(.1,Math.abs(m.speed)),r=m.road,q=g.aim;
    const {points:a,distance}=planPath(m,q,m,false);
    // Slow in advance for the tightest heading change on approach.
    let remain=clip(v*.25+.36,1.54,4.67),goal=q,cap=r?.loop?11.2:18.22,len=0;
    for(let j=1;j<a.length&&len<23;j++){
      const u=a[j-1],p=a[j],d=Math.max(.001,Math.hypot(p.x-u.x,p.z-u.z));
      if(remain>=0&&remain<=d)goal={x:u.x+(p.x-u.x)*remain/d,z:u.z+(p.z-u.z)*remain/d};
      remain-=d;
      const h=angle(Math.atan2(p.x-u.x,p.z-u.z)-m.heading);
      cap=Math.min(cap,Math.sqrt((len+1.6)*7/(Math.abs(h)+.02)+Math.max(0,len-2)*15));
      len+=d;
    }
    const heading=angle(Math.atan2(goal.x-m.x,goal.z-m.z)-m.heading);
    if(distance<16)cap=Math.min(cap,Math.sqrt(Math.max(0,distance-(bike?1.24:3.2))*15.8));
    if(distance<(bike?3.15:6)&&r===q.road)cap=0;
    const turn=clip(heading*(bike?3.207+.059*v:3.42+.061*v),-1,1);
    for(const o of neighbors){
      const x=o.x-m.x,z=o.z-m.z,lead=x*m.fx+z*m.fz,l=Math.abs(x*m.fz-z*m.fx),f=o.fx*m.fx+o.fz*m.fz;
      if(lead<0||lead>15||l>o.w+(bike?.184:.343)||Math.abs(o.y-m.y)>.65||f<.5)continue;
      cap=Math.min(cap,Math.max(.21,o.speed*f+(lead-o.len-(bike?1.792:2.22))*2.4));
    }
    if(steps%25===0){
      if(v>.4||Math.abs(last-distance)>1){slow=0;last=distance;}
      else assert(++slow<24,'stalled '+Math.round(distance)+' m from '+describe(q));
    }
    if(m.impact>.3)hits++;
    simulate(dt,{turn,gas:+(m.speed<cap-.12),stop:+(m.speed>Math.max(.63,cap+.56)),hand:+(cap===0&&distance<(bike?5:7))});
 }
 assert(!g.job,'timeout');
 assert(g.save[bike?'parcels':'rides']===sequence+1,'order count');
 return {from:describe(from),to:describe(to),hits,walk};
}
