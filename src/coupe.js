import * as T from 'three';
import {UNIT} from '../data/site-survey.js';

// An original rear-drive fastback. Axes are right/up/forward, in metres.
// Ruled body panels share smooth normals, with sharp seams at the sill,
// bonnet, blade lamps and cut wheel arches. No external model or cubemap.
const PAINT=0,WINDOW=1,TRIM=2,ALLOY=3,RUBBER=4,RED=5,WHITE=6,GRILLE=7,AMBER=8,STOP=9,PLATE=10,REVERSE=11;
const mix=(a,b,t)=>a+(b-a)*t;
const pi=Math.PI;
const vertex=`
 attribute float finish;
 varying float kind;
 varying vec3 p,n,local;
 void main(){
    local=position;kind=finish;p=(modelMatrix*vec4(position,1.)).xyz;
    n=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragment=`
 varying float kind;
 varying vec3 p,n,local;
 uniform vec3 paint;
 uniform vec4 signal;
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
   if(id<4){
     vec3 env=reflectedSky(r);
     if(id==0){
       vec3 diffuse=paint*(.142+.305*sky+.24*key);
       c=diffuse*(.57+.43*ao)+env*mix(vec3(.78,.33,.125),vec3(1.),edge)*(.132+.57*edge+.08*sky);
       c+=paint*.155*smoothstep(.52,.91,N.y);
       // A rolling highlight and tiny droplets break up broad painted surfaces.
       float speck=hash(floor(local.xz*211.));
       c+=vec3(.175,.216,.252)*step(.986,speck)*sky;
       c+=vec3(.28,.144,.069)*pow(max(0.,dot(r,normalize(vec3(.35,.91,-.28)))),96.);
       float flake=hash(floor(local.xy*235.+local.z*53.));
       c*=.974+flake*.054;
     }else if(id==1){
       c=vec3(.003,.008,.014)+env*(.21+.49*edge);
       c+=vec3(.006,.009,.011)*step(.93,fract(local.y*31.));
       c*=.56+.32*sky+.15*edge;
     }else if(id==2)c=vec3(.006,.008,.012)+env*(.066+.13*edge);
     else c=vec3(.096,.118,.141)*(.69+.47*sky)+env*(.63+.69*edge);
   }else if(id==4){
     c=vec3(.006,.007,.009)*(.8+.75*sky+.45*edge);
   }else if(id==5){
     c=vec3(1.84,.007,.004)*(1.+max(.0,signal.x)*2.9);
   }else if(id==6){
     c=vec3(2.93,3.8,4.33);
   }else if(id==7){
     vec2 hex=local.xy*vec2(36.,51.);hex.x+=.5*mod(floor(hex.y),2.);
     c=vec3(.006,.009,.012)*(.46+step(.35,length(fract(hex)-.5))*.89);
   }else if(id==8){
     c=vec3(.30,.047,.003)+vec3(3.8,1.08,.02)*step(.08,signal.y*sign(local.x))*step(0.,sin(signal.z*9.7));
   }else if(id==9){
     c=vec3(.19,.002,.004)+vec3(3.69,.045,.007)*max(.0,signal.x);
   }else if(id==10)c=vec3(.49,.52,.46);
   else c=vec3(.11,.09,.065)+vec3(1.23,1.36,1.68)*step(signal.x,-.1);
   gl_FragColor=vec4(c,1.);
 }`;

function builder(){
 const positions=[],kinds=[],indices=[];
 function patch(kind,n,m,vertexAt){
   const start=kinds.length;
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const idx=start+i+j*(n+1);
     positions.push(...vertexAt(i/n,j/m,i,j));kinds.push(kind);
     if(i&&j)indices.push(idx-n-2,idx-n-1,idx,idx-n-2,idx,idx-1);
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
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setAttribute('finish',new T.Uint8BufferAttribute(kinds,1));
   g.setIndex(indices);g.computeVertexNormals();
   g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(g.attributes.normal.array,v=>Math.round(127*v)),3,true));
   g.computeBoundingSphere();
   // Context restoration reloads this procedural asset with the rest of
   // the city. Once the GPU has it we can release all staging arrays.
   for(const attribute of [...Object.values(g.attributes),g.index])attribute.onUpload(function(){this.array=null;});
   const obj=new T.Mesh(g,material);
   obj.userData.noMerge=true;
   return obj;
 }
 return {patch,block,bar,mesh};
}

function skin(material){
 const {patch,block,bar,mesh}=builder();
 // Stations use longitudinal position, half width, fender height, centre height.
 const stations=[
  [-2.34,.684,.72,.762],[-2.303,.841,.775,.798],[-2.19,.947,.817,.831],
  [-1.98,.997,.886,.858],[-1.70,1.007,.942,.877],[-1.4,.998,.933,.894],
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
   return [x*width(z),mix(base,top(z),t*t)+.033*Math.sin(t*pi)-.034*t**15,z];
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
   [-1.759,.727,.773,.878,.886],[-1.503,.678,.802,.991,.894],
   [-.79,.623,.848,1.314,.856],[-.568,.627,.857,1.359,.844],
   [.159,.632,.847,1.353,.825],[.348,.651,.85,1.291,.82],[1.104,.794,.869,.798,.788]
 ];
 const pane=(a,b,u,i)=>mix(a[i],b[i],u);
 for(let j=1;j<glass.length;j++){
   const a=glass[j-1],b=glass[j];
   const roof=(u,t)=>{
     const x=2*u-1;
     return [x*pane(a,b,t,1),pane(a,b,t,3)+.054*(1-x*x),pane(a,b,t,0)];
   };
   patch(j===3||j===5?TRIM:WINDOW,12,1,roof);
   for(const side of [-1,1]){
     patch(j<3?PAINT:WINDOW,3,1,(u,v)=>[side*mix(pane(a,b,v,1),pane(a,b,v,2),u),
       mix(pane(a,b,v,3),pane(a,b,v,4),u),pane(a,b,v,0)]);
     bar(PAINT,[a[1]*side,a[3],a[0]],[b[1]*side,b[3],b[0]],j===6?.062:.075);
     bar(TRIM,[a[2]*side,a[4]+.01,a[0]],[b[2]*side,b[4]+.01,b[0]],.056);
     bar(ALLOY,[a[2]*side,a[4]+.039,a[0]],[b[2]*side,b[4]+.039,b[0]],.014);
   }
 }
 for(const side of [-1,1]){
   bar(TRIM,[.63*side,1.342,-.566],[.858*side,.843,-.473],.048);
   bar(PAINT,[.633*side,1.303,-.804],[.837*side,.887,-1.041],.121);
   bar(TRIM,[.633*side,1.299,-.759],[.84*side,.859,-1.003],.034);
 }
 block(STOP,0,1.31,-.806,.73,.025,.035);
 // Sculpted Kamm tail, diffuser, twin lamps and a recessed rear plate.
 const tail=(u,v,z,lo,hi,w=.939)=>[w*u,mix(lo,hi,v),z+.151*Math.pow(Math.abs(u),3)];
 patch(PAINT,24,5,(u,v)=>tail(2*u-1,v,-2.345-.037*Math.sin(v*pi),.138,.772));
 patch(TRIM,24,1,(u,v)=>tail(2*u-1,v,-2.399,.57,.726));
 patch(GRILLE,20,1,(u,v)=>tail(2*u-1,v,-2.393,.163,.402,.858));
 patch(RED,20,1,(u,v)=>tail(2*u-1,v,-2.411,.63,.649,.884));
 // A carbon lip follows both rear shoulders, with a single continuous seam.
 patch(TRIM,34,7,(u,v)=>{
   const t=2*u-1,a=v*2*pi;
   return [.914*t,.867+.044*Math.cos(a)+.052*t*t,
     -2.321+.108*t*t+.112*Math.sin(a)];
 });
 patch(PAINT,30,2,(u,v)=>{
   const t=u*2-1;
   return [t*(.921+.015*v),.756+.09*v+t*t*(.022+.034*v),
      -2.361+.17*t*t*t*t+.029*v];
 });
 patch(TRIM,24,1,(u,v)=>tail(2*u-1,v,-2.403,.539,.575,.893));
 for(const side of [-1,1]){
   bar(ALLOY,[0,.748,-2.405],[side*.126,.783,-2.404],.012);
   bar(ALLOY,[0,.746,-2.406],[side*.081,.739,-2.405],.01);
   bar(TRIM,[side*.43,.862,-1.76],[side*.539,.896,-1.71],.011);
   for(let i=0;i<3;i++){
     const z=-1.91-i*.055;
     bar(TRIM,[side*.356,curve(z,3)+.034,z],[side*.678,top(z)+.018,z+.02],.021,.016);
   }
 }
 for(const x of [-.525,-.30,-.16,.16,.30,.525])block(TRIM,x,.193,-2.34,.036,.146,.19);
 for(const side of [-1,1]){
   for(const h of [.60,.67])patch(RED,12,1,(u,v)=>{
     const p=tail(side*(.43+.545*u),v,-2.414,h,h+.027);
     p[1]+=.026*u*u;return p;
   });
   bar(RED,[.915*side,.624,-2.276],[.952*side,.75,-2.135],.031);
   bar(AMBER,[.733*side,.56,-2.323],[.886*side,.585,-2.277],.029);
   block(REVERSE,side*.451,.362,-2.382,.117,.034,.019);
   for(const num of [.649,.774]){
     const x=side*num;
     patch(ALLOY,12,1,(u,v)=>[x+.057*Math.cos(u*2*pi),.238+.049*Math.sin(u*2*pi),-2.349+v*.119]);
     patch(TRIM,12,1,(u,v)=>[x+.049*v*Math.cos(u*2*pi),.238+.041*v*Math.sin(u*2*pi),-2.352]);
   }
   block(RED,side*.766,.431,-2.306,.201,.023,.021);
 }
 block(TRIM,0,.475,-2.387,.517,.164,.028);
 block(PLATE,0,.475,-2.405,.46,.116,.011);
 // Small lettering is cut directly into the show plate (CQ 023).
 const digits=['adef','abcdef','abcdef','abged','abgcd'];
 digits.forEach((bits,i)=>{
   const x=(i-2)*.076+(i>1?.008:-.008),z=-2.414;
   for(const ch of bits){
     const [a,b,h]=({a:[0,2,0],b:[1,1,1],c:[1,-1,1],d:[0,-2,0],e:[-1,-1,1],f:[-1,1,1],g:[0,0,0]})[ch];
     block(TRIM,x+a*.018,.475+b*.019,z,h?.009:.043,h?.039:.009,.003);
   }
   if(i===1)bar(TRIM,[x,.467,z],[x+.029,.43,z],.009);
 });
 // Nose inlet and a pair of thin, swept-back projector lamps.
 patch(PAINT,22,3,(u,v)=>[(2*u-1)*.912,.14+.431*v,2.32-.236*(2*u-1)**4]);
 block(GRILLE,0,.29,2.332,1.17,.245,.072);
 block(TRIM,0,.115,2.246,1.794,.074,.182);
 for(const side of [-1,1]){
   for(const h of [.556,.594])bar(WHITE,[side*.45,h,2.327],[side*.883,h+.088,2.108],.028);
   bar(TRIM,[side*.675,.257,2.272],[side*.798,.451,2.221],.131);
   bar(WHITE,[side*.828,.251,2.176],[side*.861,.547,2.139],.032);
   for(let k=0;k<3;k++)bar(TRIM,[side*(.49+k*.038),.809,1.033],[side*(.547+k*.044),.777,1.389],.017);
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
 hoop(TRIM,.089,.211,.089,.03);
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
 const uniforms={paint:{value:new T.Color('#ed4d0f')},signal:{value:new T.Vector4()},distanceAlong:{value:0}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 sprung.add(skin(material));
 const tyre=wheel(material),wheels=[];
 for(const side of [-1,1])for(const z of [-1.449,1.415]){
   const anchor=new T.Group(),rolling=tyre.clone();
   anchor.position.set(side*.839,.344,z);anchor.add(rolling);group.add(anchor);
   wheels.push({side,z,anchor,rolling});
 }
 function move(m,time){
   group.position.set(m.x,m.y,m.z);
   group.rotation.set(-m.pitch,m.heading,0,'YXZ');
   sprung.rotation.set(-m.lean,0,m.roll);
   sprung.position.y=.006*Math.sin(m.distance*2.4)*Math.min(1,Math.abs(m.speed)*.11);
   for(const {anchor,rolling,side,z} of wheels){
     anchor.rotation.y=(side<0?pi:0)+(z>0?m.steer*.32:0);
     rolling.rotation.x=side*m.spin;
   }
   uniforms.signal.value.set(m.speed<-.2?-.28:m.brake,m.steer,time,Math.min(1,Math.max(0,m.bore*.29)));
   uniforms.distanceAlong.value=m.s;
 }
 return {group,move,paint:value=>uniforms.paint.value.set(value)};
}
