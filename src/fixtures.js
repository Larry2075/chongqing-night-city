import * as T from 'three';
import {coreHeight} from '../data/site-survey.js';

// Collect static beams, lamp posts, facade joinery and thin road slabs without
// allocating a Mesh, two 4x4 matrices and an event dispatcher for every piece.
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
const turn=new T.Quaternion(),half=T.DataUtils.toHalfFloat;
class Piece {
  constructor(w,h,d,m,x,y,z,yaw,local){
    this.w=w;this.h=h;this.d=d;this.m=m;
    this.x=x;this.y=y;this.z=z;this.local=local;
    this.quaternion=new T.Quaternion().setFromAxisAngle(Y,yaw);
  }
  rotateX(angle){this.quaternion.multiply(turn.setFromAxisAngle(X,angle));return this;}
  rotateZ(angle){this.quaternion.multiply(turn.setFromAxisAngle(Z,angle));return this;}
}

function materialFor(styles){
  const rows=new Uint16Array(styles.size*12);
  for(const [m,id] of styles){
    const c=m.color,e=m.emissive,s=m.specular,p=m.emissiveIntensity;
    rows.set([c.r,c.g,c.b,m.shininess,e.r*p,e.g*p,e.b*p,0,s.r,s.g,s.b,0].map(half),id*12);
  }
  const paint=new T.DataTexture(rows,3,styles.size,T.RGBAFormat,T.HalfFloatType);
  paint.needsUpdate=true;
  return new T.ShaderMaterial({
    uniforms:{paint:{value:paint}},
    vertexShader:`
      uniform sampler2D paint;
      attribute vec4 axisX;
      attribute vec3 axisY,axisZ,anchor;
      varying vec3 lit;
      varying vec2 rim;
      void main(){
        mat3 axes=mat3(axisX.xyz,axisY,axisZ);
        vec3 p=anchor+axes*position;
        vec3 n=normalize(axes*normal);
        vec3 eye=normalize(cameraPosition-p);
        int row=int(axisX.w);
        vec4 base=texelFetch(paint,ivec2(0,row),0);
        vec3 bulb=texelFetch(paint,ivec2(1,row),0).rgb;
        vec3 spec=texelFetch(paint,ivec2(2,row),0).rgb;
        vec3 key=normalize(vec3(-150.,230.,80.)),fill=normalize(vec3(67.,21.,-150.));
        float moon=max(0.,dot(n,key)),bounce=max(0.,dot(n,fill));
        float shine=pow(max(.0,dot(n,normalize(eye+key))),base.w);
        float edge=pow(1.-clamp(dot(n,eye),0.,1.),4.);
        vec3 ambient=mix(vec3(.272,.129,.084),vec3(.157,.217,.329),n.y*.5+.5);
        vec3 daylight=vec3(.093,.164,.271)*moon;
        vec3 city=vec3(.118,.051,.015)*bounce;
        lit=base.rgb*(ambient+daylight+city)+bulb;
        lit+=spec*(daylight*shine*1.33+edge*vec3(.063,.115,.18));
        rim=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 rim;
      varying vec3 lit;
      void main(){
        vec2 fw=max(fwidth(rim),vec2(.00001));
        vec2 lip=1.-smoothstep(vec2(0.),.007+fw,min(rim,1.-rim));
        lip*=1.-smoothstep(vec2(.017),vec2(.090),fw);
        gl_FragColor=vec4(lit*(1.+.32*max(lip.x,lip.y)),1.);
      }`
  });
}

// Local axes are half floats. Keep translations in full precision to preserve
// the seams of long railings and the alignment of neighbouring window frames.
export function fixtures(fallback){
  const bins=new Map(),styles=new Map();
  let local=false;
  function box(w,h,d,m,x,y,z,ry=0){
    if(!m.isMeshPhongMaterial||m.map||m.transparent||m.side!==T.FrontSide||
       m.name==='river'||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)
      return fallback(w,h,d,m,x,y,z,ry);
    const item=new Piece(w,h,d,m,x,y,z,ry,local);
    const key=Math.floor((x+56)/112)+1024*Math.floor((z+56)/112);
    let bin=bins.get(key);
    if(!bin)bins.set(key,bin=[[],[],[]]);
    const breadth=Math.max(Math.min(w,h),Math.min(d,Math.max(w,h)));
    const lit=m.emissiveIntensity>.45&&m.emissive.getHex();
    const tier=lit||breadth>=.22||Math.max(w,h,d)>6?0:breadth>=.061?1:2;
    bin[tier].push(item);
    if(!styles.has(m))styles.set(m,styles.size);
    return item;
  }
  box.localHeights=value=>{local=value;};
  function flush(scene,lights,lamps){
    const cube=new T.BoxGeometry(),material=materialFor(styles);
    const dx=new T.Vector3(),dy=new T.Vector3(),dz=new T.Vector3(),c=new T.Vector3(),r=new T.Vector3();
    for(const bin of bins.values()){
      const bounds=new T.Box3(),counts=[];
      let n=0;for(const b of bin){n+=b.length;counts.push(n);}
      const basis=new Uint16Array(n*10),positions=new Float32Array(n*3);
      let j=0;
      for(const pieces of bin)for(const {w,h,d,m,x,y,z,local,quaternion:q} of pieces){
        dx.set(w,0,0).applyQuaternion(q);
        dy.set(0,h,0).applyQuaternion(q);
        dz.set(0,0,d).applyQuaternion(q);
        c.set(x,y,z);
        if(local){
          // Same reference corner as the calibrated BoxGeometry in batchCity.
          const y0=y+(dx.y+dy.y+dz.y)*.5,a=coreHeight(y0);
          dx.y=a-coreHeight(y0-dx.y);
          dy.y=a-coreHeight(y0-dy.y);
          dz.y=a-coreHeight(y0-dz.y);
          c.y=a-(dx.y+dy.y+dz.y)*.5;
        }
        c.toArray(positions,3*j);
        const k=10*j++;
        basis[k]=half(dx.x);basis[k+1]=half(dx.y);basis[k+2]=half(dx.z);basis[k+3]=half(styles.get(m));
        basis[k+4]=half(dy.x);basis[k+5]=half(dy.y);basis[k+6]=half(dy.z);
        basis[k+7]=half(dz.x);basis[k+8]=half(dz.y);basis[k+9]=half(dz.z);
        r.set(Math.abs(dx.x)+Math.abs(dy.x)+Math.abs(dz.x),
          Math.abs(dx.y)+Math.abs(dy.y)+Math.abs(dz.y),Math.abs(dx.z)+Math.abs(dy.z)+Math.abs(dz.z));
        if(m.emissiveIntensity>0&&m.emissive.getHex()){
          const power=m.emissiveIntensity;
          lights.emit(c.x,c.y,c.z,m.emissive,power,Math.min(10,3.6+Math.max(r.x,r.z)*.42));
          if(power>1.05&&Math.max(r.x,r.y,r.z)<.61&&c.y>1.35)
            lamps.add(c,m.emissive,Math.min(1.4,power*.68));
        }
        r.multiplyScalar(.5);
        bounds.expandByPoint(c.sub(r));bounds.expandByPoint(c.addScaledVector(r,2));
      }
      const g=new T.InstancedBufferGeometry();
      g.setIndex(cube.index);for(const [k,v] of Object.entries(cube.attributes))g.setAttribute(k,v);
      const data=new T.InstancedInterleavedBuffer(basis,10);
      data.isFloat16BufferAttribute=true;
      g.setAttribute('axisX',new T.InterleavedBufferAttribute(data,4,0));
      g.setAttribute('axisY',new T.InterleavedBufferAttribute(data,3,4));
      g.setAttribute('axisZ',new T.InterleavedBufferAttribute(data,3,7));
      g.setAttribute('anchor',new T.InstancedBufferAttribute(positions,3));
      g.instanceCount=n;
      g.boundingBox=bounds.expandByScalar(.20);g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      const mesh=new T.Mesh(g,material);
      mesh.onBeforeRender=(renderer,world,camera)=>{
        const near=Math.max(0,camera.position.distanceTo(g.boundingSphere.center)-g.boundingSphere.radius);
        const target=renderer.getRenderTarget();
        const px=near/Math.max(1,(target?.height??renderer.domElement.height)*camera.projectionMatrix.elements[5]);
        g.instanceCount=counts[px<.081?2:px<.26?1:0];
      };
      scene.add(mesh);
    }
    bins.clear();styles.clear();
  }
  return {box,flush};
}
