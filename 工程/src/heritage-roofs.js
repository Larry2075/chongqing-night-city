import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {day,gold,sun} from './sun.js';
import {streetPaint} from './asphalt.js';
import {hallPoint,hallY} from './dong-plan.js';
import {gateRoofs} from './guild-gate.js';
import {enclosure} from './fire-walls.js';
import {roofPlan} from './roof-plan.js';

// Cylinder tiles are resolved in screen space. Across the river they average
// to slate, without a texture atlas or rows of detached decorative rods.
function ceramic(repeated=false){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{day,sun,gold,aggregateMap:streetPaint.aggregateMap},
  defines:repeated?{WINGS:1}:{},
  vertexShader:`varying vec3 wp;varying vec2 st;flat varying float tag;
#ifdef WINGS
    attribute vec4 lift;
    attribute vec3 along,across,origin;
    attribute vec2 axis;
    attribute vec4 extent;
    attribute float ridge;
#else
    attribute float kind;
#endif
    void main(){
#ifdef WINGS
      float u=dot(position.xy,extent.xy);
      float v=position.z*extent.y+lift.x*ridge;
      float h=lift.y+dot(lift.zw,extent.zw);
      wp=origin+vec3(axis.x*u-axis.y*v,h,axis.y*u+axis.x*v);
      st=vec2(dot(along,vec3(1.,extent.xy)),dot(across,vec3(1.,extent.xy)));
      wp=floor(wp*320.+.5)/320.;
      st=floor(st*512.+.5)/512.;
      tag=uv.x;
#else
      wp=(modelMatrix*vec4(position,1.)).xyz;st=uv/512.;tag=kind;
#endif
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader:`uniform float day,gold;uniform vec3 sun;uniform sampler2D aggregateMap;
    varying vec3 wp;varying vec2 st;flat varying float tag;
    void main(){
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
      vec3 eye=normalize(cameraPosition-wp);
      vec2 cell=st*vec2(11.4,9.6),edge=abs(fract(cell)-.5);
      vec2 blend=1.-smoothstep(vec2(.16),vec2(.97),fwidth(cell));
      vec2 wear=texture2D(aggregateMap,st*.461).rg-.5;
      float grain=texture2D(aggregateMap,wp.xz*.136).r-.51;
      float exposed=max(0.,dot(n,sun));
      float glint=pow(max(.0,dot(normalize(eye+sun),n)),17.);
      float tube=cos(6.28318*cell.x);
      float course=smoothstep(.31,.5,edge.y)*blend.y;
      vec3 col=vec3(.072,.090,.104);
      vec3 rim=vec3(.0);
      if(tag<1.5){
        float lip=.38*pow(.51+.49*tube,3.)-.60*smoothstep(.298,.477,edge.x)+.037;
        col*=1.+blend.x*(lip-.217*sin(6.28318*cell.x))-.31*course;
        col*=1.+.68*grain+.31*wear.x;
        col+=vec3(.122,.121,.107)*day*glint*(.59+.438*tube*blend.x);
        col+=vec3(.106,.078,.033)*smoothstep(.26,.4,grain+wear.x*.34);
        if(abs(wp.x+103.5)<9.&&abs(wp.z-418.)<8.)col*=vec3(.368,1.05,.84);
        if(tag>.5)col*=vec3(.866,.841,.741);
      }else if(tag<2.5){
        // Lacquered fascia, scalloped tile ends and a fine ochre drip line.
        float cap=smoothstep(.52,.69,st.y-.11*tube*blend.x);
        float band=1.-smoothstep(.037,.093,abs(st.y-.29));
        col=mix(vec3(.123,.041,.021),vec3(.076,.091,.106),cap);
        col*=1.-.41*blend.x*smoothstep(.21,.44,edge.x)+.43*wear.x;
        col=mix(col,vec3(.597,.293,.067),band);
        rim=vec3(.296,.126,.026)*(.41+band);
      }else if(tag<3.5){
        col=vec3(.039,.021,.014)*(.837+.29*tube*blend.x+.21*wear.x);
      }else if(tag<4.5){
        col=vec3(.163,.15,.115)*(.8+.11*wear.y-.24*blend.x*smoothstep(.41,.5,edge.x));
        rim=vec3(.031,.021,.012);
      }else if(tag<5.5){
        col=vec3(.609,.325,.091)*(.931+.27*wear.x);
        rim=vec3(.64,.30,.058);
      }else if(tag<6.5){
        // Limewash, coal-grey stone dado, and circular tracery vents.
        vec2 speck=texture2D(aggregateMap,st*.111).rg-.5;
        float streak=texture2D(aggregateMap,st*vec2(.113,.017)).g;
        float age=smoothstep(.028,.71,st.y+.115*wear.y-.16*streak);
        col=mix(vec3(.387,.172,.028),vec3(.735,.359,.044),.458+.42*age+.139*speck.g);
        col*=.956+.211*wear.r+.122*speck.g+.079*streak;
        float edge=1.-smoothstep(.103,.119,st.y);
        col=mix(col,vec3(.139,.117,.084)*(.88+.45*grain),edge);
        vec2 fv=vec2((fract(st.x/2.316+.5)-.5)*2.316,st.y-1.391);
        float f=length(fv),fw=min(.075,max(.002,length(fwidth(st))*.43));
        float trim=1.-smoothstep(.218-fw,.218+fw,f);
        float lip=1.-smoothstep(.021,.033,abs(f-.221));
        float grille=1.-smoothstep(.164-fw,.164+fw,f);
        vec2 lines=abs(fract(vec2(fv.x+fv.y,fv.x-fv.y)*9.+.5)-.5);
        float grid=1.-smoothstep(.042,.156,min(lines.x,lines.y));
        grid=mix(.269,grid,1.-smoothstep(.018,.049,fw));
        vec3 vent=mix(vec3(.017,.014,.011),vec3(.175,.083,.027),grid);
        col=mix(col,vec3(.152,.096,.053),trim);
        col=mix(col,vent,grille)+vec3(.093,.044,.019)*lip;
        float pool=.591+.409*cos(st.x*2.713);
        float wash=.103+.046*age+.63*pool*exp(-max(.0,st.y-.47)*.587);
        wash*=.851+.294*streak+.095*wear.x;
        rim=vec3(.824,.29,.032)*wash*(1.-trim)+vec3(.47,.181,.047)*grille*(1.-grid);
      }else{
        col=vec3(.187,.047,.018)*(.81+.354*wear.y);
        rim=vec3(.032,.012,.008);
      }
      vec3 accent=vec3(1.,.969,.925)-vec3(0.,.292,.531)*gold;
      vec3 ambient=vec3(.433,.52,.609)+.324*max(n.y,0.);
      vec3 light=ambient+accent*exposed*(.794+.39*gold);
      gl_FragColor=vec4(mix(col*vec3(.202,.258,.411)+rim,col*light,day),1.);
    }`
 });
}
function sheet(){
 const xyz=[],indices=[],uv=[],kind=[];
 function vertex(p,s,t,tag){
   const id=kind.length;
   xyz.push(...p);kind.push(tag);uv.push(s,t);
   return id;
 }
 function row(points,tag){
   return points.map(([p,s,t])=>vertex(p,s,t,tag));
 }
 function join(a,b){
   for(let i=1;i<a.length;i++)indices.push(a[i-1],a[i],b[i],b[i],b[i-1],a[i-1]);
 }
 function band(a,b,w,h,tag){
   join(row([[a,0,0],[b,0,1]],tag),row([[w,1,0],[h,1,1]],tag));
 }
 function finish(put,material){
   const geom=new T.BufferGeometry(),{center,scale}=gridPosition(geom,xyz,320);
   geom.setAttribute('uv',new T.Int16BufferAttribute(uv.map(v=>Math.round(v*512)),2));
   geom.setAttribute('kind',new T.Uint8BufferAttribute(kind,1));
   geom.setIndex(indices);
   const mesh=put(new T.Mesh(geom,material),...center);mesh.scale.setScalar(scale);
   mesh.name='灰瓦 · 山墙与天井';mesh.userData.noMerge=true;
 }
 return {vertex,row,join,band,indices,finish,xyz,uv,kind};
}

function lower([x,y,z],d){return [x,y-d,z];}
// Painted timber closes the underside right back to the surveyed wall plate.
function soffit(g,run,level){
 const top=[],fascia=[],plate=[];
 for(const [p,s] of run){
   top.push([p,s,1]);fascia.push([lower(p,.092),s,0]);
   plate.push([[p[0],level,p[2]],s,0]);
 }
 g.join(g.row(top,2),g.row(fascia,2));
 g.join(g.row(fascia,3),g.row(plate,3));
}
function wing(g,f,p,rect,k){
 const [a,b,l,h]=rect,flip=h-l>b-a;
 const gx=(a+b)*.5,gz=(h+l)*.5;
 const hall=p.zone==='huguang';
 const d=Math.min(h-l,b-a),w=Math.max(h-l,b-a);
 const projection=Math.min(d*.149,f.rects.length>1?.123:hall?.302:.241);
 const U=w*.5+projection,V=d*.5+projection;
 const level=p.top-.013-k*.004;
 const base=level+.142;
 const rise=Math.min(hall?1.87:1.38,d*(hall?.253:.212))+.034;
 const gable=d>.9&&(hall||p.seed%4!==0);
 const sweep=Math.min(hall?.241:.131,rise*.37);
 const [x,z]=f.point(gx,gz),[a0,a1]=f.point(gx+(flip?0:1),gz+(flip?1:0));
 const form=2*Number(hall)+Number(gable);
 const key=(Math.floor(x/221)+Math.floor(z/221)*256)*4+form;
 if(!g.has(key))g.set(key,{form,hall,gable,data:[],bounds:new T.Box3()});
 const q=g.get(key),high=base+rise+sweep+.283;
 q.data.push(x,level,z,a0-x,a1-z,U,V,rise,sweep,Math.min(.065,V*.16));
 const dx=Math.abs(a0-x)*U+Math.abs(a1-z)*V+.01;
 const dz=Math.abs(a1-z)*U+Math.abs(a0-x)*V+.01;
 q.bounds.expandByPoint(new T.Vector3(x-dx,level-.016,z-dz));
 q.bounds.expandByPoint(new T.Vector3(x+dx,high,z+dz));
 return high;
}

// Once the roof family is chosen, every position and UV component is
// affine in the five remaining dimensions. Evaluate the six basis shapes
// once per family. Each hall then needs ten floats including its pose.
function profile(hall,gable,U=0,V=0,rise=0,sweep=0,ridge=0){
 const g=sheet(),cut=gable?.53:1,inset=V*(gable?.344:.76);
 const level=0,base=.142;
 const point=(u,v,y)=>[u,y,v];
 function P(r,t,side){
   const u=r*(U-inset*Math.min(1,t/cut)),v=side*V*(1-t);
   const end=Math.pow(Math.abs(r),5);
   const y=base+rise*t*(.514+.486*t)+sweep*end*((1-t)*(1-t)*Math.pow(Math.abs(side),4)+t*t*.694);
   return point(u,v,y);
 }
 // Hip and gable surfaces meet on identical vertices, including curled corners.
 const rows=gable?[0,.262,cut,.817,1]:[0,.358,.728,1];
 const span=hall?[-1,-.82,-.58,0,.58,.82,1]:[-1,-.702,0,.702,1];
 const tag=hall?1:0;
 for(const side of [-1,1]){
   let prev;
   for(const t of rows){
     const q=span.map(r=>[P(r,t,side),r*(U-inset*Math.min(1,t/cut)),(1-t)*V]);
     const line=g.row(q,tag);if(prev)g.join(prev,line);
     else soffit(g,q,level);
     prev=line;
   }
 }
 for(const r of [-1,1]){
   let prev;
   // Lower hip, then close the short vertical gable above the slope break.
   for(const t of rows){
     const q=span.map(j=>[P(r,t,j),j*V*(1-t),U-inset*Math.min(1,t/cut)+Math.max(0,t-cut)]);
     const line=g.row(q,t>cut?3:tag);
     if(prev)g.join(prev,line);else soffit(g,q,level);
     prev=t===cut?g.row(q,3):line;
   }
 }
 // A dark timber ceiling. Its top is inside the walls, not above their cap.
 g.band(point(-U,-V,level),point(-U,V,level),point(U,-V,level),point(U,V,level),3);
 let last;
 for(const t of span){
   const x=t*(U-inset),y=P(t,1,1)[1],c=hall?.197:.071;
   const crest=y+.079+c*Math.pow(Math.abs(t),12);
   const q=[[-ridge,y-.048],[-ridge*.71,crest-.043],[0,crest],[ridge*.71,crest-.043],[ridge,y-.048]];
   const row=g.row(q.map(([u,h],i)=>[point(x,u,h),x,i*.2]),4);
   if(last)g.join(last,row);
   if(Math.abs(t)===1){
     g.band(point(x,-ridge,y-.049),point(x,ridge,y-.049),point(x,-ridge*.71,crest-.042),point(x,ridge*.71,crest-.042),hall?5:4);
     g.indices.push(row[1],row[2],row[3]);
   }
   last=row;
 }
 return g;
}

// Keep oblique and curved outlines exact. Neighbouring triangles evaluate
// their common edge at the same four intervals, even with opposing winding.
function shaped(g,f,p){
 const lines=f.rings.flatMap(r=>r.map(([x,z],i)=>{
   const [u,v]=r[(i+1)%r.length],dx=u-x,dz=v-z;
   return {x,z,dx,dz,scale:1/(dx*dx+dz*dz||1)};
 }));
 const point=(u,v,y)=>{
   const [x,z]=f.point(u,v);return [x,y,z];
 };
 const base=p.top+.145,all=f.rings.flat();
 let high=base;
 const level=(u,v)=>{
   let d=9;
   for(const {x,z,dx,dz,scale} of lines){
     const t=Math.min(1,Math.max(0,((u-x)*dx+(v-z)*dz)*scale));
     d=Math.min(d,(x+t*dx-u)**2+(z+t*dz-v)**2);
   }
   const y=base+.432*Math.sqrt(d);
   high=Math.max(high,y);return y;
 };
 const shapes=f.rings.map(r=>r.map(([x,v])=>new T.Vector2(x,v)));
 for(const tri of T.ShapeUtils.triangulateShape(shapes[0],shapes.slice(1))){
   const [[x,z],[u,v],[a,b]]=tri.map(i=>all[i]);
   let prev;
   for(let i=0;i<=4;i++){
     const row=[];
     for(let j=0;j<=4-i;j++){
       const m=x+(u-x)*i*.25+(a-x)*j*.25,n=z+(v-z)*i*.25+(b-z)*j*.25;
       row.push(g.vertex(point(m,n,level(m,n)),m,n,0));
       if(!prev)continue;
       g.indices.push(prev[j],prev[j+1],row[j]);
       if(j)g.indices.push(row[j-1],prev[j],row[j]);
     }
     prev=row;
   }
 }
 for(const {x,z,dx,dz} of lines)soffit(g,[[point(x,z,base),0],[point(x+dx,z+dz,base),Math.hypot(dx,dz)]],p.top-.009);
 return high;
}
function pattern(hall,gable){
 const [b,u,v,y,s,r]=[-1,0,1,2,3,4].map(id=>profile(hall,gable,...[0,1,2,3,4].map(k=>Number(id===k))));
 const values=[];
 for(let i=0;i<b.kind.length;i++){
   const j=i*3,t=i*2;
   values.push(u.xyz[j],v.xyz[j],v.xyz[j+2],r.xyz[j+2],b.xyz[j+1],
     y.xyz[j+1]-b.xyz[j+1],s.xyz[j+1]-b.xyz[j+1],b.kind[i],0);
   for(const k of [t,t+1])values.push(b.uv[k],u.uv[k]-b.uv[k],v.uv[k]-b.uv[k]);
 }
 const a=new T.InterleavedBuffer(new Float32Array(values),15);
 const attr=(n,k)=>new T.InterleavedBufferAttribute(a,n,k);
 return {attributes:{position:attr(3,0),lift:attr(4,3),uv:attr(2,7),along:attr(3,9),across:attr(3,12)},
   index:new T.Uint16BufferAttribute(b.indices,1)};
}
function installWings(put,all){
 const library=[],material=ceramic(true);
 for(const {data,bounds,form,hall,gable} of all.values()){
   const shared=library[form]??=pattern(hall,gable);
   const g=new T.InstancedBufferGeometry();
   g.setIndex(shared.index);
   for(const [key,attr] of Object.entries(shared.attributes))g.setAttribute(key,attr);
   const pack=new T.InstancedInterleavedBuffer(new Float32Array(data),10);
   for(const [name,n,k] of [['origin',3,0],['axis',2,3],['extent',4,5],['ridge',1,9]]){
     g.setAttribute(name,new T.InterleavedBufferAttribute(pack,n,k));
   }
   g.instanceCount=data.length/10;
   g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
   const m=put(new T.Mesh(g,material),0,0,0);
   m.name='川东 · 灰瓦歇山';m.userData.noMerge=true;
 }
}
export function heritageRoofs({put,district}){
 const materials=ceramic(),sheets=new Map();
 const wings=new Map();
 const f={rects:[0],point:(u,v)=>{
   const [x,,z]=hallPoint(u,0,v);return [x,z];
 }};
 for(const [u,v,y,w,d] of gateRoofs){
   wing(wings,f,{zone:'huguang',top:hallY+y},[u-w/2,u+w/2,v-d/2,v+d/2],0);
 }
 function add(p){
   const key=Math.floor(p.x/114)+Math.floor(p.z/114)*256;
   const f=roofPlan(p);
   if((p.zone==='huguang'||!f.rects.length)&&!sheets.has(key))sheets.set(key,sheet());
   if(p.zone==='huguang')enclosure(sheets.get(key),district,p);
   const y=f.rects.length?Math.max(...f.rects.map((r,i)=>wing(wings,f,p,r,i))):shaped(sheets.get(key),f,p);
   if(p.id===1379109699){
     // The lower eaves and upturned ridge above the eastern porch.
     wing(wings,f,{zone:'huguang',top:p.base+1.718},[6.162,7.687,-1.574,1.725],0);
   }
   district.polygon(p.rings,p.top,y+.012);
 }
 function finish(){
   installWings(put,wings);
   for(const g of sheets.values())g.finish(put,materials);
 }
 return {add,finish};
}
