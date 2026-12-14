import {day} from './sun.js';
import * as THREE from 'three';

// An instanced ribbon uses the two survey anchors directly. Cover a fraction
// of each pixel at the edge, even when the strand is thinner than a pixel.
// Clip in view space first so an endpoint behind the camera cannot flip it.
export function strandCores(put,coords,color,diameter,hidden=false){
  if(!coords.length)return;
  const g=new THREE.InstancedBufferGeometry();
  const ends=new THREE.InstancedInterleavedBuffer(new Float32Array(coords),6);
  g.instanceCount=ends.count;
  g.setAttribute('startPoint',new THREE.InterleavedBufferAttribute(ends,3,0));
  g.setAttribute('endPoint',new THREE.InterleavedBufferAttribute(ends,3,3));
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
  g.setIndex([0,1,2,2,1,3]);
  g.boundingBox=new THREE.Box3().setFromArray(coords).expandByScalar(.5);
  g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
  const viewport=new THREE.Vector4();
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:true,
    uniforms:{day,viewport:{value:viewport},tint:{value:new THREE.Color(color)},diameter:{value:diameter}},
    vertexShader:`
      attribute vec3 startPoint,endPoint;
      uniform vec4 viewport;
      uniform float diameter;
      flat varying vec3 line;
      flat varying float widthScale;
      void main(){
        vec3 a=(modelViewMatrix*vec4(startPoint,1.)).xyz;
        vec3 b=(modelViewMatrix*vec4(endPoint,1.)).xyz;
        float plane=-1.001*projectionMatrix[3][2]/(projectionMatrix[2][2]-1.);
        if(min(a.z,b.z)>=plane){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(a.z>plane)a=mix(a,b,(plane-a.z)/(b.z-a.z));
        if(b.z>plane)b=mix(b,a,(plane-b.z)/(a.z-b.z));
        vec4 p=projectionMatrix*vec4(a,1.),q=projectionMatrix*vec4(b,1.);
        vec2 delta=(q.xy/q.w-p.xy/p.w)*viewport.zw;
        vec2 n=vec2(-delta.y,delta.x)*inversesqrt(max(.00001,dot(delta,delta)));
        line=vec3(n,-dot(n,viewport.xy+(.5+.5*p.xy/p.w)*viewport.zw));
        widthScale=diameter*.25*viewport.w*projectionMatrix[1][1];
        vec4 v=position.x<0.?p:q;
        v.xy+=n*position.y*2.*(widthScale+1.17*v.w)/viewport.zw;
        gl_Position=v;
      }`,
    fragmentShader:`
      uniform float day;uniform vec3 tint;
      flat varying vec3 line;
      flat varying float widthScale;
      void main(){
        float raw=widthScale*gl_FragCoord.w;
        // Fade by distance so the lower-resolution reflection keeps
        // the same colour as the directly visible span.
        float radius=max(raw,.438*smoothstep(.00132,.00346,gl_FragCoord.w));
        float x=dot(line,vec3(gl_FragCoord.xy,1.));
        float alpha=smoothstep(-.66,.66,radius-x)-smoothstep(-.66,.66,-radius-x);
        if(alpha<.018)discard;
        float t=x/max(radius,.01);
        float shine=exp(-17.*(t+.32)*(t+.32));
        float close=smoothstep(.27,1.9,raw);
        vec3 c=tint*(1.+.18*smoothstep(.14,.54,raw)+close*(.32-.58*t*t));
        if(day>.5)c=mix(vec3(.218,.251,.241),vec3(.544,.038,.018),step(tint.b*1.33,tint.r))*(.77+.39*shine-.16*t*t);
        gl_FragColor=vec4(c+close*shine*vec3(.25,.112,.061),alpha);
      }`
  });
  const mesh=new THREE.Mesh(g,material);
  mesh.onBeforeRender=renderer=>renderer.getCurrentViewport(viewport);
  mesh.userData.reflectStrands=true;
  mesh.userData.hideInIllustration=hidden;
  put(mesh,0,0,0);
}

// The socket at each cable foot follows the actual inclination. All
// shared metalwork is packed with the lamp standards into the same batch.
export function cableClamp({box,beam,mat},foot,top,y,studs){
 const [x,,z]=foot,dx=top[0]-x,dz=top[2]-z;
 const angle=Math.atan2(dx,dz);
 const metal=mat('#484a4a',{metalness:.79,roughness:.285});
 const enamel=mat('#a83221',{name:'bridgeEnamel',metalness:.25,roughness:.48});
 const zinc=mat('#a39d90',{metalness:.72,roughness:.32});
 const eyes=mat('#fad79d',{emissive:'#ffc258',emissiveIntensity:1.76});
 const at=(l,t,h)=>[x+Math.cos(angle)*l+Math.sin(angle)*t,y+h,z-Math.sin(angle)*l+Math.cos(angle)*t];
 box(.314,.12,1.18,metal,...at(0,0,.106),angle);
 box(.283,.064,1.098,zinc,...at(0,0,.172),angle);
 box(.243,.133,.602,enamel,...at(0,-.092,.232),angle);
 for(const sign of [-1,1]){
   beam(at(sign*.094,-.354,.228),at(sign*.094,.226,.357),.053,enamel,.082);
   box(.197,.062,.021,eyes,...at(0,sign*.553,.151),angle);
   for(const k of [-.469,.469]){
     const v=at(.108*sign,k,.211);studs.push(v);
     box(.053,.009,.051,metal,...at(.108*sign,k,.206),angle);
   }
   box(.013,.052,.087,metal,...at(sign*.122,-.269,.246),angle);
   box(.019,.037,.058,zinc,...at(sign*.125,-.269,.246),angle);
 }
}

// The 56 bearings share one turned profile. Stations are measured from the
// surveyed foot up the actual cable, so each collar stays concentric on both
// steep and shallow stays. Colours and section sizes are visual estimates.
export function staySleeves({put,mat},towers,studs){
 const red=0xbf3524,dark=0x392c2d,bare=0xbdb7a6,iron=0x505765;
 const profile=[
   [-.046,.091,dark],[.057,.103,iron],[.078,.114,bare],[.103,.115,iron],
   [.114,.10,dark],[.326,.10,red],[.346,.086,dark],[.356,.088,bare],
   [.385,.088,iron],[.406,.079,red],[.578,.077,red],[.59,.089,bare],
   [.632,.089,0xd1b585],[.653,.079,dark],[.679,.074,iron],
   [.714,.075,0x87817d],[1.022,.07,iron],[1.035,.077,dark],
   [1.075,.077,red],[1.093,.069,bare],[1.1,.057,red]
 ];
 const n=16,positions=[],normals=[],indices=[],colors=[];
 for(let i=0;i<profile.length;i++){
   const [s,r,colour]=profile[i],a=profile[Math.max(0,i-1)],b=profile[Math.min(profile.length-1,i+1)];
   const y=(a[1]-b[1])/(b[0]-a[0]),scale=127/Math.hypot(1,y),paint=new THREE.Color(colour);
   for(let j=0;j<n;j++){
     const x=Math.cos(j*Math.PI*2/n),z=Math.sin(j*Math.PI*2/n);
     positions.push(x*r,s,z*r);
     normals.push(Math.round(x*scale),Math.round(y*scale),Math.round(z*scale));
     colors.push(Math.round(paint.r*255),Math.round(paint.g*255),Math.round(paint.b*255));
     if(i){
       const k=i*n+j,t=i*n+(j+1)%n;
       indices.push(k-n,k,t-n,t-n,k,t);
     }
   }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('normal',new THREE.Int8BufferAttribute(normals,3,true));
 g.setAttribute('color',new THREE.Uint8BufferAttribute(colors,3,true));
 g.setIndex(indices);
 const m=mat('#ffffff',{metalness:.77,roughness:.28,vertexColors:true});
 const Y=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),u=new THREE.Vector3();
 const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1);
 for(const tower of towers){
   const o=new THREE.InstancedMesh(g,m,tower.anchors.length);
   for(const [i,{base,head}] of tower.anchors.entries()){
     v.fromArray(base);u.fromArray(head).sub(v).normalize();
     o.setMatrixAt(i,matrix.compose(v,q.setFromUnitVectors(Y,u),one));
   }
   o.userData.noReflection=true;
   put(o,0,0,0);
 }
 const nuts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.018,.021,.029,6),
   mat('#888886',{metalness:.78,roughness:.24}),studs.length);
 for(const [i,[x,y,z]] of studs.entries())nuts.setMatrixAt(i,matrix.makeTranslation(x,y+.011,z));
 nuts.userData.noReflection=true;
 put(nuts,0,0,0);
}
