import * as T from 'three';
import {sunlight} from './sun.js';
import {vehicleShape} from './coachwork.js';
import {finish} from './traffic-finish.js';

function floorShadow(scene,count){
 const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 // One instance per vehicle shares the tyre shadow and short lamp pools.
 // The quad follows pitch, so lamps stay on the correct deck at a flyover.
 g.setAttribute('lit',new T.InstancedBufferAttribute(new Uint8Array(count),1).setUsage(T.DynamicDrawUsage));
 const mat=new T.ShaderMaterial({transparent:true,premultipliedAlpha:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:sunlight,
   vertexShader:`
    uniform vec3 sun;uniform float day;attribute float lit;
    varying vec2 xz,lightRay;
    flat varying vec4 lamp;
    void main(){
      vec3 x=normalize(instanceMatrix[0].xyz),z=normalize(instanceMatrix[2].xyz);
      vec2 stretch=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
      vec2 shift=vec2(dot(x,sun),dot(z,sun))*(-.397*day/max(.25,sun.y))/stretch;
      vec2 q=(vec2(2.24,1.22)+abs(shift))*position.xz+shift*.5;
      float onRoad=(1.-day)*step(lit,12.);
      float strength=onRoad*(1.-smoothstep(49.,83.,distance(cameraPosition,instanceMatrix[3].xyz)));
      if(strength>.0){
         q.x+=(position.x>.0?4.76:-1.53)/stretch.x;
         q.y+=position.z*1.91/stretch.y;
      }
      lamp=vec4(stretch,strength,step(2.,lit));
      xz=q;lightRay=shift;
      gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(q.x,.009,q.y,1.);
      gl_Position.z-=.000021*gl_Position.w;
    }`,
   fragmentShader:`
    varying vec2 xz,lightRay;
    flat varying vec4 lamp;
    void main(){
       vec2 p=abs(xz)-vec2(.724,.269);
       float contact=1.-smoothstep(-.017,.224,max(p.x,p.y));
       float t=clamp(dot(xz,lightRay)/max(dot(lightRay,lightRay),.0001),0.,1.);
       vec2 v=abs(xz-lightRay*t)-vec2(.683-.17*t,.278-.042*t);
       float cover=1.-smoothstep(.037,.092,max(v.x,v.y));
       float a=.79*contact+.464*cover*(1.-contact);
       vec3 c=vec3(.003,.006,.011)*a;
       if(lamp.z>.0){
          float z=abs(xz.y)-.211;
          float ahead=(abs(xz.x)-.777)*lamp.x;
          if(xz.x>0.){
             float cone=(max(.0,z)+min(.0,z)*.81-ahead*.009)*lamp.y/(.177+.242*max(.0,ahead));
             float gain=exp(-cone*cone)*smoothstep(-.01,.64,ahead)*(1.-smoothstep(.96,5.,ahead));
             float hotspot=exp(-z*z*42.-abs(ahead-.28)*1.39);
             c+=vec3(.752,.89,1.)*(gain*.088+hotspot*.036)*lamp.z;
          }else{
             float falloff=z/(.091+.124*max(.0,ahead));
             float fog=exp(-falloff*falloff-abs(ahead-.151)*2.85)*smoothstep(-.023,.079,ahead);
             fog*=1.-smoothstep(.84,1.51,ahead);
             c+=vec3(1.,.031,.012)*fog*(.087+.232*lamp.w)*lamp.z;
          }
       }
       gl_FragColor=vec4(c,a);
    }`
 });
 const o=new T.InstancedMesh(g,mat,count);o.instanceMatrix.setUsage(T.DynamicDrawUsage);
 o.frustumCulled=false;o.userData.noMerge=o.userData.noReflection=o.userData.noShadow=true;
 o.count=0;scene.add(o);return o;
}
export function fleet(scene,cars){
 const material=finish(),count=cars.length;
 function table(bus=false,detail=true,taxi=false,max=count){
   const g=vehicleShape(bus,detail,taxi);
   g.setAttribute('body',new T.InstancedBufferAttribute(new Uint8Array(max*4),4,false).setUsage(T.DynamicDrawUsage));
   g.setAttribute('trim',new T.InstancedBufferAttribute(new Uint16Array(max),1,false).setUsage(T.DynamicDrawUsage));
   const t=new T.InstancedMesh(g,material,max);
   t.instanceMatrix.setUsage(T.DynamicDrawUsage);t.frustumCulled=false;
   t.userData.noMerge=t.userData.noShadow=t.userData.noReflection=true;
   t.name='城市车流';scene.add(t);t.count=0;return t;
 }
 const taxi=table(false,true,true,52),sedan=table(false,true,false,128),bus=table(true,true,false,48);
 const distant=table(false,false,false,count),coaches=table(true,false,false,64);
 const contact=floorShadow(scene,165);
 const groups=[taxi,sedan,bus,distant,coaches,contact];
 const paints=['#dcdeda','#adb5c1','#b5311d','#34414b','#214467','#849795','#eaebe8','#6a7581','#e2dbc5','#afb5be','#303137','#29494b',
    '#d7dadc','#5b727a','#854938','#3a3e41','#b4abb2','#28403d','#454857','#ccdad9','#974541','#aabac2'].map(c=>new T.Color(c));
 const yellow=new T.Color('#edaa04'),red=new T.Color('#cc3518'),aqua=new T.Color('#439ccb');
 for(const [i,c] of cars.entries()){
   c.taxi=!c.bus&&(i%5===2||i%13===5);c.colour=c.bus?(i%3?aqua:red):c.taxi?yellow:paints[(i*7+(i>>2)*3)%paints.length];
 }
 function begin(){for(const t of groups)t.count=0;}
 function add(i,matrix,d2){
   const car=cars[i];
   let t=car.bus?(d2<10404?bus:coaches):d2<4225?(car.taxi?taxi:sedan):distant;
   if(t.count>=t.instanceMatrix.count)t=distant;
   if(t.count>=t.instanceMatrix.count)return;
   const color=car.colour,b=car.stop;
   const attr=t.geometry.attributes.body;
   attr.setXYZW(t.count,Math.round(255*color.r),Math.round(255*color.g),Math.round(255*color.b),(car.bus?20:car.taxi?10:0)+(car.park?30:b?9:0));
   // High bits select the plate and body, low bits are wheel angle.
   const phase=Math.round((car.at||0)*(car.bus?120.74:166.986))&127;
   const key=car.bus?i&508|(car.q?.r?.id==='south'?1:i%3===0?0:2):i&511;
   t.geometry.attributes.trim.setX(t.count,key*128+phase);
   t.setMatrixAt(t.count++,matrix);
   if(d2<7684&&contact.count<contact.instanceMatrix.count){
     contact.geometry.attributes.lit.setX(contact.count,car.park?20:b?9:0);
     contact.setMatrixAt(contact.count++,matrix);
   }
 }
 function flush(){
   for(const t of groups){
     t.visible=!!t.count;
     if(!t.visible)continue;
     const a=t.geometry.attributes.body;
     if(a){
       a.clearUpdateRanges();a.addUpdateRange(0,t.count*4);a.needsUpdate=true;
       const b=t.geometry.attributes.trim;
       b.clearUpdateRanges();b.addUpdateRange(0,t.count);b.needsUpdate=true;
     }else t.geometry.attributes.lit.needsUpdate=true;
     const m=t.instanceMatrix;m.clearUpdateRanges();m.addUpdateRange(0,t.count*16);m.needsUpdate=true;
   }
 }
 return {begin,add,flush,groups};
}
