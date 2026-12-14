import {theatrePaths} from '../data/theatre-paths.js';
import {creekPaths} from '../data/creek-paths.js';
import {parkPaths} from '../data/park-paths.js';
import {parkPeople} from './park-people.js';
import {sightseers} from './sightseers.js';
import {kitchenRound,stalls} from './stalls.js';
import {along,marketFloor,balconyFloor,cityFloor} from './market-route.js';
import {lobbyCircuits} from './juxian.js';
import {gardenPoint} from './beibin.js';
import {terrace} from './hongya-port.js';
import * as T from 'three';
import {figures} from './pedestrians.js';
import {vertex,fragment,stride} from './people-shader.js';
import {kuixingLevel,kuixingLane} from './linjiang.js';
import {skyBridges} from './kuixing-route.js';
import {riverside} from './trails.js';
import {cableStops} from './platforms.js';
import {levels,UNIT} from '../data/site-survey.js';
import {jiabinAxis,jiabinZ} from './bank.js';
import {walkway,northEdges} from './ramp-layout.js';
import {qianIndex,riverwalks} from './river-route.js';
import {plazaArms,square,centralGrade} from './central-grade.js';
import {dusk} from './atmosphere.js';
import {streetPaint} from './asphalt.js';
import {day,sun,gold} from './sun.js';
import {windTime} from './plantings.js';
import {routes,joining} from './scenic-roads.js';
import {verge,kerb,corner} from './sidewalks.js';
import {foot,carPosition} from './vehicle-state.js';

// People walk along the mapped promenades, not the lanes for motor traffic.
// Two lanes join at small semicircles; nobody pops back to a starting point.
function promenade(points,radius,gap,seed){
 const links=new Float32Array((points.length-1)*7);
 let length=0,x0=1e5,x1=-1e5,z0=1e5,z1=-1e5;
 for(let j=0;j<points.length;j++){
    const [x,y,z]=points[j];
    x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
    if(j===points.length-1)break;
    const q=points[j+1],dx=q[0]-x,dz=q[2]-z,span=Math.hypot(dx,dz);
    links.set([length,x,y,z,dx/span,dz/span,(q[1]-y)/span],j*7);
    length+=span;
 }
 const half=length+Math.PI*radius;
 const count=Math.max(1,Math.floor(2*length/gap));
 return {links,length,radius,half,count,seed,x0,x1,z0,z1};
}
function pavementLoops(district){
 const loops=[];
 const zones=[
   ['central',25,133,14],['central',166,270,11],['central',304,340,11],
   ['central',352,422,7.8],['central',424,490,3.55],['central',499,554,6.7],['central',573,664,8.4],
   ['xinhua',139,270,13],['minzu',12,68,11],['cangbai',21,107,5.87],['datong',11,155,10.1],
   ['north',410,490,17],['north',524,711,15],['south',286,347,14],['south',372,442,17],
   ['peninsula',789,895,11],['peninsula',950,1006,13],['longmen',424,511,21],['wujiang',120,243,22],
   ['peninsula',231,516,19],['peninsula',1110,1730,21],['north',114,402,23],
   ['crossing',470,698,17],['crossing',710,787,15],['south',531,1120,24],
   ['qingyun',13,151,7.863],['qingyun',165,250,9.302],['jianggai',344,512,11.73]
 ];
 for(const [id,start,end,gap] of zones)for(const side of [-1,1]){
    const r=routes[id];let track=[];
    const store=()=>{
      if(track.length>4)loops.push(promenade(track,.104,gap,97+loops.length*3));
      track=[];
    };
    for(let d=start;d<=end;d+=1.62){
       const span=verge(r,d,side),offset=r.link?.327:r.loop?.581:span*.555;
       const a=r.sample(d,side*(r.widthAt(d)*.5+offset));
       if(r.loop&&corner(d,side,.63)||joining(r,d,4.98)||span<.53||district.blocked(a.x,a.y+.376,a.z,.19)){store();continue;}
       track.push([a.x,a.y+kerb(r,d,side)+.002,a.z]);
    }
    store();
 }
 return loops;
}
function circuits(district){
 const {walks,stops}=sightseers();
 const bank=(a,b,d)=>[[a,jiabinZ(a)],...jiabinAxis.filter(([x])=>a<x&&x<b),[b,jiabinZ(b)]]
   .map(([x,z])=>[x,levels.jiabin+.004,z+d]);
 const bridge=d=>[39,...northEdges].map(s=>walkway(s,d));
 const squareWalks=plazaArms.map((points,i)=>{
   const track=points.map(([x,z])=>[x,centralGrade(x,z)+.028,z]);
   const {x,z,level}=square,[ax,,az]=track[0],k=5.64/Math.hypot(x-ax,z-az);
   track.unshift([x+(ax-x)*k,level+.076,z+(az-z)*k]);
   const last=track.pop(),prev=track.at(-1);
   const d=Math.hypot(last[0]-prev[0],last[2]-prev[2]);
   track.push(last.map((u,i)=>u+(prev[i]-u)*Math.min(.92,3.16/d)));
   return {...promenade(track,.789,i===1?3.58:4.17,17+7*i),plaza:true};
 });
 return [
   ...squareWalks,...pavementLoops(district),
   ...walks.map(({a,b,gap,r,inside},i)=>({...promenade([a,b],r,gap,413+11*i),indoor:inside})),
   ...stops.map(({p,yaw,inside},i)=>({
      x0:p[0],z0:p[2],x1:p[0],z1:p[2],y:p[1],yaw,visitor:true,seed:792+i*31,count:1,indoor:inside,half:0
   })),
   promenade(riverside.map(p=>[p.x,p.y,p.z]),.182,19.93,89),
   ...cableStops.flatMap(({i,board,back,front})=>[1,-1].map((side,j)=>{
     const w=side>0?3.227:-3.33;
     const a=[board(back+1.17,w),board(front-1.33,w)].map(p=>[p.x,p.y+.021,p.z]);
     return {...promenade(a,.223,side>0?5.9:4.34,68+i*6+j),indoor:true};
   })),
   promenade(bank(-144,33,4.014),.291,7.44,47),
   promenade(bank(-31,21,-3.91),.303,4.69,83),
   promenade(bank(-73,-32,-3.83),.233,7.44,168),
   promenade(bridge(1),.192,24.81,13),
   promenade(bridge(-1),.192,22.63,20),
   promenade(riverwalks.yuzhong.slice(12,19),.232,9.65,69),
   promenade(riverwalks.qiansimenLanding.slice(qianIndex[27],qianIndex[42]),.209,8.37,108),
   ...parkPaths.filter(v=>[923516026,1211293844,1416968891,1416968893].includes(v.way)||
     v.kind===2&&v.way===1211293842).map(({p,kind,way},i)=>({
       ...promenade(way===1211293842?p.slice(1,-3):p.slice(1),.189,kind?15.7:20.4,611+i*11),shore:true
     })),
   promenade([[104.23,17.64,281.289],[115.87,17.64,281.194],[119.48,17.64,281.772],
     [123.25,17.64,288.32],[128.231,17.64,297.185],[129.175,17.64,306.892]],.231,10.82,764),
   promenade([[43.82,17.64,286.992],[54.67,17.64,284.036],[75.19,17.64,284.234],[81.,17.64,283.587]],.244,11.893,771),
   {...promenade(theatrePaths[0].p.slice(2,-2),.173,26.5,738),shore:true},
   ...creekPaths.map(({p},i)=>({
     ...promenade(i?p.slice(1,-1):p.slice(2),.179,i?24.7:21.8,751+11*i),shore:true
   })),
   promenade(riverwalks.jiangbei.slice(1,13),.291,22.56,9),
   promenade(riverwalks.nanan.slice(3,14),.326,26.41,2),
   ...skyBridges.map((a,i)=>promenade([[a[0][0],kuixingLevel,-51],...a,[a[0][0],kuixingLevel,-36.28]],.181,8.2,118+i)),
   ...[-186.966,-179.052].map((x,i)=>promenade([[x,kuixingLevel,-81.02],[x,kuixingLevel,-49.04]],.342,7.8,122+i)),
   ...[-61.33,-48.43,-71.69].map((z,i)=>promenade([[-193.18,kuixingLevel,z],[-172.07,kuixingLevel,z]],.304,5.36,91+i)),
   promenade([[-185.32,kuixingLevel,-94.13],[-182.81,kuixingLevel,-88.81],[-182.24,kuixingLevel,-74.21]],.209,7.7,85),
   promenade([[-194.6,kuixingLane+.12,-44.98],[-169.13,kuixingLane+.12,-44.56]],.211,11.65,113),
   ...[-1,1].map((s,i)=>promenade([terrace(s*2.57,8.65),terrace(s*15.56,8.65)],.361,4.2,213+i)),
   promenade([terrace(-14.55,13.89),terrace(14.55,13.89)],.176,6.44,225),
   promenade([gardenPoint(-7.63,10.611),gardenPoint(7.814,10.28)],.178,4.88,233),
   ...stalls.map(({i})=>({...promenade(kitchenRound(i),.024,2.76,351+i*7),vendor:true})),
   ...lobbyCircuits().map((route,i)=>promenade(route,.179,3.95,240+i)),
   {...promenade([along(-22,marketFloor,6.139),along(32.24,marketFloor,6.139)],.239,3.38,271),indoor:true},
   promenade([along(-17.8,balconyFloor,4.161),along(33.374,balconyFloor,4.161)],.238,6.73,304),
   promenade([along(-13.75,cityFloor,-21.132),along(22.06,cityFloor,-20.312),along(28.86,cityFloor,-18.17)],.229,5.88,305)
 ];
}
function place(c,dist,p){
 const back=dist>=c.half;
 let s=back?dist-c.half:dist;
 const arc=Math.max(0,s-c.length)/c.radius,dir=back?-1:1;
 s=back?Math.max(0,c.length-s):Math.min(c.length,s);
 const a=c.links;
 let lo=0,hi=a.length/7;
 while(lo+1<hi){
   const mid=(lo+hi)>>1;
   if(a[7*mid]<=s)lo=mid;
   else hi=mid;
 }
 const i=7*lo,at=a[i],x=a[i+1],y=a[i+2],z=a[i+3],u=a[i+4],v=a[i+5],slope=a[i+6];
 const ahead=s-at+dir*Math.sin(arc)*c.radius,side=dir*Math.cos(arc)*c.radius;
 p.x=x+u*ahead-v*side;p.y=y+ahead*slope;p.grade=slope*dir*Math.cos(arc);p.z=z+v*ahead+u*side;
 p.yaw=Math.atan2(u,v)+(back?Math.PI:0)+arc;
}
// The population is spread across two banks and a peninsula. Size
// the visible streams for the most crowded possible cell, including
// every path touching its range. No runtime resizing as the car moves.
function capacity(paths,reach){
 const bins=new Map();
 let max=0;
 for(const {x0,z0,x1,z1,count} of paths){
   const endX=Math.floor((x1+reach)/24),endZ=Math.floor((z1+reach)/24);
   for(let x=Math.floor((x0-reach)/24);x<=endX;x++){
     for(let z=Math.floor((z0-reach)/24);z<=endZ;z++){
       const key=x+1024*z,n=(bins.get(key)||0)+count;
       bins.set(key,n);max=Math.max(max,n);
     }
   }
 }
 return max;
}
export function buildPassers(scene,district){
 const probe={},activity=parkPeople(scene),paths=circuits(district).concat(activity.loops),p={};
 const material=new T.ShaderMaterial({uniforms:{dusk,day,lightDir:sun,gold,windTime,textureRG:streetPaint.aggregateMap},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 const {g,near}=figures(),max=capacity(paths,88),front=capacity(paths,28);
 const stream=(n=max)=>new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
 const waypoint=stream(),gait=stream(),nearPos=stream(front),nearGait=stream(front);
 g.setAttribute('waypoint',waypoint);g.setAttribute('gait',gait);
 const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;
 near.setAttribute('waypoint',nearPos);near.setAttribute('gait',nearGait);
 const detail=new T.Mesh(near,material);detail.frustumCulled=false;
 mesh.name='行人';detail.name='近景行人';
 scene.add(mesh,detail);
 const frustum=new T.Frustum(),projection=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),.54);
 // A soft shadow shared by all visible walkers. It uses their existing
 // transform buffer and is clipped by the real pavement on another level.
 const pad=new T.InstancedBufferGeometry();
 pad.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));
 pad.setIndex([0,1,2,0,2,3]);pad.setAttribute('waypoint',waypoint);pad.setAttribute('gait',gait);
 const stain=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
    ${stride}
    attribute vec4 waypoint,gait;
    varying vec2 local;
    flat varying vec4 contacts;
    void main(){
      float a=waypoint.w,c=cos(a),s=sin(a);
      float grade=(gait.z-floor(gait.z+.5))*8.;
      vec3 L=footstep(gait.x,-1.,gait.w>=16.),R=footstep(gait.x,1.,gait.w>=16.);
      contacts=vec4(L.xy,R.xy);
      local=position.xz*vec2(.534,.671);
      vec2 p=mat2(c,-s,s,c)*local*gait.y;
      vec3 x=waypoint.xyz+vec3(p.x,.0038+grade*local.y*gait.y,p.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(x,1.);
    }`,
   fragmentShader:`
    varying vec2 local;
    flat varying vec4 contacts;
    float shoe(float side,vec2 stridePos){
      vec2 p=(local-vec2(.111*side,stridePos.x+.05))/vec2(.126,.219);
      return exp2(-2.25*dot(p,p))*(1.-smoothstep(.0,.113,stridePos.y));
    }
    void main(){
      vec2 p=local*vec2(2.,1.68);
      float s=.317*max(0.,1.-dot(p,p))+.697*(shoe(-1.,contacts.xy)+shoe(1.,contacts.zw));
      gl_FragColor=vec4(.008,.006,.009,min(.884,s));
    }`
 });
 const shade=new T.Mesh(pad,stain);shade.frustumCulled=false;shade.userData.noReflection=true;scene.add(shade);
 function commit(stream,n){
   if(!n)return;
   stream.clearUpdateRanges();stream.addUpdateRange(0,n*4);stream.needsUpdate=true;
 }
 function update(camera,seconds){
   const {x,y,z}=camera.position;
   const ax=foot.x-x,az=foot.z-z,arm2=ax*ax+az*az;
   const tracking=foot.y>0&&arm2>.1;
   let close=0,far=0;
   const radius=Math.min(23,Math.max(10,camera.projectionMatrix.elements[5]*7.23));
   camera.updateMatrixWorld();
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const path of paths){
     if(x<path.x0-88||x>path.x1+88||z<path.z0-88||z>path.z1+88)continue;
     const {half,seed}=path;
     const speed=UNIT*(1.116+seed%9*.053);
     for(let i=0;i<path.count;i++){
       const k=(seed*1469+i*i*2671+i*7299)%9127;
       const a=(i+.7*(k%487)/487)*2*half/path.count;
       // Desynchronised strides and slowdowns, bounded to keep each
       // walker in their original stretch of pavement.
       const distance=a+seconds*speed+.333*Math.sin(.329*seconds+k)+.21*Math.sin(.212*seconds+seed);
       if(path.runner||path.rally){
         if(path.rally&&dusk.value<.5)continue;
         activity.move(p,i,seconds,path.runner);
       }else if(path.visitor){
          p.grade=0;p.x=path.x0;p.y=path.y;p.z=path.z0;
          p.yaw=path.yaw+.059*Math.sin(k+.531*seconds);
       }else if(path.vendor){
          const a=path.links,wiggle=Math.sin(.79*seconds+seed*11.8);
          const d=.117+.09*wiggle;
          p.grade=0;p.x=a[1]+a[4]*d;p.z=a[3]+a[5]*d;p.y=a[2];
          p.yaw=Math.atan2(-a[5],a[4])+wiggle*.34;
       }else place(path,distance%(2*half),p);
       // People on the wide plaza move to the outside of their line when
       // passing the viewer. Leave the narrow bridge walks unchanged.
       if(path.plaza&&Math.abs(y-p.y)<2.2){
         const ox=-Math.cos(p.yaw),oz=Math.sin(p.yaw);
         const across=(x-p.x)*ox+(z-p.z)*oz;
         const ahead=(x-p.x)*oz-(z-p.z)*ox;
         if(Math.abs(ahead)<3.7&&Math.abs(across)<1.26){
           const a=Math.min(1,Math.max(0,(3.7-Math.abs(ahead))*.42));
           const gap=a*a*(3.-2.*a)*(across>0?-1:1)*(1.26-Math.abs(across));
           p.x+=ox*gap;p.z+=oz*gap;
         }
       }
       if(path.shore){
         // Conform shoe contact and the heading of its shadow to the
         // rendered triangle. The sparse survey heights guide the route.
         p.y=district.soil.height(p.x,p.z,probe);
         if(!(p.y>.29))continue;
         p.grade=probe.dx*Math.sin(p.yaw)+probe.dz*Math.cos(p.yaw);
       }
       if(path.plaza){
          const dist=(p.x-square.x)**2+(p.z-square.z)**2;
          p.y=dist<13.187**2?square.level+.076:centralGrade(p.x,p.z)+.029;
       }
       const d=(x-p.x)**2+(y-p.y-.38)**2+(z-p.z)**2;
       if(d>86*86||d<.163)continue;
       // Keep the over-shoulder view clear when a pedestrian with an
       // umbrella goes between the camera and the player on a narrow path.
       if(tracking&&d<5.21&&Math.abs(p.y-foot.y)<.618){
         const along=((p.x-x)*ax+(p.z-z)*az)/arm2;
         const clearance=dusk.value<.5?.352:.21;
         if(along>-.036&&along<1.064&&(p.x-x-ax*along)**2+(p.z-z-az*along)**2<clearance**2)continue;
       }
       sphere.center.set(p.x,p.y+.386,p.z);
       if(!frustum.intersectsSphere(sphere))continue;
       if(Math.abs(p.y-carPosition.y)<.62&&Math.hypot(p.x-carPosition.x,p.z-carPosition.z)<.44)continue;
       if(foot.y>0&&Math.abs(p.y-foot.y)<.12&&Math.hypot(p.x-foot.x,p.z-foot.z)<.27)continue;
       const scale=path.rally?UNIT:UNIT*(.92+.021*(k%9));
       if(path.rally)activity.mask[i]=true;
       const fine=d<radius*radius;
       const count=fine?close++:far++;
       (fine?nearPos:waypoint).setXYZW(count,p.x,p.y+.003,p.z,p.yaw);
       (fine?nearGait:gait).setXYZW(count,path.rally?p.phase:path.runner?p.phase/(1.27*scale)*Math.PI*2:path.visitor?(seconds*(.718+.051*(k%8))+k)%6.2831853:
         path.vendor?seconds*4+seed:distance/(1.27*scale)*Math.PI*2,
         scale,k%7+Math.max(-2,Math.min(2,p.grade))*.125,path.rally?40+5*i:Math.floor(k/8)%7+(path.vendor?16:path.visitor?(path.indoor?32:24):path.indoor?8:0));
     }
   }
   activity.show(seconds,x,y,z);
   const count=close+far;
   near.instanceCount=close;detail.visible=!!close;
   g.instanceCount=far;mesh.visible=!!far;
   pad.instanceCount=count;shade.visible=!!count;
   if(close){
     waypoint.array.set(nearPos.array.subarray(0,close*4),far*4);
     gait.array.set(nearGait.array.subarray(0,close*4),far*4);
   }
   commit(waypoint,count);commit(gait,count);
   commit(nearPos,close);commit(nearGait,close);
 }
 return {mesh,detail,update};
}
