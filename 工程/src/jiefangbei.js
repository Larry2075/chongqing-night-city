import {elements} from './prop-batch.js';
import {grove} from './plantings.js';
import {sunlight,day,gold} from './sun.js';
import * as T from 'three';
import {UNIT} from '../data/site-survey.js';
import {centralGrade,square,plazaArms} from './central-grade.js';
import {arcades} from './arcades.js';
import {dusk} from './atmosphere.js';

const {x:cx,z:cz,front,level}=square;
const floor=level+.076;
const tau=Math.PI*2;
const cv=Math.cos(Math.PI/8),radius=2.55/(2*Math.sin(Math.PI/8));
const face=(a,width,distance,y)=>[cx+Math.sin(a)*distance+Math.cos(a)*width,
    floor+y,cz+Math.cos(a)*distance-Math.sin(a)*width];
const metric=(a,l,d,y)=>face(a,l*UNIT,d*UNIT,y*UNIT);

// The wide OSM polygon is the footprint of the circular apron. Only the
// central octagon rises to the four clock faces. The published full height
// is 27.5 m. Intermediate courses follow the proportions of the monument.
function monument({put,tex,TICK,box,mat,district}){
  const xyz=[],normal=[],kind=[],uv=[],index=[];
  function quad(a,b,c,d,surface){
    const k=xyz.length/3;
    xyz.push(...a,...b,...c,...d);
    const n=new T.Vector3().fromArray(b).sub(new T.Vector3(...a))
      .cross(new T.Vector3().fromArray(d).sub(new T.Vector3(...a))).normalize();
    for(let i=0;i<4;i++){normal.push(n.x,n.y,n.z);kind.push(surface);}
    uv.push(0,0,1,0,1,1,0,1);
    index.push(k,k+1,k+2,k,k+2,k+3);
  }
  function course(lo,hi,r,s,material=0,n=8){
    for(let i=0;i<n;i++){
      const a=front+tau*(i-.5)/n,b=front+tau*(i+.5)/n;
      quad(metric(a,0,r,lo),metric(b,0,r,lo),metric(b,0,s,hi),metric(a,0,s,hi),material);
    }
  }
  // Continuous granite courses, a recessed shaft, cornice and helmet.
  const sections=[
    [-.25,9.68],[.18,9.68,1],[.18,8.92,2],[.39,8.92,1],[.39,8.12,2],[.57,8.12,1],
    [.57,6.8,2],[.75,6.8,1],[.75,5.68,2],[.94,5.68,1],[.94,4.79,2],
    [1.16,4.79,2],[1.33,4.44,1],[1.48,4.4,3],[1.54,4.18,1],[4.61,4.18,1],
    [4.71,4.39,2],[4.87,4.39,2],[4.98,4.06,3],[5.19,4.06,2],[5.29,radius,2],
    [18.99,radius,0],[19.14,3.54,2],[19.31,3.54,3],[19.38,3.34,1],
    [19.49,3.76,2],[19.81,3.76,2],[19.9,3.31,3],[20.12,3.31,1],
    [23.75,3.31,0],[23.83,3.5,2],[24,3.5,3],[24.12,3.17,1],
    [24.46,3.05,2],[24.73,2.91,2],[25.07,2.61,1],[25.54,2.14,1],
    [26.18,1.44,2],[26.63,.84,2],[26.94,.27,1],[27.5,.008,3]
  ];
  for(let i=1;i<sections.length;i++){
    const [y,r]=sections[i-1],[h,s,k]=sections[i];
    course(y,h,r,s,k,i<8?32:8);
  }
  course(.57,.57,6.8,5.96,2,32);
  const granite=mat('#827674',{emissive:'#ebbd8f',emissiveIntensity:.17});
  const stone=mat('#eed5ae',{emissive:'#ffd795',emissiveIntensity:.53});
  const bronze=mat('#754738',{metalness:.6});
  const strip=mat('#ffe6ad',{emissive:'#fbb452',emissiveIntensity:1.84});
  function inset(a,w,b,t,d,mode){
    quad(metric(a,-w,d,b),metric(a,w,d,b),metric(a,w,d,t),metric(a,-w,d,t),mode);
  }
  for(let j=0;j<8;j++){
    const angle=front+j*tau/8,edge=angle+tau/16;
    box(.43*UNIT,3.51*UNIT,.44*UNIT,granite,...metric(edge,0,4.11,3.05),edge);
    box(.57*UNIT,.29*UNIT,.6*UNIT,stone,...metric(edge,0,4.11,4.39),edge);
    box(.22*UNIT,13.62*UNIT,.19*UNIT,stone,...metric(edge,0,radius,12.13),edge);
    box(.19*UNIT,3.52*UNIT,.21*UNIT,bronze,...metric(edge,0,3.31,21.92),edge);
    for(const d of [-1,1]){
      box(.061*UNIT,13.31*UNIT,.061*UNIT,granite,...metric(angle,d*1.076,cv*radius,12.17),angle);
      box(.097*UNIT,2.79*UNIT,.073*UNIT,stone,...metric(angle,d*1.27,cv*4.18,3.03),angle);
    }
    box(1.99*UNIT,.052*UNIT,.16*UNIT,strip,...metric(angle,0,3.43,5.28),angle);
    if(j%2===0){
      inset(angle,1.184,20.55,23.24,3.31*cv+.018,4);
      inset(angle,1.02,5.92,18.54,radius*cv+.018,5);
      if(!j)inset(angle,.81,1.58,4.34,4.18*cv+.018,6);
    }else{
      // Stone reveals and narrow ventilation louvres between clock dials.
      for(let k=0;k<3;k++)box(.22*UNIT,1.99*UNIT,.07*UNIT,bronze,
        ...metric(angle,(k-1)*.35,cv*3.31,21.91),angle);
    }
  }
  const lettering=tex(160,1024,c=>{
    c.fillStyle='#000';c.fillRect(0,0,160,1024);
    c.font='bold 118px "Kaiti SC","STKaiti","KaiTi","Noto Serif CJK SC","Songti SC",serif';
    c.textBaseline='middle';c.textAlign='center';c.fillStyle='#fff';
    [...'人民解放纪念碑'].forEach((letter,i)=>c.fillText(letter,80,(i+.55)*1024/7,137));
  },[1,1],'mask');
  const time={value:0};
  TICK.push((ms,sim)=>{time.value=(sim??ms)*.001;});
  const g=new T.BufferGeometry();
  for(const [key,arr,size] of [['position',xyz,3],['uv',uv,2],['normal',normal,3],['layer',kind,1]])
    g.setAttribute(key,new T.Float32BufferAttribute(arr,size));
  g.setIndex(index);
  xyz.length=normal.length=uv.length=kind.length=index.length=0;
  const surface=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{lettering:{value:lettering},time,dusk},
    vertexShader:`attribute float layer;
      varying vec3 point,n;
      varying vec2 st;
      flat varying float tag;
      void main(){
        st=vec2(1.-uv.x,uv.y);n=normal;point=position;tag=layer;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform sampler2D lettering;
      uniform float time,dusk;
      varying vec3 point,n;
      varying vec2 st;
      flat varying float tag;
      const float tau=6.2831853;
      float hash(vec2 v){
        vec3 t=fract(v.xyx*vec3(.1031,.1147,.0973));t+=dot(t,t.zyx+31.14);
        return fract((t.x+t.z)*t.y);
      }
      float needle(vec2 p,float a,float w,float l){
        vec2 dir=vec2(sin(a),cos(a));
        float d=length(p-clamp(dot(dir,p),-.11,l)*dir);
        float fw=max(.002,fwidth(p.x)+fwidth(p.y));
        return 1.-smoothstep(w-fw*.5,w+fw*.5,d);
      }
      void main(){
        vec2 p=st*2.-1.;
        float h=(point.y-${floor.toFixed(4)})/.35;
        float edge=min(st.x,1.-st.x);
        float light=.451+.19*dot(n,normalize(vec3(.46,.2,.56)));
        light+=.44*exp(-abs(h-5.24)*.46)+.26*exp(-abs(h-19.8)*.6);
        vec3 c=vec3(.72,.543,.348);
        if(tag==1.)c=vec3(.278,.18,.119);
        if(tag==2.)c=vec3(.744,.536,.313);
        if(tag==3.)c=vec3(.962,.63,.198)*2.26;
        c*=light*(.91+.09*smoothstep(0.,.038,edge))*(1.-dusk*.33);
        float grain=hash(floor((point.xy+point.z*.76)*159.));
        float joint=1.-smoothstep(.003,.016,abs(fract((h-.2)*1.62)-.5));
        if(tag<3.)c*=(.96+.08*grain-.12*joint);
        if(tag==4.){
          p.y*=1.136;
          float r=length(p),angle=atan(p.x,p.y)/tau;
          if(r>1.)discard;
          c=vec3(1.38,1.16,.785);
          if(r>.83)c=vec3(.136,.072,.04);
          if(r>.891&&r<.952)c=vec3(.76,.512,.166);
          float hour=abs(fract(angle*12.+.5)-.5);
          float minutely=abs(fract(angle*60.+.5)-.5);
          float t=mix(21.,19.,dusk)*3600.+10.*60.+time;
          float hands=needle(p,t*tau/43200.,.049,.47)+needle(p,t*tau/3600.,.031,.673);
          if((hour<.066&&r>.655&&r<.814)||(minutely<.104&&r>.769&&r<.809)||r<.068)hands=1.;
          c=mix(c,vec3(.026,.021,.018),min(1.,hands));
          c=mix(c,vec3(.751,.04,.012),needle(p,floor(t)*tau/60.,.012,.71));
        }else if(tag==5.){
          float ink=texture2D(lettering,st).r;
          float relief=texture2D(lettering,st+vec2(.019,.004)).r;
          c*=1.-.58*relief;
          c=mix(c,vec3(.106,.031,.004)+vec3(.73,.327,.018)*(1.-relief),ink);
        }else if(tag==6.){
          c=vec3(.091,.049,.026);
          if(abs(p.x)>.914||abs(p.y)>.954||abs(p.x)<.04)c*=.32;
          if(abs(abs(p.x)-.141)<.03&&abs(p.y+.11)<.098)c=vec3(.857,.548,.13);
        }
        gl_FragColor=vec4(c,1.);
      }`});
  const mesh=put(new T.Mesh(g,surface),0,0,0);
  mesh.userData.noMerge=true;
  // Keep the outer annulus walkable. The landmark itself has a collision
  // shape distinct from the round platform in the map building layer.
  const fence=Array.from({length:32},(_,i)=>{
    const [x,,z]=face(i*tau/32,0,3.43,0);return [x,z];
  });
  district.polygon([fence],floor-.38,floor+1.08);
  const shaft=Array.from({length:8},(_,i)=>{
    const [x,,z]=metric(front+(i+.5)*tau/8,0,4.25,0);return [x,z];
  });
  district.polygon([shaft],floor,floor+27.5*UNIT);
}

// One continuous material keeps grout and inlaid bands registered across
// the plaza and all four streets. Geometry carries the actual street grade.
// Barycentric contact on exactly the two triangles that span a pair
// of pavement sections. Tapered entrances have variable widths and
// crossfall, which a path radius and centreline cannot represent.
function contact(strip){
 return (x,z)=>{
    for(let i=0;i+11<strip.length;i+=6){
       for(let j=0;j<2;j++){
         const a=i+3*j,b=a+3,c=b+3;
         const u=x-strip[a],v=z-strip[a+2];
         const bx=strip[b]-strip[a],bz=strip[b+2]-strip[a+2];
         const cx=strip[c]-strip[a],cz=strip[c+2]-strip[a+2];
         const det=bx*cz-bz*cx;
         if(Math.abs(det)<1e-9)continue;
         const m=(u*cz-v*cx)/det;
         if(m< -1e-6||m>1.000001)continue;
         const n=(v*bx-u*bz)/det;
         if(n< -1e-6||m+n>1.000001)continue;
         return (1-m-n)*strip[a+1]+m*strip[b+1]+n*strip[c+1];
       }
    }
 };
}

function paving({put,district}){
  const v=[],st=[],indices=[];
  function piece(x,z,y,offset,travel){
    v.push(x,y,z);st.push(offset,travel);
    return v.length/3-1;
  }
  const n=64,apron=[],boundaries=[];
  const middle=piece(cx,cz,floor,0,0);
  for(let i=0;i<=n;i++){
    const a=tau*i/n;
    const k=piece(cx+13.2*Math.sin(a),cz+13.2*Math.cos(a),floor,0,0);
    if(i){indices.push(middle,k-1,k);apron.push([v[k*3],v[k*3+2]]);}
    boundaries.push(k);
  }
  for(const [j,points] of plazaArms.entries()){
    const [x,z]=points[0],zone=Math.hypot(x-cx,z-cz);
    const trace=[[cx+(x-cx)*8.7/zone,cz+(z-cz)*8.7/zone],...points];
    const start=v.length;
    let length=0;
    const width=[3.59,2.88,3.55,3.05][j];
    for(let i=1;i<trace.length;i++){
      const [ax,az]=trace[i-1],[bx,bz]=trace[i],L=Math.hypot(bx-ax,bz-az);
      const nx=(bz-az)/L,nz=(ax-bx)/L,steps=Math.ceil(L/1.24);
      const end=i===trace.length-1&&j!==2;
      for(let q=i===1?0:1;q<=steps;q++){
        const t=q/steps;
        const x=ax+(bx-ax)*t,z=az+(bz-az)*t;
        const radius=end?width*Math.min(1,.52+(L-t*L)*.156):width;
        const off=end?Math.min(1,(L-t*L)*.42):1;
        for(const side of [-1,1]){
          const u=x+side*nx*radius,w=z+side*nz*radius;
          piece(u,w,centralGrade(u,w)+.029+(1-off)*.015,side*radius,length+t*L);
        }
        const k=v.length/3;
        if(v.length-start>6)indices.push(k-4,k-3,k-2,k-2,k-3,k-1);
      }
      length+=L;
    }
    const ring=[],strip=new Float32Array(v.slice(start));
    const old=boundaries.length;
    boundaries.push(-1);
    for(let k=start;k<v.length;k+=6){
      ring.push([v[k],v[k+2]]);boundaries.push(k/3);
    }
    for(let k=v.length-3;k>=start;k-=6){
      ring.push([v[k],v[k+2]]);boundaries.push(k/3);
    }
    boundaries.push(boundaries[old+1]);
    district.terrain(ring,contact(strip),true);
  }
  district.terrain(apron,floor,true);
  let last=-1,low=-1;
  for(const i of boundaries){
     if(i<0){last=-1;continue;}
     const x=v[3*i],y=v[3*i+1],z=v[3*i+2];
     const h=district.soil.height(x,z)??(y-.45);
     const j=piece(x,z,Math.min(y-.09,h-.263),st[2*i],st[2*i+1]);
     if(last>=0)indices.push(last,low,i,i,low,j);
     last=i;low=j;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2));
  g.setIndex(indices);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{dusk},
    vertexShader:`varying vec2 q,route;
    void main(){
      vec2 d=position.xz-vec2(${cx},${cz});
      q=mat2(.8178,.5755,-.5755,.8178)*d;
      route=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 q,route;
    uniform float dusk;
    float hash(vec2 p){vec3 t=fract(p.xyx*.1031);t+=dot(t,t.zyx+33.33);return fract((t.x+t.z)*t.y);}
    float band(float x,float w){float k=clamp(fwidth(x),.001,.41);return 1.-smoothstep(w-k,w+k,abs(x));}
    void main(){
      float r=length(q);
      vec2 tile=q/vec2(.516,.322);
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 f=abs(fract(tile)-.5);
      float vein=hash(floor(tile));
      vec3 c=mix(vec3(.083,.094,.124),vec3(.133,.143,.144),vein);
      if(r<12.9){
        float stepper=abs(fract(r*.343)-.5);
        float wind=abs(fract(atan(q.x,q.y)*2.54648)-.5);
        c*=.98-.39*band(stepper,.068)-.23*band(wind,.042);
        c+=vec3(.156,.092,.039)*(band(r-4.19,.068)+band(r-10.91,.032));
        c+=vec3(.216,.147,.069)*exp(-abs(r-3.5)*1.28);
      }else{
        float edge=abs(route.x);
        c*=1.-.48*band(edge-1.52,.16);
        c+=vec3(.034,.027,.021)*band(edge-1.68,.05);
        c+=exp(-pow(5.2*abs(fract(route.y/9.5)-.5),2.))*vec3(.066,.042,.021);
      }
      c*=1.-.41*band(.5-max(f.x,f.y),.013);
      c*=.94+.12*hash(floor(q*142.));
      gl_FragColor=vec4(c*(.79+.21*dusk),1.);
    }`});
  const mesh=put(new T.Mesh(g,mat),0,0,0);mesh.userData.noMerge=true;
}

export function buildSquare(kit){
  monument(kit);
  paving(kit);
  gardens(kit);
  arcades(kit);
}

// Alternating flower beds, stone edging and the low perimeter rail.
function gardens({put,mat,box,beam,district}){
  const gold=mat('#936033',{metalness:.51});
  const seedLight=mat('#b48b51',{emissive:'#ffac49',emissiveIntensity:.59});
  const lamp=mat('#fff3cc',{emissive:'#ffc267',emissiveIntensity:2.3});
  const iron=mat('#2d2630'),tile=mat('#624d46');
  const lights=elements(put,new T.IcosahedronGeometry(1,1),lamp);
  function streetLight(x,z,angle){
    const y=centralGrade(x,z)+.04;
    const local=(u,h,d=0)=>[x+Math.cos(angle)*u+Math.sin(angle)*d,y+h,z-Math.sin(angle)*u+Math.cos(angle)*d];
    box(.24,.31,.24,iron,...local(0,.135),angle);
    box(.106,1.69,.106,iron,...local(0,1.009),angle);
    for(const h of [.311,.431,1.49,1.671,1.963])box(.142,.061,.142,gold,...local(0,h),angle);
    for(const side of [-1,1]){
      beam(local(0,1.567),local(side*.31,1.844),.043,gold);
      beam(local(side*.31,1.844),local(side*.31,2.06),.043,gold);
      box(.159,.061,.159,iron,...local(side*.31,1.996),angle);
      lights.add(...local(side*.31,2.14),.118,.143,.118);
    }
    box(.087,.413,.087,iron,...local(0,2.014),angle);
    lights.add(...local(0,2.32),.144,.178,.144);
  }
  for(let i=0;i<4;i++){
    const a=front+tau*(i+.5)/4;
    const [x,,z]=face(a,0,9.27,0);
    // Keep the outer furniture out of the four radial walking lanes.
    streetLight(x,z,a);
    const base=centralGrade(x,z);district.block(x,z,.23,.23,base,base+2.21);
    for(const dir of [-1,1]){
      box(1.29,.165,.437,tile,...face(a,dir*1.33,9.29,.08),a);
      for(let k=0;k<5;k++)box(1.32,.036,.067,gold,...face(a,dir*1.33,9.11+.089*k,.181),a);
      const [u,,v]=face(a,dir*2.58,9.93,0);
      const g=centralGrade(u,v);
      district.block(u,v,.73,.73,g,g+1.61);
      box(.891,.284,.894,tile,u,g+.13,v,a);
      box(.091,1.59,.091,iron,u,g+.814,v,a);
      grove(u,g+1.981,v,1.044,1.028,1.027);
    }
  }
  for(const [i,arm] of plazaArms.entries()){
    const [x,z]=arm[0],[u,v]=arm.at(-1);
    const angle=Math.atan2(u-x,v-z),l=Math.hypot(u-x,v-z);
    for(let d=7,j=0;d<l-3.4;d+=10.86,j++){
      const o=(j%2?1:-1)*(i===0?2.18:2.04);
      streetLight(x+(u-x)*d/l+o*Math.cos(angle),z+(v-z)*d/l-o*Math.sin(angle),angle);
    }
  }
  lights.finish();
  const count=94;
  for(let i=0;i<count;i++){
    const a=tau*i/count,b=tau*(i+1)/count;
    beam(face(a,0,3.36,.328),face(b,0,3.36,.328),.026,gold);
    if(i%2===0){
      box(.037,.353,.037,gold,...face(a,0,3.36,.166),a);
      box(.040,.040,.040,seedLight,...face(a,0,3.36,.36),a);
    }
    if(Math.abs(Math.sin((a-front)*2))<.23)continue;
    beam(face(a,0,3.196,.094),face(b,0,3.196,.094),.162,tile);
    beam(face(a,0,2.37,.212),face(b,0,2.37,.212),.146,tile);
  }
  // Low flower clusters share a single geometry and instanced colour.
  const flowers=[],colors=[];
  const palette=['#dc3d36','#bc2252','#d8941b','#e7732f','#682745','#236439'].map(k=>new T.Color(k));
  let seed=245;
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  for(let i=0;i<177;i++)for(let j=0;j<5;j++){
    const t=tau*(i+random()*.71)/177;
    if(Math.abs(Math.sin((t-front)*2))<.26)continue;
    const r=2.412+.163*j;
    const h=.26+.055*random()+.068*Math.sin(j*.78);
    flowers.push(...face(t,0,r,h),.102+random()*.028);
    const k=j===0||j===4?5:j===1?0:j===2?2:i%5===0?1:3;
    colors.push(palette[k].clone().multiplyScalar(1.31+random()*.94));
  }
  const g=new T.InstancedBufferGeometry(),sphere=new T.IcosahedronGeometry(1,0);
  g.setAttribute('position',sphere.attributes.position);
  g.setAttribute('cluster',new T.InstancedBufferAttribute(new Float32Array(flowers),4));
  const tint=new Uint8Array(colors.length*3);
  for(const [i,c] of colors.entries())for(const [j,k] of ['r','g','b'].entries())
    tint[i*3+j]=Math.min(255,Math.round(161*c[k]));
  g.setAttribute('tint',new T.InstancedBufferAttribute(tint,3,true));
  g.instanceCount=colors.length;
  const m=new T.ShaderMaterial({
    vertexShader:`attribute vec4 cluster;attribute vec3 tint;varying vec3 petal;
    void main(){
      vec3 pos=cluster.xyz+position*cluster.w*vec3(1.28,.962,1.128);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      petal=tint*(.93+.72*position.y);
    }`,
    fragmentShader:`varying vec3 petal;void main(){gl_FragColor=vec4(petal,1.);}`});
  const flower=put(new T.Mesh(g,m),0,0,0);
  flower.userData.noMerge=true;
  g.boundingSphere=new T.Sphere(new T.Vector3(cx,floor+.33,cz),3.61);
}
