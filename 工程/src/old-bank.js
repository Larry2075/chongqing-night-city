import * as T from 'three';
import {sun,day,gold} from './sun.js';
import {streetPaint} from './asphalt.js';
import {routes} from './scenic-roads.js';
import {wallSteps,wallEast,wallWest,wallPaths,wallStation} from './dong-plan.js';
import {bankTrees} from './plantings.js';

// The courses keep a horizontal bed even as the cap follows a staircase.
// Run, distance down from coping and depth above the soil are interpolated
// independently. The two scales of grit share the existing road texture.
function oldStone(){
 return new T.ShaderMaterial({
  uniforms:{sun,day,gold,aggregateMap:streetPaint.aggregateMap},
  side:T.DoubleSide,
  vertexShader:`
   attribute vec3 courses;
   varying vec3 q,p;
   void main(){
     p=position;q=courses;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 q,p;
   uniform sampler2D aggregateMap;
   uniform vec3 sun;
   uniform float day,gold;
   float hash(vec2 p){
     vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);
     return fract((a.x+a.y)*a.z);
   }
   float grain(vec2 p){
     vec2 t=fract(p),i=floor(p);t*=t*(3.-2.*t);
     return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),
                mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
   }
   void main(){
     vec3 n=normalize(cross(dFdx(p),dFdy(p)));
     vec2 st=vec2(q.x,p.y),f=fwidth(st);
     vec2 sand=texture2D(aggregateMap,st*.486).rg-.5;
     vec2 dust=texture2D(aggregateMap,st*1.73).rg-.5;
     float seep=grain(st*vec2(2.26,.42));
     float pit=grain(st*vec2(9.,15.));
     float age=.73*seep+.27*pit;
     vec2 cell=st*vec2(2.341,6.785)+.09*sand.yx+.074*dust+.042*pit;
     cell.x+=.52*mod(floor(cell.y),2.)+.37*hash(vec2(9.,floor(cell.y)));
     vec2 b=floor(cell),edge=fract(cell)-.5;
     float tone=hash(b),hue=hash(b+31.);
     float sharp=1.-smoothstep(.012,.11,length(f));
     vec2 mortar=smoothstep(vec2(.445,.375),vec2(.496),abs(edge));
     float grout=max(mortar.x,mortar.y);
     vec3 clay=mix(vec3(.129,.113,.091),vec3(.218,.172,.137),tone);
     vec3 rock=mix(clay,vec3(.197,.213,.192),smoothstep(.1,.89,hue)*.78);
     float bevel=smoothstep(.281,.396,edge.y)-smoothstep(.392,.49,edge.y);
     float drip=grain(vec2(st.x*6.,st.y*.68+age));
     float stain=.46*age+.24*drip+.11*pit+.11*tone+.08*sand.x;
     float damp=1.-smoothstep(-.26,.71,q.z+.38*(seep-.45));
     rock*=.80+.32*age+.23*(drip-.51)+sharp*(.453*dust.r+.362*sand.y+.341*dust.g
           +.204*bevel+.19*(pit-.5)-.56*grout);
     float wash=smoothstep(.336,.627,stain+.286*damp);
     rock=mix(rock,rock*vec3(.49,.59,.412),wash);
     float threads=grain(vec2(q.x*2.84,p.y*.83));
     float vines=smoothstep(.495,.696,stain+.25*threads+.36*sand.y-.463*max(0.,q.y-.06));
     vec3 leaves=mix(vec3(.023,.051,.014),vec3(.153,.202,.047),pit+.55*dust.r);
     rock=mix(rock,leaves,vines);
     rock*=.716+.284*smoothstep(.01,.215,q.y);
     float l=max(0.,dot(n,sun));
     vec3 warm=vec3(1.216,.951,.672);
     vec3 shade=rock*(vec3(.672,.748,.817)+l*mix(vec3(.708,.603,.475),warm,gold));
     float light=pow(max(0.,cos(q.x*1.716)),max(1.,9.-3.8*q.y))*exp(-q.y*.945);
     vec3 night=rock*(vec3(.106,.134,.182)+vec3(2.482,1.162,.34)*light);
     gl_FragColor=vec4(mix(night,shade,day),1.);
   }`
 });
}

const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const unit=([x,,z],[a,,b])=>{
 const d=Math.hypot(a-x,b-z);
 return [(a-x)/d,(b-z)/d];
};
function mitre(path,i,k){
 const a=path[i],t=i?unit(path[i-1],a):unit(a,path[1]);
 const s=path[i+1]?unit(a,path[i+1]):t;
 const r=k/Math.max(.65,1+t[0]*s[0]+t[1]*s[1]);
 return [a[0]-r*(t[1]+s[1]),a[1],a[2]+r*(t[0]+s[0])];
}


export function wallGarden({put,district,mat,box,panel}){
 const positions=[],courses=[],faces=[];
 const steel=mat('#343333'),cedar=mat('#683d28'),clay=mat('#826545'),
   brass=mat('#b59059',{metalness:.638}),granite=mat('#665f57'),slate=mat('#494644'),
   stones=[mat('#a8a296'),mat('#968c7d'),mat('#908982'),mat('#a49986')],
   wash=mat('#efb977',{emissive:'#ffae51',emissiveIntensity:1.071}),
   glow=mat('#ffe395',{emissive:'#ffde8c',emissiveIntensity:1.864});
 const low=(x,z)=>district.soil.height(x,z);
 const at=([x,h,z],off=0)=>[x,h+off,z];
 const flat=([x,,z])=>[x,z];
 const dist=(a,b)=>Math.hypot(b[0]-a[0],b[2]-a[2]);
 function span(a,b,h,w,t,m){
   const L=dist(a,b),d=b[1]-a[1],yaw=Math.atan2(a[2]-b[2],b[0]-a[0]);
   box(Math.hypot(L,d)+.014,t,w,m,...at(mix(a,b,.5),h),yaw).rotateZ(Math.atan2(d,L));
 }
 function vertex(a,s,h,dy){
   const above=h-low(a[0],a[2]);
   positions.push(a[0],h,a[2]);courses.push(s,dy,above);
 }
 // Continue both faces down below the deepest soil sample on this span.
 // Split a long side so the wet band follows the actual grade at the foot.
 function side(a,b,start,bed){
   const L=dist(a,b),n=Math.ceil(L/.71);
   for(let j=0;j<=n;j++){
     const p=mix(a,b,j/n),s=start+L*j/n,o=positions.length/3;
     vertex(p,s,p[1]-.044,.044);
     vertex(p,s,bed,p[1]-bed);
     if(j)faces.push(o-2,o-1,o,o,o-1,o+1);
   }
 }
 function body(a,b,c,d,run=0,seal=false){
   let base=Infinity;
   for(const [p,q]of [[a,b],[b,c],[c,d],[d,a]]){
     const n=Math.ceil(dist(p,q)*7);
     for(let j=0;j<=n;j++){
       const [x,,z]=mix(p,q,j/n);
       base=Math.min(base,low(x,z));
     }
   }
   base=Math.min(base,...[a,b,c,d].map(p=>p[1]))-.251;
   side(a,b,run,base);side(c,d,run+32,base);
   if(seal){side(b,c,run+64,base);side(d,a,run+97,base);}
   const n=Math.max(1,Math.ceil(Math.abs(a[1]-b[1])/.32));
   for(let j=0;j<n;j++){
     const u=j/n,v=(j+1)/n;
     const ring=[mix(a,b,u),mix(a,b,v),mix(d,c,v),mix(d,c,u)];
     const top=Math.min(...ring.map(p=>p[1]))-.144;
     if(base<top)district.polygon([ring.map(flat)],base,top);
   }
 }
 let seed=417151;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function post(p,a,lamp){
   const band=(w,h,t,m)=>box(w,t,w,m,...at(p,h),a);
   band(.181,.084,.187,slate);band(.133,.237,.292,stones[2]);
   band(.155,.397,.045,granite);band(.164,.43,.026,stones[3]);
   if(!lamp)return;
   band(.103,.467,.072,steel);band(.152,.511,.024,brass);
   band(.126,.613,.188,glow);band(.159,.713,.033,steel);
   band(.202,.738,.028,cedar);band(.145,.769,.04,steel);band(.062,.813,.06,brass);
   for(const i of [-1,1])for(const j of [-1,1]){
     const x=.062*(i*Math.cos(a)+j*Math.sin(a)),z=.062*(j*Math.cos(a)-i*Math.sin(a));
     box(.016,.206,.016,steel,p[0]+x,p[1]+.613,p[2]+z,a);
   }
 }
 function rail(a,b,lantern,end){
   const L=dist(a,b),yaw=Math.atan2(a[2]-b[2],b[0]-a[0]);
   span(a,b,.044,.176,.144,granite);
   span(a,b,.124,.136,.031,stones[1]);
   span(a,b,.339,.073,.075,slate);
   span(a,b,.384,.091,.038,cedar);
   const n=Math.max(1,Math.round(L/.953));
   for(let i=0;i<n;i++){
     const t=i/n;
     post(mix(a,b,t),yaw,lantern>=0&&i%4===lantern);
     for(const k of [1,2,3]){
       const p=mix(a,b,t+k/(4*n));
       box(.033,.207,.043,steel,...at(p,.222),yaw);
       if(k===2&&L/n>.589)box(.088,.088,.051,brass,...at(p,.22),yaw).rotateZ(.7854);
     }
   }
   if(end)post(b,yaw,false);
   const nX=Math.sin(yaw)*.067,nZ=Math.cos(yaw)*.067;
   const points=[a,b].flatMap(([x,,z],i)=>[i?1:-1,i?-1:1].map(s=>[x+s*nX,z+s*nZ]));
   district.polygon([points],Math.min(a[1],b[1])-.28,Math.max(a[1],b[1])+.377);
 }


 for(const path of wallPaths){
   let run=0;
   for(let i=1;i<path.length;i++){
     const L=dist(path[i-1],path[i]);
     const stone=(j,k)=>mitre(path,j,k);
     const a=stone(i-1,-.611),b=stone(i,-.611),c=stone(i,.611),d=stone(i-1,.611);
     body(a,b,c,d,run,true);
     for(const sign of [-1,1]){
       const A=stone(i-1,sign*.586),B=stone(i,sign*.586);
       if(path===wallSteps||path===wallWest&&i<8||path===wallEast&&i<6){
         // The city wall walkway is open at the T-junction. No rail
         // crosses the river stair, and both landings remain accessible.
         const river=path===wallWest?sign>0:sign<0;
         const stairs=path===wallSteps;
         const edge=stairs||river;
         const l=stairs?(i===1?.076:0):i===1&&river?.739/L:0;
         const r=stairs&&i===4?0:1;
         const end=stairs?i===3:path===wallWest?i===7:i===5;
         if(edge&&r-l>.065)rail(mix(A,B,l),mix(A,B,r),stairs||L<1.237?-1:i===1?2:0,end);
         else if(!stairs)span(A,B,-.031,.124,.189,slate);
       }else if(path[i][3]){
         // Flush channels along the uphill lanes.
         span(A,B,-.026,.091,.17,granite);
       }
     }
     if(path===wallWest&&i<=7||path===wallEast&&i<4){
       const east=path===wallEast;
       const A=east?a:d,B=east?b:c;
       const k=dist(A,B);
       // Ferns are rooted in the masonry. Leave the stair reveal clear.
       for(let s=i===1?1.26:.146;s<k;s+=.179+random()*.394){
         const [x,y,z]=mix(A,B,s/k);
         if(Math.sin(run+s*1.976)+.971*random()<.244)continue;
         let depth=.181+random()*.76;
         depth*=Math.max(.021,Math.sin((s+run)*1.31)*.719+.665);
         for(let v=.136;v<depth&&y-v>low(x,z)+.043;v+=.157){
           const r=.093+.126*random()+.071*(1-v);
           bankTrees.push({x,y:y-v,z,rx:r,ry:r*.956,rz:r,crag:true});
         }
       }
     }
     run+=L;
   }
 }

 // Small planted revetments between the foot of the historic wall and
 // the pavement. Planting is broken at the ramp, the stair and cross path.
 const r=routes.peninsula;
 for(const [from,to] of [[1351.4,1368.73],[1370.48,1378.76],[1381.12,1385.4],
       [1394.64,1410.327],[1413.06,1427.44],[1428.35,1440.51],[1444,1458.93],[1466.91,1482.91]]){
   const profile=(s,u,dy=0)=>{
     const {x,y,z}=r.sample(s,u);return [x,y+dy,z];
   };
   const n=Math.ceil((to-from)/1.382);
   const level=s=>Math.max(.432+Math.sin(s*.457)*.047,
     low(...flat(profile(s,4.234)))-r.sample(s).y+.145);
   let run=0;
   for(let i=0;i<n;i++){
     const s=from+(to-from)*i/n,t=from+(to-from)*(i+1)/n;
     const A=level(s),B=level(t);
     const P=(u,h)=>[profile(s,u,A+h),profile(t,u,B+h)];
     const [a,b]=P(3.847,0),[d,c]=P(4.29,0);
     body(a,b,c,d,run,true);
     span(...P(3.911,-.029),.007,.211,.101,stones[Math.floor(random()*4)]);
     span(...P(4.181,-.051),0,.326,.086,granite);
     if(!i||i===n-1)span(i?b:a,i?c:d,0,.135,.115,stones[1]);
     for(let j=0;j<5;j++){
       const k=(j+.5)/5;
       const [x,y,z]=mix(mix(a,d,.685),mix(b,c,.685),k);
       const rx=.134+.135*random();
       if(j!==0&&random()>.89)continue;
       bankTrees.push({x,y:y+.056,z,rx,ry:.149+random()*.147,rz:rx,flowers:Math.sin(s*.628)+random()>1?2:0});
     }
     if(i%3===1){
       const p=mix(a,b,.5),yaw=Math.atan2(a[2]-b[2],b[0]-a[0]);
       box(.293,.082,.068,slate,...at(p,-.176),yaw);
       box(.23,.044,.079,wash,...at(p,-.191),yaw);
     }
     run+=dist(a,b);
   }
 }
 // Wild plants follow actual root points in the cut, with the roots
 // concealed by the slope. Drawn in the same batch as the rest of the city.
 for(let i=0;i<302;i++){
   const s=1349+random()*135,u=4.71+random()*5.52;
   if(Math.abs(s-wallStation)<1.57||s>1385&&s<1396||s>1460&&s<1466)continue;
   const {x,z}=r.sample(s,u),y=low(x,z),rx=.264+random()**2*.583;
   if(district.blocked(x,y+.27,z,rx*.77))continue;
   bankTrees.push({x,y:y+.213*rx,z,rx,ry:rx*(.43+.54*random()),rz:rx*1.095,flowers:i%8?0:1});
 }
 // Painted jambs and freestanding, stone-footed wayfinding at the
 // riverside stair and at the inland edge of its upper landing.
 function plaque(x,z,A,text,w,h,vertical=false){
   const y=low(x,z),H=h+.213;
   const P=(t,dy,k)=>[x+Math.cos(A)*t+Math.sin(A)*k,y+dy,z-Math.sin(A)*t+Math.cos(A)*k];
   const plank=(l,t,d,dy,m,k=0)=>box(l,t,d,m,...P(0,dy,k),A);
   const depth=.231;
   plank(w+.119,.44,depth+.127,-.053,slate);
   plank(w+.048,.133,depth+.06,.176,stones[1]);
   plank(w+.016,H-.111,depth,.108+H*.5,cedar);
   plank(w,h,.021,.244+h*.5,brass,.117);
   panel(text,...P(0,.243+h*.5,.132),w-.027,h-.031,
     {vertical,angle:A,bg:'#462721',fg:'#ffe4ac'});
   plank(w+.132,.055,.306,H+.105,steel);
   plank(w+.031,.024,.231,H+.061,wash,.047);
   plank(w+.055,.038,.249,H+.142,clay);
   const ring=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([t,k])=>flat(P(t*(w+.049)/2,0,k*.126)));
   district.polygon([ring],y-.2,y+H+.157);
 }
 const stop=r.sample(wallStation-1.107,4.107);
 plaque(stop.x,stop.z,stop.heading-Math.PI*.5,'东水门城墙',.373,1.249,true);
 plaque(286.939,-177.456,2.005,'湖广会馆 →',1.341,.348);
 // Low ferns sheltered by the masonry. Leave the two through lanes clear.
 for(const path of [wallEast,wallWest]){
   for(let i=1;i<=(path===wallEast?3:6);i++){
     const a=path[i-1],b=path[i],[dx,dz]=unit(a,b);
     for(let t=.094;t<dist(a,b);t+=.195+random()*.156){
       const k=(path===wallEast?1:-1)*(.883+.26*random());
       const x=a[0]+t*dx-dz*k,z=a[2]+t*dz+dx*k,h=low(x,z);
       if(district.blocked(x,h+.188,z,.151)||random()<.28)continue;
       bankTrees.push({x,y:h+.046,z,rx:.193,ry:.123+.146*random(),rz:.209,crag:true,flowers:random()<.072?1:0});
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('courses',new T.Float32BufferAttribute(courses,3));g.setIndex(faces);
 const mesh=put(new T.Mesh(g,oldStone()),0,0,0);
 mesh.name='东水门城墙 · 长滨路石坎';mesh.userData.noMerge=true;
}
