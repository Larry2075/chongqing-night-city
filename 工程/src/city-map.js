import {gailan} from '../data/gailan-basin.js';
import {traceRing,insideRing} from './ring-contact.js';
import {mapBackdrop} from './map-relief.js';
import {marketWalks} from './market-network.js';
import {galleryLoop,galleryTrail} from './kuixing-route.js';
import {riverside,flights,stationAccess,northTrail} from './trails.js';
import {ports} from './harbours.js';
import {vesselTrack,fleet} from './cruisers.js';
import {gardenPath} from './beibin.js';
import {bridgeMapLines} from './bridge-trails.js';
import {theatreWalk} from './theatre-approach.js';
import {sciencePaths} from '../data/science-paths.js';
import {theatrePaths} from '../data/theatre-paths.js';
import {creekPaths} from '../data/creek-paths.js';
import {parkPaths} from '../data/park-paths.js';
import {science,meadowStop,bridgeVisits,visits,huixian,museum,skyline} from './visits.js';
import {geo} from './geography.js';
import {mainRoads,tracePassage,mapStreets,spawnPoint,starts,metres,clamp} from './ground.js';
import {routes,qianStation,northStation} from './scenic-roads.js';
import {neighbors} from './traffic-rules.js';
const tau=Math.PI*2;
// A negative entry references the collision outline by ordinal. Only
// special roof shapes keep a separate contour in the map tile.
let trace;
const tile=104;
const groups=new Map();
export function buildingPlot(p,outline){
 const poly=p.rings[0];
 if((p.heightMeters??24)<6||poly.length>188||poly.length<3)return;
 const i=Math.floor(p.x/tile),j=Math.floor(p.z/tile),key=i*1000+j;
 let g=groups.get(key);
 if(!g){g={x:i*tile,z:j*tile,a:[]};groups.set(key,g);}
 if(outline!=null&&outline<32768){g.a.push(-1-outline);return;}
 g.a.push(poly.length);
 for(let k=0;k<poly.length;k++)g.a.push(Math.round(poly[k][0]*8),Math.round(poly[k][1]*8));
}
export function finishPlots(outline){
 trace=outline;
 let size=0;for(const g of groups.values()){g.a=new Int16Array(g.a);size+=g.a.byteLength;}
 return size;
}
export const sites=starts.map(s=>({...spawnPoint(s.id),label:s.title}));
export const pins=[
  ['东水门大桥','crossing',1474],['千厮门大桥','crossing',965],['黄花园大桥','crossing',283],
  ['洪崖洞','peninsula',687],['来福士','peninsula',989],['湖广会馆','peninsula',1391],
  ['解放碑','central',490],['朝天门大桥','arch',245],['江北城','crossing',646],
  ['南滨路','south',506],['北滨二路','north',454],['弹子石','south',1088],
].map(([label,r,s],id)=>({...routes[r].sample(s),r,s,id,label}));
for(const v of visits)if(v.cable||v.label==='魁星楼'||v.label==='戴家巷'||v.label==='重庆大剧院'||v.label==='解放碑广场'||v.label==='南滨亲水步道'||v.label==='江北嘴江滩公园')pins.push({...v.place,id:pins.length,label:v.label});
for(const [r,s,label]of [['jianggai',486,'溉澜溪站'],['qianUp',66,'千厮门引道']])
  pins.push({...routes[r].sample(s),r,s,id:pins.length,label});
pins.push({x:-165.45,y:22.768,z:532.717,id:pins.length,label:'国金中心'});
for(const v of ports)pins.push({...v.place,id:pins.length,label:v.label+'码头',pier:true});
pins.push({...huixian.place,id:pins.length,label:huixian.label});
pins.push({...museum.place,id:pins.length,label:museum.label});
pins.push({...skyline.place,id:pins.length,label:skyline.label});
const [cabinA,cabinB]=visits.filter(v=>v.cable);
for(const v of bridgeVisits)pins.push({...v.place,id:pins.length,label:v.label});
pins.push({...meadowStop.place,id:pins.length,label:meadowStop.label});
pins.push({...science.place,id:pins.length,label:science.label});
const parkWalks=creekPaths.concat(theatrePaths,sciencePaths).map(({p})=>p.map(([x,,z])=>({x,z})));
const footPaths=[...parkWalks,theatreWalk,...bridgeMapLines,skyline.trail,museum.trail,huixian.trail,...marketWalks,gardenPath,...ports.map(p=>p.flight),galleryLoop,galleryTrail,northTrail,riverside,...flights,...stationAccess];
const northArrow=(c,x,y,rotate,size,fill,edge)=>{
 c.save();c.translate(x,y);c.rotate(rotate);c.scale(size,size);
 c.beginPath();c.moveTo(0,-1.13);c.lineTo(.798,.794);c.lineTo(0,.464);c.lineTo(-.798,.794);c.closePath();
 c.strokeStyle=edge;c.lineWidth=.251;c.stroke();c.fillStyle=fill;c.fill();c.restore();
};
const dot=(c,x,y,r,fill,stroke='',w=1)=>{
 c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
};
const line=(c,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke();};
const land='#263339',water='#19475a';
const routeColor='#45f5cd';
export const mapBounds={x:72,z:352,w:1640,h:2030};
export function drawMap(ctx,a){
 const {w,h,x,z,yaw=0,scale:l,player:p,heading,aim,route,tag,full=false,cars=false,foot=false,home,save}=a;
 const c=ctx;
 const s=Math.sin(yaw),k=Math.cos(yaw),cx=w*.5,cy=h*(full?.5:.626),wide=Math.hypot(w,h)*.63/l;
 c.save();
 if(full){
   c.fillStyle='#10232a';
 }else c.fillStyle=water;
 c.fillRect(0,0,w,h);
 // East is right, north is up. The local street map rotates with the
 // camera so every turn on screen matches the turn on the inset.
 const pt=(u,v)=>[cx+((u-x)*k-(v-z)*s)*l,cy-((u-x)*s+(v-z)*k)*l];
 c.save();c.translate(cx,cy);c.rotate(-yaw);c.scale(l,-l);c.translate(-x,-z);
 if(full){
   mapBackdrop(c);
   // Index grid continues outside the selectable area. Avoid drawing a
   // rectangular coastline where the OpenStreetMap survey is clipped.
   const spacing=350*(l<.146?2:l>1.72?.25:l>.52?.5:1);
   c.beginPath();
   for(let i=Math.floor((x-wide)/spacing);i<=(x+wide)/spacing;i++){
     c.moveTo(i*spacing,z-wide);c.lineTo(i*spacing,z+wide);
   }
   for(let i=Math.floor((z-wide)/spacing);i<=(z+wide)/spacing;i++){
     c.moveTo(x-wide,i*spacing);c.lineTo(x+wide,i*spacing);
   }
   line(c,'#abcde513',.89/l);
 }
 c.beginPath();
 for(const ring of Object.values(geo.lands)){
    c.moveTo(ring[0][0],ring[0][1]);
    for(let i=0;i<ring.length;i++)c.lineTo(ring[i][0],ring[i][1]);
    c.closePath();
 }
 if(full){
   c.fillStyle='#5672790a';c.fill();c.lineJoin='round';
   c.rect(-650,-520,1750,1970);
   c.fillStyle=water;c.fill('evenodd');
   c.beginPath();
   for(const ring of Object.values(geo.lands)){
     for(let j=0;j<ring.length;j++){
       const [x,z]=ring[j],[x0,z0]=ring[(j+ring.length-1)%ring.length];
       if(x===x0&&(x===-650||x===1100)||z===z0&&(z===-520||z===1450))continue;
       c.moveTo(x0,z0);c.lineTo(x,z);
     }
   }
   line(c,'#7ab6c0bd',1.04/l);
 }else{
   c.fillStyle=land;c.fill();c.lineJoin='round';line(c,'#77a3a5',1.26/l);
 }
 if(x-wide< -178&&x+wide> -418&&z+wide>1167&&z-wide<1261){
   c.beginPath();c.moveTo(...gailan[0]);
   for(let i=1;i<gailan.length;i++)c.lineTo(...gailan[i]);
   c.closePath();c.fillStyle=water;c.fill();line(c,'#79b4be',.82/l);
 }
 c.beginPath();
 for(const {x:u,z:v,a} of groups.values()){
    if(Math.abs(u-x)>wide+tile*1.5||Math.abs(v-z)>wide+tile*1.5)continue;
    for(let i=0;i<a.length;){
      const n=a[i++];
      if(n<0){trace(-1-n,c);continue;}
      c.moveTo(a[i]/8,a[i+1]/8);i+=2;
      for(let j=1;j<n;j++,i+=2)c.lineTo(a[i]/8,a[i+1]/8);
      // fill() implicitly closes every subpath. Explicit closePath()
      // on this growing path costs a scan of thousands of prior plots.
    }
 }
 c.fillStyle=full?'#35464c':'#3c4c52';c.fill();
 c.beginPath();
 mapStreets(c,x,z,full?0:wide+21);
 c.lineCap='round';line(c,full?'#586971':'#859299',full?Math.max(1.54,.78/l):Math.max(1.59,1.49/l));
 const bold=(r)=>Math.max(r.width*.865,(full?2.43:4.22)/l);
 for(const road of mainRoads){
   c.beginPath();let first=true;
   const points=road.xyz;
   for(let j=0;j<points.length;j+=3){
     const u=points[j],v=points[j+2];
     if(!full&&(Math.abs(u-x)>wide+17||Math.abs(v-z)>wide+17)){if(!first)c.lineTo(u,v);first=true;continue;}
     if(first)c.moveTo(u,v);else c.lineTo(u,v);
     first=false;
   }
   line(c,'#10212a',bold(road)+(full?2.57:3)/l);
   line(c,'#d0d8d8',bold(road));
   if(road!==routes.central)line(c,'#839498',.77/l);
 }
 if(foot||l>.95){
   c.beginPath();
   for(const shape of footPaths){
     c.moveTo(shape[0].x,shape[0].z);
     for(const a of shape)c.lineTo(a.x,a.z);
   }
   line(c,'#a2cec4',1.68/l);
   if(l>.74&&x-wide< -24&&x+wide> -280&&z-wide<248&&z+wide>184){
     for(const cycle of [false,true]){
       c.beginPath();
       for(const {p,kind} of parkPaths)if(cycle===(kind===1)){
         c.moveTo(p[0][0],p[0][2]);
         for(let j=1;j<p.length;j++)c.lineTo(p[j][0],p[j][2]);
       }
       line(c,cycle?'#eb956e':'#a2cec4',Math.max(.627,(cycle?1.53:1.049)/l));
     }
   }
 }
 if(a.boat||a.harbours||l>.63||foot){
   c.fillStyle='#d5b083';
   for(const port of ports){
     c.save();c.translate(port.cx,port.cz);c.rotate(-port.rotation);
     const hw=Math.max(port.depth,1.34/l);
     c.fillRect(-port.span,-hw,2*port.span,2*hw);c.restore();
   }
   if(a.boat||a.harbours){
     c.fillStyle='#94b3bc';
     for(let i=0;i<vesselTrack.length;i++){
       const q=vesselTrack[i],s=fleet[i][3];
       c.save();c.translate(q.x,q.y);c.rotate(-Math.atan2(q.w,q.z));
       c.scale(s,s);
       c.beginPath();c.moveTo(-9,-2);c.lineTo(6,-2);c.lineTo(10,0);c.lineTo(6,2);c.lineTo(-9,2);c.closePath();
       c.fill();c.restore();
     }
   }
 }
 if(a.cable||!full){
   const u=cabinA,v=cabinB;c.beginPath();c.moveTo(u.x,u.z);c.lineTo(v.x,v.z);
   c.setLineDash([2.51/l,4.05/l]);line(c,'#fac578',1.67/l);c.setLineDash([]);
 }
 const beneath=!!(route?.circuit||!a.boat&&(p.ring||insideRing(p.x,p.z,p.y,.381)!=null));
 if(beneath){
   c.fillStyle=full?'#040d17a1':'#041420e1';c.fillRect(x-wide,z-wide,2*wide,2*wide);
   c.beginPath();traceRing(c,x,z,wide);c.lineJoin='round';
   line(c,'#09222a',Math.max(3.63,9.73/l));line(c,'#86aac2',Math.max(2.59,6.11/l));
   line(c,'#365875',Math.max(1.97,3.95/l));
 }
 const tube=p.name?.startsWith('朝天门隧道 ·');
 if(!beneath&&(tube||route?.river||full&&l>.376)){
   if(tube&&!full){
     c.fillStyle='#021624b9';c.fillRect(x-wide,z-wide,wide*2,wide*2);
   }
   for(let i=0;i<2;i++){
     c.beginPath();tracePassage(c,i);
     const lit=tube||route?.river,w=lit?Math.max(1.86,2.81/l):1.57/l;
     line(c,'#153047',w+2.86/l);
     if(!lit)c.setLineDash([3.2/l,3/l]);
     line(c,i?'#eab165':'#66c8bc',w);c.setLineDash([]);
   }
 }
 if(route?.points?.length>1){
   c.beginPath();for(const u of route.points)c.lineTo(u.x,u.z);
   if(route.direct)c.setLineDash([5/l,5/l]);
   line(c,'#12413d',(full?6.94:6.1)/l);line(c,routeColor,(full?3.85:3.3)/l);c.setLineDash([]);
 }
 c.restore();
 if(full){
   const focus=[
    ['渝 中 半 岛',-269,-229],['江 北 区',-401,676],['南 岸 区',802,225],
    ['嘉 陵 江',-273,164],['长  江',380,10],['两 江 汇',311,348]
   ];
   c.textAlign='center';c.textBaseline='middle';
   focus.forEach(([name,u,v],i)=>{
     const [a,b]=pt(u,v);
     c.font='600 '+(i<3?14:13)+'px system-ui';c.fillStyle=i<3?'#dcdedd7d':'#81c9daab';
     c.fillText(name,a,b);
   });
 }else{
   for(const pin of pins){
     if(beneath||tube||a.boat&&!pin.pier)continue;
     const [px,py]=pt(pin.x,pin.z);
     if(px<0||px>w||py<0||py>h)continue;
     if(aim&&Math.hypot(pin.x-aim.x,pin.z-aim.z)<9)continue;
     if(pin.pier){
       dot(c,px,py,6.1,'#0e3544','#73efe3',1.32);
       c.fillStyle='#eefffc';c.beginPath();c.moveTo(px-3.81,py);c.lineTo(px+3.81,py);c.lineTo(px+1.95,py+2.31);c.lineTo(px-1.95,py+2.31);c.fill();c.fillRect(px-1.47,py-2.7,2.94,2.29);
       continue;
     }
     c.save();c.translate(px,py);c.rotate(Math.PI*.25);
     c.fillStyle=save?.seen?.includes(pin.id)?'#bce0e1':'#ffd171';c.fillRect(-3.55,-3.55,7.1,7.1);
     c.strokeStyle='#0c1e21';c.lineWidth=1.46;c.strokeRect(-3.55,-3.55,7.1,7.1);c.restore();
   }
 }
 if(cars)for(const o of neighbors){
   if(Math.abs(o.y-p.y)>1.8)continue;
   const [a,b]=pt(o.x,o.z);
   c.save();c.translate(a,b);c.rotate(Math.atan2(o.fx,o.fz)-yaw);
   const L=clamp(o.len*l,2.2,5.);
   c.fillStyle='#29373c';c.fillRect(-1.4,-L,2.8,L*2);c.restore();
 }
 if(home){
    let [u,v]=pt(home.x,home.z);
    u=clamp(u,9,w-9);v=clamp(v,9,h-9);
    dot(c,u,v,7.8,'#17232c','#ffcd5e',1.61);
    c.fillStyle='#ffcd5e';c.fillRect(u-4.63,v-2.19,9.26,4.38);c.fillRect(u-2.72,v-3.57,5.44,1.9);
 }
 if(aim){
   let [a,b]=pt(aim.x,aim.z);
   if(!full){const k=Math.max(1,Math.abs(a-cx)/(w/2-11),Math.abs(b-cy)/Math.max(1,(b<cy?cy:h-cy)-11));a=cx+(a-cx)/k;b=cy+(b-cy)/k;}
   dot(c,a,b,8,'#10272b',routeColor,1.91);
   dot(c,a,b,3.52,routeColor);
 }
 const [mx,my]=pt(p.x,p.z);
 dot(c,mx,my,12.5,'#00b78e59');
 northArrow(c,mx,my,heading-yaw,full?10.1:8.76,'#f9fff9','#0b2827');
 if(!full){
   c.save();c.translate(w-16.2,16.2);dot(c,0,0,10,'#0b161ed6','#cee3e17a');
   c.rotate(-yaw);c.beginPath();c.moveTo(0,-9.15);c.lineTo(3,-5.5);c.lineTo(-3,-5.5);c.closePath();c.fillStyle='#fd8f51';c.fill();
   c.restore();c.font='700 10px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='white';c.fillText('N',w-16.2,16.8);
 }
 c.restore();
 return pt;
}

export function region(id,s){
 if(id==='crossing')return s<408?'嘉陵江':s<803?'江北区':s<1108?'嘉陵江':s<1366?'渝中区':'长江';
 return routes[id]?.zone||({arch:'长江',south:'南岸区',north:'江北区',central:'渝中区',peninsula:'渝中区'})[id]||'重庆';
}
export function distanceLabel(m){
 return m>=1000?(m*.001).toFixed(2)+' km':Math.round(m)+' m';
}
