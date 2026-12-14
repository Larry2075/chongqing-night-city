import {ringPlan} from './ring-plan.js';
import {routes} from './scenic-roads.js';

// Windows on the right-hand wall of the southbound Qiansimen tunnel.
// Both the highway cut-out and the new collars use these stations.
export const qianForks=[
 {key:'qian',a:1127.64,b:1140.12,trim:22.73},
 {key:'dong',a:1181.39,b:1193.29,trim:20.48}
];
const mix=(a,b,t)=>a+(b-a)*t;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export function splitRow(road,s){
  const f=road.frame(s);
  return {s,a:f.at(-f.w),b:f.at(f.w),walls:3};
}
function points(road,a,b,extra=[]){
  const marks=road.c.concat(extra).filter(s=>s>a+.042&&s<b-.042).sort((a,b)=>a-b);
  let last=a;
  const rows=[splitRow(road,a)];
  for(const s of marks.concat(b)){
    if(s-last<.004)continue;
    const n=Math.ceil((s-last)/4.26);
    for(let i=1;i<=n;i++)rows.push(splitRow(road,i===n?s:mix(last,s,i/n)));
    last=s;
  }
  return rows;
}
function trunk(ring,ports){
  const cuts=ports.flatMap(p=>[p.a,p.b]);
  // At a fork the open side is a chord. Very close stations on the
  // opposite curve would form needle triangles across that chord.
  const c=ring.c.filter(s=>!ports.some(p=>s>p.a-.216&&s<p.b+.216));
  for(const p of ports){
    const n=Math.ceil((p.b-p.a)/1.03);
    for(let j=1;j<n;j++)c.push(mix(p.a,p.b,j/n));
  }
  const rows=points({...ring,c},0,ring.l,cuts);
  for(const p of ports){
    const tag=p.side<0?'a':'b';
    const first=rows.find(q=>Math.abs(q.s-p.a)<.004);
    const last=rows.find(q=>Math.abs(q.s-p.b)<.004);
    p.from=first[tag];p.to=last[tag];
    // The opposite wall is continuous. Align just this lip with the
    // inclined sill so that the branch spans the opening edge to edge.
    for(const row of rows){
      if(row.s<p.a-.004||row.s>=p.b-.004)continue;
      row.walls&=p.side<0?2:1;
      row[tag]=blend(p.from,p.to,Math.max(0,(row.s-p.a)/(p.b-p.a)));
    }
  }
  return rows;
}
// Two asymmetric cheeks. One curves into the fork from the long wall.
// The other starts at a short island pointing along the new bore. Share
// both floor and crown vertices so looking backwards never reveals a gap.
function lip(host,road,port,forward){
  const {a,b,from,to,side,trim}=port;
  const d=forward?1:-1,s=forward?trim:road.l-trim;
  const end=splitRow(road,s);
  function cheek(edge,sign){
    const first=sign*side*d>0;
    const p=first?from:to,q=end[edge];
    const turn=first===forward;
    const h=host.frame(first?a:b),r=road.frame(s);
    const span=distance(p,q);
    const e=turn?.283*span:0,j=(turn?.363:.233)*span;
    const c=[p[0]+h.fx*d*e,p[2]+h.fz*d*e];
    const v=[q[0]-r.fx*d*j,q[2]-r.fz*d*j];
    if(!turn){
       c[0]=mix(p[0],v[0],.38);c[1]=mix(p[2],v[1],.38);
    }
    return t=>{
      const u=1-t;
      const cubic=(i,k)=>p[i]*u*u*u+3*t*u*(u*c[k]+t*v[k])+t*t*t*q[i];
      return [cubic(0,0),mix(p[1],q[1],t),cubic(2,1)];
    };
  }
  const left=cheek('a',-1),right=cheek('b',1),rows=[];
  const n=10;
  // Force the first wall segment far enough off the sill that the
  // quantised fan still has a finite rise and a stable surface normal.
  const ux=(to[2]-from[2])/distance(from,to),uz=(from[0]-to[0])/distance(from,to);
  function seat(v,t){
    const h=side*((v[0]-from[0])*ux+(v[2]-from[2])*uz);
    const lift=!forward?side*Math.max(0,Math.min(.321,t*1.63)-h):0;
    v[0]+=lift*ux;v[2]+=lift*uz;
    return v;
  }
  for(let j=0;j<n;j++){
    const t=j/n;
    rows.push({s:mix(forward?0:road.l,s,t),a:seat(left(t),t),b:seat(right(t),t),walls:3,apron:1-t});
  }
  // With a sharp fork one cheek moves much faster than the other.
  // Linear interpolation by row number would twist the first floor
  // triangle. Fit the two landing planes in world coordinates instead.
  const plane=(p,q,a,b)=>{
    const r=blend(a,b,.5);
    const dx=q[0]-p[0],dz=q[2]-p[2],dy=q[1]-p[1];
    const u=r[0]-p[0],v=r[2]-p[2],h=r[1]-p[1];
    const det=dx*v-dz*u,l=Math.hypot(dx,dz);
    return ([x,y,z])=>{
      x-=p[0];z-=p[2];
      const s=dx*z-dz*x;
      return [p[1]+(dy*(x*v-z*u)+s*h)/det,Math.abs(s)/l];
    };
  };
  const near=plane(from,to,end.a,end.b),far=plane(end.a,end.b,from,to);
  for(const row of rows)for(const v of [row.a,row.b]){
    const [a,d]=near(v),[b,e]=far(v),t=d/(d+e);
    v[1]=mix(a,b,t*t*(3-2*t));
  }
  if(!forward)rows.reverse();
  return rows;
}
export function circlePlan(){
  const ways=ringPlan(),{ring}=ways,ports=[];
  function opening(key,forward,u,v,trim,side=1){
    const way=ways[key],s=forward?way.start:way.end;
    const port={a:s+u,b:s+v,side,trim,key,forward};
    ports.push(port);
    way[forward?'entry':'exit']=port;
  }
  opening('hongOut',true,-1.84,4.434,10.76);
  opening('hongIn',false,-3.81,5.34,8.57);
  opening('lin',false,-1.23,6.94,8.5);
  opening('bypass',true,-7.94,1.57,9.77,-1);
  opening('bypass',false,-2.28,5.57,9,-1);
  opening('chu',false,-3.736,5.25,8.62);
  opening('tai',true,-7.13,1.24,9.4);
  opening('dong',true,-3.22,5.41,10.45);
  opening('qian',false,-4.78,1.41,10.26);
  ring.rows=trunk(ring,ports);
  ring.ports=ports;
  const highway={frame:d=>routes.crossing.sample(d)};
  for(const {key,a,b,trim} of qianForks){
    const way=ways[key],point=d=>{
      const {x,y,z}=routes.crossing.sample(d,3.039);
      // The arch rises above the secant at mid-span. Split the
      // difference across the collar to limit crossfall at the lip.
      return [x,y+(key==='qian'?.0368:.026),z];
    };
    way[key==='qian'?'entry':'exit']={key,a,b,trim,side:1,from:point(a),to:point(b),highway:true};
  }
  for(const road of Object.values(ways)){
    if(road===ring)continue;
    const {entry,exit,l}=road;
    const extra=entry? [l-3.18,l-1.62,l-.52]:[.52,1.62,3.18];
    const rows=points(road,entry?.trim||0,l-(exit?.trim||0),extra);
    if(entry)rows.unshift(...lip(entry.highway?highway:ring,road,entry,true));
    if(exit)rows.push(...lip(exit.highway?highway:ring,road,exit,false));
    road.rows=rows;
  }
  return ways;
}

// Tie the chord of each branch to the actual curved wearing course.
// From the highway the turn crosses a narrow strip of tapering width.
// Keep the expansion line of the two decks inside the painted shoulder.
export function collars(ways){
  for(const p of qianForks){
    const r=ways[p.key],port=p.key==='qian'?r.entry:r.exit,rows=[];
    for(let i=0;i<=9;i++){
      const t=i/9,s=mix(p.a,p.b,t),q=routes.crossing.sample(s,2.621);
      rows.push({s,a:[q.x,q.y+.024,q.z],b:blend(port.from,port.to,t),walls:0,apron:1});
    }
    const key=p.key+'Join';
    ways[key]={rows,key,width:.27,name:r.name,l:p.b-p.a};
  }
  return ways;
}
