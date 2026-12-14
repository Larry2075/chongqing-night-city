import {pierClear} from './harbours.js';
import {bank as creekBank} from './gailan-shore.js';
import {onParkWay} from './park-grid.js';
import {dongClear} from './dong-plan.js';
import {bedClear} from './flower-stair.js';
import {civicDeck} from './plaza-plan.js';
import {theatreGarden} from './theatre-terrace.js';
import * as T from 'three';
import {inRailway} from './rail-crossings.js';
import {streetTrees} from './plantings.js';
import {nearestWalk} from './geography.js';
import {roadAt} from './scenic-roads.js';
import {streetClear} from './ground.js';
import {trails} from './offroad.js';
import {distanceToTile} from './tile-view.js';
import {day,sun} from './sun.js';
import {streetPaint} from './asphalt.js';
import {cellIndex} from './spatial.js';
import {releaseScratch} from './scratch.js';

function trailBounds({path}){
 const xs=path.map(p=>p[0]),zs=path.map(p=>p[1]);
 return {path,x0:Math.min(...xs)-8.4,x1:Math.max(...xs)+8.4,z0:Math.min(...zs)-8.4,z1:Math.max(...zs)+8.4};
}
function nearCourse(x,z,bounds){
 for(let j=0;j<bounds.length;j++){
   const route=bounds[j];
   if(x<route.x0||x>route.x1||z<route.z0||z>route.z1)continue;
   const a=route.path;
   for(let i=1;i<a.length;i++){
     const s=a[i-1][0],t=a[i-1][1],u=a[i][0]-s,v=a[i][1]-t;
     const k=Math.min(1,Math.max(0,((x-s)*u+(z-t)*v)/(u*u+v*v)));
     if((x-s-u*k)**2+(z-t-v*k)**2<8.4**2)return true;
   }
 }
 return false;
}
// Short stems, alternating limbs and a buttressed base. The far LOD draws
// only the trunk. Leaves continue using the city's shared canopy atlas.
function bark(){
 const v=[],index=[];
 function limb(x,y,z,r,u,h,w,b,n){
   const offset=v.length/3;
   for(let j=0;j<n;j++){
     const a=j*6.283185/n,c=Math.cos(a),s=Math.sin(a);
     v.push(x+c*r,y,z+s*r,u+c*b,h,w+s*b);
     const i=offset+2*j,k=offset+2*((j+1)%n);
     index.push(i,i+1,k,i+1,k+1,k);
   }
 }
 limb(0,-.221,0,.046,.011,.448,0,.022,6);
 limb(.011,.441,0,.022,-.016,.938,.04,.012,5);
 const trunk=index.length;
 for(let i=0;i<5;i++){
   const a=i*2.3996,c=Math.cos(a),s=Math.sin(a),r=.207+.039*(i%3);
   const h=.337+i*.083;
   limb(.009,h,0,.022,c*r,h+.299,s*r,.008,4);
   limb(c*r,h+.296,s*r,.011,c*(r+.105),h+.413,s*(r+.146),.004,3);
 }
 return {v:new T.Float32BufferAttribute(v,3),ix:new T.Uint16BufferAttribute(index,1),trunk};
}
function wood(){
 return new T.ShaderMaterial({
   uniforms:{day,sun,aggregateMap:streetPaint.aggregateMap},side:T.DoubleSide,
   vertexShader:`attribute vec4 stump;varying vec3 p;varying vec2 st;
     void main(){
       vec3 base=stump.xyz/vec3(28.,256.,20.);
       float t=fract(dot(base.xz,vec2(.311,.473)))*6.28;
       vec3 q=position;
       q.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*q.xz;
       p=base+q*stump.w/1024.;
       st=vec2(q.y,t);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`varying vec3 p;varying vec2 st;uniform float day;uniform vec3 sun;
     uniform sampler2D aggregateMap;
     void main(){
       vec3 n=normalize(cross(dFdx(p),dFdy(p)));
       vec2 uv=vec2((abs(n.x)>.6?p.z:p.x)*.497,p.y*.096);
       float stripe=texture2D(aggregateMap,uv).r;
       vec3 b=mix(vec3(.078,.066,.053),vec3(.206,.169,.113),stripe);
       b*=.709+.31*sin(st.y)+.31*max(0.,dot(n,sun))+.157*smoothstep(.05,.27,st.x);
       gl_FragColor=vec4(b*mix(.182,1.,day),1.);
     }`
 });
}
function trunkGrid(points,n){
 const bounds=new Int16Array(4*n);
 for(let k=0;k<4*n;k+=4){
   const x=points[k]/28,z=points[k+2]/20;
   bounds[k]=Math.floor((x-1.5)/13);bounds[k+1]=Math.floor((x+1.5)/13);
   bounds[k+2]=Math.floor((z-1.5)/13);bounds[k+3]=Math.floor((z+1.5)/13);
 }
 const grid=cellIndex(bounds,n,13);releaseScratch(bounds);
 return (x,y,z,r)=>{
   const b=grid.bin(x,z);
   for(let j=grid.offsets[b];j<grid.offsets[b+1];j++){
     const i=grid.ids[j]*4,dy=y-points[i+1]/256,h=points[i+3]/1024;
     if(dy<-.29||dy>.8*h)continue;
     if((x-points[i]/28)**2+(z-points[i+2]/20)**2<(r+h*.037)**2)return true;
   }
   return false;
 };
}
// Retain only the drawing parameters in each LOD callback. The spatial
// bins, seedlings and double-precision layout belong to construction.
function visibility(g,box,count,trunk,full){
 return (renderer,world,camera)=>{
   const d=distanceToTile(renderer,camera,box);
   g.instanceCount=d>267?0:count;g.setDrawRange(0,d>61?trunk:full);
 };
}
export function woodland(scene,district){
 const blocks=new Map(),trees=new Int16Array(4*23500);
 let used=0,seed=1747;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const probe=new T.Vector3(),soil={},query={},courses=trails.map(trailBounds);
 function plant(x,z,hill,bank,meander=false){
   if(theatreGarden(x,z)||civicDeck(x,z)||x>98&&x<124&&z>253&&z<280)return;
   x=Math.round(x*28)/28;z=Math.round(z*20)/20;
   const y=district.soil.height(x,z,soil);
   if(creekBank(x,z)<.827||!(y>1.37)||Math.hypot(soil.dx,soil.dz)>.988||nearCourse(x,z,courses))return;
   const cover=soil.cover;
   const mix=Math.sin(z*.121+x*.059)+.79*Math.cos(.083*x-z*.047)+.62*Math.sin(.4*x+.16*z);
   if(meander){
     // Leave intermittent openings on the lower slope for views across
     // the pool. Neither the bridges nor their piers are planting beds.
     const setback=creekBank(x,z);
     if(mix<-.733||setback>34||setback<2.22||setback<5.93&&mix<.811)return;
     if(x> -279&&x< -247&&z<1211&&z>1199)return;
   }else if(bank){
     if(y<2.56||mix<.092||x> -171&&x< -74&&z>190&&z<251||x> -165&&z>660&&Math.min(Math.abs(z-752),Math.abs(z-940),Math.abs(z-1066))<7.83)return;
   }else if(hill){
     if(y<18||mix+cover*1.93<-.404) return;
   }else if(cover<.31&&mix<.94||y<4.7)return;
   const radius=(hill?1.147:bank?.616:.921)+rand()**.76*(hill?1.392:1.18);
   if(!dongClear(x,z,1.55*radius)||!bedClear(x,z,radius*1.46))return;
   if(inRailway(x,z,y,y+2.82*radius+1.9,radius*1.256))return;
   const r=roadAt(x,z,-1,null,query);
   if(r&&r.bore<1.41&&r.distance<r.r.widthAt(r.at)*.5+1.376+radius*.83&&r.height>y-2.65&&r.height<y+8)return;
   if(!streetClear(x,z,y-.72,y+2.13+radius*2.58,radius+.72))return;
   const walk=nearestWalk(x,z,true);
   if(walk&&walk.distance<1.786+radius*.739)return;
   const h=1.35+radius*(1.065+.446*rand());
   if(district.blocked(x,y+.39,z,.68)||district.blocked(x,y+h,z,radius*.921))return;
   if(onParkWay(x,z,.61*radius)||!pierClear(x,z,1.41*radius))return;
   if(used+4>trees.length)throw Error('Woodland budget');
   const id=Math.floor(x/162)*1024+Math.floor(z/162);
   let block=blocks.get(id);
   if(!block)blocks.set(id,block={parts:[],box:new T.Box3()});
   trees[used]=x*28;trees[used+1]=Math.round(y*256);trees[used+2]=z*20;trees[used+3]=h*1024;
   block.parts.push(trees[used],trees[used+1],trees[used+2],trees[used+3]);used+=4;
   block.box.expandByPoint(probe.set(x,y,z));
   streetTrees.write(x,y+h*.925,z,radius,radius*(.698+.398*rand()),radius*(.797+.371*rand()));
   if((bank||rand()<.456)&&radius>1.17){
     const f=rand()*6.28;
     streetTrees.write(x+Math.sin(f)*radius*.612,y+h*.712,z+Math.cos(f)*radius*.615,
       radius*.738,radius*.681,radius*.754);
   }
   if((hill&&rand()>.65)||bank){
     const a=x+rand()-.5,b=z+rand()-.5,k=radius*.294;
     streetTrees.write(a,(district.soil.height(a,b)??y)+k*.6,b,k*1.11,k*.83,k);
   }
 }
 for(let i=-645;i<1070;i+=64)for(let j=-509;j<1400;j+=64){
   const hill=i>654&&j<528||i>868&&j<881;
   const bank=i<131&&i> -359&&j>112&&j<296||i> -248&&i< -43&&j>650&&j<1191;
   if(!hill&&!bank&&(i> -274&&i<429&&j> -299&&j<185||i>107&&i<602&&j> -498&&j< -125))continue;
   const step=hill?4.676:bank?5.74:10.96;
   for(let u=0;u+step<=64;u+=step)for(let v=0;v+step<=64;v+=step){
     const x=i+u+rand()*step,z=j+v+rand()*step;
     if(x>1066||z>1394)continue;
     plant(x,z,hill,bank);
   }
 }
 seed=301907;
 for(let i=-433;i< -172;i+=3.47)for(let j=1147;j<1271;j+=3.57){
   const x=i+.153+rand()*2.982,z=j+.217+rand()*2.973;
   if(creekBank(x,z)<2.21)continue;
   plant(x,z,false,true,true);
 }
 const {v,ix,trunk}=bark(),m=wood();
 for(const {parts,box} of blocks.values()){
   const g=new T.InstancedBufferGeometry();
   g.setAttribute('position',v);g.setIndex(ix);
   g.setAttribute('stump',new T.InstancedBufferAttribute(new Int16Array(parts),4));
   const count=g.instanceCount=parts.length/4;
   g.boundingSphere=box.expandByScalar(6).getBoundingSphere(new T.Sphere());
   const mesh=new T.Mesh(g,m);
   mesh.name='山林 · 香樟与黄葛树';mesh.userData.noMerge=true;
   mesh.onBeforeRender=visibility(g,box,count,trunk,ix.count);
   scene.add(mesh);
 }
 blocks.clear();
 district.forest(trunkGrid(trees.slice(0,used),used/4));
 releaseScratch(trees);
 return used/4;
}
