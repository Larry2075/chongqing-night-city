import * as T from 'three';
import {day,sun,gold} from './sun.js';
import {streetPaint} from './asphalt.js';
import {gate} from './dong-plan.js';
import {EAST_SCALE,NORTH_SCALE,UNIT} from '../data/site-survey.js';

// East Gate. Dimensions of the surviving opening from Yuzhong District.
// The line through the two mapped threshold centres fixes the rotation.
const [[x0,level,z0],[x1,,z1]]=gate;
export const gateYaw=Math.atan2(x1-x0,z1-z0);
const x=(x0+x1)/2,z=(z0+z1)/2;
const c=Math.cos(gateYaw),s=Math.sin(gateYaw);
export const gateSection={
 r:1.6*UNIT/Math.hypot(c*EAST_SCALE,s*NORTH_SCALE),
 h:5*UNIT,d:3.35*UNIT/Math.hypot(c*NORTH_SCALE,s*EAST_SCALE)
};
export function gatePoint(u,h,v){
 return [x+c*u+s*v,level+h,z-s*u+c*v];
}
export function eastGate({put,district,mat,box,panel}){
 const {r,h,d}=gateSection,P=gatePoint,A=gateYaw;
 const block=(l,k,a,b,y0,y1)=>{
   const ring=[[l,a],[k,a],[k,b],[l,b]].map(([u,v])=>{
     const [X,,Z]=P(u,0,v);return [X,Z];
   });
   district.polygon([ring],level+y0,level+y1);
 };
 for(const sign of [-1,1]){
   block(r*sign,1.183*sign,-d,d,-.825,2.24);
 }
 block(-r,r,-d,d,h-.053,2.24);
 // The surrounding courses turn twice, stepping down with the slope.
 // There is no reconstruction of the lost timber tower.
 const spring=h-1.6*UNIT;
 const verts=[],kinds=[],index=[];
 const face=(a,b,c,d,k=0)=>{
   const n=verts.length/3;
   verts.push(...a,...b,...c,...d);kinds.push(k,k,k,k);
   index.push(n,n+1,n+2,n+2,n+3,n);
 };
 const stone=(l,u,b,t,a,z,k=0)=>{
   face([l,b,a],[l,b,z],[l,t,z],[l,t,a],k);
   face([u,b,z],[u,b,a],[u,t,a],[u,t,z],k);
   face([l,b,a],[u,b,a],[u,t,a],[l,t,a],k);
   face([l,b,z],[u,b,z],[u,t,z],[l,t,z],k);
   face([l,t,a],[l,t,z],[u,t,z],[u,t,a],k);
   face([l,b,a],[l,b,z],[u,b,z],[u,b,a],k);
 };
 const top=2.369,R=r+.243;
 const curve=(t,v,z)=>[Math.sin(t)*v,spring+Math.cos(t)*v*(h-spring)/r,z];
 for(const k of [-1,1]){
   stone(k*r,k*1.183,-1.393,spring,-d,d);
   stone(k*R,k*1.183,spring,top,-d,d);
   stone(k*(r-.002),k*1.207,spring-.103,spring+.002,-d-.032,d+.032,3);
   stone(k*(r-.002),k*1.21,-.13,.167,-d-.055,d+.055,3);
   // The arched ceiling and outer ring share one angular subdivision.
   // The central voussoir projects slightly at the crown.
   for(let i=0;i<19;i++){
     const a=Math.PI*(i/19-.5),b=Math.PI*((i+1)/19-.5);
     const u=curve(a,R,k*d),v=curve(b,R,k*d);
     face(u,v,[v[0],top,v[2]],[u[0],top,u[2]]);
     const m=k*(d+(i===9?.073:.043));
     const A=curve(a,r,m),B=curve(b,r,m),C=curve(a,R,m),D=curve(b,R,m);
     face(A,B,D,C,1);
     face(C,D,v,u,1);
     if(i===9)for(const t of [a,b]){
       face(curve(t,r,k*d),curve(t,r,m),curve(t,R,m),curve(t,R,k*d),1);
     }
     face(curve(a,r,0),curve(b,r,0),B,A,2);
   }
   const wing=(a,b,height,thickness,lower)=>{
     const l=k===1?.713:-1.167,u=l+thickness;
     stone(l,u,lower,height,a,b);
     block(l,u,a,b,lower,height);
     stone(l-.044,u+.044,height-.042,height+.084,a,b,3);
   };
   if(k===1){
     wing(-6.34,-d+.006,2.278,.596,-1.613);
     wing(-8.13,-6.34,2.005,.596,-1.747);
     wing(-9.63,-8.13,1.668,.596,-1.747);
   }else{
     wing(d-.005,5.073,2.278,.555,-.91);
     wing(5.073,7.37,1.964,.555,-.81);
     wing(7.37,9.86,1.696,.555,-.767);
   }
 }
 stone(-1.23,1.23,top-.022,top+.109,-d-.044,d+.044,3);
 stone(-1.188,1.188,top+.09,top+.138,-d,d,4);
 // Solid thresholds keyed into the sloping ground.
 stone(-.638,.64,-1.161,-.092,-d-.152,d+.139,3);
 stone(-.61,.769,-1.171,-.122,-5.407,-d,0);
 const stonework=new T.BufferGeometry();
 stonework.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 stonework.setAttribute('kind',new T.Uint8BufferAttribute(kinds,1));
 stonework.setIndex(index);
 const object=put(new T.Mesh(stonework,stoneMaterial(A,spring,r)),x,level,z,0,A);
 object.name='东水门 · 石券与折墙';object.userData.noMerge=true;
 const base=mat('#5b503f'),copper=mat('#8d713e'),iron=mat('#473d31');
 const lantern=mat('#ffc685',{emissive:'#ff9e48',emissiveIntensity:1.56});
 for(const k of [-1,1]){
   box(.963,.279,.058,base,...P(0,2.149,k*(d+.014)),A);
   box(1.06,.042,.162,iron,...P(0,2.298,k*(d+.057)),A);
   box(.989,.033,.082,copper,...P(0,2.017,k*(d+.043)),A);
   panel('東 水 門',...P(0,2.147,k*(d+.048)),.89,.223,
     {angle:A+(k<0?Math.PI:0),bg:'#534836',fg:'#e1cd9f'});
   const B=(u,h,v,w,q,m,paint)=>box(w,q,m,paint,...P(k*u,h,k*v),A);
   B(.983,1.526,d+.063,.039,.291,.041,iron);
   B(.983,1.607,d+.147,.048,.043,.227,iron);
   B(.983,1.446,d+.201,.157,.213,.157,lantern);
   B(.983,1.567,d+.201,.212,.051,.208,iron);
   B(.983,1.323,d+.201,.193,.048,.193,copper);
   for(const j of [-1,1])for(const m of [-1,1])B(.983+j*.073,1.442,d+.201+m*.073,.014,.22,.014,iron);
   B(.983,1.264,d+.201,.067,.079,.067,iron);
   B(.543,.092,.63,.061,.027,.233,lantern);
   B(.543,.133,.63,.072,.045,.266,iron);
 }
}

function stoneMaterial(yaw,spring,r){
 return new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{day,gold,sun,aggregateMap:streetPaint.aggregateMap},
   vertexShader:`attribute float kind;varying vec3 world,p;varying float tag;
    void main(){
      p=position;tag=kind;
      world=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
   fragmentShader:`uniform float day,gold;uniform vec3 sun;uniform sampler2D aggregateMap;
    varying vec3 world,p;varying float tag;
    float weather(vec2 p){return texture2D(aggregateMap,p).r;}
    float stoneID(vec2 a){
      vec3 b=fract(a.xyx*vec3(.1151,.1207,.0973));
      b+=dot(b,b.yzx+26.81);return fract((b.x+b.y)*b.z);
    }
    void main(){
      vec3 N=normalize(cross(dFdx(world),dFdy(world)));
      vec3 axis=vec3(${Math.cos(yaw)},0.,${-Math.sin(yaw)});
      vec2 uv=abs(N.y)>.75?p.xz:vec2(abs(dot(axis,N))>.707?p.z:p.x,p.y);
      float spread=1.-smoothstep(.018,.133,length(fwidth(world)));
      float detail=1.-smoothstep(.003,.026,length(fwidth(world)));
      vec2 grain=texture2D(aggregateMap,uv*.857).rg-.5;
      float damp=weather(uv*vec2(.43,.066));
      float stains=weather(uv*.139);
      float radial=step(.5,tag)*(1.-step(2.5,tag));
      if(radial>.5){
        vec2 v=vec2(p.x,(p.y-${spring})*${r/(1.6*UNIT)});
        float a=(atan(v.x,v.y)/3.14159265+.5)*19.;
        if(tag<1.5)uv=vec2(a,.5);
        else uv=vec2(a,p.z*2.91);
      }else{
        float height=tag>2.5?.145:.172;
        float y=(uv.y+.009+grain.x*.011)/height;
        float h=stoneID(vec2(floor(y),120.));
        uv=vec2((uv.x+grain.y*.012)/mix(.276,.481,h)+h*6.,y);
      }
      vec2 part=fract(uv);
      vec2 q=min(part,1.-part)*(radial>.5?vec2(.116,.299):vec2(.35,.172));
      float dist=min(q.x,q.y);
      float split=1.-smoothstep(.001,.006,dist);
      float edge=smoothstep(.003,.009,dist)*(1.-smoothstep(.009,.019,dist));
      float varStone=stoneID(floor(uv));
      vec3 face=mix(vec3(.263,.244,.214),vec3(.531,.463,.379),varStone);
      face=mix(face,vec3(.315,.322,.303),.45*stains);
      float overhang=1.-smoothstep(.019,.221,2.363-p.y);
      float foot=1.-smoothstep(-.24,.57,p.y+grain.r*.097);
      float moss=smoothstep(.496,.684,damp+.31*overhang+.12*foot+
                      .106*grain.g+.121*stains-.085);
      face=mix(face,vec3(.165,.189,.105),moss*.779);
      if(tag>3.5)face=vec3(.152,.197,.078);
      float rough=1.+.48*grain.r+.255*grain.g+.56*(stains-.5);
      float mortar=1.-.64*split*spread+.168*edge*detail;
      float inside=1.-smoothstep(.54,1.42,abs(p.z));
      float shade=inside*(1.-smoothstep(.56,.726,abs(p.x)));
      float key=max(0.,dot(N,sun));
      vec3 col=face*mortar*rough*(1.-.412*foot-.175*overhang)
              *(vec3(.77,.806,.837)+.31*key+.097*N.y);
      col*=mix(vec3(1.),vec3(1.13,.95,.81),gold);
      col*=1.-.59*shade;
      float halo=max(0.,1.-length(abs(p.xz)-vec2(.983,1.219)))*exp(-abs(1.427-p.y)*2.17);
      float stepLight=shade*exp(-abs(p.y-.059)*4.)*(1.-smoothstep(.02,.68,abs(abs(p.z)-.62)));
      vec3 night=col*vec3(.191,.201,.247)+vec3(1.,.573,.196)*(.593*halo+.43*stepLight)*rough*mortar;
      gl_FragColor=vec4(mix(night,col,day),1.);
    }`
 });
}
