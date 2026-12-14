import * as T from 'three';
import {day,sun,gold} from './sun.js';
import {streetPaint} from './asphalt.js';
import {lowPaths,stages,steps,run,point,projection,stairHeight,stagePlan,datum,rise} from './tidal-plan.js';
import {grove} from './plantings.js';

// Block joints follow the sweep of the stairs. Water marks stay
// horizontal and persist through the bedding on all four sections.
function limestone(){
 return new T.ShaderMaterial({
   uniforms:{day,sun,gold,aggregateMap:streetPaint.aggregateMap},side:T.DoubleSide,
   vertexShader:`
    varying vec3 p;
    varying vec2 st;
    void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;
      st=uv/1024.;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    uniform float day,gold;uniform vec3 sun;
    uniform sampler2D aggregateMap;
    varying vec3 p;
    varying vec2 st;
    float hash(vec2 q){
      vec3 h=fract(q.xyx*vec3(.1031,.1156,.0973));h+=dot(h,h.yzx+33.33);
      return fract((h.x+h.y)*h.z);
    }
    void main(){
      vec3 N=normalize(cross(dFdx(p),dFdy(p)));
      float flatness=abs(N.y);
      bool rock=st.y< -1.;
      vec2 uv=rock?vec2((p.x+p.z)+.63*p.y,p.y):st;
      vec2 m=texture2D(aggregateMap,(p.xz+vec2(.31,1.)*p.y)*.157).rg-.5;
      vec2 n=texture2D(aggregateMap,uv*vec2(.89,1.73)).rg-.5;
      float row=flatness>.75?floor(p.y/.057)+floor(st.y*3.18):floor(p.y*5.53);
      float q=uv.x*1.531+row*.53;
      float shade=hash(vec2(floor(q),row));
      float clear=1.-smoothstep(.024,.128,length(fwidth(p)));
      float wet=1.-smoothstep(.56,1.97,p.y+m.r*.29+.15*n.g);
      float line=1.-smoothstep(0.,.079,abs(p.y+.087*m.g-1.029));
      vec3 stone=mix(vec3(.161,.127,.098),vec3(.337,.28,.223),shade*.71+.16);
      stone*=.925+.39*m.r+.41*m.g+.322*n.g+.365*n.r;
      float seam=1.-smoothstep(.004,.016,abs(fract(q)-.5));
      float joint=1.-smoothstep(.005,.026,abs(fract((flatness>.75?st.y*3.18:p.y*5.53)+.5)-.5));
      float farEdge=1.-smoothstep(.0,.041,abs(st.y));
      stone*=1.+clear*(-.502*seam-.31*joint-.21*farEdge);
      stone*=1.+.38*clear*exp(-abs(fract(st.y*3.18)-.918)*39.);
      if(rock){
        float bedding=fract(p.y*6.31+(p.z-.44*p.x)*.591+.41*m.y+n.r*.184);
        vec3 amber=mix(vec3(.081,.049,.029),vec3(.242,.182,.132),.45+.63*m.g+.725*n.r);
        stone=amber*(.793+.29*bedding+.61*m.x+.57*n.y-.33*exp(-abs(bedding-.28)*13.));
      }
      stone=mix(stone,stone*vec3(.392,.469,.494),wet);
      stone*=1.+.216*line;
      vec3 lit=stone*(.426+.22*flatness+.613*max(.0,dot(N,sun)));
      lit*=mix(vec3(1.),vec3(1.23,.964,.79),gold);
      float glow=.724*exp(-abs(st.y-.062)*5.14)*exp(-abs(fract(st.x*.379)-.5)*4.);
      vec3 night=lit*vec3(.17,.183,.245)+vec3(.96,.438,.102)*stone*glow;
      gl_FragColor=vec4(mix(night,lit,day),1.);
    }`
 });
}
export function tidalSteps({put,box,beam,mat,district}){
 const pos=[],st=[],indices=[];
 function quad(a,b,c,d,w=1,depth=.18,r=0){
   const n=pos.length/3;
   for(const [x,y,z] of [a,b,c,d])
      pos.push(Math.round((x-324)*896),Math.round(y*896),Math.round((z-206)*896));
   st.push(0,r*1024,w*1024,r*1024,w*1024,(r+depth)*1024,0,(r+depth)*1024);
   indices.push(n,n+1,n+2,n,n+2,n+3);
 }
 const at=(i,u,v,h=stairHeight(v))=>{const [x,z]=point(i,u,v);return [x,h,z];};
 const floor=-.394;
 const trim=mat('#76716a'),light=mat('#d8c7a8'),basalt=mat('#4b4946');
 const rail=mat('#56483c',{metalness:.53}),oak=mat('#915835');
 const glow=mat('#eeddb0',{emissive:'#ffb35c',emissiveIntensity:1.13});
 for(let i=0;i<4;i++){
   district.terrain(stagePlan[i],(x,z)=>stairHeight(projection(i,x,z)),true);
   const ends=(v,h)=>[at(i,0,v,h),at(i,1,v,h)];
   const edge=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
   let from=0,h=datum;
   const tier=(v,y)=>{
      const [a,b]=ends(from,h),[d,c]=ends(v,h),[g,f]=ends(v,y);
      const w=edge(d,c),depth=.5*(edge(a,d)+edge(b,c));
      quad(a,b,c,d,w,depth);
      quad(d,c,f,g,w,h-y,.07);
      if(!i)quad(a,d,at(i,0,v,floor),at(i,0,from,floor),edge(a,d),h-floor);
      if(i===3)quad(b,c,at(i,1,v,floor),at(i,1,from,floor),edge(b,c),h-floor);
      from=v;h=y;
   };
   for(const v of stages)for(let j=0;j<steps;j++)tier(v+j*run/steps,h-rise);
   // Leave the landing edge open where short stairways continue
   // to the seasonal beach. Avoid drawing a wall over their risers.
   if(i===0)tier(1,floor);
   else{
     const u=lowPaths[i],w=i===3?.108:.071;
     const y=h;
     tier(1,y-rise);
     for(const [a,b] of [[0,u-w],[u+w,1]]){
        const l=at(i,a,1,y-rise),r=at(i,b,1,y-rise);
        quad(l,r,at(i,b,1,floor),at(i,a,1,floor),edge(l,r),y-rise-floor);
     }
     const ring=[point(i,u-w,1),point(i,u+w,1),point(i,u+w,1.077),point(i,u-w,1.077)];
     district.terrain(ring,(x,z)=>{
       const k=Math.max(1,Math.min(7,1+Math.floor((projection(i,x,z)-1)/.011)));
       return y-k*rise;
     },true);
     for(let j=0;j<7;j++){
       const t=1+.011*j,v=t+.011,level=y-(j+1)*rise;
       const a=at(i,u-w,t,level),b=at(i,u+w,t,level);
       const d=at(i,u-w,v,level),c=at(i,u+w,v,level);
       const z=j===6?floor:level-rise;
       quad(a,b,c,d,edge(a,b),edge(a,d));
       quad(d,c,at(i,u+w,v,z),at(i,u-w,v,z),edge(d,c),level-z);
       quad(a,d,at(i,u-w,v,floor),at(i,u-w,t,floor),edge(a,d),level-floor);
       quad(b,c,at(i,u+w,v,floor),at(i,u+w,t,floor),edge(b,c),level-floor);
     }
   }
   // Mooring bollards on the lower platform and approach markers
   // at each change of gradient. Keep a clear continuous walking lane.
   for(const u of [.107,.887]){
      const [x,y,z]=at(i,u,.971);
      box(.336,.135,.336,basalt,x,y+.06,z);box(.184,.354,.179,rail,x,y+.211,z);
      box(.326,.085,.218,rail,x,y+.352,z);
      box(.197,.047,.184,light,x,y+.281,z);
      district.block(x,z,.33,.33,y-.037,y+.412);
   }
   for(const v of stages){
     const y=stairHeight(v-.01);
     for(const u of [.036,.352,.632,.954]){
       const l=at(i,u-.009,v+.0007,y-.029),r=at(i,u+.009,v+.0007,y-.029);
       beam(l,r,.018,glow);
     }
   }
 }
 // Bedded rock outcrops on the resting terraces. Bury each base
 // in the slab. Horizontal joints emerge above the tide line.
 function outcrop(i,u,v,w,d,h,seed,site){
   let state=seed;
   const rand=()=>((state=state*16807%2147483647)/2147483647);
   const [x,y,z]=site||at(i,u,v);
   const ring=[],shape=[];
   const length=site?8:12;
   for(let j=0;j<length;j++){
     const a=(j+rand()*.45)*2*Math.PI/length,k=rand()*.19+.85;
     shape.push([Math.cos(a)*w*k,Math.sin(a)*d*k]);
   }
   const skirt=site?Math.min(-.18,...shape.map(([a,b])=>((district.soil.height(x+a,z+b)??-.11)-y-.071)/h)):-.27;
   const profile=site?[[skirt,.83],[.36,1],[.759,.894],[1,.634],[1.034,0]]:
     [[skirt,.83],[.18,1],[.58,.961],[.724,.811],[1,.466],[1.066,.0]];
   for(const [t,r] of profile){
     const last=ring.splice(0);
     for(const [dx,dz] of shape){
       const f=r*(.893+rand()*.175);
       ring.push([x+dx*f+.24*w*Math.max(t,-.13),y+h*t+r*(h*rand()*.093+dx*.117-dz*.083),z+dz*f-d*Math.max(t,-.11)*.17]);
     }
     if(last.length)for(let j=0;j<length;j++){
       const k=(j+1)%length;
       quad(last[j],last[k],ring[k],ring[j],1,1,-12);
     }
   }
   district.polygon([shape.map(([a,b])=>[x+a,z+b])],y+Math.min(-.133,skirt*h),y+h*1.18);
 }
 outcrop(2,.553,.637,.98,.912,1.154,5667);
 outcrop(2,.49,.647,.534,.66,.643,531);
 outcrop(2,.598,.62,.477,.563,.515,1355);
 outcrop(0,.436,.646,.764,.549,.763,3581);
 outcrop(0,.375,.634,.527,.423,.493,712);
 // Rock beds sit at the sampled height of the triangulated bank.
 // Keep three separate passages across the exposed riprap.
 let state=724438;
 const rnd=()=>((state=state*16807%2147483647)/2147483647);
 for(const [x,z,r] of [[306.4,228.4,.74],[314,229.8,.657],[317.4,237.3,1.29],
  [325.2,231.942,.917],[332.6,238.823,1.167],[342.866,228.461,1.327],
  [345.627,218.764,.931],[329.424,228.005,.66],[335.13,232.3,.684],[341.603,220.28,.68]]){
    for(let j=0;j<4;j++){
       const a=x+(j?j*.82*r*(j%2?1:-1):0),b=z+(j?1.14*r*(rnd()-.5)-j*.296:0);
       const y=district.soil.height(a,b),w=j?r*(.36+.437*rnd()):r;
       if(!(y>.19))continue;
       const d=w*(.43+.387*rnd());
       outcrop(0,0,0,w,d,.221+w*(.2+.473*rnd()),Math.round(rnd()*1e6),[a,y-.061,b]);
    }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Int16BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Int16BufferAttribute(st,2));g.setIndex(indices);
 const stepsMesh=put(new T.Mesh(g,limestone()),324,0,206);
 // Terrain height functions outlive assembly. Keep no source arrays in
 // their shared construction context after the packed attributes exist.
 pos.length=st.length=indices.length=0;
 stepsMesh.scale.setScalar(1/896);
 stepsMesh.userData.noMerge=true;stepsMesh.name='朝天门 · 临江大台阶';

 function handrail(i,u){
   const rh=(v,y)=>at(i,u,v,y);
   let v0=0,y=datum;
   const part=(v1,y1,landing)=>{
     const count=Math.ceil((v1-v0)*28);
     for(const [h,w,m] of [[.383,.039,rail],[.184,.022,trim],[-.012,.145,basalt],[.049,.028,glow]]){
       beam(rh(v0,y+h),rh(v1,y1+h),w,m);
     }
     for(let j=0;j<count;j++){
       const p=rh(v0+(v1-v0)*j/count,y+(y1-y)*j/count+.139);
       box(.043,.475,.043,rail,...p);
     }
     district.polygon([[point(i,u-.005,v0),point(i,u+.005,v0),
       point(i,u+.005,v1),point(i,u-.005,v1)]],floor,y+.393);
     if(landing){
       const p=rh((v1+v0)*.5,y+.161);
       box(.211,.316,.211,trim,...p);p[1]+=.191;
       box(.227,.076,.227,glow,...p);p[1]+=.051;
       box(.242,.033,.242,basalt,...p);
     }
     v0=v1;y=y1;
   };
   for(const v of stages){
     part(v,y,true);part(v+run,y-steps*rise,false);
   }
   part(1,y,true);
   box(.047,.477,.047,rail,...rh(1,y+.139));
 }
 for(const [i,u] of [[0,.015],[0,.996],[1,.986],[2,.991],[3,.985]])handrail(i,u);
 function bed(i,u,v,tree){
   const [x,y,z]=at(i,u,v),p=at(i,u+.02,v),a=Math.atan2(z-p[2],p[0]-x);
   const c=Math.cos(a),s=Math.sin(a);
   const coord=(l,h,d)=>[x+l*c+s*d,y+h,z-l*s+c*d];
   const B=(l,h,d,w,t,b,m)=>box(w,t,b,m,...coord(l,h,d),a);
   const len=tree?3.18:2.58;
   B(0,.115,0,len,.26,1.014,basalt);B(0,.234,0,len+.073,.049,1.096,light);
   B(0,.28,0,len-.122,.07,.924,trim);
   const ring=[];
   for(const [l,d] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const [x,,z]=coord(l*(len*.5+.029),0,d*.667);
     ring.push([x,z]);
   }
   district.polygon([ring],y-.167,y+.51);
   for(const k of [-1,1])B(k*len*.34,.092,-.676,.091,.176,.27,rail);
   for(let k=0;k<4;k++)B(0,.184,-.59-.047*k,len-.29,.031,.038,oak);
   B(0,.157,.514,len-.179,.017,.024,glow);
   for(let j=0;j<5;j++){
      const p=coord((j-2)*len*.18,.363,.104*Math.sin(j*17));
      grove(...p,.416,.269+.062*Math.cos(x*j),.36);
   }
   if(!tree)return;
   B(0,1.306,0,.114,2.063,.124,rail);
   district.block(x,z,.227,.237,y,y+2.43);
   for(let k=0;k<4;k++){
     const f=k*2.399+x;
     const p=coord(.659*Math.sin(f),2.471+.296*Math.cos(f*2.4),.63*Math.cos(f));
     beam(coord(0,1.431,0),p,.067,rail);
     grove(...p,.921,.813,.838);
   }
   grove(...coord(0,2.948,0),1.114,.856,.997);
 }
 bed(0,.238,.304,true);bed(0,.79,.637,false);bed(1,.327,.631,true);
 bed(1,.532,.302,false);bed(2,.343,.302,true);bed(2,.805,.311,false);
 bed(3,.221,.637,true);bed(3,.72,.305,true);
}
