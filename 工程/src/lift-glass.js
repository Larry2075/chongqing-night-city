import * as T from 'three';
import {day,sun,gold} from './sun.js';
import {liftPoint} from './river-route.js';

// The long panels are faceted like the green curtain wall at Dongshuimen.
// Use a single indexed skin for all the bays on both rivers. Inside the
// shaft the tint fades, keeping the view through the moving car clear.
export function curtain(put){
 const xyz=[],uv=[],ix=[];
 function panel(L,a,b,count){
   const k=xyz.length/3;
   for(const p of [a,b]){
     const [u,v]=p;
     for(const t of [0,1]){
       xyz.push(...liftPoint(L,u,t?L.high+1.138:L.low,v));
       uv.push(p===a?0:1,t*count);
     }
   }
   ix.push(k,k+1,k+2,k+2,k+1,k+3);
 }
 function finish(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(ix);
   const m=new T.ShaderMaterial({
     uniforms:{day,sun,gold},transparent:true,depthWrite:false,side:T.DoubleSide,
     vertexShader:`varying vec2 grid;varying vec3 world;
       void main(){world=position;grid=uv;
         gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 grid;varying vec3 world;
       uniform float day,gold;uniform vec3 sun;
       void main(){
         vec3 n=normalize(cross(dFdx(world),dFdy(world)));
         vec3 v=normalize(cameraPosition-world),r=reflect(-v,n);
         float edge=pow(1.-abs(dot(v,n)),3.);
         float shore=smoothstep(-.025,.27,r.y);
         float spec=pow(max(0.,dot(r,sun)),142.);
         float far=smoothstep(.98,3.2,distance(cameraPosition,world));
         vec2 p=abs(fract(grid+.5)-.5);
         vec2 fw=fwidth(grid);
         float seam=1.-min(smoothstep(.01,.026+fw.x,p.x),smoothstep(.011,.019+fw.y,p.y));
         seam*=1.-smoothstep(.07,.48,fw.y);
         vec3 tint=mix(vec3(.071,.254,.248),vec3(.459,.746,.74),shore);
         vec3 c=mix(vec3(.061,.283,.269),tint,day)+edge*.24-.057*seam;
         c+=spec*vec3(1.,.92,.73)*day+gold*.13*vec3(1.,.47,.19)*shore;
         gl_FragColor=vec4(c,mix(.042,.312+edge*.246+seam*.22,far));
       }`
   });
   m.forceSinglePass=true;
   const mesh=put(new T.Mesh(g,m),0,0,0);
   mesh.name='桥畔观光梯 · 玻璃幕墙';mesh.userData.noMerge=true;
 }
 return {panel,finish};
}
