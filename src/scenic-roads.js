// OpenStreetMap paired carriageways. Their common axis is used for the
// retaining cut, lane geometry and physics, including the two real tunnels.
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
  const p=id==='central'?gradeBreaks(roundCorners(raw)):roundCorners(raw),xyz=[],at=[];
  // Keep historical station numbers for tunnel profiles and crosswalks.
  // Store the small cumulative correction instead of a second route.
  const loss=new Float32Array(p.length);
  let distance=0,metricLength=0;
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i],y=altitude(x,z);
    if(i){
      const prev=xyz.at(-1);
      const d=Math.hypot(x-prev[0],z-prev[2],y-prev[1]);
      if(d<.025)continue;
      distance+=d;
      metricLength+=Math.hypot((x-prev[0])*EAST_SCALE,(z-prev[2])*NORTH_SCALE,y-prev[1]);
    }
    loss[xyz.length]=distance-metricLength;
    xyz.push([x,y,z]);at.push(distance);
  }
  const start=xyz.findIndex(p=>tunnel(p[0],p[2])),end=xyz.findLastIndex(p=>tunnel(p[0],p[2]));
  const entry=start>=0?at[start]:Infinity,exit=end>=0?at[end]:Infinity;
  const length=at.at(-1);
  function point(d,out={}){
    let i=0,j=at.length-1;
    while(i<j-1){const m=(i+j)>>1;if(at[m]<=d)i=m;else j=m;}
    const a=xyz[i],b=xyz[i+1],f=clamp((d-at[i])/(at[i+1]-at[i]),0,1);
    out.metricStation=lerp(at[i]-loss[i],at[i+1]-loss[i+1],f);
    out.metresRatio=1-(loss[i+1]-loss[i])/(at[i+1]-at[i]);
    out.x=lerp(a[0],b[0],f);out.y=lerp(a[1],b[1],f);out.z=lerp(a[2],b[2],f);
    return out;
  }
  const left={},right={};
  function sample(d,offset=0,out={}){
    point(d,out);point(d-1.56,left);point(d+1.56,right);
    const len=Math.hypot(right.x-left.x,right.z-left.z)||1;
    out.fx=(right.x-left.x)/len;out.fz=(right.z-left.z)/len;
    out.pitch=Math.atan2(right.y-left.y,len);
    out.heading=Math.atan2(out.fx,out.fz);
    out.x+=offset*out.fz;out.z-=offset*out.fx;
    out.tunnel=d>=entry&&d<=exit;
    return out;
  }
  function nearest(x,z,from=0,to=length){
    let best=Infinity,s=0;
    for(let i=1;i<xyz.length;i++){
      if(at[i-1]>to)break;
      if(at[i]<from)continue;
      const [ax,,az]=xyz[i-1],dx=xyz[i][0]-ax,dz=xyz[i][2]-az;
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
 return lerp(7.15,6.4,rise(5,-409,z));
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
export const qianStation=routes.crossing.nearest(qiansimenX(278),278);
export const westJunction=routes.crossing.nearest(-114.5,348.1);
routes.crossing.widthAt=s=>5.36+2.48*rise(westJunction-6,westJunction-74,s);
export function streetName(road,s){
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
   for(let i=1;i<r.xyz.length;i++){
     const [x,,z]=r.xyz[i-1],[u,,v]=r.xyz[i];
     parts.push({x,z,dx:u-x,dz:v-z});
     edges.push(id,i);
   }
 }
 return {...lineIndex(parts,15),edges:Uint16Array.from(edges)};
}
const cells=streetIndex();
export function roadAt(x,z,y=-1,only){
 const k=cells.bin(x,z);
 let best=225,r,i,t=0;
 for(let j=cells.offsets[k];j<cells.offsets[k+1];j++){
   const key=2*cells.ids[j],road=streets[cells.edges[key]];
   if(only&&road!==only)continue;
   const index=cells.edges[key+1],a=road.xyz[index-1],b=road.xyz[index];
   const dx=b[0]-a[0],dz=b[2]-a[2],u=x-a[0],w=z-a[2];
   const v=clamp((u*dx+w*dz)*(1/(dx*dx+dz*dz||1)),0,1);
   let d=(u-dx*v)**2+(w-dz*v)**2;
   if(y>=0)d+=Math.min(196,(a[1]+(b[1]-a[1])*v-y)**2*2.2);
   if(d<best){best=d;r=road;i=index;t=v;}
 }
 if(!r)return;
 const at=lerp(r.at[i-1],r.at[i],t),a=r.xyz[i-1][1];
 return {r,distance:Math.sqrt(best),at,height:a+t*(r.xyz[i][1]-a),
   bore:Math.min(at-r.entry,r.exit-at)};
}
export function streetBench(x,z,h){
 let near=roadAt(x,z);
 if(!near)return h;
 // The Huanghuayuan deck passes above Jiabin Road. Under the viaduct
 // earthworks must follow the lower road even exactly on the bridge axis.
 if(near.r===routes.crossing&&near.at<100){
   const under=roadAt(x,z,-1,routes.peninsula);
   if(under&&under.distance<10.7)near=under;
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
 if(r.loop)return lerp(h,height-.17,rise(3,.6,edge));
 const limit=height-.18;
 if(r.id==='crossing'||r.id==='arch')return lerp(h,Math.min(limit,h),k);
 if((r.id==='south'||r.id==='north')&&h<limit&&h>2.5)h=lerp(h,limit,.72*k);
 return lerp(h,Math.min(h,limit),k);
}
