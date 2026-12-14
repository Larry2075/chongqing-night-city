import {seedArtery,shapeArtery} from './chaotian-cut.mjs';
import {seedDong,shapeDong} from './dong-cut.mjs';
import {shapeRing,seedRing} from './ring-cut.mjs';
import {seedApron} from '../src/tidal-plan.js';
import {seedTheatre,shapeTheatre,fitRiverPath} from './theatre-cut.mjs';
import {seedBasin,shapeBasin} from './gailan-cut.mjs';
import {seedPark,shapePark} from './park-cut.mjs';
import {seedBanks} from '../src/foreshore.js';
import {seedLanes} from '../src/hill-lanes.js';
import {section} from '../src/nanbin-bank.js';
// Offline adaptive TIN. Delaunator is a build dependency only. Shore vertices,
// road benches and walk boundaries seed the mesh before interior refinement.
import {cutAvenues} from './avenue-cut.mjs';
import {cutStreets} from './road-cut.mjs';
import {seedLandings,fitLandings,streetFit,cutJinshamen} from './bench-secondary.mjs';
import Delaunator from 'delaunator';
import {gzipSync} from 'node:zlib';
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {routes} from '../src/scenic-roads.js';
import {geo,terrainHeight,vegetation,inside,shoreSegments,bankDistance,nearestWalk} from '../src/geography.js';
import {jiabinZ,clifftopZ,lerp,rise} from '../src/bank.js';
import {riverwalks,lowerQuay} from '../src/river-route.js';
import {decodeTerrain} from '../src/terrain-tiles.js';
import {reliefGrid,inflate} from '../src/relief-codec.js';
import * as gardens from '../data/canopy.js';
import * as ranges from '../data/ranges.js';

const file=path=>new URL('../'+path,import.meta.url);
import {seedDuishan,shapeDuishan} from './duishan-cut.mjs';
import {fitGates,seedGates} from './rail-cut.mjs';
export async function terrainRevision(){
 const digest=createHash('sha256');
 for(const path of ['scripts/refine-terrain.mjs','data/canopy.js','scripts/gailan-cut.mjs','scripts/theatre-cut.mjs','src/theatre-plan.js','data/theatre-paths.js','data/gailan-basin.js','src/gailan-shore.js','src/chaotian-plan.js','src/shore-cut.js','scripts/chaotian-cut.mjs','scripts/dong-cut.mjs','src/dong-plan.js','src/fuxing-plan.js','scripts/ring-cut.mjs','src/ring-plan.js','data/ring-axes.js','scripts/rail-cut.mjs','src/metro-plan.js','scripts/duishan-cut.mjs','src/duishan-plan.js','src/rail-approach.js','scripts/bench-secondary.mjs','scripts/fit-flyovers.mjs','scripts/approach-grades.mjs','scripts/road-cut.mjs','scripts/avenue-cut.mjs','src/avenue-strips.js','src/grid-position.js','src/pavement.js','src/ramp-layout.js','data/flyovers.js','src/transport.js','src/structure-data.js','data/geography.js','data/relief.js','data/ranges.js',
   'data/transport-network.js','data/tunnel-axes.js','data/connectors.js','src/rope-route.js','src/scenic-roads.js','src/sidewalks.js','src/central-grade.js','src/spatial.js','src/terrain-tiles.js','scripts/park-cut.mjs','data/science-paths.js','data/park-paths.js','data/creek-paths.js','src/park-grid.js','src/foreshore.js','src/tidal-plan.js','src/geography.js','src/linjiang.js','src/hill-lanes.js','src/kuixing-route.js','src/bank.js','src/nanbin-bank.js','src/river-route.js','src/relief-codec.js','data/site-survey.js']){
   digest.update(await readFile(file(path)));
 }
 return digest.digest('hex').slice(0,16);
}
const dist=(x,z)=>Math.max(-650-x,x-1100,-520-z,z-1450);
const lands=Object.values(geo.lands);
const inLand=(x,z)=>lands.some(r=>inside(r,x,z));
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const region=reliefGrid(ranges);
const leaves=inflate(gardens.encoded);
if(leaves.length!==gardens.width*gardens.height)throw Error('Bad garden grid');
// The high nibble remains the ground contact and planting class.
// The low nibble formerly duplicated it. Use it to resolve small parks
// without influencing any road, building, tree collision or walk surface.
function lawn(x,z){
 const {x0,z0,width:w,height:h,step}=gardens;
 const u=(x-x0)/step,v=(z-z0)/step;
 if(u<0||u>=w-1||v<0||v>=h-1)return 0;
 const i=Math.floor(u),j=Math.floor(v),k=i+j*w;
 return lerp(lerp(leaves[k],leaves[k+1],u-i),lerp(leaves[k+w],leaves[k+w+1],u-i),v-j);
}
function groundCode(p){
 if(!p.lawn||p.c!==p.original||p.y<1.29)return p.c*17;
 const ground=Math.round(p.lawn*rise(1.29,3.41,p.y));
 return p.c*16+Math.max(p.c,ground);
}
function coord(v,lo,hi) {
 const end=86+(hi-lo)/10;
 if(v>=lo&&v<=hi)return 86+(v-lo)/10;
 const d=v<lo?lo-v:v-hi;
 const steps=d<=320?d/20:16+(d-320)/40;
 return v<lo?86-steps:end+steps;
}
function far(x,z,cover){
 const u=clamp(coord(x,-650,1100),0,ranges.width-1.000001);
 const v=clamp(coord(z,-520,1450),0,ranges.height-1.000001);
 const a=Math.floor(u),b=Math.floor(v),i=a+b*ranges.width;
 const val=j=>cover?(region[j]&15)/15:((region[j]>>4)*.25-70)*.35;
 const row=j=>lerp(val(j),val(j+1),u-a);
 return lerp(row(i),row(i+ranges.width),v-b);
}
const vertices=[],ids=new Set();
function add(x,z,coast=false){
 const edge=dist(x,z);
 // Snap coarse points only away from the survey. Keep the same grid at
 // mixed-LOD edges even where adjacent tiles choose different origins.
 const snap=edge>52?16:128;
 const X=Math.round(x*snap)/snap,Z=Math.round(z*snap)/snap;
 const k=(X*128)*2097152+Z*128;
 if(ids.has(k))return;
 ids.add(k);
 const u=clamp(X,-650+.0001,1100-.0001),v=clamp(Z,-520+.0001,1450-.0001);
 let y,plant=0;
 if(edge<38){
   const land=coast||inLand(u,v);
   y=land?terrainHeight(u,v):-.72;
   plant=land?vegetation(u,v):0;
   if(edge>0){
     const t=rise(0,38,edge);
     y=lerp(y,far(X,Z),t);plant=lerp(plant,far(X,Z,true),t);
   }
 }else{
   y=far(X,Z);plant=far(X,Z,true);
 }
 const c=Math.round(plant*15);
 vertices.push({x:X,z:Z,y:Math.round(y*snap)/snap,c,original:c,lawn:y>0?lawn(X,Z):0});
}

function seed(){
 seedLanes(add);
 seedGates(add);seedRing(add);seedArtery(add);
 seedDuishan(add);
 seedDong(add);
 seedLandings(add,terrainHeight);
 seedBanks(add,routes.north);
 seedPark(add);seedBasin(add);seedTheatre(add);
 seedApron(add);
 // The parking drive under Kuixing Square is a narrow cut. Preserve
 // the surface below the bridge even when upper floors hide the sky.
 for(let z=-82;z<=-42;z+=2.5)for(const x of [-204,-203.55,-201.72,-199.8,-199.45])add(x,z);
 for(let x=-233;x< -155;x+=2.26){
   const face=-46.07+(x+190)*.016;
   for(const z of [face-.5,face+.87,face+3.45])add(x,z);
 }

 for(let z=-520;z<=1450;z+=10)for(let x=-650;x<=1100;x+=10){
   if(bankDistance(x,z)<.95)continue;
   if(!inLand(x,z)&&dist(x,z)<-5&&bankDistance(x,z)>11)continue;
   add(x,z);
 }
 for(const {x,z,dx,dz} of shoreSegments){
   const park=x> -294&&x<15&&z>177&&z<242;
   const len=Math.hypot(dx,dz),n=Math.ceil(len/(park?1.36:4.9));
   const a=dz/len,b=-dx/len;
   const s=inLand(x+dx*.5+.1*a,z+dz*.5+.1*b)?1:-1;
   for(let j=0;j<=n;j++){
     const u=x+dx*j/n,v=z+dz*j/n;
     add(u,v,true);add(u-.74*s*a,v-.74*s*b);
     if(park&&j<n)add(u+.582*s*a,v+.582*s*b);
     if(j<n){add(u+2.2*s*a,v+2.2*s*b);add(u+7.1*s*a,v+7.1*s*b);}
   }
 }
 for(let s=4;s<=346;s+=2.8)for(const d of [3.27,5.01]){
   const {x,z}=section(s,d);add(x,z);
 }
 for(const p of [riverwalks.yuzhong,riverwalks.jiangbei,riverwalks.nanan,riverwalks.qiansimenLanding,
          riverwalks.plazaAccess,riverwalks.hongyaQuayAccess,riverwalks.eastSouthAccess,lowerQuay]){
  for(let i=1;i<p.length;i++){
   const [x,,z]=p[i-1],dx=p[i][0]-x,dz=p[i][2]-z,len=Math.hypot(dx,dz),n=Math.ceil(len/3.25);
   if(!len)continue;
   for(let j=0;j<=n;j++){
     const u=x+dx*j/n,v=z+dz*j/n;
     for(const l of [0,2.13,-2.13,4.25,-4.25,6.72,-6.72]){
       const a=u+dz/len*l,b=v-dx/len*l;
       if(inLand(a,b))add(a,b);
     }
   }
  }
 }
 for(const road of Object.values(routes)){
   // The side strips alone can leave a triangle spanning the steep cut
   // at a tunnel mouth. Seed transverse rows on both sides of each lip.
   if(Number.isFinite(road.entry))for(const end of [1,-1]){
     const lip=end===1?road.entry:road.exit;
     for(const ds of [-1.3,-.12,.27,1.4,3.3]){
       const s=lip+end*ds,w=road.widthAt(s)*.5+.58;
       for(let i=-4;i<=4;i++){
         const {x,z}=road.sample(s,w*i*.25);
         add(x,z);
       }
     }
   }
   // Tight mountain turns need a continuous shoulder inside the cut.
   // Without this, a triangle can span the verge from the hillside.
   if(road.link)for(let s=0;s<road.length;s+=1.26){
     for(const side of [-1,1]){
       const w=road.widthAt(s)*.5;
       const q=road.sample(s,side*(w+3.18));
       if(terrainHeight(q.x,q.z)<q.y+.36)continue;
       for(const l of [.10,.82]){
         const {x,z}=road.sample(s,side*(w+l));
         if(inLand(x,z))add(x,z);
       }
     }
   }
   // Additional break lines at the two steep turns above Minzu Road.
   if(road.loop){
     for(const [start,end] of [[142,149],[179,194],[337,397]])
     for(let s=start;s<=end;s+=.42)for(const side of [-1,1]){
       const {x,z}=road.sample(s,side*(road.widthAt(s)*.5+.97));
       add(x,z);
     }
   }
   for(let s=0;s<road.length;s+=road.loop?2.6:4.2){
     const q=road.sample(s);
     const mouth=Math.abs(Math.min(s-road.entry,road.exit-s))<22;
     if(!mouth&&(road.id==='arch'||(road.id==='crossing'&&(q.x< -395||q.x> -66))))continue;
     if(!inLand(q.x,q.z))continue;
     if(!mouth&&Math.abs(terrainHeight(q.x,q.z)-q.y)>1.4)continue;
     const w=road.widthAt(s)*.5+.61;
     for(const d of [w,-w,w+3.9,-w-3.9]){
       const {x,z}=road.sample(s,d);
       if(inLand(x,z))add(x,z);
     }
   }
 }
 for(let x=-120;x< -60;x+=1.71){
   const z=jiabinZ(x);
   for(const d of [5.45,6.47,7.08,8.53,9.92,11.17,12.56,13.14,15.6,16.92,18.46])add(x,z-d);
 }
 for(let x=-201;x<=105;x+=2.65){
   const top=clifftopZ(x),bottom=jiabinZ(x);
   for(const z of [top-10,top-2,top,lerp(top,bottom-.5,.23),lerp(top,bottom-4.5,.5),
     lerp(top,bottom-4.5,.79),bottom-5.25,bottom-3,bottom+3.9,bottom+5.3,bottom+6.8,bottom+9]){
     if(inLand(x,z))add(x,z);
   }
 }
 for(let j=0;j<ranges.height;j++)for(let i=0;i<ranges.width;i++){
   const axis=(k,lo,hi)=>{
    if(k<86)return lo-(k>=70?(86-k)*20:320+(70-k)*40);
    const end=86+(hi-lo)/10;
    return k>end?hi+(k<=end+16?(k-end)*20:320+(k-end-16)*40):lo+(k-86)*10;
   };
   const x=axis(i,-650,1100),z=axis(j,-520,1450),d=dist(x,z);
   if(d<=0)continue;
   const spacing=d<=100?20:d<=430?40:80;
   if((x+650)%spacing!==0&&(x-1100)%spacing!==0)continue;
   if((z+520)%spacing!==0&&(z-1450)%spacing!==0)continue;
   if(d>430&&((i%2||j%2)&&d>1410))continue;
   add(x,z);
 }
 // Outer limits on all sides. A coarse rim remains fully hidden by distance fog.
 for(let x=-3770;x<=4220;x+=100)for(const z of [-3640,4570])add(x,z);
 for(let z=-3640;z<=4570;z+=100)for(const x of [-3770,4220])add(x,z);
}
function triangulate(){
 return Delaunator.from(vertices,v=>v.x,v=>v.z).triangles;
}
function refine(tris,round){
 const initial=vertices.length;
 for(let i=0;i<tris.length;i+=3){
  const a=vertices[tris[i]],b=vertices[tris[i+1]],c=vertices[tris[i+2]];
  const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3;
  const d=dist(x,z),est=(a.y+b.y+c.y)/3;
  if(d>40){
   if(round||d>1550)continue;
   if(Math.abs(est-far(x,z))>(d<420?3.1:5.25))add(x,z);
   continue;
  }
  if(d>-.01||Math.min(a.y,b.y,c.y)<0)continue;
  const near=nearestWalk(x,z,true)?.distance??1000;
  const urban=x>-172&&x<128&&z>-74&&z<70;
  if(round>=2&&near>7&&!urban)continue;
  const bank=bankDistance(x,z);
  if(bank<.16)continue;
  const error=Math.abs(terrainHeight(x,z)-est);
  const beach=(x> -280&&x<110&&z>190&&z<235||x< -65&&x> -150&&z>705&&z<1140)&&est<5.1;
  const target=beach?.107:near<2.6?.047:near<6.5?.19:urban?.126:bank<22?.38:.62;
  if(error>target&&Math.min((x-a.x)**2+(z-a.z)**2,(x-b.x)**2+(z-b.z)**2,(x-c.x)**2+(z-c.z)**2)>.114){
    if(bank<5&&!inLand(x,z))continue;
    add(x,z);
  }
 }
 console.log('TIN refinement',round,vertices.length-initial);
 return vertices.length>initial;
}
// Place nearby faces together so vertex deltas and edge references stay
// short. Morton order only permutes triangles. Rotations preserve winding.
function partition(v){
 v&=65535;
 v=(v|v<<8)&0x00ff00ff;v=(v|v<<4)&0x0f0f0f0f;
 v=(v|v<<2)&0x33333333;return (v|v<<1)&0x55555555;
}
function packFaces({faces,resolution}){
 const points=[],indices=[],refs=[],tags=[],index=new Map(),edges=new Map();
 faces.sort((a,b)=>a.key-b.key);
 for(const {tri} of faces){
   const base=indices.length;
   let first=0,edge=Infinity;
   for(let j=0;j<3;j++){
     const a=index.get(tri[j]),b=index.get(tri[(j+1)%3]);
     if(a===undefined||b===undefined)continue;
     const d=base-edges.get(b*65536+a);
     if(d<edge){first=j;edge=d;}
   }
   // A shared edge supplies the first two vertices. The third is either
   // a new vertex (0) or a backward distance in the local vertex array.
   const shared=edge<=120;
   for(let j=0;j<3;j++){
     const p=tri[(first+j)%3];
     const age=index.has(p)?points.length-index.get(p):0;
     if(!age){index.set(p,points.length);points.push(p);}
     if(!shared)refs.push(age);
     else if(j===2){
       if(edge<=11&&age<10)tags.push(edge*10+age);
       else {tags.push(120+edge);refs.push(age);}
     }
     indices.push(index.get(p));
   }
   if(!shared)tags.push(0);
   for(let j=0;j<3;j++)edges.set(indices[base+j]*65536+indices[base+(j+1)%3],base+j);
 }
 return {points,indices,refs,tags,resolution};
}
function tiles(tris){
 const bins=new Map();
 for(let i=0;i<tris.length;i+=3){
   const a=vertices[tris[i]],b=vertices[tris[i+1]],c=vertices[tris[i+2]];
   if(Math.max(a.y,b.y,c.y)<-.04)continue;
   const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3;
   const wide=Math.min(dist(a.x,a.z),dist(b.x,b.z),dist(c.x,c.z))>52;
   const span=wide?1510:346,k=Math.floor(x/span)+65536*Math.floor(z/span)+(wide?1e8:0);
   let bin=bins.get(k);
   if(!bin)bins.set(k,bin={faces:[],resolution:wide?16:128});
   const local=t=>partition(Math.round(t*bin.resolution)+32768);
   bin.faces.push({tri:[a,b,c],key:(local(x)|(local(z)<<1))>>>0});
 }
 return [...bins.values()].map(packFaces);
}

async function buildMesh(){
 seed();
 let tris=triangulate();
 for(let round=0;round<5;round++){
   if(!refine(tris,round))break;
   tris=triangulate();
 }
 shapeBasin(vertices);shapeTheatre(vertices);shapePark(vertices);fitRiverPath(vertices);
 fitGates(vertices);
 shapeDuishan(vertices);shapeRing(vertices);
 streetFit(vertices,tris);
 fitLandings(vertices);cutJinshamen(vertices);
 shapeDong(vertices);shapeArtery(vertices);
 console.log('Secondary road footprints',cutStreets(vertices,tris));
 console.log('Road and footway footprints',cutAvenues(vertices,tris));
 // Group like symbols across tiles for DEFLATE, keeping only seven
 // cursors in the streaming decoder. No duplicate point or index buffers.
 const streams=Array.from({length:7},()=>[]),header=[],batches=tiles(tris);
 let packet=header;
 const write=v=>unsigned(((v<<1)^(v>>31))>>>0);
 function unsigned(n){
   while(n>127){packet.push(128|(n&127));n>>>=7}
   packet.push(n);
 }
 write(batches.length);
 let total=0;
 for(const {points,indices,resolution,refs,tags} of batches){
   const axes=['x','y','z'];
   const center=axes.map(key=>{
     const values=points.map(p=>p[key]);
     return Math.round((Math.min(...values)+Math.max(...values))*.5);
   });
   if(points.length>=65535)throw Error('Too many points');
   packet=streams[0];center.forEach(write);write(resolution);write(points.length);write(indices.length);
   for(const [axis,key] of axes.entries()){
     packet=streams[1+axis];
     let prev=0;
     for(const p of points){
       const value=(p[key]-center[axis])*resolution;
       if(!Number.isInteger(value)||Math.abs(value)>32767)throw Error('Tile scale mismatch '+value);
       write(value-prev);prev=value;
     }
   }
   for(const p of points)streams[4].push(groundCode(p));
   for(const tag of tags)streams[5].push(tag);
   packet=streams[6];
   for(const ref of refs)unsigned(ref);
   total+=indices.length/3;
 }
 packet=header;
 for(const s of streams)unsigned(s.length);
 const raw=Buffer.concat([header,...streams].map(s=>Buffer.from(s)));
 let n=0;
 for(const {positions,indices,center,scale,cover} of decodeTerrain(raw)){
   const batch=batches[n++];
   if(indices.some((k,i)=>k!==batch.indices[i])||batch.points.some((p,i)=>
     groundCode(p)!==cover[i]||(cover[i]>>4)!==p.c||(cover[i]&15)<p.c||[p.x,p.y,p.z].some((v,j)=>v!==positions[3*i+j]*scale+center[j])))throw Error('Relief round trip failed');
 }
 if(n!==batches.length)throw Error('Terrain tile count mismatch');
 const gz=gzipSync(raw,{level:9});
 const revision=await terrainRevision();
 await writeFile(file('data/surface.js'),'// Generated with npm run mesh. Source attribution in THIRD_PARTY_NOTICES.md.\n'+
  'export const revision="'+revision+'",triangles='+total+';\nexport const packet="'+gz.toString('base64')+'";\nexport function discardTerrain(){}\n');
 console.log({revision,points:vertices.length,triangles:total,batches:batches.length,packed:gz.length});
}
if(process.argv[1]===new URL(import.meta.url).pathname||process.argv[1]===decodeURI(new URL(import.meta.url).pathname))await buildMesh();
