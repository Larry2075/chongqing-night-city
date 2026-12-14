import {distanceToTile} from './tile-view.js';
import {threeFaces,skewFaces} from './box-faces.js';
import {releaseScratch} from './scratch.js';
import {sunlight,day,gold} from './sun.js';
import * as T from 'three';
import {bankAngle,bankOffset} from './bank.js';
import {gridCoordinates} from './grid-position.js';
import {coreHeight} from '../data/site-survey.js';

// Collect static beams, lamp posts, facade joinery and thin road slabs without
// allocating a Mesh, two 4x4 matrices and an event dispatcher for every piece.
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
const turn=new T.Quaternion(),half=T.DataUtils.toHalfFloat;
// One mutable handle is valid until the next box() or flush() call.
const rotation=new T.Quaternion(),stride=11;
class Piece {
  constructor(page,k){this.page=page;this.k=k;}
  orient(up,vector){
    rotation.setFromUnitVectors(up,vector).toArray(this.page,this.k+6);
    return this;
  }
  rotate(axis,angle){
    const k=this.k+6;
    rotation.fromArray(this.page,k).multiply(turn.setFromAxisAngle(axis,angle)).toArray(this.page,k);
    return this;
  }
  rotateX(angle){return this.rotate(X,angle);}
  rotateZ(angle){return this.rotate(Z,angle);}
}

// Each ten-word frame preserves the half-float axes (including shear from
// changing grades) and a material index. A pair shares its last RGBA texel,
// with eight leading words on either side. The hash only selects a candidate.
function frames(){
  const table=new Uint16Array(131072);
  let words=new Uint16Array(44544*10),count=0;
  function find(a){
    let h=0;
    for(let i=0;i<10;i++)h=Math.imul(h^a[i],0x01000193);
    h=(h^(h>>>16))&131071;
    while(table[h]){
      const id=table[h]-1,k=(id>>1)*20+(id&1)*12;
      let i=0;
      while(i<8&&words[k+i]===a[i])i++;
      const t=k+(id&1?-2:8);
      if(i===8&&words[t]===a[8]&&words[t+1]===a[9])return id;
      h=(h+1)&131071;
    }
    if(count===65535)throw Error('Fixture table full');
    if(count*10>=words.length){
      const larger=new Uint16Array(65536*10);
      larger.set(words);releaseScratch(words);words=larger;
    }
    const k=(count>>1)*20+(count&1)*12,t=k+(count&1?-2:8);
    for(let i=0;i<8;i++)words[k+i]=a[i];
    words[t]=a[8];words[t+1]=a[9];
    table[h]=++count;
    return count-1;
  }
  function finish(material){
    const height=Math.max(1,Math.ceil(count/256));
    const pixels=words.subarray(0,height*2560);
    releaseScratch(table);
    const tex=new T.DataTexture(pixels,640,height,T.RGBAFormat,T.HalfFloatType);
    tex.needsUpdate=true;material.uniforms.frames.value=tex;
  }
  return {find,finish};
}

function materialFor(styles){
  const rows=new Uint16Array(styles.size*12);
  for(const [m,id] of styles){
    const c=m.color,e=m.emissive,s=m.specular,p=m.emissiveIntensity;
    rows.set([c.r,c.g,c.b,m.shininess,e.r*p,e.g*p,e.b*p,0,s.r,s.g,s.b,m.name==='bridgeEnamel'?1:0].map(half),id*12);
  }
  const paint=new T.DataTexture(rows,3,styles.size,T.RGBAFormat,T.HalfFloatType);
  paint.needsUpdate=true;
  return new T.ShaderMaterial({
    uniforms:{day,paint:{value:paint},frames:{value:null}},
    vertexShader:`
      uniform float day;uniform sampler2D paint;
      attribute float frameId;
      attribute vec3 anchor;
      uniform highp sampler2D frames;
      varying vec3 lit;
      varying vec2 rim;
      flat varying vec2 plates;
      ${skewFaces}
      void main(){
        int id=int(frameId),end=(id&1);
        ivec2 loc=ivec2(((id>>1)&127)*5,id>>8);
        vec4 axisX=texelFetch(frames,loc+ivec2(end*3,0),0);
        vec4 next=texelFetch(frames,loc+ivec2(end*3+1,0),0);
        vec4 rest=texelFetch(frames,loc+ivec2(2,0),0);
        mat3 axes=mat3(axisX.xyz,next.xyz,vec3(next.w,end==0?rest.xy:rest.zw));
        vec3 center=(modelMatrix*vec4(anchor,1.)).xyz;
        float side=frameSide(center,axes);
        vec3 p=center+axes*boxCorner(side);
        vec3 n=normalize(axes*normal)*side;
        vec3 eye=normalize(cameraPosition-p);
        int row=int(axisX.w);
        vec4 base=texelFetch(paint,ivec2(0,row),0);
        vec3 bulb=texelFetch(paint,ivec2(1,row),0).rgb;
        vec4 surface=texelFetch(paint,ivec2(2,row),0);
        vec3 spec=surface.rgb;
        plates=vec2(0.);
        if(surface.a>.5){
          // A face keeps its world-space scale even on slanted steelwork.
          float u=length(normal.x>.5?axes[2]:axes[0]);
          float v=length(normal.y>.5?axes[2]:axes[1]);
          if(min(u,v)>.124&&max(u,v)>.263)plates=vec2(u,v);
        }
        vec3 key=normalize(vec3(-150.,230.,80.)),fill=normalize(vec3(67.,21.,-150.));
        float moon=max(0.,dot(n,key)),bounce=max(0.,dot(n,fill));
        float shine=pow(max(.0,dot(n,normalize(eye+key))),base.w);
        float edge=pow(1.-clamp(dot(n,eye),0.,1.),4.);
        vec3 ambient=mix(vec3(.272,.129,.084),vec3(.157,.217,.329),n.y*.5+.5);
        vec3 daylight=vec3(.093,.164,.271)*moon;
        vec3 city=vec3(.118,.051,.015)*bounce;
        lit=base.rgb*(ambient+daylight+city)+bulb;
        lit+=spec*(daylight*shine*1.33+edge*vec3(.063,.115,.18));
        if(day>.5)lit=base.rgb*(.89+.17*max(n.y,0.))+min(bulb*.036,vec3(.122))+spec*(.43*shine+.27*edge);
        rim=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 rim;
      flat varying vec2 plates;
      varying vec3 lit;
      void main(){
        vec2 fw=max(fwidth(rim),vec2(.00001));
        vec2 lip=1.-smoothstep(vec2(0.),.007+fw,min(rim,1.-rim));
        lip*=1.-smoothstep(vec2(.017),vec2(.090),fw);
        vec3 colour=lit*(1.+.32*max(lip.x,lip.y));
        if(plates.x>0.){
          // Rolled edges, splice plates and rows of round fasteners.
          // Work along the long axis, never stretch a detail to fit a span.
          vec2 len=plates.x<plates.y?plates:plates.yx;
          vec2 xy=(plates.x<plates.y?rim:rim.yx)*len;
          vec2 pixel=(plates.x<plates.y?fw:fw.yx)*len;
          float end=min(xy.y,len.y-xy.y);
          float d=min(xy.x,len.x-xy.x);
          float edge=min(.039,len.x*.108);
          float width=max(.002,pixel.x*.53);
          float roll=1.-smoothstep(edge-width,edge+width,d);
          float bead=1.-smoothstep(.002,.007+width,abs(d-edge));
          float soft=smoothstep(.0,min(.72,.193*len.y),end);
          float factor=.756+.206*soft+.078*smoothstep(0.,len.x,xy.x);
          factor+=(-.44*roll+.51*bead)*(1.-smoothstep(.035,.119,pixel.x));
          float aa=max(pixel.x,pixel.y);
          if(aa<.078){
            float run=len.y/max(1.,floor(len.y/4.26+.5));
            float splice=abs(fract(xy.y/run+.5)-.5)*run;
            float span=min(.211,.24*run);
            float join=1.-smoothstep(span-.003-pixel.y,span+.003+pixel.y,splice);
            float r=length(vec2(abs(fract((xy.x-len.x*.5)/.052+.5)-.5)*.052,abs(abs(splice-span*.69)-.031)));
            float bolt=(1.-smoothstep(.006,.013+.5*aa,r))*(1.-smoothstep(.009,.036,aa));
            float seam=1.-smoothstep(.002,.009+pixel.y*.6,abs(splice-span));
            float seamLight=1.-smoothstep(.002,.008+pixel.y*.6,abs(splice-span+.009));
            factor+=(-.12*join-.46*seam+.23*seamLight-.42*bolt)*(1.-smoothstep(.025,.078,aa));
            colour+=vec3(.24,.128,.063)*bolt*(1.-smoothstep(.002,.009,r));
          }
          colour*=factor;
        }
        gl_FragColor=vec4(colour,1.);
      }`
  });
}

// Only the current fitting can still be tilted or pointed at the end of a
// beam. Seal it on the next call. Pages store anchors and frame references,
// linked in emission order per sector and distance tier. No detached Mesh,
// transform matrices or separate per-fitting JS records survive construction.
export function fixtures(fallback){
  const bins=new Map(),styles=new Map(),palette=[],litStyle=[],pages=[];
  const dx=new T.Vector3(),dy=new T.Vector3(),dz=new T.Vector3(),c=new T.Vector3(),r=new T.Vector3();
  const basis=new Uint16Array(10),current=new Float32Array(stride),handle=new Piece(current,0);
  let book=frames(),pending,local=false,count=0;
  function seal(){
    if(!pending)return;
    const a=current,w=a[0],h=a[1],d=a[2],x=a[3],y=a[4],z=a[5];
    const q=rotation.fromArray(a,6),flag=a[10],style=flag>>2,m=palette[style],space=flag&3;
    dx.set(w,0,0).applyQuaternion(q);
    dy.set(0,h,0).applyQuaternion(q);
    dz.set(0,0,d).applyQuaternion(q);
    c.set(x,y,z);
    if(space){
      // Same reference corner as the calibrated BoxGeometry in batchCity.
      const y0=y+(dx.y+dy.y+dz.y)*.5,e=coreHeight(y0);
      dx.y=e-coreHeight(y0-dx.y);
      dy.y=e-coreHeight(y0-dy.y);
      dz.y=e-coreHeight(y0-dz.y);
      c.y=e-(dx.y+dy.y+dz.y)*.5;
      if(space===2){
        turn.setFromAxisAngle(Y,-bankAngle);
        dx.applyQuaternion(turn);dy.applyQuaternion(turn);dz.applyQuaternion(turn);
        c.applyQuaternion(turn);c.z+=bankOffset;
      }
    }
    basis[0]=half(dx.x);basis[1]=half(dx.y);basis[2]=half(dx.z);basis[3]=half(style);
    basis[4]=half(dy.x);basis[5]=half(dy.y);basis[6]=half(dy.z);
    basis[7]=half(dz.x);basis[8]=half(dz.y);basis[9]=half(dz.z);
    const i=count&8191;
    if(!i){
      const buffer=new ArrayBuffer(8192*24);
      pages.push({position:new Float32Array(buffer,0,8192*4),
        id:new Uint16Array(buffer,8192*16,8192*2),next:new Uint32Array(buffer,8192*20,8192)});
    }
    const page=pages[count>>13],k=4*i;
    c.toArray(page.position,k);
    page.id[i*2]=book.find(basis);
    page.id[i*2+1]=style;
    r.set(Math.abs(dx.x)+Math.abs(dy.x)+Math.abs(dz.x),
      Math.abs(dx.y)+Math.abs(dy.y)+Math.abs(dz.y),Math.abs(dx.z)+Math.abs(dy.z)+Math.abs(dz.z));
    const power=m.emissiveIntensity;
    if(power>0&&litStyle[style]){
      const glow=power>1.05&&Math.max(r.x,r.y,r.z)<.61&&c.y>1.35;
      page.position[k+3]=(glow?-1:1)*Math.min(10,3.6+Math.max(r.x,r.z)*.42);
    }
    r.multiplyScalar(.5);
    const row=pending;
    row.bounds.expandByPoint(c.sub(r));row.bounds.expandByPoint(c.addScaledVector(r,2));
    if(row.n++)pages[row.tail>>13].next[row.tail&8191]=count;
    else row.head=count;
    row.tail=count++;
    pending=null;
  }
  function box(w,h,d,m,x,y,z,ry=0){
    seal();
    if(!m.isMeshPhongMaterial||m.map||m.transparent||m.side!==T.FrontSide||
       m.name==='river'||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)
      return fallback(w,h,d,m,x,y,z,ry);
    const key=Math.floor((x+56)/112)+1024*Math.floor((z+56)/112);
    let bin=bins.get(key);
    if(!bin){
      const bounds=new T.Box3();
      bins.set(key,bin=Array.from({length:3},()=>({bounds,n:0,head:0,tail:0})));
    }
    const breadth=Math.max(Math.min(w,h),Math.min(d,Math.max(w,h)));
    let style=styles.get(m);
    if(style===undefined){
      style=palette.length;styles.set(m,style);palette.push(m);litStyle.push(m.emissive.getHex());
    }
    const lit=m.emissiveIntensity>.45&&litStyle[style];
    const tier=lit||breadth>=.22||Math.max(w,h,d)>6?0:breadth>=.061?1:2;
    current[0]=w;current[1]=h;current[2]=d;current[3]=x;current[4]=y;current[5]=z;
    rotation.setFromAxisAngle(Y,ry).toArray(current,6);
    current[10]=style*4+(local==='bank'?2:local?1:0);
    pending=bin[tier];
    return handle;
  }
  box.localHeights=value=>{local=value;};
  function flush(scene,lights,lamps){
    seal();
    const cube=threeFaces(),material=materialFor(styles);
    book.finish(material);book=null;
    for(const bin of bins.values()){
      const bounds=bin[0].bounds,counts=[];
      let n=0;
      for(const row of bin){n+=row.n;counts.push(n);}
      const references=new Uint16Array(n),positions=new Float32Array(n*3);
      let j=0;
      for(const row of bin){
        let index=row.head;
        for(let step=0;step<row.n;step++){
          const page=pages[index>>13],i=index&8191,k=i*4,b=page.position;
          positions[3*j]=b[k];positions[3*j+1]=b[k+1];positions[3*j+2]=b[k+2];
          references[j++]=page.id[i*2];
          const radius=b[k+3];
          if(radius){
            const m=palette[page.id[i*2+1]],power=m.emissiveIntensity;
            c.fromArray(b,k);
            lights.emit(c.x,c.y,c.z,m.emissive,power,Math.abs(radius));
            if(radius<0)lamps.add(c,m.emissive,Math.min(1.4,power*.68));
          }
          index=page.next[i];
        }
      }
      const g=new T.InstancedBufferGeometry();
      g.setIndex(cube.index);for(const [k,v] of Object.entries(cube.attributes))g.setAttribute(k,v);
      g.setAttribute('frameId',new T.InstancedBufferAttribute(references,1));
      const {array,center,scale}=gridCoordinates(positions,512);
      if(array!==positions)releaseScratch(positions);
      g.setAttribute('anchor',new T.InstancedBufferAttribute(array,3));
      g.instanceCount=n;
      const visible=bounds.expandByScalar(.20).clone();
      const mesh=new T.Mesh(g,material);
      mesh.position.fromArray(center);mesh.scale.setScalar(scale);
      bounds.min.sub(mesh.position).divideScalar(scale);
      bounds.max.sub(mesh.position).divideScalar(scale);
      g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      mesh.onBeforeRender=(renderer,world,camera)=>{
        const near=distanceToTile(renderer,camera,visible);
        if(near===Infinity){g.instanceCount=0;return;}
        const target=renderer.getRenderTarget();
        const px=near/Math.max(1,(target?.height??renderer.domElement.height)*Math.abs(camera.projectionMatrix.elements[5]));
        g.instanceCount=camera.userData.riverReflection?
          counts[px<.017?2:px<.057?1:0]:counts[px<.081?2:px<.26?1:0];
      };
      scene.add(mesh);
    }
    for(const page of pages)releaseScratch(new Uint8Array(page.position.buffer));
    pages.length=0;bins.clear();styles.clear();palette.length=litStyle.length=0;
  }
  return {box,flush};
}
