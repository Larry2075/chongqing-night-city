import * as T from 'three';
import {streetPaint} from './asphalt.js';
import {gridPosition} from './grid-position.js';
import {approachTubes,boreWidth as w} from './duishan-plan.js';
import {addStreet} from './ground.js';
import {bridgeZ,archDeck} from './river-route.js';

// All surfaces use the same section stations, including the contact model.
// Corners meet on the same lattice through both changing grade and curvature.
function tunnelShell(put){
 const positions=[],uv=[],ix=[];
 function skin(frames,profile,kind,open=false){
   const n=profile.length;
   for(let i=0;i<frames.length;i++){
     const f=frames[i],k=positions.length/3;
     for(const [u,h] of profile){
       const v=typeof h==='function'?h(f,u):h;
       positions.push(...f.at(u,v));
       uv.push(Math.round(f.d*224),Math.round(u*2048),Math.round(v*1024),kind);
     }
     if(!i)continue;
     for(let j=0;j<n-(open?1:0);j++){
       const a=k+j,b=k+(j+1)%n;
       ix.push(a-n,b-n,b,b,a,a-n);
     }
   }
   if(!open){
     const a=positions.length/3-frames.length*n,b=positions.length/3-n;
     for(let i=1;i<n-1;i++)ix.push(a,a+i,a+i+1,b,b+i+1,b+i);
   }
 }
 function flush(){
   const g=new T.BufferGeometry();
   const {center,scale}=gridPosition(g,positions,352);
   g.setAttribute('profile',new T.Int16BufferAttribute(uv,4));
   g.setIndex(ix);
   const m=new T.ShaderMaterial({
     side:T.DoubleSide,uniforms:streetPaint,
     vertexShader:`
       attribute vec4 profile;
       varying vec4 v;
       varying vec3 world;
       void main(){
         v=profile/vec4(224.,2048.,1024.,1.);
         world=(modelMatrix*vec4(position,1.)).xyz;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
     fragmentShader:`
       varying vec3 world;
       varying vec4 v;
       uniform float day;
       uniform sampler2D aggregateMap;
       float seam(float x,float w){
         float s=max(.00012,fwidth(x));
         return (1.-smoothstep(w-.41*s,w+.72*s,abs(fract(x+.5)-.5)))*(1.-smoothstep(.29,.8,s));
       }
       void main(){
         float d=v.x,u=abs(v.y),h=v.z;
         vec2 q=vec2(d,h);
         float rim=1.-smoothstep(105.,111.,d);
         float underground=smoothstep(.82,7.,d)*rim;
         float phase=fract((d-.69)/3.68+.5)-.5;
         float led=exp(-phase*phase*13.);
         vec3 eye=normalize(cameraPosition-world);
         vec3 n=normalize(cross(dFdx(world),dFdy(world)));
         float fres=pow(1.-clamp(dot(n,eye),0.,1.),3.);
         float seams=seam(d/3.68,.006);
         vec2 grit=texture2D(aggregateMap,vec2(d,h+v.y)*.623).rg-.5;
         vec3 c=vec3(.23,.224,.209);
         vec3 glow=vec3(.0);
         vec3 wash=vec3(.76,.876,1.)*(.302+.497*led);
         vec3 local=mix(vec3(.146+.785*day),wash,underground);
         if(v.w<.5){
           float f=fwidth(u)*.52;
           float ink=1.-smoothstep(.018-f,.025+f,abs(u-.734));
           float shoulder=1.-smoothstep(.0,.18,.899-u);
           float track=1.-smoothstep(.047,.168,abs(u-.266));
           c=vec3(.105,.105,.112)*(1.+.94*grit.r+.57*grit.g-.21*track-.46*shoulder);
           c+=vec3(.119,.136,.147)*fres*led*(.46+.31*track)*underground;
           c=mix(c,vec3(.843,.791,.66)*(1.+grit.r*.327),ink);
           glow+=vec3(.69,.442,.157)*seam(d/2.36,.018)*ink;
         }else if(v.w<1.5){
           vec2 tile=vec2(d*1.864,h*6.847);
           float gap=max(seam(tile.x,.014),seam(tile.y,.051));
           float band=smoothstep(.433,.449,h)*(1.-smoothstep(.578,.59,h));
           float arrow=seam((d+.8*abs(h-.51))/1.362,.054);
           c=mix(vec3(.518,.571,.581),vec3(.011,.257,.257)+vec3(.47,.51,.375)*arrow,band);
           float skylight=smoothstep(1.17,1.38,h);
           c=mix(c,vec3(.068,.078,.093),skylight);
           c+=vec3(.032,.045,.057)*fres*led;
           c*=1.+.067*grit.r-.317*gap-.24*seams-.467*(1.-smoothstep(.12,.338,h));
           float bulb=exp(-59.*abs(h-1.121))*led;
           glow=vec3(.051,.265,.213)*bulb+vec3(.099,.113,.137)*led*smoothstep(1.14,1.841,h);
           glow+=vec3(1.72,1.91,2.28)*smoothstep(1.72,1.82,h)*(1.-smoothstep(.03,.049,abs(u-.593)))*(1.-smoothstep(.103,.12,abs(phase)));
         }else if(v.w<2.5){
           float drain=seam(d*5.62,.31)*(1.-smoothstep(.013,.019,abs(u-.842)));
           c=vec3(.163,.177,.194)*(.86+.31*grit.r-.314*seams-.71*drain);
           glow+=vec3(.779,.416,.133)*seam(d/1.69,.022);
         }else{
           vec2 cell=vec2(d*.932,h*2.97);
           cell.x+=.5*mod(floor(cell.y),2.);
           float joint=max(seam(cell.x,.012),seam(cell.y,.031));
           float span=seam(d/3.86,.005);
           c=vec3(.366,.345,.311)*(.9+.23*grit.r-.438*joint-.21*span);
           c*=.44+.56*smoothstep(.0,.78,h);
           if(v.w>3.5)c*=mix(vec3(.167),vec3(1.27,.923,.266),step(.5,fract((d-h)*2.)));
           local=vec3(.131+day*(.663+.14*n.y));
         }
         gl_FragColor=vec4(c*local+glow,1.);
       }`
   });
   const mesh=put(new T.Mesh(g,m),...center);
   mesh.name='对山立交 · 下层双洞';mesh.scale.setScalar(scale);mesh.userData.noMerge=true;
 }
 return {skin,flush};
}

export function duishan({box,beam,mat,panel,district,put,civil}){
 const {skin,flush}=tunnelShell(put);
 const stone=mat('#7f807a'),light=mat('#d0cbbc'),black=mat('#2d3134'),
   steel=mat('#535b65'),brick=mat('#a53a31'),
   green=mat('#18b982',{emissive:'#22f39d',emissiveIntensity:1.75}),
   amber=mat('#ffb034',{emissive:'#ff9a21',emissiveIntensity:1.09}),
   led=mat('#dadfe4',{emissive:'#e6eeff',emissiveIntensity:1.84});
 function barrier(a,b,l,r,bottom,top){
   const ring=[a.at(l),a.at(r),b.at(r),b.at(l)].map(([x,,z])=>[x,z]);
   district.polygon([ring],Math.min(a.y,b.y)+bottom,Math.max(a.y,b.y)+top);
 }
 for(const tube of approachTubes()){
   const {west,rows,inner,exit,frame,length}=tube;
   const covered=rows.filter(f=>f.d>=inner-.003&&f.d<=exit+.003);
   const roof=[[w,0],[w,1.321],[.924,1.505],[.804,1.702],[.657,1.825],[.485,1.892],[.25,1.933]];
   skin(covered,roof.concat([[0,1.939]],roof.slice().reverse().map(([u,h])=>[-u,h])),1,true);
   skin(rows,[[-1.112,.004],[1.112,.004],[1.112,-.246],[-1.112,-.246]],0);
   let a=rows[0].at(0);
   for(let j=1;j<rows.length;j++){
     const p=rows[j-1],q=rows[j],b=q.at(0);
     addStreet(tube,a,b,1.94);a=b;
     const tunnel=p.d>=inner-.003&&q.d<exit+.003;
     if(tunnel)barrier(p,q,-w,w,1.839,2.024);
     for(const s of [-1,1])barrier(p,q,s*.878,s*1.121,-.183,tunnel?1.862:.492);
   }
   const B=(p,u,h,t,width,H,l,m)=>box(width,H,l,m,...p.at(u,h,t),p.heading);
   for(const s of [-1,1]){
     skin(rows,[[s*.806,0],[s*.806,.058],[s*.847,.106],[s*1.038,.106],[s*1.038,-.037]],2);
     const height=f=>Math.min(2.136,Math.max(.473,2.16-.216*Math.max(0,f.d-exit-1.6)));
     for(const open of [rows.filter(f=>f.d<=inner+.001),rows.filter(f=>f.d>=exit-.001)]){
       const base=(f,u)=>{
         const [x,,z]=f.at(u);
         return Math.min(-.368,civil.soil(x,z)-f.y-.147);
       };
       skin(open,[[s*w,base],[s*w,height],[s*1.162,height],[s*1.162,base]],3);
       skin(open,[[s*.959,.091],[s*.95,.211],[s*.971,.316],[s*1.002,.316],[s*1.002,.085]],4);
       const top=f=>height(f)+.033;
       skin(open,[[s*.956,height],[s*1.186,height],[s*1.186,top],[s*.956,top]],2);
     }
     for(let d=inner+2;d<exit-.84;d+=6.54){
       const f=frame(d);
       B(f,s*.969,1.117,0,.047,.037,.456,green);
       B(f,s*.956,.177,0,.074,.027,.194,amber);
       if(s>0&&d<exit-2.83){
         B(f,s*.965,.791,.711,.073,.344,.256,brick);
         B(f,s*.922,.793,.714,.017,.25,.171,black);
         B(f,s*.913,.841,.714,.007,.031,.126,light);
       }
     }
   }
   for(const [d,s] of [[inner,1],[exit,-1]]){
     const f=frame(d),front=west?s>0:s<0;
     // Concrete reveal, lintel and cantilevered soffit. Skin the rear
     // through the cut until the terrain covers the entire section.
     const portal=[frame(d-.124*s),frame(d+2.745*s)];
     for(let side of [-1,1]){
       skin(portal,[[side*w,0],[side*w,1.338],[side*1.175,2.08],[side*1.247,2.153],[side*1.247,-.296],[side*w,-.296]],3);
       // Extend the outside of the portal to the lowest adjacent
       // patch of ground. No daylight behind the wing on the river side.
       const sill=(p,u)=>{
         const [x,,z]=p.at(u);
         return Math.min(-.234,civil.soil(x,z)-p.y-.22);
       };
       skin(portal,[[side*1.168,sill],[side*1.168,2.128],[side*1.31,2.158],[side*1.31,sill]],3);
       B(f,side*1.147,.978,.045*s,.292,2.313,.288,stone);
       B(f,side*1.061,.993,-.107*s,.129,2.251,.079,light);
       B(f,side*.942,.638,-.144*s,.128,.997,.163,black);
       for(let i=0;i<6;i++)B(f,side*.944,.241+.154*i,-.229*s,.132,.065,.022,amber).rotateZ(.421*side*s);
       B(f,side*.976,1.28,-.144*s,.09,.176,.053,led);
       for(let j=0;j<6;j++){
         const [u,y]=roof[j+1],[v,h]=roof[j+2]||[0,1.939];
         beam(f.at(u*side,y,-.116*s),f.at(v*side,h,-.116*s),.135,light);
         beam(f.at(u*side,y-.048,-.192*s),f.at(v*side,h-.048,-.192*s),.031,amber);
       }
       B(f,side*.962,1.436,-.091*s,.096,.296,.182,light);
     }
     skin(portal,[[-1.227,2.153],[1.227,2.153],[1.227,1.306],[.974,1.315],[.811,1.718],[.518,1.915],[0,1.974],
       [-.518,1.915],[-.811,1.718],[-.974,1.315],[-1.227,1.306]],3,true);
     for(const side of [-1,1]){
       B(f,side*.825,1.923,0,.512,.371,.203,stone);
       B(f,side*.956,1.645,0,.236,.308,.203,stone);
     }
     B(f,0,2.094,0,2.621,.324,.266,stone);
     B(f,0,2.284,0,2.697,.093,.355,light);
     B(f,0,2.313,-s*.183,2.698,.034,.03,steel);
     const angle=f.heading+(s>0?Math.PI:0);
     panel(front?(west?'江北城  五红路':'朝天门大桥下层'):'对山立交',...f.at(0,2.112,-s*.162),1.742,.265,
       {bg:front?'#0b5576':'#344141',fg:'#f4f3df',angle});
     if(front){
       B(f,0,1.686,-s*.084,.386,.233,.138,black);
       for(const a of [-1,1])
         beam(f.at(.076*a,1.691,-s*.164),f.at(0,1.614,-s*.164),.036,green);
       B(f,0,1.688,-s*.171,.033,.133,.021,green);
     }
   }
   // Air ducts, cable trays and maintenance lights.
   for(let d=12;d<length-21;d+=26.8){
     const f=frame(d);
     for(const side of [-1,1]){
       B(f,.315*side,1.781,0,.174,.151,1.116,steel);
       for(const s of [-1,1]){
         B(f,.315*side,1.799,s*.468,.202,.19,.057,light);
         B(f,.315*side,1.781,s*.564,.144,.121,.029,black);
         B(f,.315*side,1.885,s*.426,.061,.148,.076,steel);
         for(let j=0;j<3;j++)B(f,.315*side,1.742+.038*j,s*.582,.146,.009,.011,steel);
       }
     }
   }
 }
 flush();
 // Enclose the rear of the rail gallery. Both lower carriageways emerge
 // outside the diaphragm, beneath the independent upper road.
 const X=-197.856,Z=bridgeZ(X),H=archDeck(X),angle=Math.atan2(1,.0786);
 civil.column(X,Z,angle,H-.62,3.945,1.306,4.269,1.483);
 civil.section(X,Z,angle,H-.833,H-.316,4.136,1.731,6.439,1.805,1);
 for(const s of [-1,1]){
   const x=X-.161*s,z=Z+2.036*s;
   box(.183,3.784,.921,stone,x,H-2.929,z,angle);
   box(.176,.213,4.91,light,x-1.964,H-2.259,z-.157,angle);
 }
}

// Barricades follow the outside of each bend, opening at the actual Y
// junction. The thin top rail and the inner collision strip share a datum.
export function qiantai(road,{beam,box,mat,district,panel,civil}){
 const into=road.sourcewayId===1177468135;
 const at=s=>{
   const {p:[x,y,z],yaw}=road.path.sample(s);
   const heading=yaw+Math.PI*.5;
   const p=(u,h,t=0)=>[x+u*Math.cos(heading)+t*Math.sin(heading),y+h,z-u*Math.sin(heading)+t*Math.cos(heading)];
   return {x,y,z,heading,p};
 };
 const L=road.path.length;
 const trim=mat('#bcb9b2'),red=mat('#b34234'),rail=mat('#576267'),
   brown=mat('#574037'),stripe=mat('#e9bb68',{emissive:'#ff941e',emissiveIntensity:.83});
 const bulb=mat('#f2eedc',{emissive:'#ffe7af',emissiveIntensity:1.365});
 for(const side of [-1,1]){
   const outer=side>0;
   // The inner margins converge 6.3 units along the split. Extending
   // either guard all the way to the common node obstructs the other arm.
   const lo=into?(outer?.058:6.172):.034,hi=into?L:L-(outer?.056:6.607);
   const n=Math.ceil((hi-lo)/1.08),a=side*1.272;
   // Bisect consecutive tangents through each corner.
   const row=Array.from({length:n+1},(_,i)=>{
     const d=lo+(hi-lo)*i/n;
     const c=at(d),p=at(Math.max(0,d-.758)),q=at(Math.min(L,d+.758));
     let h=Math.atan2(q.x-p.x,q.z-p.z);
     if((i===0&&!into)||(i===n&&into))h=into?-Math.PI*.5:Math.PI*.5;
     return (u,y)=>[c.x+u*Math.cos(h),c.y+y,c.z-u*Math.sin(h)];
   });
   for(let i=1;i<=n;i++){
     const p=row[i-1],q=row[i];
     const r=[p(a-.062,-.045),p(a+.062,-.045),q(a+.062,-.045),q(a-.062,-.045)];
     const y=r.map(v=>v[1]);
     district.polygon([r.map(v=>[v[0],v[2]])],Math.min(...y),Math.max(...y)+.411);
     beam(p(a,-.071),q(a,-.071),.246,trim);
     beam(p(a,.089),q(a,.089),.143,outer?red:trim);
     beam(p(a,.266),q(a,.266),.081,rail);
     beam(p(a,.121),p(a,.277),.062,rail);
     if(i%2===1)beam(p(a,.212),p(a,.296),.099,stripe);
   }
   if(outer){
     for(const t of [into?7.57:12.864,into?15.71:22.414]){
       const f=at(t);
       const p=(u,y,s)=>f.p(u*side,y,s);
       beam(p(1.277,.047,0),p(1.277,2.083,0),.043,rail);
       beam(p(1.277,1.875,0),p(.88,2.199,0),.036,rail);
       beam(p(1.277,2.061,0),p(.593,2.243,0),.041,rail);
       beam(p(.61,2.236,0),p(.816,2.193,0),.054,bulb);
     }
   }
 }
 const d=into?L-4.782:6.743,f=at(d);
 for(const s of [-1,1]){
   beam(f.p(1.281*s,.118),f.p(1.281*s,2.211),.063,rail);
   beam(f.p(1.281*s,1.57),f.p(.845*s,2.211),.045,brown);
 }
 beam(f.p(-1.34,2.211),f.p(1.34,2.211),.092,trim);
 box(2.112,.513,.072,rail,...f.p(0,2.131),f.heading);
 panel(into?'↑  对山立交  五红路':'↓  谦泰路  弹子石',...f.p(0,2.131,-.045),2.067,.461,
  {bg:'#105c88',fg:'#f4f6ee',angle:f.heading+Math.PI,subtitle:into?'Wuhong Rd.':'Qiantai Rd.'});
 if(!into){
   const x=327.895,z=924.516;
   civil.column(x,z,Math.PI*.5,archDeck(x)-5.289,.821,.679,1.13,.916);
   civil.section(x,z,Math.PI*.5,archDeck(x)-5.329,archDeck(x)-4.922,1.847,1.922,2.639,1.949);
 }
}

// Continue the guardrail from the wing of the truss, then lower it to
// the planted embankment. Sample the same 3D polyline as the tyres.
export function uphillLink({path},{beam,mat,district,box}){
 const steel=mat('#596164'),red=mat('#b93a33'),grey=mat('#b9b8b2');
 const bulb=mat('#f2edcf',{emissive:'#ffe393',emissiveIntensity:1.46});
 function point(s,l,h){
   const {p:[x,y,z],yaw}=path.sample(s);
   return [x+Math.sin(yaw)*l,y+h,z+Math.cos(yaw)*l];
 }
 for(const side of [-1,1]){
   const off=-.742*side;
   let prev;
   for(let i=0;i<31;i++){
     const d=1.256*i;
     const p=(y,l=0)=>point(d,off+l,y);
     if(prev){
       beam(prev(.058),p(.058),.136,side>0?grey:red);
       beam(prev(.338),p(.338),.076,steel);
       beam(prev(.094),prev(.325),.043,steel);
       const ring=[prev(0,.06),p(0,.06),p(0,-.06),prev(0,-.06)];
       district.polygon([ring.map(([x,,z])=>[x,z])],prev(0)[1]-.219,p(0)[1]+.42);
       if(i%2===1)beam(prev(.306),prev(.367),.117,bulb);
     }
     if(side===1&&(i===3||i===13)){
       beam(p(.084),p(2.364),.053,steel);
       beam(p(2.297),p(2.395,.681),.049,steel);
       beam(p(2.363,.477),p(2.395,.721),.071,bulb);
       box(.149,.456,.15,grey,...p(.255));
     }
     prev=p;
   }
 }
}
