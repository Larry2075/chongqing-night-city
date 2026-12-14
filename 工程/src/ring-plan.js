// Underground ring and seven links. Keep the entrance spirals on separate
// levels. Chainage is measured in the horizontal drawing. The vertical
// control points are game estimates fitted to streets at both ends.
import {circleAxes} from '../data/ring-axes.js';


const clamp=t=>Math.min(1,Math.max(0,t));
const mix=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const between=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const dot=(a,b,c)=>((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/dist(a,b)/dist(b,c);
export function curve(source,r,closed=false){
  const points=[],c=[];let l=0;
  const add=p=>{
    if(points.length){const d=dist(p,points.at(-1));if(d<.001)return;l+=d;}
    points.push(p);c.push(l);
  };
  const path=source.filter((p,i)=>!i||dist(p,source[i-1])>.33);
  add(path[0]);
  for(let i=1;i<path.length-1;i++){
    const a=path[i-1],b=path[i],d=path[i+1],from=dist(a,b),to=dist(b,d);
    const angle=Math.acos(Math.min(1,Math.max(-1,dot(a,b,d))));
    if(angle<.024){add(b);continue;}
    const u=Math.min(.48*from,.48*to,r*Math.tan(angle*.5));
    const p=between(b,a,u/from),q=between(b,d,u/to);
    const n=Math.max(2,Math.ceil(angle/.127));
    for(let j=0;j<=n;j++){
      const t=j/n;
      add(between(between(p,b,t),between(b,q,t),t));
    }
  }
  add(path.at(-1));
  function at(s){
    if(closed)s=(s+l)%l;
    let a=0,b=c.length-1;
    while(b-a>1){const m=(a+b)>>1;if(c[m]<=s)a=m;else b=m;}
    return between(points[a],points[b],(s-c[a])/(c[b]-c[a]));
  }
  function near([x,z]){
    let best=Infinity,k;
    for(let i=1;i<c.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i];
      const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz));
      const d=(x-ax-t*dx)**2+(z-az-t*dz)**2;
      if(d<best){best=d;k=mix(c[i-1],c[i],t);}
    }
    return k;
  }
  return {l,at,near,c};
}
export function grade(keys,s){
  // Cubic Hermite elevations with continuous first derivative. No
  // overshoot at changes of slope. Endpoint tangents use local grade.
  let i=0;
  while(i<keys.length-2&&s>keys[i+1][0])i++;
  function tangent(i){
    const [a,h,g]=keys[i];
    if(g!=null)return g;
    const lo=keys[i-1],hi=keys[i+1];
    const m=lo?(h-lo[1])/(a-lo[0]):0,n=hi?(hi[1]-h)/(hi[0]-a):0;
    return m*n>0?2*m*n/(m+n):0;
  }
  const [a,h]=keys[i],[b,k]=keys[i+1],t=clamp((s-a)/(b-a));
  return mix(h,k,t*t*(3-2*t))+(b-a)*t*(1-t)*((1-t)*tangent(i)-t*tangent(i+1));
}
function location(x,y,z,fx,fz,w){
  return {x,y,z,fx,fz,w,heading:Math.atan2(fx,fz),
    at:(u,h=0,d=0)=>[x+u*fz+d*fx,y+h,z-u*fx+d*fz]};
}
function route(key,name,axis,width,profile){
  const {at,near,c,l}=axis;
  function frame(s){
    const [x,z]=at(s),a=at(s-.337),b=at(s+.337),d=dist(a,b);
    return location(x,grade(profile,s),z,(b[0]-a[0])/d,(b[1]-a[1])/d,width);
  }
  return {key,name,near,c,l,frame,width,profile};
}
const inside={
  hongIn: ['洪崖门地下道',.782,6.29,.046],
  hongOut:['洪崖门地下道',.782,6.29,-.046],
  lin:['临江门地下道',.916,22.54,-.023],
  chu:['储奇门地下道',.909,7.074,.051],
  tai:['太平门地下道',.924,19.342,-.049],
  qian:['千厮门地下道',.927],
  dong:['东水门地下道',.918],
  bypass:['石灰市地下道',1.178]
};
export function ringPlan(){
  const loop=circleAxes.ring,zero=between(loop[88],loop[89],.38);
  const axis=curve([zero,...loop.slice(89),...loop.slice(1,89),zero],15,true);
  const pos=i=>axis.near(loop[i]);
  const ring=route('ring','解放碑地下环道',axis,1.526,[
    [0,17.82],[pos(0),17.77],[pos(3),17.77],[pos(16),18.328],[pos(17),18.328],
    [pos(30),15.62],[pos(36),13.669],[pos(42),12.83],[pos(58),16.669],
    [pos(71),17.806],[pos(76),17.984],[axis.l,17.82]
  ]);
  const ways={ring};
  for(const [key,[name,width,h,g]] of Object.entries(inside)){
    const source=circleAxes[key],axis=curve(source,key==='bypass'?11:9);
    const leave=['hongOut','dong','tai','bypass'].includes(key);
    const arrive=!leave||key==='bypass';
    const start=leave?ring.near(source[0]):null,end=arrive?ring.near(source.at(-1)):null;
    const a=leave?ring.frame(start).y:key==='qian'?20.122:h;
    const b=arrive?ring.frame(end).y:key==='dong'?18.35:h;
    const mid=key==='chu'?[[71,9.526]]:key==='tai'?[[111.2,19.884,0]]:[];
    const inGrade=key==='qian'?-.061:leave?0:g;
    const outGrade=key==='qian'?0:key==='dong'?.007:arrive?0:g;
    const road=route(key,name,axis,width,[[0,a,inGrade],...mid,[axis.l,b,outGrade]]);
    road.start=start;road.end=end;ways[key]=road;
  }
  return ways;
}

export const outside={815777211:'hongIn',1499800764:'hongOut',588869947:'lin',1375242603:'chu',588869955:'tai'};
// Portal-local positive depth always points into the hill, including exits.
export function gateFrames(ways=ringPlan()){
  return Object.values(outside).map(key=>{
    const r=ways[key],dir=r.start==null?1:-1,s=dir>0?0:r.l;
    const f=r.frame(s),fx=f.fx*dir,fz=f.fz*dir;
    const grade=(r.frame(s+.64*dir).y-f.y)/.64;
    return {...location(f.x,f.y,f.z,fx,fz,f.w),dir,grade,key,name:r.name};
  });
}

// Local pavement links meet both the deck elevation and the tangent
// of a tunnel sill. Spread the West Fourth Street drop below the fork.
export function approach(id,p){
  if(!outside[id]&&id!==809271236)return;
  let s=0;
  for(let i=0;i<p.length;i++){
    const q=p[i],a=p[i-1];
    if(i)s+=Math.hypot(q[0]-a[0],q[2]-a[2]);
    const h=([x,y,z])=>Math.hypot(q[0]-x,q[2]-z);
    switch(id){
      case 815777211:
      case 1499800764:{
        const t=h(id===815777211?p.at(-1):p[0]);
        q[1]=5.982+.308*(1-clamp(t/6.29))**1.14;
        break;
      }
      case 588869947:q[1]=22.54+.124*clamp(h(p.at(-1))/8.911);break;
      case 1375242603:q[1]=7.074-.327*clamp(h(p.at(-1))/9.236);break;
      case 588869955:
        if(s<21.44)q[1]=s<6.38?19.342-.033*s:19.131-(s-6.38)*.1216;
        break;
      case 809271236:
        if(s<9.1)q[1]=s<2.18?19.131+.081*s:19.308+.186*(s-2.18);
        break;
    }
  }
}
