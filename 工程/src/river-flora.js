import * as T from 'three';
import {bank} from './gailan-shore.js';
import {gailan,pool} from '../data/gailan-basin.js';
import {parkSegments,theatreSegments,onParkWay} from './park-grid.js';
import {distanceToTile} from './tile-view.js';
import {nearestWalk,geo} from './geography.js';
import {day,sun} from './sun.js';
import {windTime} from './plantings.js';
import {carPosition,foot} from './vehicle-state.js';
import {streetClear} from './ground.js';

// Pampas and fountain grasses. Long outer blades droop under their own
// weight. Individual barbs follow the bend of the seed head. No alpha
// planes, cutout textures, or transparency sorting at the river edge.
function grassForm(){
 const xyz=[],uv=[],ix=[];
 const add=(x,h,z,v,k)=>{
   xyz.push(x,h,z);uv.push(v,k);return uv.length/2-1;
 };
 function section(x,y,z,a,w,t,k,join){
   const u=Math.sin(a)*w,v=Math.cos(a)*w;
   const j=add(x-u,y,z+v,t,k);
   add(x+u,y,z-v,t,k+.047);
   if(join)ix.push(j-2,j-1,j,j,j-1,j+1);
 }
 function blade(i,detail){
   const a=2.399963*i,x=Math.cos(a),z=Math.sin(a);
   const b=.5+.48*Math.sin(i*1.735+.119),k=.81+.16*Math.cos(i*1.11);
   const width=(detail?.023:.035)*(.813+.21*k);
   const lean=.34+.731*b;
   const n=detail?5:3;
   for(let j=0;j<=n;j++){
     const t=j/n,d=(.04+.19*b)+lean*t*(.38+.62*t);
     const h=k*t*(1.58-t*(.597+.718*b));
     section(d*x,h-.059,d*z,a+.722*t,width*(1.-t*t),t,b*.763,j);
   }
 }
 function plume(i,detail){
   const a=i*2.627,x=Math.cos(a),z=Math.sin(a),peak=1.318+.175*Math.cos(i*3.352);
   const r=.173+.223*Math.sin(i*.974),q=.173+.13*Math.cos(i*.45);
   const curve=t=>r*t*t+q*t;
   const end=t=>peak*(t-.08*t*t);
   for(let j=0;j<=4;j++){
     const t=j*.25,d=curve(t);
     section(d*x,end(t)-.021,d*z,a+.71*t,j<3?.007:j===3?.012:.006,t,1.24,j);
   }
   const n=detail?21:10;
   for(let j=0;j<n;j++){
     const t=j/n,u=.697+t*.274,v=u+.167-.072*t;
     const a=j*2.39996+i,d=curve(u),e=curve(v);
     const k=(.019+.059*Math.sin(t*3.141))*(detail?1.:.892);
     const h=end(u)-.035,p=add(d*x,h,d*z,t,2.21);
     const w=Math.cos(a),b=Math.sin(a);
     add(x*(d*.53+e*.47)+w*k,h+.059,z*(d*.53+e*.47)+b*k,t,2.67);
     add(x*e+w*k*.79,end(v)-.041,z*e+b*k*.79,t+.2,3.02);
     add(x*(d*.53+e*.47)+w*k*.47,h+.064,z*(d*.53+e*.47)+b*k*.47,t,2.37);
     ix.push(p,p+1,p+3,p+3,p+1,p+2);
   }
 }
 for(let i=0;i<6;i++)blade(i,false);
 plume(1,false);
 const far=ix.length;
 for(let i=6;i<13;i++)blade(i,true);
 plume(2,false);
 const mid=ix.length;
 for(let i=13;i<24;i++)blade(i,true);
 plume(3,true);plume(4,true);
 const base=new T.BufferGeometry();
 base.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 base.setAttribute('uv',new T.Float32BufferAttribute(uv,2));base.setIndex(ix);
 return {base,far,mid};
}
function grassMaterial(){
 return new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{day,sun,windTime,vehicle:{value:carPosition},walker:{value:foot}},
   vertexShader:`
     attribute vec4 anchor,variation;
     uniform vec3 sun;uniform float day,windTime;
     uniform vec4 vehicle,walker;
     varying vec3 albedo;
     void main(){
       vec3 q=anchor.xyz/vec3(64.,256.,64.);
       if(q.z<0.)q.z+=1536.;
       float t=variation.w/32767.,seed=variation.z/32767.;
       float angle=t*6.283185;
       float d=distance(cameraPosition,q);
       float growth=(1.-smoothstep(55.,84.,d))*anchor.w/8192.;
       vec3 v=position;
       vec2 x=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*v.xz;
       float high=smoothstep(.0,1.55,v.y);
       float bend=high*.834+.166*max(v.y,0.);
       v.y*=growth;
       v.xz=x*(.614+.139*t)*growth;
       v.y+=dot(v.xz,variation.xy/16384.)*(1.-high*.678);
       float gust=sin(.873*q.x+.476*q.z+1.307*windTime)+.38*sin(angle+3.38*windTime);
       v.xz+=vec2(.198,.068)*gust*bend*growth;
       vec3 stepOn=q-walker.xyz,tyre=q-vehicle.xyz;
       float a=1.-smoothstep(.064,.524,length(stepOn)),b=1.-smoothstep(.247,1.015,length(tyre));
       v.xz+=bend*(a*stepOn.xz*.5+b*tyre.xz*.57);
       v.y*=1.-max(.77*b,.57*a);
       bool violet=seed<0.;
       float fill=.6+.43*max(0.,dot(normalize(vec3(x.x,.375,x.y)),sun));
       float scatter=pow(max(0.,dot(normalize(q-cameraPosition),sun)),3.);
       vec3 root=violet?vec3(.063,.014,.019):vec3(.019,.051,.012);
       vec3 tip=violet?vec3(.236,.074,.05):mix(vec3(.224,.344,.042),vec3(.404,.343,.113),t);
       albedo=mix(root,tip,clamp(.89*uv.x+.047,0.,1.))*(.64+t*.323+.12*uv.y);
       if(uv.y>2.){
         vec3 pale=violet?mix(vec3(.189,.029,.047),vec3(.665,.271,.309),t)
                          :mix(vec3(.477,.316,.162),vec3(.894,.853,.68),t);
         albedo=pale*(.649+.392*uv.x+.282*(uv.y-2.));
       }
       albedo*=fill+.46*scatter;
       albedo*=mix(vec3(.134,.161,.218),vec3(1.),day);
       gl_Position=projectionMatrix*viewMatrix*vec4(q+v,1.);
     }`,
   fragmentShader:`varying vec3 albedo;void main(){gl_FragColor=vec4(albedo,1.);}`
 });
}
// Eight weathered faces plus a bevel under the upper bedding plane.
function shingle(){
 const base=new T.BufferGeometry(),xyz=[],ix=[];
 for(let i=0;i<8;i++){
   const a=i*.785398,r=.954+.078*Math.cos(i*3.68),x=Math.cos(a)*r,z=Math.sin(a)*r;
   const u=3*i,v=3*((i+1)%8);
   xyz.push(x*.715,-.877,z*.715,x,.083,z,x*.77,.617+.13*Math.sin(i*3.25),z*.77);
   for(let j=0;j<2;j++)ix.push(u+j,v+j,u+j+1,v+j,u+j+1,v+j+1);
   ix.push(24,u+2,v+2);
 }
 xyz.push(.073,.696,.131);
 base.setAttribute('position',new T.Float32BufferAttribute(xyz,3));base.setIndex(ix);
 return {base,far:ix.length,mid:ix.length};
}
function stoneMaterial(){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{day,sun},
  vertexShader:`
    attribute vec4 anchor,variation;
    varying vec3 v;
    varying vec2 tone;
    void main(){
      vec3 q=anchor.xyz/vec3(64.,256.,64.);
       if(q.z<0.)q.z+=1536.;
      float a=variation.w/32767.,b=abs(variation.z)/32767.;
      float angle=a*3.14;
      vec3 p=position;
      float k=1.+.147*sin(p.x*12.+p.z*8.+73.1*a);
      p.xz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*vec2(k*p.x,p.z*(.34+.397*b));
      p*=anchor.w/8192.;
      p.y*=.36+.39*a;
      p.y+=dot(p.xz,variation.xy/16384.)*.73-.13*anchor.w/8192.;
      v=q+p;tone=vec2(b,position.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
  fragmentShader:`
    uniform vec3 sun;uniform float day;
    varying vec3 v;varying vec2 tone;
    void main(){
      vec3 n=normalize(cross(dFdx(v),dFdy(v)));
      float rock=v.x*.98-v.z*1.674+v.y*9.23;
      float band=.886+.114*sin(rock*3.834+tone.x*14.6);
      vec3 k=fract(v*vec3(10.717,9.73,10.81));k+=dot(k,k.zxy+33.33);
      float dust=(fract((k.x+k.z)*k.y)-.5)*(1.-smoothstep(.006,.032,length(fwidth(v))));
      vec3 c=mix(vec3(.091,.083,.073),vec3(.304,.269,.229),tone.x);
      c*=.37+.646*smoothstep(-.114,.568,v.y-(v.z>1000.?${pool.toFixed(2)}:0.)+.089*tone.x);
      c*=(.624+.456*max(0.,dot(n,sun))+.079*max(0.,n.y))*(band+.217*dust);
      c*=.68+.35*smoothstep(.0,.53,tone.y);
      gl_FragColor=vec4(c*mix(vec3(.113,.131,.166),vec3(1.),day),1.);
    }`
 });
}
function install(scene,name,tiles,{base,far,mid},material,rocks){
 for(const {data,box} of tiles.values()){
   const attr=new T.InstancedInterleavedBuffer(new Int16Array(data),8);
   const g=new T.InstancedBufferGeometry();
   g.setAttribute('position',base.attributes.position);g.setIndex(base.index);
   if(!rocks)g.setAttribute('uv',base.attributes.uv);
   g.setAttribute('anchor',new T.InterleavedBufferAttribute(attr,4,0));
   g.setAttribute('variation',new T.InterleavedBufferAttribute(attr,4,4));
   const n=g.instanceCount=attr.count;
   g.boundingSphere=box.expandByScalar(1.4).getBoundingSphere(new T.Sphere());
   const mesh=new T.Mesh(g,material);mesh.name=name;
   mesh.userData.noMerge=true;mesh.userData.noReflection=true;
   mesh.onBeforeRender=(renderer,world,camera)=>{
     const d=distanceToTile(renderer,camera,box);
     g.instanceCount=d>(rocks?134:84)?0:n;
     g.setDrawRange(0,camera.isOrthographicCamera||d>27?far:d>11?mid:base.index.count);
   };
   scene.add(mesh);
 }
}
export function riverFlora(scene,district){
 const soil={},stems=new Map(),rocks=new Map();
 let seed=124;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function scatter(x,z,h,reed,violet){
   x=Math.round(64*x)/64;z=Math.round(64*z)/64;
   const y=district.soil.height(x,z,soil);
   const creek=z>1000,level=creek?y-pool:y;
   if(x>90&&z<385&&z>250){
     if(y<7.9||y>13.2)return;
   }else if(!(level>(reed?(creek?.039:1.363):-.111))||level>(reed?5.03:1.693))return;
   const grade=Math.hypot(soil.dx,soil.dz);
   if(grade>(reed?.425:1.65)||onParkWay(x,z,h*(reed?.689:1.16)))return;
   if(reed){
     const q=nearestWalk(x,z,true);
     if(q&&q.distance<1.71||district.blocked(x,y+.181,z,.171)||!streetClear(x,z,y-.074,y+.86,h))return;
   }
   const tiles=reed?stems:rocks,id=Math.floor(x/(reed?37:91))+(creek?1024+64*Math.floor((z-1152)/48):0);
   let cell=tiles.get(id);
   if(!cell)tiles.set(id,cell={data:[],box:new T.Box3()});
   cell.box.expandByPoint({x,y,z});
   // Negative z encodes the upper basin without a larger attribute or an additional texture.
   cell.data.push(x*64,Math.round(y*256),(creek?z-1536:z)*64,Math.round(h*8192),Math.round(soil.dx*16384),
     Math.round(soil.dz*16384),(violet?-1:1)*(1+rand()*32765),rand()*32767);
 }
 for(const s of parkSegments.concat(theatreSegments)){
   if(s.way===1430301266||s.kind===1&&s.z>232)continue;
   for(let j=rand()*.68;j<s.d;j+=.206+.315*rand()){
     const t=j/s.d,k=s.along+j,side=s.kind===0?-1:rand()>.5?1:-1;
     const a=Math.sin(k*.483+side*5.37)+.461*Math.sin(k*1.187-.49*s.z);
     if(a<-.21)continue;
     const off=s.r+.386+rand()*(s.kind===0?3.474:1.074);
     for(let m=0;m<(a>.69?5:2);m++){
       const w=(off+rand()*.57)*side/s.d;
       const u=s.x+s.dx*t+s.dz*w+(rand()-.5)*.996;
       const v=s.z+s.dz*t-s.dx*w+(rand()-.5)*.977;
       const purple=s.kind!==0&&Math.sin(k*.784+side)+.127*a>-.262;
       scatter(u,v,(purple?.203:.277)+rand()*(purple?.148:.262),true,purple);
     }
   }
 }
 const ring=geo.lands.jiangbei;
 for(let j=1;j<ring.length;j++){
   const [x,z]=ring[j-1],[a,b]=ring[j];
   if(x< -308||x>58||z<176||z>252)continue;
   const len=Math.hypot(x-a,z-b);
   for(let i=0;i<len;i+=.127+rand()*.441){
     const u=x+(a-x)*i/len,v=z+(b-z)*i/len;
     const deposit=.461+.35*Math.cos(u*.551)+.296*Math.cos(u*.117+v*.31);
     for(let k=0;k<deposit*5;k++){
       const w=rand()**2*(.64+deposit*.873);
       const h=.051+(.119+.216*deposit)*rand()**2;
       scatter(u+rand()-.5,v+w,h,false,false);
     }
   }
 }
 // Thin or dense runs follow both margins of the reservoir. The path
 // surface and the bank share the TIN, including below both high decks.
 seed=183;
 for(let i=0;i<gailan.length;i++){
   const [x,z]=gailan[i],[a,b]=gailan[(i+1)%gailan.length];
   const len=Math.hypot(a-x,b-z),dx=(a-x)/len,dz=(b-z)/len;
   for(let t=rand()*.23;t<len;t+=.214+.406*rand()){
     const u=x+t*dx,v=z+t*dz;
     const weight=.423*Math.sin(u*.697+v*.368)+.671*Math.cos(u*.24-v*.112)+.317*Math.cos(v*.947);
     const amount=.94+.71*Math.sin(u*.643-v*.52)+.375*Math.cos(u*.958+v*.76);
     for(let j=0;j<amount*2.69;j++){
       const d=.19*rand()+rand()**2*.517-.058;
       scatter(u+d*dz+(rand()-.5)*.41,v-d*dx+(rand()-.5)*.41,.073+rand()**2*(.161+.176*amount),false,false);
     }
     for(let j=0;j<weight*4.09+1.81;j++){
       const d=.26+rand()**1.46*(1.264+weight*.756);
       const px=u+dz*d+(rand()-.5)*.587,pz=v-dx*d+(rand()-.5)*.593;
       if(bank(px,pz)<.105)continue;
       const purple=d>1.27&&weight>.33;
       scatter(px,pz,.163+rand()*(purple?.193:.341),true,purple);
     }
   }
 }
 install(scene,'两江与溉澜溪 · 层岩与砾石',rocks,shingle(),stoneMaterial(),true);
 install(scene,'两江与溉澜溪 · 蒲苇与狼尾草',stems,grassForm(),grassMaterial(),false);
}
