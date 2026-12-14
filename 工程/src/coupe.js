import {carMotion} from './vehicle-state.js';
import {buildBike,bikeDecals} from './bike.js';
import {packedNormals} from './surface-normals.js';
import {releaseScratch} from './scratch.js';
import {uploadOnce} from './static-storage.js';
import * as T from 'three';
import {sedan,lettering,decals} from './sedan.js';
import {enamel,numberPlate,finishes} from './enamel.js';
import {reflection,reflectCity} from './reflections.js';
import {sunlight} from './sun.js';
import {UNIT} from '../data/site-survey.js';

// An original rear-drive fastback. Axes are right/up/forward, in metres.
// Ruled body panels share smooth normals, with sharp seams at the sill,
// bonnet, blade lamps and cut wheel arches. No external model or cubemap.
const PAINT=0,WINDOW=1,TRIM=2,ALLOY=3,RUBBER=4,RED=5,WHITE=6,GRILLE=7,AMBER=8,STOP=9,PLATE=10,REVERSE=11,LENS=12,CARBON=13,FERRIC=14,CALIPER=15;
const mix=(a,b,t)=>a+(b-a)*t;
const pi=Math.PI;
const vertex=`
 attribute float finish;
 uniform float hinge;
 varying float kind;
 varying vec3 p,n,local;
 void main(){
    local=position*3.;kind=finish;
    vec3 q=position,surface=normal;
    if(finish>31.5){
      kind-=32.;
      float side=sign(position.x),a=side*max(0.,side*hinge);
      mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
      vec2 pivot=vec2(side*.936,-.156)/3.;
      q.xz=turn*(q.xz-pivot)+pivot;
      surface.xz=turn*surface.xz;
    }
    p=(modelMatrix*vec4(q,1.)).xyz;
    n=normalize(mat3(modelMatrix)*surface);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 }`;
const fragment=`
 varying float kind;
 varying vec3 p,n,local;
 uniform sampler2D cabSign;
 uniform float fare;
 uniform vec3 paint;
 uniform vec4 signal,carMotion;
 uniform float distanceAlong;
 float hash(vec2 u){
   vec3 v=fract(u.xyx*vec3(.1031,.1173,.0983));v+=dot(v,v.yzx+31.32);
   return fract((v.x+v.z)*v.y);
 }
 vec3 reflectedSky(vec3 r){
   // Reflected street light moves over curved panels at the road's 11-unit
   // lamp spacing. Distant window strips share a fixed world orientation.
   float a=atan(r.x,r.z);
   float h=clamp(r.y,-.8,.91);
   vec2 facade=vec2(a*7.,h*19.);
   float tower=hash(vec2(floor(facade.x),19.))*.51+.04;
   vec3 env=mix(vec3(.012,.017,.028),vec3(.094,.168,.291),smoothstep(-.35,.36,h));
   float pane=hash(floor(facade*vec2(6.,2.)));
   float grid=step(.29,fract(facade.y*2.))*step(.18,fract(facade.x*6.));
   vec3 blocks=vec3(.019,.026,.041)+vec3(.48,.278,.132)*smoothstep(.6,.93,pane)*grid;
   env=mix(env,blocks,(1.-smoothstep(tower-.02,tower+.02,h))*smoothstep(-.12,.05,h));
   float phase=fract((distanceAlong+local.z*.35)/11.+.5)-.5;
   vec3 lamp=normalize(vec3(2.47,3.4,phase*11.));
   vec3 q=normalize(r+vec3(.0001));
   float spec=max(.0,dot(q,lamp));
   float line=exp(-abs(h-.168-.096*sin(a*3.1))*48.);
   env+=vec3(.93,.44,.132)*(line*.55+pow(spec,69.)*.34+pow(spec,325.)*3.97);
   env+=vec3(.38,.54,.78)*exp(-abs(h-.54)*27.);
   float pipe=abs(fract((distanceAlong+local.z*.39)/4.)-.5);
   vec3 tunnel=vec3(.109,.14,.15)+vec3(1.26,1.22,.98)*exp(-abs(abs(r.x)-.472)*43.)*step(.34,h)*(.21+.79*smoothstep(.2,.25,pipe));
   tunnel+=vec3(.055,.051,.033)*smoothstep(.05,.38,h);
   return mix(env,tunnel,signal.w);
 }
 ${enamel}
 void main(){
   int id=int(kind+.5);
   vec3 v=normalize(cameraPosition-p),N=normalize(n);
   if(dot(N,v)<0.)N=-N;
   float edge=pow(1.-clamp(dot(v,N),0.,1.),4.4);
   float sky=max(0.,N.y);
   float ao=smoothstep(.015,.62,local.y);
   vec3 r=reflect(-v,N);
   float key=max(0.,dot(N,normalize(vec3(-.49,.84,.21))));
   vec3 c;
   if(id<4||id==12){
      c=finishColor(id,N,v,r,edge,ao);
   }else if(id==4){
     float ring=length(local.yz);
     float stripe=step(.79,fract(ring*64.))*.003;
     c=(vec3(.009,.010,.011)+stripe)*(.65+.74*sky+.39*edge);
   }else if(id==5){
     float led=step(.42,fract(local.x*91.));
     c=vec3(2.44,.008,.005)*(1.-.56*day+.34*led)*(1.+max(.0,signal.x)*3.3);
     c+=vec3(.31,.067,.026)*max(.0,signal.x);
   }else if(id==6){
     c=vec3(2.93,3.8,4.33)*(1.-.61*day);
   }else if(id==7){
     vec2 hex=local.xy*vec2(39.,57.);hex.x+=.5*mod(floor(hex.y),2.);
     c=vec3(.004,.006,.009)*(.29+step(.329,length(fract(hex)-.5))*1.45);
   }else if(id==8){
     c=vec3(.235,.039,.006)+vec3(4.4,1.01,.011)*step(.15,signal.y*sign(local.x))*step(0.,sin(signal.z*9.7));
   }else if(id==9){
     c=vec3(.173,.003,.004)+vec3(3.79,.054,.008)*max(.0,signal.x);
   }else if(id==10){
     vec2 plateUV=vec2(local.x/.465,(local.y-.49)/.141)+.5;
     if(local.z>0.)plateUV.x=1.-plateUV.x;
     c=texture2D(numberPlate,clamp(plateUV,.0,1.)).rgb*(.72+.34*day);
   }else if(id==11)c=vec3(.157,.133,.126)+vec3(1.32,1.64,1.81)*step(signal.x,-.1);
   else if(id==13){
     float w=step(.52,fract(dot(vec3(1.,.86,.9),local)*89.));
     c=vec3(.011,.015,.019)*(.43+.51*sky+.38*w+.44*edge);
   }else if(id==14)c=vec3(.166,.172,.18)*(.56+.39*sky)*(.61+.39*step(.3,fract(length(local.yz)*92.)));
   ${decals}
   ${bikeDecals}
   else c=vec3(.52,.039,.021);
   gl_FragColor=vec4(c,1.);
 }`;

export function builder(extent=3){
 // One precision copy for the original smooth normals. The second
 // contains the signed coordinates used directly by the paint shader.
 let positions=new Float32Array(3*1024),packed=new Int16Array(3*1024);
 let kinds=new Uint8Array(1024),indices=new Uint16Array(6144),count=0,length=0;
 function grow(array,words){
   const larger=new array.constructor(words);
   larger.set(array);releaseScratch(array);
   return larger;
 }
 function patch(kind,n,m,vertexAt){
   const next=count+(n+1)*(m+1);
   if(next>65535)throw new Error('Car exceeds uint16 range');
   if(next>kinds.length){
     const capacity=Math.max(next,kinds.length*2);
     positions=grow(positions,capacity*3);packed=grow(packed,capacity*3);
     kinds=grow(kinds,capacity);
   }
   if(length+6*n*m>indices.length)indices=grow(indices,Math.max(indices.length*2,length+6*n*m));
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const idx=count++,v=vertexAt(i/n,j/m,i,j);
     kinds[idx]=kind;
     for(let axis=0;axis<3;axis++){
       const k=3*idx+axis;
       positions[k]=v[axis];packed[k]=Math.round(v[axis]*32767/extent);
     }
     if(!i||!j)continue;
     indices[length++]=idx-n-2;indices[length++]=idx-n-1;indices[length++]=idx;
     indices[length++]=idx-n-2;indices[length++]=idx;indices[length++]=idx-1;
   }
 }
 function block(kind,x,y,z,w,h,d){
   const c=[x,y,z],s=[w,h,d];
   for(let i=0;i<3;i++)for(const a of [-1,1])patch(kind,1,1,(u,v)=>{
     const p=c.slice(),j=(i+1)%3,k=(i+2)%3;
     p[i]+=s[i]*a*.5;p[j]+=s[j]*(u-.5);p[k]+=s[k]*(v-.5);return p;
   });
 }
 function bar(kind,a,b,width,height=width,sides=5){
   const from=new T.Vector3(...a),to=new T.Vector3(...b);
   const axis=to.clone().sub(from).normalize(),up=Math.abs(axis.y)<.9?new T.Vector3(0,1,0):new T.Vector3(0,0,1);
   const h=axis.clone().cross(up).normalize(),v=axis.clone().cross(h).normalize();
   patch(kind,sides,1,(u,t)=>from.clone().lerp(to,t).addScaledVector(h,Math.cos(u*2*pi)*width*.5)
     .addScaledVector(v,Math.sin(u*2*pi)*height*.5).toArray());
 }
 function mesh(material){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(positions.subarray(0,count*3),3));
   g.setAttribute('finish',new T.BufferAttribute(kinds.slice(0,count),1));
   g.setIndex(new T.BufferAttribute(indices.slice(0,length),1));
   packedNormals(g);
   g.setAttribute('position',new T.BufferAttribute(packed.slice(0,count*3),3,true));
   releaseScratch(positions);releaseScratch(packed);
   releaseScratch(kinds);releaseScratch(indices);
   g.computeBoundingSphere();
   // Context restoration reloads this procedural asset with the rest of
   // the city. Once the GPU has it we can release all staging arrays.
   uploadOnce(g);
   const obj=new T.Mesh(g,material);
   obj.scale.setScalar(extent);obj.userData.noMerge=true;
   return obj;
 }
 return {patch,block,bar,mesh};
}

function skin(material){
 const {patch,block,bar,mesh}=builder();
 // Stations use longitudinal position, half width, fender height, centre height.
 const stations=[
  [-2.34,.684,.757,.799],[-2.303,.841,.794,.817],[-2.19,.947,.854,.842],
  [-1.98,.997,.886,.858],[-1.70,1.007,.97,.879],[-1.4,.998,.946,.884],
  [-1.14,.963,.888,.882],[-.74,.929,.846,.845],[-.16,.922,.807,.808],
  [.67,.932,.813,.794],[1.06,.977,.859,.772],[1.48,.99,.876,.719],
  [1.76,.965,.816,.676],[2.06,.92,.72,.615],[2.25,.814,.594,.562],[2.323,.63,.518,.524]
 ];
 function curve(z,k){
   let i=1;
   while(i<stations.length-1&&stations[i][0]<z)i++;
   const a=stations[i-1],b=stations[i],p=stations[Math.max(0,i-2)],q=stations[Math.min(stations.length-1,i+1)];
   const d=b[0]-a[0],t=T.MathUtils.clamp((z-a[0])/d,0,1);
   const m=(b[k]-p[k])/(b[0]-p[0])*d,n=(q[k]-a[k])/(q[0]-a[0])*d;
   return a[k]+m*t+(3*(b[k]-a[k])-2*m-n)*t*t+(2*(a[k]-b[k])+m+n)*t*t*t;
 }
 const width=z=>curve(z,1),top=z=>curve(z,2);
 const end=(v)=>mix(-2.34,2.323,v);
 function deck(x,z){
   const t=Math.abs(x),base=curve(z,3);
   return [x*width(z),mix(base,top(z),t*t)+.015*Math.sin(t*pi)+.024*Math.exp(-((t-.816)**2)*58)-.038*t**14,z];
 }
 patch(PAINT,20,46,(u,v)=>deck(u*2-1,end(v)));
 const hubs=[-1.449,1.415];
 function cut(z){
   const d=Math.min(...hubs.map(h=>Math.abs(h-z)));
   return d<.407?.336+Math.sqrt(Math.max(0,.407**2-d*d)):.142;
 }
 for(const side of [-1,1]){
   patch(PAINT,86,7,(u,v)=>{
     const z=end(u),w=width(z),base=cut(z),y=mix(base,top(z)-.032,v);
     const t=(top(z)-y)/.78;
     return [side*(w+.041*Math.sin(pi*v)-.095*t*t-.029*Math.sin(t*2*pi)),y,z];
   });
   for(const z0 of hubs){
     patch(TRIM,24,2,(u,v)=>{
       const a=pi*u,z=z0+Math.cos(a)*(.41+.02*v);
       return [side*(width(z)+.007*v),.337+Math.sin(a)*(.408+.023*v),z];
     });
     patch(RUBBER,22,1,(u,v)=>{
       const a=pi*u,z=z0+Math.cos(a)*.41;
       return [side*(width(z)-.18*v),.333+Math.sin(a)*.407,z];
     });
   }
   bar(TRIM,[.902*side,.153,-1.086],[.899*side,.153,1.087],.13,.077);
   bar(PAINT,[.958*side,.206,-1.03],[.924*side,.177,1.011],.042);
   bar(ALLOY,[.957*side,.75,-.64],[.959*side,.75,-.45],.016,.027);
   for(const z of [-.94,.937])bar(TRIM,[side*(width(z)+.012),.265,z],[side*(width(z)+.003),top(z)-.053,z],.009);
   // Mirror stalk, black lower housing, painted upper shell and indicator.
   bar(TRIM,[side*.84,.836,.741],[side*1.039,.941,.728],.05);
   block(TRIM,side*1.054,.949,.711,.213,.092,.128);
   block(PAINT,side*1.045,.986,.717,.214,.052,.13);
   block(ALLOY,side*1.055,.948,.644,.16,.059,.012);
   block(AMBER,side*1.158,.967,.724,.012,.017,.105);
 }
 block(TRIM,0,.147,0,1.62,.088,4.289);
 // Arched glasshouse, aluminium window surround and a black panoramic roof.
 const glass=[
   [-1.828,.673,.814,.91,.895],[-1.503,.669,.835,1.026,.913],
   [-.79,.624,.848,1.27,.875],[-.568,.627,.857,1.298,.844],
   [.159,.632,.847,1.296,.825],[.348,.651,.85,1.245,.82],[1.104,.794,.869,.798,.788]
 ];
 const pane=(a,b,u,i)=>mix(a[i],b[i],u);
 for(let j=1;j<glass.length;j++){
   const a=glass[j-1],b=glass[j];
   const roof=(u,t)=>{
     const x=2*u-1;
     return [x*pane(a,b,t,1),pane(a,b,t,3)+.054*(1-x*x),pane(a,b,t,0)];
   };
   patch(j===3||j===5?TRIM:WINDOW,22,6,(u,v)=>{
     const q=roof(u,v);q[1]+=(j===2?.015:j===6?.026:.003)*Math.sin(pi*v);return q;
   });
   for(const side of [-1,1]){
     patch(j<3?PAINT:WINDOW,3,1,(u,v)=>[side*mix(pane(a,b,v,1),pane(a,b,v,2),u),
       mix(pane(a,b,v,3),pane(a,b,v,4),u),pane(a,b,v,0)]);
     bar(PAINT,[a[1]*side,a[3],a[0]],[b[1]*side,b[3],b[0]],j===6?.062:.075);
     bar(TRIM,[a[2]*side,a[4]+.01,a[0]],[b[2]*side,b[4]+.01,b[0]],.056);
     bar(ALLOY,[a[2]*side,a[4]+.039,a[0]],[b[2]*side,b[4]+.039,b[0]],.014);
   }
 }
 for(const side of [-1,1]){
   bar(TRIM,[.63*side,1.285,-.566],[.858*side,.843,-.473],.048);
   bar(PAINT,[.633*side,1.261,-.804],[.837*side,.887,-1.041],.121);
   bar(TRIM,[.633*side,1.259,-.759],[.84*side,.859,-1.003],.034);
 }
 block(STOP,0,1.304,-.843,.606,.021,.029);
 // Rolled deck lid, dark lamp pockets and split afterbody. Each band
 // follows the same transverse curve for the correct three-quarter silhouette.
 const bumper=(x,y,bias=0)=>{
   const u=Math.min(Math.abs(x)/.964,1.04);
   const z=-2.381+.077*u**3+.063*u**8+.034*Math.cos(7.2*y+.58);
   return [x,y,z+bias];
 };
 function panel(id,x0,x1,lo,hi,offset=0,n=40,steps=2,side=1){
   const ys=(h,x)=>typeof h==='function'?h(x):h;
   patch(id,n,steps,(u,v)=>{
     const x=mix(x0,x1,u),y=mix(ys(lo,x),ys(hi,x),v);
     return bumper(side*x,y,typeof offset==='function'?offset(x,y):offset);
   });
 }
 panel(PAINT,-.929,.929,x=>.178+.021*x*x,x=>.833+.055*x*x,0,44,12);
 // Shoulders wrap outward into the tyre arch. A sculpted upper lip rises
 // slightly towards either corner.
 patch(PAINT,48,5,(u,v)=>{
   const x=u*2-1;
   const a=bumper(x*.925,.833+.055*x*x,.002);
   const z=-2.066+.056*x*x;
   const b=deck(.980*x,z);
   return [mix(a[0],b[0],v),mix(a[1],b[1],v)+.042*Math.sin(v*pi),mix(a[2],b[2],v)];
 });
 panel(TRIM,-.918,.918,x=>.791+.050*x*x,x=>.81+.055*x*x,-.006);
 panel(TRIM,-.922,.922,x=>.648-.035*x*x,x=>.759+.041*x*x,-.012);
 panel(LENS,-.853,.853,x=>.682-.034*x*x,x=>.735+.028*x*x,-.019);
 panel(RED,-.896,.896,x=>.708+.032*x*x,x=>.722+.034*x*x,-.033);
 panel(CARBON,-.849,.849,x=>.147+.011*x*x,x=>.321+.098*x*x,-.017);
 panel(GRILLE,-.78,.78,.211,x=>.302+.083*x*x,-.021);
 panel(CARBON,-.90,.90,.136,x=>.168+.034*x*x,-.047);
 panel(TRIM,-.395,.395,.38,.584,-.017);
 function pin(id,a,b,w,h=w){
    bar(id,bumper(a[0],a[1],-.037),bumper(b[0],b[1],-.037),w,h,6);
 }
 for(const s of [-1,1]){
   // Sculpt the side return of the bumper and the swept rocker line.
   patch(PAINT,8,6,(u,v)=>{
     const y=mix(.182,.845,v);
     const a=bumper(s*.924,y),z=mix(a[2],-1.981,u);
     return [s*mix(.924,width(z)-.055*(1.-v),u),mix(y,mix(.18,top(z)-.018,v),u),z];
   });
   panel(LENS,.49,.918,x=>.615+.019*x*x,x=>.75+.036*x*x,-.027,17,2,s);
   panel(RED,.469,.917,x=>.708+.032*x*x,x=>.724+.033*x*x,-.041,17,2,s);
   panel(RED,.528,.872,x=>.644+.045*x*x,x=>.657+.046*x*x,-.044,18,1,s);
   pin(RED,[s*.875,.685],[s*.912,.748],.026);
   for(let k=0;k<13;k++){
     let x=.57+k*.021;
     pin(STOP,[s*x,.651+.045*x*x],[s*(x+.023),.665+.045*x*x],.011);
   }
   panel(AMBER,.652,.865,.627,.637,-.042,10,1,s);
   pin(ALLOY,[0,.61],[s*.105,.64],.014,.017);
   pin(ALLOY,[s*.046,.605],[s*.105,.64],.011,.013);
   panel(CARBON,.607,.88,.35,x=>.388+.049*x*x,-.024,13,2,s);
   panel(RED,.636,.832,.374,.390,-.046,8,1,s);
   panel(REVERSE,.281,.349,.453,.482,-.044,4,1,s);
   for(const a of [.156,.247,.391,.534]){
     const q=bumper(a,.185);
     block(CARBON,s*a,.185,q[2]+.035,.025,.153,.205);
   }
   // A rolled chrome exhaust and internal ceramic liner on either side.
   const pipe=(u,v,y,z,rx,ry)=>{
     const a=u*2*pi;
     const r=w=>Math.sign(w)*Math.pow(Math.abs(w),.71);
     return [s*(.716+rx*r(Math.cos(a))),.257+ry*r(Math.sin(a)),z+.036*Math.cos(a)];
   };
   patch(TRIM,24,2,(u,v)=>pipe(u,v,0,-2.406+.202*v,.151,.082));
   patch(ALLOY,24,1,(u,v)=>pipe(u,v,0,-2.41,.123+.016*v,.053+.012*v));
   patch(GRILLE,24,1,(u,v)=>pipe(u,v,0,-2.408,.124*v,.054*v));
   // Twin vanes, heat extractors and sculpted rear haunch.
   const duct=(x,z,offset)=>{
     const p=deck(x*s,z);p[1]+=offset;return p;
   };
   for(let i=0;i<3;i++){
     const z=-1.67-.088*i;
     patch(CARBON,8,1,(u,v)=>duct(.792+.102*u,z+.023*v+.042*u,.007));
   }
   const ridge=(x,z)=>bar(TRIM,duct(x,z,.012),duct(x+.148,z-.359,.019),.014);
   ridge(.75,-1.647);
 }
 block(TRIM,0,.49,-2.408,.514,.173,.047);
 patch(PLATE,1,1,(u,v)=>[.465*(u-.5),.49+(v-.5)*.141,-2.434]);

 // Slender projector recesses sit above the brake ducts. A continuous
 // lower splitter wraps round the nose into the black side skirts.
 const nose=(x,y,d=0)=>[x,y,2.337-.061*(y-.38)**2-.287*x**4-.097*x**8+d];
 patch(PAINT,40,6,(u,v)=>{
   const x=(u-.5)*1.834;return nose(x,mix(.134,.538+.093*x*x,v));
 });
 patch(PAINT,40,4,(u,v)=>{
   const x=2*u-1;
   const a=nose(x*.917,.538+.093*x*x),b=deck(x*.986,1.897);
   return a.map((k,i)=>mix(k,b[i],v)+(i===1?.034*Math.sin(pi*v):0));
 });
 patch(GRILLE,22,2,(u,v)=>nose((u-.5)*(1.085-.198*v),.186+.204*v,.019));
 patch(CARBON,36,2,(u,v)=>nose((u-.5)*1.858,.124+.051*v,.02+.041*(1.-v)));
 patch(PLATE,8,1,(u,v)=>nose(.465*(u-.5),.49+(v-.5)*.141,.022));
 for(const side of [-1,1]){
   const xz=(x,y,z)=>nose(side*x,y,z);
   patch(GRILLE,15,3,(u,v)=>xz(.579+.248*u+.061*v,.183+.246*v,.027));
   patch(TRIM,22,4,(u,v)=>xz(.392+.473*u,.441+.096*u*u+v*(.093+.048*u),.053));
   for(let j=0;j<3;j++){
     const x=.568+j*.085;
     bar(WHITE,xz(x,.498+.012*j,.059),xz(x+.039,.531+.022*j,.064),.039,.042);
   }
   patch(WHITE,18,1,(u,v)=>xz(.383+.501*u,.513+.121*u*u+.016*v,.064));
   patch(WHITE,4,1,(u,v)=>xz(.875+.019*v-.059*u,.651-.148*u,.062));
   patch(AMBER,6,1,(u,v)=>xz(.799+.061*u,.529+.018*v,.069));
   for(let k=0;k<4;k++){
     const h=.235+k*.049;
     bar(CARBON,xz(.613,h,.052),xz(.823,h,.07),.026,.022,5);
   }
   patch(TRIM,21,1,(u,v)=>{
      const z=1.122+u*.871,p=deck(side*(.429+.07*u+.007*v),z);
      p[1]+=.008;return p;
   });
 }
 return mesh(material);
}

function activeLip(material){
 const {patch,bar,mesh}=builder();
 patch(CARBON,40,10,(u,v)=>{
    const t=2*u-1,a=2*pi*v,z=-2.292+.108*t*t+.119*Math.sin(a);
    return [t*.913,.90+.023*Math.cos(a)+.031*t*t-.021*Math.sin(a),z];
 });
 for(const side of [-1,1]){
   bar(TRIM,[side*.52,.69,-2.138],[side*.52,.913,-2.236],.08,.041);
   bar(PAINT,[side*.907,.939,-2.281],[side*.91,.92,-2.088],.033,.042);
 }
 return mesh(material);
}


function wheel(material){
 const {patch,bar,mesh}=builder();
 function hoop(kind,x,r,z,t){
   patch(kind,28,1,(u,v)=>[mix(x,z,v),Math.cos(2*pi*u)*mix(r,t,v),Math.sin(2*pi*u)*mix(r,t,v)]);
 }
 hoop(RUBBER,-.143,.319,-.105,.344);
 hoop(RUBBER,-.105,.344,.11,.344);
 hoop(RUBBER,.11,.344,.141,.31);
 hoop(RUBBER,.141,.31,.148,.246);
 hoop(ALLOY,.148,.25,.151,.238);
 hoop(TRIM,.151,.238,.091,.224);
 hoop(FERRIC,.083,.193,.083,.079);
 hoop(TRIM,.095,.082,.095,.003);
 hoop(RUBBER,.148,.295,.148,.282);
 hoop(TRIM,.133,.057,.133,.001);
 for(let i=0;i<5;i++){
   const a=i*2*pi/5;
   for(const s of [-1,1])bar(ALLOY,[.143,.042*Math.cos(a),.042*Math.sin(a)],
     [.151,.237*Math.cos(a+s*.188),.237*Math.sin(a+s*.188)],.042,.028,4);
   bar(TRIM,[.112,.211*Math.cos(a),.211*Math.sin(a)],[.132,.154*Math.cos(a),.154*Math.sin(a)],.037);
 }
 return mesh(material);
}

export function createCar(){
 const group=new T.Group(),sprung=new T.Group();
 group.scale.setScalar(UNIT);group.add(sprung);
 const uniforms={carMotion:{value:carMotion},hinge:{value:0},cabSign:{value:null},fare:{value:0},...sunlight,reflectCity,reflection,numberPlate:{value:numberPlate()},paint:{value:new T.Color(finishes[0].color)},signal:{value:new T.Vector4()},distanceAlong:{value:0}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 const spoiler=activeLip(material),sport=skin(material);sprung.add(sport,spoiler);
 let bike,roadster=false,radar;
 let cab,taxi=false,base=finishes[0].color;
 function paint(value){
   base=value;uniforms.paint.value.set(taxi?'#ffba03':base);
 }
 function choose(which){
   taxi=which===1;roadster=which===2;
   if(roadster&&!bike){
     bike=buildBike(builder,material,radar);
     group.add(bike.frame);
   }
   if(bike)bike.frame.visible=roadster;
   if(taxi&&!cab){
     uniforms.cabSign.value=lettering();
     cab=sedan(builder(),material);sprung.add(cab);
   }
   if(cab)cab.visible=taxi;
   sport.visible=spoiler.visible=!taxi&&!roadster;
   for(const {anchor,z,side} of wheels){
     anchor.visible=!roadster;
     anchor.position.x=side*(taxi?.786:.839);
     anchor.position.z=taxi?(z<0?-1.376:1.346):z;
   }
   paint(base);
 }
 const tyre=wheel(material),wheels=[];
 for(const side of [-1,1])for(const z of [-1.449,1.415]){
   const anchor=new T.Group(),rolling=tyre.clone();
   anchor.position.set(side*.839,.344,z);anchor.add(rolling);group.add(anchor);
   wheels.push({side,z,anchor,rolling});
 }
 function move(m,time,passenger,hinge=0){
   uniforms.hinge.value=hinge;
   uniforms.fare.value=passenger?1:0;
   // Allow tyre compression plus the bias between the analytical
   // collision surface and the quantised asphalt ribbon.
   const load=(m.road?.0069:m.paved?.0072:.0021)*Math.max(0,1-m.air*21);
   group.position.set(m.x,m.y+m.ride+m.air-load,m.z);
   group.rotation.set(-m.pitch,m.heading,m.bank,'YXZ');
   sprung.rotation.set(-m.lean,0,m.roll);
   spoiler.position.y=.094*T.MathUtils.smoothstep(Math.abs(m.speed),16,26);
   sprung.position.y=m.bob/UNIT+.006*Math.sin(m.distance*2.4)*Math.min(1,Math.abs(m.speed)*.11);
   let i=0;
   for(const {anchor,rolling,side,z} of wheels){
     anchor.position.y=.344+m.wheels[i++];
     anchor.rotation.y=(side<0?pi:0)+(z>0?m.steer*.32:0);
     rolling.rotation.x=side*m.spin;
   }
   uniforms.signal.value.set(m.speed<-.2?-.28:m.brake,m.steer,time,Math.min(1,Math.max(0,m.bore*.29)));
   uniforms.distanceAlong.value=m.s;
 }
 function motorcycle(m,occupied,time,inside,actor,parcel){bike?.move(m,occupied,time,inside,actor,parcel)}
 return {group,move,paintColor:uniforms.paint,paint,choose,motorcycle,radar:canvas=>{radar=canvas}};
}
