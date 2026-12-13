import {sunlight,day,gold} from './sun.js';
import * as THREE from 'three';

// The two TYLin bridges share a single cable plane and shuttle-shaped pylons.
// Pylon centres come from the retained OSM snapshot, not camera composition.
export const bridgeLandmarks={
  chaotianmen:{name:'朝天门大桥',center:[57,48,910],shot:[0,14000]},
  dongshuimen:{name:'东水门大桥',center:[410,38,-163],shot:[30000,42000],pylons:[[332.84,-140.69],[486.29,-185.99]]},
  qiansimen:{name:'千厮门大桥',center:[-4.21,38,140.31],shot:[59000,77000],pylons:[[-4.21,140.31]]}
};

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
export function cableClamp({box,beam,mat},foot,top,y){
 const [x,,z]=foot,dx=top[0]-x,dz=top[2]-z,dy=top[1]-foot[1];
 const length=Math.hypot(dx,dy,dz),angle=Math.atan2(dx,dz);
 const metal=mat('#484a4a',{metalness:.79,roughness:.285});
 const enamel=mat('#a83221',{metalness:.25,roughness:.48});
 const zinc=mat('#a39d90',{metalness:.72,roughness:.32});
 const eyes=mat('#fad79d',{emissive:'#ffc258',emissiveIntensity:1.76});
 const at=(l,t,h)=>[x+Math.cos(angle)*l+Math.sin(angle)*t,y+h,z-Math.sin(angle)*l+Math.cos(angle)*t];
 const cable=s=>[x+s*dx/length,foot[1]+s*dy/length,z+s*dz/length];
 box(.314,.12,1.18,metal,...at(0,0,.106),angle);
 box(.283,.064,1.098,zinc,...at(0,0,.172),angle);
 box(.243,.133,.602,enamel,...at(0,-.092,.232),angle);
 for(const sign of [-1,1]){
   beam(at(sign*.094,-.354,.228),at(sign*.094,.226,.357),.053,enamel,.082);
   box(.197,.062,.021,eyes,...at(0,sign*.553,.151),angle);
   for(const k of [-.469,.469])box(.037,.044,.037,metal,...at(.108*sign,k,.213),angle);
 }
 for(const [a,b,r,m] of [[0,.339,.179,metal],[.342,.594,.133,enamel],[.578,.672,.14,zinc],[.674,1.064,.108,metal],[1.045,1.103,.117,enamel]]){
   beam(cable(a),cable(b),r,m);
 }
}
export function qianStays({put,box,beam,mat,bx,qianCenter,deckY,towerTop}){
  const coords=[];
  for(const direction of [-1,1])for(let i=0;i<16;i++){
    const z=qianCenter[1]+direction*(12+i*5.6);
    const top=[qianCenter[0],towerTop-2.3-(15-i)*.46,qianCenter[1]],foot=[bx(z),deckY+.279,z];
    coords.push(...top,...foot);
    cableClamp({box,beam,mat},foot,top,deckY);
  }
  strandCores(put,coords,'#e83854',.075);
}

export function spindleTower({put,beam,mat,center,deck,top,axis,halfWidth=4.6}){
  const [x,z]=center, [ax,az]=axis, cross=[-az,ax];
  const concrete=mat('#b2a394',{emissive:'#d19a6c',emissiveIntensity:.19,roughness:.68});
  const rim=mat('#ffe1a2',{emissive:'#ffbd75',emissiveIntensity:1.35});
  const collar=mat('#635954',{metalness:.53,roughness:.29});
  const red=mat('#bc4137',{emissive:'#ff3120',emissiveIntensity:1.75});
  const at=(y,w,d=0)=>[x+cross[0]*w+ax*d,y,z+cross[1]*w+az*d];
  const course=(y,w,h,b,d,m)=>{
    put(new THREE.Mesh(new THREE.BoxGeometry(d,h,b),m),...at(y,w),0,Math.atan2(-az,ax));
  };
  // The two haunches converge into the same solid cable saddle.
  const corners=[[-.64,-1],[.64,-1],[1,-.77],[1,.77],[.64,1],[-.64,1],[-1,.77],[-1,-.77]];
  const points=[],uv=[];
  const section=(t,side,u,v)=>{
    const center=side*halfWidth*Math.max(0,1-(t/.69)**1.45)**1.25;
    return at(deck+(top-deck)*t,center+u*(1.05-.33*t),v*(2.04-.55*t));
  };
  for(const side of [-1,1]){
    const w=side*halfWidth;
    course(deck/2,w,deck,2.15,4.12,concrete);
    course(1.08,w,2.25,3.33,5.55,collar);
    course(2.24,w,.28,3.44,5.64,concrete);
    course(deck-3.58,w,.64,2.54,4.38,collar);
    for(let i=0;i<20;i++){
      const t=i/20,b=(i+1)/20;
      if(t>=.7 && side<0)continue;
      const p=(j,t)=>section(t,side,...corners[j%8]);
      for(let j=0;j<8;j++){
        points.push(...p(j,t),...p(j+1,t),...p(j+1,b),...p(j,t),...p(j+1,b),...p(j,b));
        uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
      }
      for(const edge of [-1,1]){
        for(const u of t>=.7?[-.64,.64]:[side*.64]){
          beam(section(t,side,u,edge*1.016),section(b,side,u,edge*1.016),.107,rim);
        }
        if(t<.7)beam(section(t,side,-side*.64,edge*1.01),section(b,side,-side*.64,edge*1.01),.07,collar);
      }
    }
    beam(at(2.38,w,2.075),at(deck-3.84,w,2.075),.084,rim);
    beam(at(2.38,w,-2.075),at(deck-3.84,w,-2.075),.084,rim);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  put(new THREE.Mesh(g,concrete),0,0,0);
  course(deck-3.08,0,.72,halfWidth*2+2.48,4.42,concrete);
  for(let i=0;i<8;i++)course(top-2.2-i*.92,0,.105,1.62,3.34,collar);
  course(top-.16,0,.40,1.53,3.11,rim);
  course(top+.42,0,.79,.11,.11,collar);
  course(top+.88,0,.17,.21,.21,red);
}

export function bridgeEdgeDetails({box,beam,mat,point,start,end,halfWidth,step=4.5}){
  const rail=mat('#a5acb5',{metalness:.56,roughness:.27}),red=mat('#833b3b'),edge=mat('#ff9d61',{emissive:'#ff683d',emissiveIntensity:1.1});
  const lamp=mat('#ffe3ac',{emissive:'#ffd18c',emissiveIntensity:1.7});
  for(let t=start;t<end;t+=step){
    const a=point(t),b=point(Math.min(t+step,end)),dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
    for(const side of [-1,1]){
      if(halfWidth===3.8&&t<36)continue;
      const p=[a[0]+nx*side*halfWidth,a[1],a[2]+nz*side*halfWidth];
      const q=[b[0]+nx*side*halfWidth,b[1],b[2]+nz*side*halfWidth];
      for(const h of [.15,.46])beam([p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],.037,rail);
      const outside=(v,h)=>[v[0]+nx*side*.18,v[1]+h,v[2]+nz*side*.18];
      beam(outside(p,-.29),outside(q,-.29),.18,red);
      beam(outside(p,-.15),outside(q,-.15),.084,edge);
      beam(outside(p,-.43),outside(q,-.43),.069,rail);
      beam([p[0],p[1]+.06,p[2]],[q[0],q[1]+.06,q[2]],.13,red);
      for(let j=0;j<3;j++){const u=j/3;const x=p[0]+(q[0]-p[0])*u,z=p[2]+(q[2]-p[2])*u;
        box(.035,.45,.035,rail,x,p[1]+.23,z);
      }
      if(Math.round((t-start)/step)%4===0){
        beam(p,[p[0],p[1]+2.5,p[2]],.055,red);
        beam([p[0],p[1]+2.5,p[2]],[p[0]-nx*side*.6,p[1]+2.65,p[2]-nz*side*.6],.05,rail);
        box(.39,.10,.28,rail,p[0]-nx*side*.6,p[1]+2.66,p[2]-nz*side*.6);
        box(.35,.06,.255,lamp,p[0]-nx*side*.6,p[1]+2.59,p[2]-nz*side*.6);
      }
    }
  }
}

// Grazing lights reveal the ribs, panel seams and tide marks on the five
// stepped pier faces. All ten sides use the same small piece of geometry.
export function archPierFaces(put,piers){
  const material=new THREE.ShaderMaterial({
    uniforms:{day},vertexShader:`varying vec2 panel;
      void main(){
        panel=uv;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform float day;varying vec2 panel;
      void main(){
        vec2 p=panel*vec2(5.32,20.32);
        float edge=min(p.x,5.32-p.x);
        float y=min(p.y,20.32-p.y);
        vec2 lines=abs(fract(p*vec2(.76,.55)+.5)-.5);
        vec2 w=max(fwidth(p),.016);
        float seam=1.-smoothstep(.0,.072,min(lines.x,lines.y));
        float rim=1.-smoothstep(.0,.088+w.x*.58,abs(edge-.708));
        float groove=1.-smoothstep(.0,.094+w.x*.43,abs(edge-1.06));
        float grain=fract(sin(dot(floor(p*vec2(11.,8.)),vec2(12.3,48.12)))*1375.);
        vec3 stone=vec3(.036,.043,.059)*(.88+.23*grain)*(1.-.21*seam-.42*groove);
        float flood=exp(-.21*y-abs(edge-.71)*1.61/(.51+.14*y));
        vec3 sodium=vec3(1.,.42,.112)*(.169*flood+.286*rim);
        vec3 trim=vec3(.161,.032,.011)*exp(-.47*(20.32-p.y));
        gl_FragColor=vec4(mix(stone+sodium+trim,stone*vec3(6.,4.6,3.4),day),1.);
      }`
  });
  const g=new THREE.PlaneGeometry(5.32,20.32);
  const panels=new THREE.InstancedMesh(g,material,piers.length*2);
  const t=new THREE.Matrix4();
  let i=0;
  for(const [x,z] of piers)for(const side of [-1,1]){
    t.makeRotationY(side===1?0:Math.PI).setPosition(x,12.61,z+side*5.567);
    panels.setMatrixAt(i++,t);
  }
  put(panels,0,0,0);
}
