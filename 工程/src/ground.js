import {theatreDrive} from './theatre-lot.js';
import {submerged} from './gailan-shore.js';
import {insideRing,ringWall} from './ring-contact.js';
import {verge,rail,kerb} from './sidewalks.js';
import {mouth} from './ramp-layout.js';
import {joining,routes,roadAt,streetName,westJunction,qianStation,northStation,squareStation,dongJoint} from './scenic-roads.js';
import {cellIndex} from './spatial.js';
import {releaseScratch} from './scratch.js';
import {terrainHeight,inside,geo,bankDistance} from './geography.js';
import {UNIT,EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';

export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const metres=(dx,dz,dy=0)=>Math.hypot(dx*EAST_SCALE,dz*NORTH_SCALE,dy)/UNIT;
export const mainRoads=Object.values(routes);
export const starts=[
 {id:'qian',title:'千厮门大桥',r:'crossing',s:qianStation+86,side:1.85},
 {id:'hongya',title:'洪崖洞',r:'peninsula',s:630,side:1.80},
 {id:'central',title:'解放碑',r:'central',s:440,side:.55},
 {id:'bay',title:'江北城',r:'crossing',s:westJunction-82,side:2.28},
 {id:'south',title:'南滨路',r:'south',s:278,side:1.55},
 {id:'arch',title:'朝天门大桥',r:'arch',s:105,side:2.11},
 {id:'east',title:'东水门大桥',r:'crossing',s:qianStation+805,side:1.82,dir:-1},
 {id:'north',title:'北滨二路',r:'north',s:northStation+146,side:1.64},
 {id:'huang',title:'黄花园大桥',r:'crossing',s:90,side:2.65},
 {id:'marina',title:'长江滨江路',r:'peninsula',s:1414,side:1.68,dir:-1},
 {id:'jianggai',title:'溉澜溪站',r:'jianggai',s:409,side:1.928},
 {id:'xinhua',title:'新华路',r:'xinhua',s:35,side:.617},
 {id:'qingyun',title:'聚贤街',r:'qingyun',s:44,side:.557},
 {id:'minzu',title:'民族路',r:'minzu',s:11,side:.54}
];
export function spawnPoint(id='qian',station,offset,sign){
  const b=starts.find(k=>k.id===id)||(routes[id]?.link?{id,r:id,side:.60,s:10}:starts[0]),r=routes[b.r],dir=sign||b.dir||1;
  const s=clamp(station??b.s,1,r.length-1),off=offset??(r.oneWay?0:b.side*dir);
  const p=r.sample(s,off);
  p.heading=angle(p.heading+(dir<0?Math.PI:0));p.pitch*=dir;
  return {...p,road:r,s,dir,side:off*dir,id:b.id,y:p.y+.031};
}

// Record only segments which reached the road renderer. Keep an independent
// vertical coordinate for every point, including underpasses. A nearly
// straight run of triangles can share one pair of endpoints.
const labels=[],table=new Map(),riverSpans=[];
const blockSize=14,border=4.1;
let lastRoad,lastEnd,x,y,z,dx,dy,dz,length,radius,count=0;
let bins,lines,ids,radii,boxes;
function grow(array,type,n){
 const next=new type(n);
 if(array){next.set(array);releaseScratch(array);}
 return next;
}
function saveLine(){
 if(!lastRoad)return;
 if(!count||count===ids.length){
   const n=count?2*count:4096;
   lines=grow(lines,Int16Array,6*n);ids=grow(ids,Uint16Array,n);
   radii=grow(radii,Uint8Array,n);boxes=grow(boxes,Int16Array,4*n);
 }
 const i=count++,k=6*i,b=4*i;
 // Quantisation errors stay below 5 cm in plan, 6 mm vertically.
 lines[k]=Math.round(x*28);lines[k+1]=Math.round(z*20);
 lines[k+2]=Math.round(y*256);
 lines[k+3]=Math.round((x+dx)*28);lines[k+4]=Math.round((z+dz)*20);
 lines[k+5]=Math.round((y+dy)*256);
 const label=lastRoad.name||'支路';
 if(!table.has(label)){table.set(label,labels.length);labels.push(label)}
 ids[i]=table.get(label);
 if(lastRoad.passage!=null){
    const range=riverSpans[lastRoad.passage]??=[k,k];
    range[1]=k;
 }
 radii[i]=Math.round(radius*40);
 boxes[b]=Math.floor((x+Math.min(0,dx)-border)/blockSize);
 boxes[b+1]=Math.floor((x+Math.max(0,dx)+border)/blockSize);
 boxes[b+2]=Math.floor((z+Math.min(0,dz)-border)/blockSize);
 boxes[b+3]=Math.floor((z+Math.max(0,dz)+border)/blockSize);
}
export function addStreet(road,a,b,width,span){
 const u=b[0]-a[0],v=b[2]-a[2],w=b[1]-a[1];
 const d=span??Math.sqrt(u*u+v*v);if(d<.005)return;
 if(lastRoad===road&&lastEnd===a&&length+d<12&&
    Math.abs(dx*v-dz*u)<.002*length*d&&Math.abs(dy/length-w/d)<.009){
   length+=d;dx+=u;dz+=v;dy+=w;lastEnd=b;
   return;
 }
 saveLine();
 lastRoad=road;lastEnd=b;
 x=a[0];y=a[1];z=a[2];dx=u;dz=v;dy=w;length=d;radius=width*.5;
}
function crop(a,n){
 if(a.length===n)return a;
 const v=a.slice(0,n);releaseScratch(a);return v;
}
export function packStreets(){
 if(bins)return streetSize();
 saveLine();lastRoad=lastEnd=null;
 bins=cellIndex(boxes,count,blockSize);
 releaseScratch(boxes);boxes=null;table.clear();
 lines=crop(lines,count*6);ids=crop(ids,count);radii=crop(radii,count);
 return streetSize();
}
function streetSize(){
 return {count,bytes:lines.byteLength+ids.byteLength+radii.byteLength+bins.offsets.byteLength+bins.ids.byteLength};
}
// Reuse the compact tyre contacts for the underground map overlay.
export function tracePassage(c,index){
 if(!riverSpans[index])return;
 const [a,b]=riverSpans[index];
 c.moveTo(lines[a]/28,lines[a+1]/20);
 for(let k=a;k<=b;k+=6)c.lineTo(lines[k+3]/28,lines[k+4]/20);
}
export function eachStreet(visit){
 if(!bins)return;
 for(let i=0;i<count;i++){
   const k=i*6;
   visit(lines[k]/28,lines[k+1]/20,lines[k+2]/256,lines[k+3]/28,lines[k+4]/20,lines[k+5]/256,
     radii[i]/40,labels[ids[i]],i);
 }
}
// Draw only the way segments in view. Use the same bins as the tyre
// queries. One bit per segment removes duplicates and replays streets
// in the original order, including boundaries shared by two cells.
let mapBits;
export function mapStreets(c,x,z,r){
 if(!bins)return;
 if(!r){
   for(let k=0;k<lines.length;k+=6){
     c.moveTo(lines[k]/28,lines[k+1]/20);
     c.lineTo(lines[k+3]/28,lines[k+4]/20);
   }
   return;
 }
 const x0=Math.floor((x-r)/blockSize),x1=Math.floor((x+r)/blockSize);
 const z0=Math.floor((z-r)/blockSize),z1=Math.floor((z+r)/blockSize);
 const {bin,offsets,ids}=bins;
 const words=mapBits??=new Uint32Array((count+31)>>>5);
 for(let i=z0;i<=z1;i++){
   for(let j=x0;j<=x1;j++){
     const b=bin(j*blockSize,i*blockSize);
     for(let p=offsets[b];p<offsets[b+1];p++){
       const id=ids[p];
       words[id>>>5]|=1<<(id&31);
     }
   }
 }
 for(let i=0;i<words.length;i++){
   let bits=words[i];if(!bits)continue;
   words[i]=0;
   do{
     const k=((i<<5)+31-Math.clz32(bits&-bits))*6;
     const ax=lines[k]/28,az=lines[k+1]/20;
     if(Math.abs(ax-x)<=r&&Math.abs(az-z)<=r){
       if(typeof c==='function')c(ax,az,lines[k+2]/256,lines[k+3]/28,lines[k+4]/20,lines[k+5]/256,radii[k/6]/40);
       else{c.moveTo(ax,az);c.lineTo(lines[k+3]/28,lines[k+4]/20);}
     }
     bits&=bits-1;
   }while(bits);
 }
}
// When a small street crosses a slope, connect its outermost strip
// to the terrain. Do not bridge height differences at viaducts or drop-offs.
export const skirt=.948;
export function shoulder(y,h,d){
 if(h==null||h<.29||y-h>.62||y-h<-.27)return;
 const t=clamp(d/skirt,0,1);
 return y+(h-y)*t;
}
// Unlike a wheel, a tree has to clear *every* overlapping deck.
export function streetClear(x,z,low,high,margin){
 if(!bins)return true;
 const k=bins.bin(x,z);
 for(let j=bins.offsets[k];j<bins.offsets[k+1];j++){
   const i=bins.ids[j],o=i*6,ax=lines[o]/28,az=lines[o+1]/20;
   const dx=lines[o+3]/28-ax,dz=lines[o+4]/20-az;
   const r=radii[i]/40+margin,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
   if((x-ax-dx*t)**2+(z-az-dz*t)**2>=r*r)continue;
   const h=(lines[o+2]*(1-t)+lines[o+5]*t)/256;
   if(h>=low&&h<=high)return false;
 }
 return true;
}
export function secondary(x,z,y,margin=.14,step=Infinity){
 if(!bins)return;
 const k=bins.bin(x,z);
 let best=1e6,index=-1,h=0,offset=0;
 for(let j=bins.offsets[k];j<bins.offsets[k+1];j++){
   const i=bins.ids[j],o=i*6,ax=lines[o]/28,az=lines[o+1]/20;
   const dx=lines[o+3]/28-ax,dz=lines[o+4]/20-az;
   const r=radii[i]/40,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
   const dist=(x-ax-dx*t)**2+(z-az-dz*t)**2;
   if(dist>(r+margin)**2)continue;
   const height=(lines[o+2]*(1-t)+lines[o+5]*t)/256;
   // If the tyre is falling down a grade, the last endpoint happens
   // to have almost the same height. A uniform, strong vertical weight
   // can pin a car there until the next segment is a full step down.
   // Prefer plan distance locally, retain vertical separation at flyovers.
   const dy=Math.abs(height-y),fall=Math.max(0,dy-.24);
   // Endpoints of adjacent streets overlap in plan. Never let one on
   // the wrong level hide a deck the tyre is already in contact with.
   const d=dist/(r*r+.001)+.68*dy*dy+7.3*fall*fall+
     (Math.abs(height+.006-y)>step?4:0);
   if(d<best){best=d;index=i;h=height;offset=Math.sqrt(dist);}
 }
 if(index<0)return;
 return {name:labels[ids[index]],radius:radii[index]/40,distance:offset,height:h,id:index};
}

export function primary(x,z,y,prefer=null){
 let hit=roadAt(x,z,y);
 if(prefer&&hit?.r!==prefer){
    const pre=roadAt(x,z,y,prefer);
    if(pre&&pre.distance<prefer.widthAt(pre.at)*.5+.03&&Math.abs(pre.height-y)<.284){
       let past=false;
       if(!prefer.loop&&(pre.at<.021||pre.at>prefer.length-.021)){
         const q=prefer.sample(pre.at);
         past=((x-q.x)*q.fx+(z-q.z)*q.fz)*(pre.at<.021?-1:1)>.074;
       }
       if(!past)hit=pre;
    }
 }
 if(!hit)return;
 // At a T junction the secondary centreline may win by centimetres
 // while its entire lane is narrower than the through carriageway.
 const split=hit.r===routes.qianUp||hit.r===routes.cangWest?23:10;
 if(hit.distance>hit.r.widthAt(hit.at)*.5&&joining(hit.r,hit.at,split)){
   for(const {other,at} of hit.r.junctions){
     if(Math.abs(at-hit.at)>split)continue;
     const also=roadAt(x,z,y,other);
     if(also&&also.distance<other.widthAt(also.at)*.5+.049&&Math.abs(also.height-y)<.268){
       hit=also;break;
     }
   }
 }
 const {r,at:s,height:h}=hit;
 const width=r.widthAt(s)*.5;
 if(hit.distance>width+3.6)return;
 const q=r.sample(s);
 const off=(x-q.x)*q.fz-(z-q.z)*q.fx;
 const d=Math.hypot(x-q.x,z-q.z);
 const bridge=r.id==='tenglong'&&s<94||r.id==='arch'||(r.id==='crossing'&&(s<417||s>qianStation-21&&z>10||s>dongJoint));
 return {road:r,s,side:off,distance:d,width,h:h+.030,q,bridge,bore:hit.bore,tunnel:hit.bore>=0};
}

export function groundModel(district){
 const heights=[],soil={};
 const maxBounds=(x,z)=>x>=-653&&x<=1104&&z>=-524&&z<=1454;
 function level(x,z,from,walk=false,step=.205){
   if(!maxBounds(x,z))return;
   if(z>272&&z<275&&x>78&&x<83){
     const ramp=theatreDrive(x,z);
     if(ramp!=null&&Math.abs(ramp-from)<=step)return ramp;
   }
   const tunnel=insideRing(x,z,from,Math.min(step+.01,.56));
   if(tunnel!=null&&Math.abs(tunnel+.006-from)<=step)return tunnel+.006;
   const a=primary(x,z,from);
   if(a&&Math.abs(a.h-from)<=step+.062){
     const off=a.distance-a.width;
     if(walk&&off>0&&(a.road===routes.cangbai&&a.s<9||a.road===routes.longmen&&a.s<9)){
       const path=district.raisedPath(x,z,from,step);
       if(path!=null)return path;
     }
     const span=off>0&&!a.bridge?verge(a.road,a.s,Math.sign(a.side)):0;
     // From below or above a sloping sidewalk, stay on the actual
     // carriageway that supports this wheel. A different level within
     // the long fore/aft collision probe is not an obstacle.
     if(Math.abs(a.h-from)>.152){
       const lane=secondary(x,z,from,0,.133);
       if(lane&&Math.abs(lane.height+.006-from)<=Math.min(step,.133))return lane.height+.006;
     }
     if(off>0&&a.road===routes.crossing&&mouth(a.s,a.q,a.side)){
       const lane=secondary(x,z,from,0);
       if(lane&&lane.distance<=lane.radius&&Math.abs(lane.height+.006-from)<=step)return lane.height+.006;
     }
     // The paved verge is a surface, not a collision wall. A tyre can
     // mount a lowered kerb. Only the rail at its far edge is solid.
     // The twin cable decks have independent outboard walks. Resolve
     // them against the rendered paths below, including all four forks.
     const cable=a.bridge&&a.road===routes.crossing&&a.s>qianStation-21;
     if(off<=(span?span-(walk?.038:.009):walk?(cable?.076:a.bridge?.768:.246):.049)){
       const amount=walk?1:clamp((off+.026)/.088,0,1);
       const h=a.h+(off>0?(span?(kerb(a.road,a.s,Math.sign(a.side))-.03)*amount:walk?(cable?.007:.046):0):0);
       if(Math.abs(h-from)<=step)return h;
     }
   }
   const b=secondary(x,z,from,skirt,step);
   if(b&&(!walk||!a||a.distance>a.width||Math.abs(a.h-from)>step)){
     const d=b.distance-b.radius;
     if(walk&&d>-.081){
       const path=district.raisedPath(x,z,from,step);
       if(path!=null)return path;
     }
     if(d<=0&&Math.abs(b.height+.006-from)<=step)return b.height+.006;
     if(d>0){
       const h=shoulder(b.height,district.soil?.height(x,z),d);
       if(h!=null&&Math.abs(h-from)<=step)return h+.006;
     }
   }
   let h,delta=Infinity;
   for(const f of district.floors(x,z,heights)){
     const d=Math.abs(f-from);
     if(d<=step&&d<delta&&f>.29){delta=d;h=f;}
   }
   return h;
 }
 function info(x,z,y,prefer=null){
   if(z<0&&x<118&&y<25){
     const out={};
     if(insideRing(x,z,y,.425,out)!=null){
       out.paved=out.tunnel=true;out.bore=3;
       return out;
     }
   }
   const a=primary(x,z,y,prefer);
   if(a&&a.distance<a.width+.42&&Math.abs(y-a.h)<.62)
     return {...a,name:streetName(a.road,a.s),paved:true};
   const b=secondary(x,z,y,.25);
   if(b&&Math.abs(y-b.height)<.74){
     const k=b.id*6;
     const tunnel=b.name.startsWith('对山立交')||b.name.startsWith('朝天门隧道 ·')||b.name==='五四路 · 国泰广场下穿段';
     return {name:b.name,paved:true,h:b.height,distance:b.distance,radius:b.radius,tunnel,bore:tunnel?3:-1,
       heading:Math.atan2((lines[k+3]-lines[k])/28,(lines[k+4]-lines[k+1])/20)};
   }
   if(x>49&&x<85&&z>263&&z<275&&Math.abs(y-10.871)<.194)
     return {name:'大剧院停车场',paved:true,h:y};
   const area=inside(geo.lands.peninsula,x,z)?'渝中半岛':inside(geo.lands.jiangbei,x,z)?'江北区':'南岸区';
   const height=district.soil?.height(x,z,soil);
   if(height==null||Math.abs(height-y)>.166)return {name:area,paved:false,h:y};
   const shoal=y<5.83&&bankDistance(x,z)<37;
   const grass=soil.cover>.26||shoal&&y>2.28||x>730&&y>41;
   const type=grass?2:shoal?3:1;
   const name=shoal&&z>172&&z<293&&x<154?'江北嘴江滩':shoal&&z>648&&x<0?'北滨江滩':
     x>710&&y>39?'南山':area;
   return {name,paved:false,h:y,type,grade:Math.hypot(soil.dx,soil.dz)};
 }
 function solid(x,y,z,r){
   return ringWall(x,z,y,r)||district.blocked(x,y,z,r);
 }
 function stand(x,y,z,walk=true,step=.61){
   const f=level(x,z,y,walk,step);
   return f!=null&&!solid(x,f+.38,z,walk?.098:.306)?f:undefined;
 }
 function camera(x,y,z){
   if(submerged(x,z,y-.08)||ringWall(x,z,y,.135))return true;
   const h=insideRing(x,z,y-.831,.947);
   if(h!=null)return y>h+1.479||y<h+.072;
   const p=primary(x,z,y);
   if(p?.tunnel&&y>=p.h&&y<p.h+2.4)return p.distance>p.width-.18;
   if(x>131&&x<282&&z> -104&&z<44&&y>6.53&&y<16){
     const lane=secondary(x,z,y-.87,.226);
     if(lane?.name.startsWith('朝天门隧道 ·')&&y>=lane.height&&y<lane.height+2.29){
        const w=lane.distance;
        return w>1.213||y>lane.height+1.916-.577*w*w;
     }
   }
   if(z>864&&z<897&&x< -194&&x> -324){
     const lane=secondary(x,z,y-.89,.04);
     if(lane?.name.startsWith('对山立交')&&y>lane.height&&y<lane.height+2.12)
       return lane.distance>.856||y>lane.height+1.79-.395*clamp((lane.distance-.56)*3.3,0,1);
   }
   return !maxBounds(x,z)||district.blocked(x,y,z,.087,true);
 }
 function legal(x,y,z,yaw,bike=false){
   const p=primary(x,z,y);
   if(p&&Math.abs(p.h-y)<.52&&p.distance<p.width+2.44&&
      !(p.road===routes.crossing&&p.tunnel&&p.side>1.95&&
        (insideRing(x,z,y,.283)!=null||p.side<p.width+.025&&
         (p.s>1127.71&&p.s<1140.05||p.s>1181.47&&p.s<1193.2)))){

     const {road,s,side,width,distance,tunnel,bridge,q}=p;
     const cross=Math.abs(Math.sin(yaw-q.heading)),w=bike?.144+.215*cross:.333+.413*cross;
     if(road.oneWay&&s>16&&s<81&&distance>width-w+.063)return false;
     const east=road===routes.tenglong&&s<94;
     if((east||road===routes.arch&&s>road.length-6)&&distance<w+.062)return false;
     if(joining(road,s,5.55)&&distance<=width+.095&&!tunnel)return true;
     if(distance>width-w-.16&&(road===routes.crossing&&mouth(s,q,side)||east&&side>0&&s>51.1)){
       // Require a second *actual* deck at this height before opening
       // the side. An underpass on the same map point is not an exit.
       const lane=secondary(x,z,y,0);
       if(lane&&Math.abs(lane.height+.006-y)<.136&&lane.distance<lane.radius-(bike?.119:.264))
         return !solid(x,y+.28,z,bike?.126:.291);
     }
     if(bridge&&road===routes.crossing&&side<0&&s>=1076&&s<=1104&&distance>=width-w-.09){
       const lane=roadAt(x,z,y,routes.qianUp);
       if(lane&&lane.distance<.81-w*.672&&Math.abs(lane.height-y)<.153)return true;
     }
     if(tunnel||bridge){
       if(distance>w+width+1&&!tunnel)return false;
       if(distance>width-w+.021)return false;
       if(road===routes.crossing&&Math.abs(side)<w+.072&&s>qianStation-15&&s<road.length-1)return false;
       if(road===routes.arch&&Math.abs(side)<w+.038)return false;
       if(tunnel&&Math.abs(side)<w+.075)return false;
       return true;
     }
     if(distance<width-.21)return true;
     const sign=Math.sign(side),edge=verge(road,s,sign);
     if(edge&&rail(road,s,sign)&&Math.abs(distance-width-edge+.031)<w+.041)return false;
   }
   const fx=Math.sin(yaw),fz=Math.cos(yaw);
   for(const sign of [-1,0,1]){
     const span=sign*(bike?.231:.521),xx=x+fx*span,zz=z+fz*span;
     if(solid(xx,y+.277,zz,bike?.133:.292))return false;
     if(!sign)continue;
     const h=level(xx,zz,y,false,bike?.216:.419);
     if(h==null||Math.abs(h-y)>(bike?.19:.382))return false;
   }
   return true;
 }
 return {district,level,info,legal,solid,camera,stand};
}
