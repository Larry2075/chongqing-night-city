// A bridge's mapped limit can be just two metres beyond the last lane
// it crosses. Keep the intersection high and carry the climb back onto
// the adjoining road. Solve these extensions offline on the joint graph.
import {graded} from '../src/hill-lanes.js';
import {roadAt,routes} from '../src/scenic-roads.js';

// At surface junctions there is one wearing course. The terrain samples
// underneath the two roads include the depth of the foundation and are
// not valid lane heights. Reconcile the approaches before slope fitting.
function apron(a){
 const p=roadAt(a.x,a.z,a.base);
 if(!p||p.r===routes.arch||p.bore>=0)return;
 const w=p.r.widthAt(p.at)*.5,off=p.distance-w;
 if(off>3.85)return;
 const delta=p.height+.009-a.base;
 let tolerance=.385;
 if(p.r===routes.crossing&&p.at>570&&p.at<690)tolerance=1.535;
 if(p.r===routes.crossing&&p.at>770&&p.at<796){
   tolerance=1.97;
   if(Math.abs(delta)<=tolerance)a.room=2.11;
 }
 if(p.r===routes.peninsula&&p.at>1148&&p.at<1158)tolerance=.525;
 if(p.r===routes.peninsula&&p.at>1641&&p.at<1648)tolerance=.54;
 if(Math.abs(delta)>tolerance)return;
 const t=Math.min(1,(3.85-off)/2.47);
 a.base+=delta*t*t*(3-2*t);
}


// Shallow forks can share several metres of asphalt beyond a common
// node. Couple the outer branch to the through lane over the overlap.
// Resolve the neighbouring levels on the graph, before placing piers.
function forkPairs(roads){
 const couples=[];
 for(const [id,parent] of [[1361964965,137406451],[839162045,839162044],
       [1375242618,1189963547],[176034687,1526677126],[1374802386,1527185315]]){
   const {profile:arm}=roads.find(w=>w.r.sourcewayId===id);
   const {profile:main,r}=roads.find(w=>w.r.sourcewayId===parent);
   for(const a of arm){
     if(main.includes(a))continue;
     let best=r.lanes*.6125+.34,join;
     for(let j=1;j<main.length;j++){
       const b=main[j-1],c=main[j],x=c.x-b.x,z=c.z-b.z;
       const t=Math.max(0,Math.min(1,((a.x-b.x)*x+(a.z-b.z)*z)/(x*x+z*z||1)));
       const d=Math.hypot(a.x-b.x-t*x,a.z-b.z-t*z);
       if(d<best){
         best=d;join={a,b,c,t};
       }
     }
     if(join)couples.push(join);
   }
 }
 return couples;
}
export function approaches(roads,ties,out){
 const locked=new Set([672167680,831047034,458576568,1537557907]);
 const all=new Set(),edges=[],write=[],network=new Map();
 for(const {r,p,profile,variable} of roads){
   const id=r.sourcewayId;
   const keep=r.key||(!variable&&r.bridge)||graded(id)&&id!==497715801||locked.has(id);
   network.set(r,profile);
   if(!keep)write.push({r,profile});
   for(let i=0;i<profile.length;i++){
     let a=profile[i];
     // Coordinates at tunnels can coincide in plan with a much higher
     // embankment. Do not average their measured levels at the portal.
     if(a.base!=null&&!variable&&!a.onDeck&&Math.abs(a.base-p[i][1])>.284){
       a=profile[i]={x:a.x,z:a.z};
     }
     if(variable)a.onDeck=true;
     all.add(a);
     if(a.base==null||variable)a.base=variable?a.h:p[i][1];
     if(!a.nextTo)a.nextTo=[];
     if(keep)a.hold=true;
     if(!r.bridge&&!keep&&!a.defined){
       const room=id===1217981031?3.22:id===1486760131||id===43546533?2.6:id===345984428?3.4:1.348;
       a.room=room;
     }
     if(r.bridge||keep)a.defined=true;
     if(!i)continue;
     const b=profile[i-1],l=Math.hypot(a.x-b.x,a.z-b.z);
     if(l<.001)continue;
     const limit=l*(r.lanes>=2?.104:.137);
     const rural=id===1486760131||id===831056318;
     const goal=rural?.238:r.lanes>1?.154:.171;
     edges.push({a,b,l,limit,grade:l*goal});
     a.nextTo.push({n:b,l});b.nextTo.push({n:a,l});
   }
 }
 // The source elevation grid also contains roofs and cliff faces.
 // Project the road graph onto grade constraints, retaining the surveyed
 // bridge anchors and the manually graded pedestrian connections.
 const forks=forkPairs(roads),pins=[];
 // These two approaches curve back along the main carriageway. Their
 // digital surface elevations describe the foot of the bank well before
 // the slip actually leaves the avenue. Hold the shared tangent flat.
 for(const {r,profile} of write){
   if(r.sourcewayId===1288849077){
     for(const a of profile){
       const p=roadAt(a.x,a.z,-1,routes.longmen);
       if(p&&p.distance<p.r.widthAt(p.at)*.5+1){
         a.lock=p.height+.008;a.defined=true;pins.push(a);
       }
     }
   }
   if(r.sourcewayId===1109697839||r.sourcewayId===1109697840){
     for(const a of profile){
       const p=roadAt(a.x,a.z,-1,routes.crossing);
       if(p&&p.distance<5.26){
         a.lock=p.height+.008;a.defined=true;pins.push(a);
       }else a.room=2.43;
     }
   }
   if(r.sourcewayId===345984428||r.sourcewayId===176968727){
     const slip=r.sourcewayId===345984428;
     for(const a of profile){
       const p=roadAt(a.x,a.z,-1,slip?routes.crossing:routes.xinhua);
       if(!p||p.distance>p.r.widthAt(p.at)*.5+(slip?1.65:.33))continue;
       if(slip?p.at<775||p.at>793:p.at<22||p.at>38)continue;
       a.lock=p.height+.008;a.defined=true;pins.push(a);
     }
   }
 }
 const project=()=>{
   for(const a of pins)a.base=a.lock;
   for(const {a,b,c,t} of forks){
     const target=b.base+(c.base-b.base)*t;
     if(!a.hold)a.base+=.928*(target-a.base);
   }
   let diff=0;
   for(const {a,b,grade} of edges){
     if(a.defined&&b.defined)continue;
     const h=a.base-b.base;
     if(Math.abs(h)<=grade+.00001)continue;
     const d=(h-Math.sign(h)*grade)/(a.defined||b.defined?1:2);
     const x=a.base,y=b.base;
     if(!a.defined)a.base=Math.max(a.original-a.room,Math.min(a.original+a.room,a.base-d));
     if(!b.defined)b.base=Math.max(b.original-b.room,Math.min(b.original+b.room,b.base+d));
     diff=Math.max(diff,Math.abs(x-a.base),Math.abs(y-b.base));
   }
   return diff;
 };
 for(const a of all){
   a.original=a.base;
   if(!a.defined)apron(a);
 }
 for(let i=0;i<200&&project()>.00005;i++){}
 for(let i=0;i<5;i++){
   for(const a of all){
     if(a.defined||a.nextTo.length!==2)continue;
     const [p,q]=a.nextTo;
     if(Math.abs(a.base-a.original)+Math.abs(p.n.base-p.n.original)+Math.abs(q.n.base-q.n.original)<.034)continue;
     const t=(p.n.base*q.l+q.n.base*p.l)/(p.l+q.l);
     a.base+=.392*(t-a.base);
   }
   project();
 }
 for(let i=0;i<200&&project()>.00005;i++){}
 const conflicts=[];
 function offset(span,d){
   const a=network.get(span.r);
   let i=a.indexOf(span.a);
   // Locate an actual section of the curved ramp, even if the target
   // overhangs the first or last span of the centre-line intersection.
   const l=(u,v)=>Math.hypot(u.x-v.x,u.z-v.z);
   while(i>0&&d<0){i--;d+=l(a[i],a[i+1]);}
   while(i+1<a.length){
     const length=l(a[i+1],a[i]);
     if(d<0)return;
     if(d<=length&&length>.0001)return {a:a[i],b:a[i+1],v:d/length};
     d-=length;i++;
   }
 }
 for(const {top:p,low:q} of ties){
   if(locked.has(p.r.sourcewayId)||p.r.key)continue;
   const l=Math.hypot(p.dx,p.dz),m=Math.hypot(q.dx,q.dz);
   const area=p.dx*q.dz-q.dx*p.dz,k=Math.min(1,Math.abs(area)/(l*m));
   const dx=q.x-p.x,dz=q.z-p.z;
   const u=(dx*q.dz-dz*q.dx)/area,v=(dx*p.dz-dz*p.dx)/area;
   const y=p.a.base+(p.b.base-p.a.base)*u,z=q.a.base+(q.b.base-q.a.base)*v;
   if(k<.14||p.r.name===q.r.name&&k<.38&&Math.abs(y-z)<.82)continue;
   const c=(p.dx*q.dx+p.dz*q.dz)/(l*m),s=area/(l*m);
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
     const A=i*.5*(p.r.lanes*.6125+.09),B=j*.5*(q.r.lanes*.6125+.09);
     const a=offset(p,l*u+(A*c-B)/s),b=offset(q,m*v+(A-B*c)/s);
     if(a&&b)conflicts.push({a,b});
   }
 }
 for(const a of all)a.extra=0;
 function lift(a,h){
   if(a.hold||h<a.base+a.extra+.00003)return 0;
   const old=a.extra;
   a.extra=h-a.base;
   if(a.extra>7)throw Error(`Incompatible ramp elevations at ${a.x}, ${a.z}`);
   return a.extra-old;
 }
 // Minimal majorant of the lower deck, with a small reserve over its
 // edge lanes. Bound the gradient in both directions at every junction.
 const h=a=>a.base+a.extra;
 const spread=()=>{
   let moved=0;
   for(const {a,b,c,t} of forks)if(b.extra||c.extra){
     moved+=lift(a,h(b)+(h(c)-h(b))*t-.013);
   }
   for(const {a,b,limit} of edges){
     if(!a.extra&&!b.extra)continue;
     const delta=Math.max(limit,Math.abs(a.base-b.base));
     moved+=lift(a,h(b)-delta)+lift(b,h(a)-delta);
   }
   return moved;
 };
 const centre=q=>h(q.a)+(h(q.b)-h(q.a))*q.v;
 function ensure(delta){
   for(let i=0;i<120;i++){
     let moved=0;
     for(const {a,b} of conflicts){
       const gap=centre(b)+delta-centre(a);
       if(gap<=.0001)continue;
       moved+=lift(a.a,h(a.a)+gap)+lift(a.b,h(a.b)+gap);
     }
     if(moved+spread()<.0001)break;
   }
 }
 ensure(2.242);
 const active=[...all].filter(a=>a.extra>0);
 for(let i=0;i<7;i++){
   for(const a of active){
     a.smoothed=a.extra;
     if(a.nextTo.length!==2)continue;
     const [p,q]=a.nextTo,z=(h(p.n)*q.l+h(q.n)*p.l)/(p.l+q.l);
     a.smoothed=Math.max(0,a.extra+(z-h(a))*.56);
   }
   for(const a of active)a.extra=a.smoothed;
   spread();
 }
 ensure(2.046);
 let n=0,peak=0;
 for(const {r,profile} of write){
   const d=Math.max(...profile.map(a=>a.extra));
   const changed=profile.some((a,i)=>Math.abs(a.original-a.base)>.0004||
     !r.bridge&&Math.abs(a.base-r.path.points[i][1])>.001);
   if(d<.0001&&!changed)continue;
   if(!r.bridge&&d>=.0001)n++;
   peak=Math.max(peak,d);
   out[r.bridge?r.sourcewayId:r.id]=profile.map(a=>Math.round(h(a)*512));
   if(process.env.TRACE&&d>=.0001)console.log(r.sourcewayId,r.name,d.toFixed(2));
 }
 console.log('Carried ramps over',n,'approach ways, peak lift',peak.toFixed(2));
}
