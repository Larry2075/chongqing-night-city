// OpenStreetMap paired carriageways. Their common axis is used for the
// retaining cut, lane geometry and physics, including the two real tunnels.
import {connectors} from '../data/connectors.js';
import {stationStreet} from './rail-approach.js';
import {centralGrade} from './central-grade.js';
import {lineIndex} from './spatial.js';
import {transportNetwork} from '../data/transport-network.js';
import {bores} from '../data/tunnel-axes.js';
import {levels,coreHeight,EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';
import {rise,lerp,jiabinAxis,jiabinGrade} from './bank.js';
import {qiansimenX,bridgeZ,archDeck,eastBridgeZ} from './river-route.js';

const roadById=new Map(transportNetwork.roads.map(r=>[r.id,r.points]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const connect=(...ids)=>ids.flatMap(id=>bores[id]??roadById.get('osm-'+id+(String(id).includes('-')?'':'-0'))??[]);
function pair(a,b){
  // Pair by nearest point on the opposite carriageway (not by vertex index).
  const axis=[];
  for(const [x,z] of a){
    let best=Infinity,u,v;
    for(let i=1;i<b.length;i++){
      const [p,q]=b[i-1],dx=b[i][0]-p,dz=b[i][1]-q;
      const t=clamp(((x-p)*dx+(z-q)*dz)/(dx*dx+dz*dz||1),0,1);
      const X=p+t*dx,Z=q+t*dz,d=(x-X)**2+(z-Z)**2;
      if(d<best){best=d;u=X;v=Z;}
    }
    axis.push(best>200?[x,z]:[(x+u)*.5,(z+v)*.5]);
  }
  return axis;
}
// Replace very tight clusters of junction nodes with a local arc. The
// centreline has to clear both inner kerbs, including on the hairpin.
// Tangents join the recorded roads. Station changes downstream < 2 cm.
function fillet(x,z,r,a,b,n){
  return Array.from({length:n+1},(_,i)=>{
    const t=(a+(b-a)*i/n)*Math.PI/180;
    return [x+r*Math.cos(t),z+r*Math.sin(t)];
  });
}
function roundCorners(path){
  const out=[path[0]];
  for(let i=1;i<path.length-1;i++){
    const [x,z]=path[i],[a,b]=path[i-1],[c,d]=path[i+1];
    const l=Math.hypot(a-x,b-z),r=Math.hypot(c-x,d-z);
    if(l<.045||r<.045)continue;
    const k=Math.min(6.3,l*.42,r*.42),steps=Math.ceil(k*.87);
    for(let j=0;j<=steps;j++){
      const u=j/steps,s=(1-u)**2*k/l,t=u*u*k/r;
      out.push([x+s*(a-x)+t*(c-x),z+s*(b-z)+t*(d-z)]);
    }
  }
  out.push(path.at(-1));
  return out;
}
function gradeBreaks(path){
 const points=[path[0]];
 for(let j=1;j<path.length;j++){
   const [x,z]=path[j-1],[a,b]=path[j],n=Math.ceil(Math.hypot(a-x,b-z)/3.9);
   for(let k=1;k<=n;k++)points.push([lerp(x,a,k/n),lerp(z,b,k/n)]);
 }
 return points;
}
function route(id,name,width,points,altitude,tunnel=()=>false){
  const raw=points.filter(([x,z],i)=>!i||Math.hypot(x-points[i-1][0],z-points[i-1][1])>.06);
  const simple=['crossing','south','north','peninsula','arch'].includes(id);
  const p=simple?roundCorners(raw):gradeBreaks(roundCorners(raw));
  if(id==='jianggai')stationStreet(p);
  // Wuhong's westbound traffic and the merging Wujiang ramp use the
  // same six-lane upper deck east of the truss abutment (x=-197.22).
  if(id==='wujiang')for(const v of p)if(v[1]>860){
    v[1]=lerp(v[1],bridgeZ(v[0]),rise(-227,-199,v[0]));
  }
  // Both carriageways continue east to the last box girder. Ease
  // towards the Tenglong slip only once the straight lanes have split.
  if(id==='tenglong')for(const v of p)if(v[0]<453&&v[1]<946)
    v[1]=lerp(bridgeZ(v[0]),v[1],rise(420,453,v[0]));
  // Follow the common Dongshuimen stay axis past both merge ramps.
  // Ease out the sub-metre offsets of the paired road traces before
  // the first pick-up, otherwise the last socket sits inside a lane.
  if(id==='crossing')for(const v of p)if(v[0]>251)
    v[1]=lerp(v[1],eastBridgeZ(v[0]),rise(251,266.1,v[0]));
  // The paired quay has a long straight in plan. Keep intermediate
  // elevations through the sag curve into the tunnel interchange.
  if(id==='peninsula')for(let i=p.length-1;i>0;i--){
    const [x,z]=p[i],a=p[i-1];
    if(x>250&&z< -182&&z> -269&&Math.abs(z-a[1])>5)
      p.splice(i,0,...gradeBreaks([a,p[i]]).slice(1,-1));
  }
  // Keep historical station numbers for tunnel profiles and crosswalks.
  // Store the small cumulative correction instead of a second route.
  // Full double precision keeps deck elevations, nearest-point tests and
  // map paths bit-identical. Each station's ordinates share one buffer.
  const loss=new Float32Array(p.length);
  const coords=new Float64Array(p.length*3),stations=new Float64Array(p.length);
  let used=0,start=-1,end=-1;
  let distance=0,metricLength=0;
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i],datum=altitude(x,z);
    const y=id==='wujiang'&&z>860?lerp(datum,archDeck(x)+.035,rise(-227,-199,x)):
      id==='tenglong'&&x<441&&z<946?lerp(archDeck(x)+.035,datum,rise(420,441,x)):datum;
    if(i){
      const k=(used-1)*3;
      const dx=x-coords[k],dy=y-coords[k+1],dz=z-coords[k+2];
      const d=Math.hypot(dx,dz,dy);
      if(d<.025)continue;
      distance+=d;
      metricLength+=Math.hypot(dx*EAST_SCALE,dz*NORTH_SCALE,dy);
    }
    if(tunnel(x,z)){
      if(start<0)start=used;
      end=used;
    }
    loss[used]=distance-metricLength;
    const k=used*3;
    coords[k]=x;coords[k+1]=y;coords[k+2]=z;stations[used++]=distance;
  }
  const xyz=coords.subarray(0,used*3),at=stations.subarray(0,used);
  const entry=start>=0?at[start]:Infinity,exit=end>=0?at[end]:Infinity;
  const length=at.at(-1);
  function point(d,out={}){
    let i=0,j=at.length-1;
    while(i<j-1){const m=(i+j)>>1;if(at[m]<=d)i=m;else j=m;}
    const a=3*i,f=clamp((d-at[i])/(at[i+1]-at[i]),0,1);
    out.metricStation=lerp(at[i]-loss[i],at[i+1]-loss[i+1],f);
    out.metresRatio=1-(loss[i+1]-loss[i])/(at[i+1]-at[i]);
    out.x=lerp(xyz[a],xyz[a+3],f);out.y=lerp(xyz[a+1],xyz[a+4],f);out.z=lerp(xyz[a+2],xyz[a+5],f);
    return out;
  }
  const left={},right={};
  function sample(d,offset=0,out={}){
    point(d,out);point(d-1.56,left);point(d+1.56,right);
    const dx=right.x-left.x,dz=right.z-left.z;
    const len=Math.sqrt(dx*dx+dz*dz)||1;
    out.fx=dx/len;out.fz=dz/len;
    out.pitch=Math.atan2(right.y-left.y,len);
    out.heading=Math.atan2(out.fx,out.fz);
    out.x+=offset*out.fz;out.z-=offset*out.fx;
    out.tunnel=d>=entry&&d<=exit;
    return out;
  }
  function nearest(x,z,from=0,to=length){
    let best=Infinity,s=0;
    for(let i=1;i<at.length;i++){
      if(at[i-1]>to)break;
      if(at[i]<from)continue;
      const k=i*3,ax=xyz[k-3],az=xyz[k-1],dx=xyz[k]-ax,dz=xyz[k+2]-az;
      const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
      const d=(x-ax-dx*t)**2+(z-az-dz*t)**2;
      if(d<best){best=d;s=lerp(at[i-1],at[i],t);}
    }
    return s;
  }
  return {id,name,width,xyz,at,length,metricLength,sample,nearest,entry,exit,widthAt:()=>width};
}
const west=pair(connect(551304474,176330526),connect(672167683,1564776522,672167679)).filter(p=>p[0]<-303);
const northSide=pair(connect(176330516),connect(804790944)).filter(([x])=>x>45&&x<170);
const bend=pair(connect(804790948,1466747850,817623821,1562233442,1562233450,1562233452,1466747852,49187616,1324001429),
                connect(1466747853,818780580,1466747851,1564776557,754858721,'59146737-1'));
const peninsula=[...west,...jiabinAxis.slice(0,14),...northSide,[171,82.8],[183,87.2],[198.4,98],[207,107],
  ...bend.filter(([x,z])=>z>-496&&(z<103||x>210))];
const southern=pair(connect(533423649,671051479,671051481,1537557915,736597551,1537557924,1537557925,1539986628,736597550),
                    connect(464522023,1539986629,736597486,1537557914,736597514,671051480,1036294237));
const northern=pair(connect(345984436),connect(230587100))
  .map(([x,z])=>[x+1.67*rise(762,806,z)*rise(865,822,z),z]);
const tunnel=pair(connect(1499800767,1499800766,804790930),connect(804790931));
// The western Jialing crossing is a continuous rigid-frame bridge.
// Follow the shared bridge axis and the bend onto Jiangbeicheng Avenue.
export const huangX=z=>-445.01+.11364*z;
const avenue=pair(connect(230585713,345984420),connect(230585725,345984426));
const approach=[
 ...[-29,0,35,100,166,241,310,361,377].map(z=>[huangX(z),z]),
 [-400.1,383.2],[-397.6,390.4],[-394.2,396.3],[-389.7,401.2],[-384.9,404.6],
 ...avenue.filter(([x])=>x>=-381&&x<=-74),[-71.55,306.2],[-67.48,298.82]
];
const crossing=[...approach,...[278,142,44,25,15].map(z=>[qiansimenX(z),z]),...tunnel,
  [244,-121.65],[255,-119.85],[267,-121.4],[282,-125.4],...[300,395,490,558].map(x=>[x,eastBridgeZ(x)])];
// The north-bank connection follows Guihua, Xibutang and the paired
// Dongshengmen streets, then picks up the two Beibin Road carriageways.
const streetLink=[[-114.47,348.15],...connect(230585712).reverse().slice(1),
  [-65.95,445.6],[-64.67,457.6],[-65.29,460.59],[-67.2,462.86],[-70.34,464.22],
  [-76.5,465.49],[-85.31,466.81],[-88.04,468.16],[-89.96,470.69],
  [-90.49,473.2],[-89.35,476.38],[-82.18,487.82],[-78.16,496.73],
  [-76.19,504.45],[-74.03,511.81]];
// A continuous circuit around the pedestrian zone. Follow the directed
// sides of the ring. The route starts in the middle of a straight stretch
// of Zhonghua Road so the heading also wraps continuously.
export const downtownWays=[176968727,1499990185,831047026,1499990186,176330517,
   59146648,1531447150,734029580,1413835646,589450447,1413835647,59146649];
const zhonghua=connect(176968727);
const start=[-119.824,-229.9365];
const circuit=[start,...zhonghua.slice(7),...connect(...downtownWays.slice(1)),...zhonghua.slice(4,7),start];
// Linjiang Branch Road into Bayi Road. Each way includes the corner.
circuit.splice(circuit.findIndex(p=>p[0]===27.288),4,...fillet(25.7864,-110.337,4.04,53,-46,8));
roadById.clear();

const deck=coreHeight(27.25)+.035;
function throughGrade(x,z){
  if(x< -65){
    if(x< -385)return 18.87+2.96*rise(-29,385,z);
    return 21.83+3.23*rise(-381,-203,x)-(25.06-deck)*rise(-191,-72,x);
  }
  return lerp(deck,23.035,rise(49,231,x))-2.72*rise(46,77,x)*rise(224,152,x);
}
export function coastGrade(x,z){
 if(x<190&&z>-100)return jiabinGrade(x);
 const normal=lerp(7.15,6.4,rise(5,-409,z));
 // Both tunnel ramps, the lower return and the two through lanes
 // converge on the same lower junction above the waterfront.
 return x>210?lerp(normal,3.733,rise(-193,-228,z)*rise(-270,-230,z)):normal;
}
export const routes={
 crossing:route('crossing','两江大桥',5.36,crossing,
  throughGrade,(x,z)=>z<10&&x>0&&x<233),
 peninsula:route('peninsula','渝中半岛',5.42,peninsula,coastGrade),
 arch:route('arch','朝天门大桥',8.88,[-145,-104,-32,82,176,244,284,326].map(x=>[x,bridgeZ(x)]),x=>archDeck(x)+.035),
 south:route('south','南滨路',6.68,southern,(_,z)=>levels.bankRoad+.07-1.41*rise(509,530,z)*rise(580,560,z),(_,z)=>z>511&&z<580),
 north:route('north','北滨二路',5.34,[...streetLink,...northern],(x,z)=>
   levels.bankRoad+.20+1.65*rise(432,348,z)+12.0595*rise(786,454,z)+rise(859,1260,z)*3.36),
 central:route('central','解放碑商圈',2.56,circuit,centralGrade),
};
const central=routes.central;
central.loop=true;
const linjiang=central.nearest(-162.625,-107.786);
const branch=central.nearest(-28.602,-48.411);
const east=central.nearest(30.973,-109.957);
const wuyi=central.nearest(2.296,-223.198);
const turn=central.nearest(-33.476,-290.715);
export const squareStation=central.nearest(-28.427,-206.698);
central.widthAt=s=>2.56+.87*rise(linjiang-110,linjiang-43,s)*rise(branch-24,linjiang,s);

export const northStation=routes.north.nearest(...northern[0]);
routes.north.widthAt=s=>2.89+2.45*rise(northStation-24,northStation+6,s);
// Keep the start of the long steel run on a slab joint.
export const dongJoint=419*3.35;
export const dongStart=routes.crossing.sample(dongJoint).x;
export const qianStation=routes.crossing.nearest(qiansimenX(278),278);
export const westJunction=routes.crossing.nearest(-114.5,348.1);
routes.crossing.widthAt=s=>5.36+2.48*rise(westJunction-6,westJunction-74,s);

// Continuous, height-aware links across the district. Intersections are
// explicit. A planar crossing over a tunnel never implies a turn.
export const junctions=[];
export const linkWays=new Set();
function bind(a,s,b,t){
 const arm=(r,at,other,stop)=>{
   const item={r,at,other,stop};
   (r.junctions??=[]).push(item);
   junctions.push(item);
 };
 arm(a,s,b,t);arm(b,t,a,s);
}
bind(routes.crossing,westJunction,routes.north,0);
function addConnection(a){
 const ends=a.ends.map(([id,d],i)=>{
   const r=routes[id];
   const s=d==='at'?r.nearest(...a.path[0]):clamp(d,0,r.length);
   return {r,s,...r.sample(s,a.id==='qianUp'&&i===1?-1.628:0)};
 });
 const [from,to]=ends;
 const path=a.path.map(q=>q.slice());
 path[0]=[from.x,from.z];path[path.length-1]=[to.x,to.z];
 // At the abrupt turn off Dongshuimen two almost collinear traces
 // beside the corner would otherwise force a sub-car-length radius.
 if(a.id==='longmen'){
   path.splice(25,7,...fillet(570.84,-460.163,3.62,11,-176,14));
   path.splice(5,1);path.splice(3,1);
 }
 if(a.id==='tenglong')path.splice(1,2,[330,928],[351,927.706],[382,927.272]);
 if(a.id==='jianggai')path.splice(20,2,...fillet(-234.025,1279.672,5.95,154,64,9));
 const plan=roundCorners(path);
 let length=0;
 for(let i=1;i<plan.length;i++){
   length+=Math.hypot(plan[i][0]-plan[i-1][0],plan[i][1]-plan[i-1][1]);
 }
 const profile=[[0,from.y],...a.profile.filter(([d])=>d>1&&d<length-4),[length,to.y]];
 const slope=profile.map(([t,height],i)=>{
   if(!i||i===profile.length-1)return 0;
   const [left,below]=profile[i-1],[right,above]=profile[i+1];
   const u=(height-below)/(t-left),v=(above-height)/(right-t);
   return u*v<=0?0:2*u*v/(u+v);
 });
 let prev=plan[0],s=0,k=1;
 const grade=(x,z)=>{
   s+=Math.hypot(x-prev[0],z-prev[1]);prev=[x,z];
   while(k+1<profile.length&&s>profile[k][0])k++;
   const [a,y]=profile[k-1],[b,h]=profile[k],d=b-a,t=clamp((s-a)/d,0,1);
   return y+(h-y)*t*t*(3-2*t)+d*t*(1-t)*(slope[k-1]*(1-t)-slope[k]*t);
 };
 const r=route(a.id,a.name,a.width,path,grade);
 r.link=true;r.oneWay=!!a.oneWay;r.sections=a.sections.map(([x,z,label],j)=>[j?r.nearest(x,z):0,label]);
 r.zone=['wujiang','jianggai','qingyun'].includes(a.id)?'江北区':a.id==='tenglong'||a.id==='longmen'?'南岸区':'渝中区';
 r.widthAt=s=>lerp(Math.min(from.r.widthAt(from.s),a.width*2.17),a.width,rise(0,19,s))+
    (Math.min(to.r.widthAt(to.s),a.width*2.17)-a.width)*rise(r.length-19,r.length,s);
 // Ease the inside of tight hairpins on both approaches. At a bend
 // the tail sweeps farther than the tyre track on the centreline.
 const bends=[];
 for(let i=2;i<r.length-2;i++){
   const p=r.sample(i-1),q=r.sample(i+1);
   const curvature=Math.acos(clamp(p.fx*q.fx+p.fz*q.fz,-1,1))*.5;
   if(curvature<.152)continue;
   const prev=bends.at(-1);
   if(prev&&i-prev.to<5){prev.to=i;prev.k=Math.max(curvature,prev.k);}
   else bends.push({from:i,to:i,k:curvature});
 }
 r.bends=bends;
 const base=r.widthAt;
 if(bends.length)r.widthAt=s=>{
   let extra=0;
   for(const {from,to,k} of bends){
     const d=Math.max(from-s,s-to);
     if(d<10)extra=Math.max(extra,Math.min(1.06,k*2.25)*rise(10,1.84,d));
   }
   return base(s)+extra;
 };
 if(r.id==='tenglong'){
   const narrow=r.widthAt;
   r.widthAt=s=>s>142?narrow(s):lerp(8.88,a.width,rise(95,142,s));
   r.sections.splice(0,1,[0,'朝天门大桥'],[r.nearest(420,926.74),'峡江路']);
 }
 if(r.id==='wujiang')r.widthAt=s=>lerp(base(s)+1.41*rise(410,439,s),8.88,rise(440,467,s));
 if(r.id==='jianggai')r.widthAt=s=>lerp(3.27,5.117,rise(32,104,s))+
    .599*rise(412,450,s)*rise(555,527,s)+1.39*rise(648,668,s);
 if(r.oneWay)r.widthAt=s=>a.width+.35*rise(14,0,s);
 routes[r.id]=r;
 bind(from.r,from.s,r,0);bind(to.r,to.s,r,r.length);
 for(const n of a.way)linkWays.add(n);
}
for(const c of connectors)addConnection(c);
// Feather the crown where two sloped streets meet. The central carriageway
// and the first metres of the branch must agree across both lane widths.
for(const {r,at} of junctions){
 const h=r.sample(at).y;
 for(let i=0;i<r.at.length;i++){
   const d=Math.abs(r.at[i]-at);
   if(d<8)r.xyz[3*i+1]=lerp(h,r.xyz[3*i+1],rise(1.62,8,d));
 }
}
export function joining(r,s,pad=4.4){
 return r.junctions?.some(a=>Math.abs(s-a.at)<pad);
}


export function streetName(road,s){
 if(road.link)return road.sections.findLast(q=>s>=q[0])?.[1]||road.name;
 const {x,z,tunnel}=road.sample(s);
 if(road.loop)return s<linjiang?'中华路':s<branch?'临江路':s<east?'临江支路':
   s<squareStation?'八一路':s<wuyi?'邹容路':s<turn?'五一路':'中华路';
 if(road.id==='crossing'&&s<qianStation-19)return x< -391?'黄花园大桥':x< -179?'江北城西大街':'江北城南大街';
 if(road.id==='crossing')return tunnel?'千厮门隧道':z>8?'千厮门大桥':'东水门大桥';
 if(road.id==='north'&&s<northStation)return z<428?'桂花街':z<463?'洗布塘街':z<470?'东升门路':road.name;
 if(road.id==='peninsula')return x<185&&z>-120?'嘉滨路':z>155||z>84&&x<275?'朝千路':'长江滨江路';
 return road.name;
}

// Distance to elevated streets is evaluated only for neighbouring cells.
// Cut a bench into a high slope, but preserve a lower quay and the open
// space beneath a bridge. Both tunnel mouths share the same ramp profile.
// Store only the route and point number in the index. The coordinates and
// heights are already in the route, shared by paving, traffic and car physics.
const streets=Object.values(routes);
function streetIndex(){
 const parts=[],edges=[];
 for(const [id,r] of streets.entries()){
   for(let i=1;i<r.at.length;i++){
     const k=3*i,p=r.xyz,x=p[k-3],z=p[k-1],u=p[k],v=p[k+2];
     parts.push({x,z,dx:u-x,dz:v-z});
     edges.push(id,i);
   }
 }
 return {...lineIndex(parts,15),edges:Uint16Array.from(edges)};
}
const cells=streetIndex();
export function roadAt(x,z,y=-1,only,out){
 const k=cells.bin(x,z);
 let best=225,r,i,t=0;
 for(let j=cells.offsets[k];j<cells.offsets[k+1];j++){
   const key=2*cells.ids[j],road=streets[cells.edges[key]];
   if(only&&road!==only)continue;
   const index=cells.edges[key+1],p=road.xyz,a=3*(index-1);
   const dx=p[a+3]-p[a],dz=p[a+5]-p[a+2],u=x-p[a],w=z-p[a+2];
   const v=clamp((u*dx+w*dz)*(1/(dx*dx+dz*dz||1)),0,1);
   let d=(u-dx*v)**2+(w-dz*v)**2;
   if(y>=0)d+=Math.min(196,(p[a+1]+(p[a+4]-p[a+1])*v-y)**2*2.2);
   if(d<best){best=d;r=road;i=index;t=v;}
 }
 if(!r)return;
 const at=lerp(r.at[i-1],r.at[i],t),a=r.xyz[3*i-2];
 if(!out)out={};
 out.r=r;out.distance=Math.sqrt(best);out.at=at;
 out.height=a+t*(r.xyz[3*i+1]-a);
 out.bore=Math.min(at-r.entry,r.exit-at);
 return out;
}
// The common grade lookup is consumed synchronously. The optional
// crossing probes below use separate records so they cannot mutate it.
const benchSample={};
export function streetBench(x,z,h){
 let near=roadAt(x,z,-1,null,benchSample);
 if(!near)return h;
 // The Huanghuayuan deck passes above Jiabin Road. Under the viaduct
 // earthworks must follow the lower road even exactly on the bridge axis.
 if(near.r===routes.crossing&&near.at<100){
   const under=roadAt(x,z,-1,routes.peninsula);
   if(under&&under.distance<10.7)near=under;
 }
 // Never let a subterranean centreline lift the ground through a
 // surface street. Keep the lining below the upper road's foundation.
 if(near.r===routes.crossing&&near.bore>0){
   let best=5.25,upper;
   for(const r of [routes.minzu,routes.datong,routes.xinhua,routes.cangWest,routes.cangbai,routes.central]){
     const p=roadAt(x,z,-1,r);
     if(!p||p.height-near.height<(r===routes.cangWest?2.19:3.35))continue;
     const d=p.distance-r.widthAt(p.at)*.5;
     if(d<best){best=d;upper=p;}
   }
   if(upper)near=upper;
 }
 const {r,distance,at,height,bore}=near;
 const edge=distance-r.widthAt(at)*.5;
 if(edge>=9)return h;
 // A street over a river or another walk must not flatten the land below.
 let k=rise(8,.71,edge);
 if(bore>0){
   const cap=height+3.12;
   // Keep the whole lining, including the ventilation space, under cover.
   k*=rise(6,0,Math.max(0,edge));
   // Shaanxi Road crosses the eastern portal very close to the opening.
   // There the road needs the full crown, even at the last few metres.
   const ramp=r.id==='crossing'&&at>(r.entry+r.exit)*.5?rise(.3,3.4,bore):rise(2,9,bore);
   return lerp(h,lerp(Math.min(height-.23,h),Math.max(cap,h),ramp),k);
 }
 // The exact mesh cutter clears the kerbs separately. The former
 // deep bed also left a waist-high step beside every open sidewalk.
 if(r.loop)return lerp(h,height-.023,rise(3,.92,edge));
 if(r.link){
    // Keep the waterfalls, lower road, metro deck and river promenades
    // clear beneath the mountain approaches. Most of these roads are cut
    // into the slope, not laid flat on the roofs in the elevation grid.
    const high=h<height-1.12;
    // At the rail portal the retaining wall replaces the walkable
    // shoulder. Keep the cut low behind the stepped wing wall.
    const portal=r.id==='jianggai'?rise(301,306,at)*rise(328,323,at):0;
    return lerp(h,high?Math.min(h,height-.27):height-.034-.171*portal,rise(5.2,1.02,edge));
 }
 const recover=rise(.57,.29,Math.abs(h-height));
 const limit=height-.18+.15*recover;
 if(r.id==='crossing'||r.id==='arch')return lerp(h,Math.min(limit,h),k);
 if((r.id==='south'||r.id==='north')&&h<limit&&h>2.5)h=lerp(h,limit,.72*k);
 return lerp(h,Math.min(h,limit),k);
}
