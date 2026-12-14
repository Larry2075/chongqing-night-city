import * as T from 'three';
import {stationChain,stationOffset} from './metro-plan.js';
import {day} from './sun.js';

// Wheel rims contact the flange heads at these two lateral coordinates.
// Draw every run with a shared cross section. The same waypoints and
// grades drive all eight trains. UVs count sleepers continuously across
// curves and expansion joints, independently of the render tessellation.
export const halfGauge=.251,railHead=.0125,contactLine=1.728;
const shape=()=>{
  const vertices=[],ix=[];
  function strip(points,material){
    const n=points.length;
    for(let i=0;i<n;i++){
      const [u,y]=points[i],k=vertices.length/3;
      vertices.push(u,y,material,u,y,material);
      if(i)ix.push(k-2,k-1,k,k,k-1,k+1);
    }
  }
  strip([[-.673,-.206],[-.673,-.112],[-.629,-.066],[.629,-.066],[.673,-.112],[.673,-.206]],0);
  strip([[-.673,-.206],[.673,-.206]],1);
  for(const sign of [-1,1]){
    const u=halfGauge*sign;
    strip([[u-.032,-.067],[u-.032,-.051],[u-.008,-.046],[u-.008,-.006],[u-.015,-.003],
       [u-.015,railHead],[u+.015,railHead],[u+.015,-.003],[u+.008,-.006],[u+.008,-.046],
       [u+.032,-.051],[u+.032,-.067]],2);
  }
  strip([[-.007,contactLine],[.007,contactLine],[0,contactLine+.013],[-.007,contactLine]],3);
  const g=new T.InstancedBufferGeometry();
  // gl_VertexID parity selects the beginning or end of the segment.
  g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  return g;
};
const material=()=>new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{day},
  vertexShader:`
   attribute vec4 startRail,endRail,trackNormal;
   varying vec3 world;
   varying vec2 coord;
   flat varying float kind;
   void main(){
     float end=float(gl_VertexID&1);
     vec4 axis=mix(startRail,endRail,end);
     vec2 lateral=mix(trackNormal.xy,trackNormal.zw,end);
     world=axis.xyz+vec3(lateral.x*position.x,position.y,lateral.y*position.x);
     kind=position.z;coord=vec2(position.x,axis.w);
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   uniform float day;
   varying vec3 world;
   varying vec2 coord;
   flat varying float kind;
   float noise2(vec2 v){
     vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
     p+=dot(p,p.yzx+19.14);return fract((p.x+p.y)*p.z);
   }
   void main(){
     vec3 n=normalize(cross(dFdx(world),dFdy(world)));
     vec3 eye=normalize(cameraPosition-world);
     float lateral=abs(coord.x),s=coord.y;
     float y=clamp(n.y,0.,1.);
     float l=.59+.3*dot(n,vec3(-.48,.79,.32));
     vec3 c;
     if(kind<.5){
       float t=abs(fract(s/.236)-.5);
       vec2 aa=max(fwidth(vec2(lateral,t)),vec2(.0001));
       float tie=1.-smoothstep(.165-aa.y*.47,.165+aa.y*.47,t);
       tie=mix(tie,.33,smoothstep(.17,.45,aa.y));
       float dirt=noise2(floor(coord*57.));
       c=vec3(.151,.157,.154)*(.78+.39*dirt);
       float edge=smoothstep(.306,.445,lateral);
       c=mix(c,vec3(.329,.31,.287)*(.935+.123*dirt),tie*(1.-edge));
       float base=1.-smoothstep(.033,.074+aa.x,abs(lateral-.251));
       c=mix(c,vec3(.065,.052,.044),base*.893);
       float bolt=length(vec2(abs(lateral-.251)-.044,t*.236));
       c+=vec3(.275,.229,.176)*(1.-smoothstep(.006,.014+aa.x,bolt))*(1.-smoothstep(.012,.055,aa.x));
       c*=.84+.16*y;
     }else if(kind<1.5)c=vec3(.064,.075,.084);
     else if(kind<2.5){
       c=mix(vec3(.193,.126,.084),vec3(.516,.533,.517),y);
       c+=vec3(.431,.463,.486)*y*pow(1.-clamp(dot(n,eye),0.,1.),2.);
     }else c=vec3(.247,.135,.072);
     gl_FragColor=vec4(c*l*mix(.177,1.,day),1.);
   }`
});

export function trackStations(route){
 const path=route.path,ds=path.lengths,segments=[];
 for(const [a,b] of route.visible){
   const stations=[a];
   for(let i=0;i<ds.length;i++){
     const x=ds[i];if(x<=a+.001||x>=b-.001)continue;
     stations.push(x);
   }
   stations.push(b);
   const knots=stations.map(s=>{
      const {p}=path.sample(s),u=path.sample(Math.max(a,s-.018)).p,v=path.sample(Math.min(b,s+.018)).p;
      const dx=v[0]-u[0],dz=v[2]-u[2],len=Math.hypot(dx,dz);
      return {p,s,nx:-dz/len,nz:dx/len};
   });
   for(let i=1;i<knots.length;i++)segments.push([knots[i-1],knots[i]]);
 }
 return segments;
}

export function trackBeds({scene,box,beam,mat},routes){
 const steel=mat('#606871'),dark=mat('#302f30'),same=material(),profile=shape();
 for(let j=0;j<routes.length;j+=2){
   const data=[],pairs=[],bounds=new T.Box3(),probe=new T.Vector3();
   for(const route of [routes[j],routes[j+1]]){
     for(const segment of trackStations(route)){
       for(const {p,s,nx,nz} of segment){
         data.push(...p,s);
         pairs.push(Math.round(nx*32767),Math.round(nz*32767));
         bounds.expandByPoint(probe.fromArray(p));
       }
     }
     for(const [a,b] of route.visible){
       const step=(b-a)/Math.ceil((b-a)/11.22);
       for(let d=a+.5*step;d<b;d+=step){
         const {p:[x,y,z],yaw}=route.path.sample(d);
         // In the station the suspension is attached to the roof.
         if(route.stop&&Math.abs(stationChain(x,z))<26.17){
           const h=19.72-.134*Math.abs(stationOffset(x,z));
           beam([x,y+contactLine,z],[x,h,z],.026,steel);
           box(.16,.046,.16,dark,x,h-.066,z);continue;
         }
         if(route.stop&&(z<1113||z>1401))continue;
         const nx=Math.sin(yaw),nz=Math.cos(yaw);
         const foot=[x+nx*.76,y-.174,z+nz*.76],head=[foot[0],y+1.822,foot[2]];
         box(.139,.116,.144,dark,foot[0],y-.123,foot[2],yaw);
         beam(foot,head,.044,steel);
         beam([foot[0],y+1.394,foot[2]],[x+nx*.339,y+1.777,z+nz*.339],.033,steel);
         beam([foot[0],y+1.792,foot[2]],[x-nx*.086,y+1.792,z-nz*.086],.037,steel);
         box(.067,.083,.067,dark,x,y+1.767,z);
       }
     }
   }
   const g=new T.InstancedBufferGeometry(),ab=new T.InstancedInterleavedBuffer(new Float32Array(data),8);
   g.setAttribute('position',profile.attributes.position);g.setIndex(profile.index);
   g.setAttribute('startRail',new T.InterleavedBufferAttribute(ab,4,0));
   g.setAttribute('endRail',new T.InterleavedBufferAttribute(ab,4,4));
   g.setAttribute('trackNormal',new T.InstancedBufferAttribute(new Int16Array(pairs),4,true));
   g.instanceCount=data.length/8;
   g.boundingBox=bounds.expandByScalar(1.93);g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
   const mesh=new T.Mesh(g,same);mesh.name='双线轨道 · '+j;mesh.userData.noMerge=true;scene.add(mesh);
 }
}
