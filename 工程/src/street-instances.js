import {threeFaces,boxFaces} from './box-faces.js';
import {releaseScratch} from './scratch.js';
import {sunlight,day,gold} from './sun.js';
import * as T from 'three';

// Four words per placed object, two for repetitive high-rise tiles.
// Preserve the full orientation and nonlinear size quantisation in the
// same integer lookup table, followed by the recurring vertical stacks.
// x and y have a spare high bit each, z has four for the material slot.
function partBook(){
  const rows=new Uint16Array(65536*4),references=new Uint16Array(131072);
  const tilt=[0];
  let size=0;
  function find(w,h,d,yaw,rx,style){
    let k=tilt.indexOf(rx);
    if(k<0)k=tilt.push(rx)-1;
    if(k>3||w>32767||h>32767||d>4095)throw Error('Facade detail out of range');
    w|=(k&1)<<15;h|=k>>1<<15;d|=style<<12;
    let q=Math.imul(w+h*65536,0x9e3779b1)^Math.imul(d+yaw*65536,0x7feb352d);
    q=(q^(q>>>16))&131071;
    while(references[q]){
      const id=references[q]-1,i=id*4;
      if(rows[i]===w&&rows[i+1]===h&&rows[i+2]===d&&rows[i+3]===yaw)return id;
      q=(q+1)&131071;
    }
    if(size===65535)throw Error('Facade table full');
    const n=4*size;
    rows[n]=w;rows[n+1]=h;rows[n+2]=d;rows[n+3]=yaw;
    references[q]=++size;
    return size-1;
  }
  // All shapes have already been emitted. Reuse the hash scratch
  // space to find identical x/z/shape triples inside this one tile.
  // Keep the original instance order and the exact y of every floor.
  let shapes;
  function encode(a){
    shapes??=size;
    const n=a.length/4;
    if(n>=128&&n<=65535&&size<65535){
      const mask=(1<<Math.ceil(Math.log2(n)))-1;
      references.fill(0,0,mask+1);
      let count=size;
      for(let i=0;i<a.length;i+=4){
        const w=a[i],z=a[i+2],x=a[i+3];
        let q=Math.imul(x+65536*z,0x9e3779b1)^Math.imul(w,0x7feb352d);
        q=(q^(q>>>16))&mask;
        while(references[q]){
          const j=(references[q]-1)*4;
          if(rows[j]===w&&rows[j+2]===z&&rows[j+3]===x)break;
          q=(q+1)&mask;
        }
        if(!references[q]){
          // Abort as soon as the extra rows would cost more than they save.
          if(count===65535||(count+1-size)*2>=n)return new T.InstancedBufferAttribute(a,4);
          const j=count*4;
          rows[j]=w;rows[j+2]=z;rows[j+3]=x;
          references[q]=++count;
        }
        // The upper half of the hash arena is an array of result IDs.
        references[65536+(i>>2)]=references[q]-1;
      }
      size=count;
      const packed=new Uint16Array(2*n);
      for(let i=0;i<n;i++){packed[2*i]=references[65536+i];packed[2*i+1]=a[i*4+1];}
      releaseScratch(a);
      return new T.InstancedBufferAttribute(packed,2);
    }
    return new T.InstancedBufferAttribute(a,4);
  }
  function finish(uniforms){
    uniforms.shapeCount.value=shapes??size;
    const h=Math.max(1,Math.ceil(size/256));
    const map=new T.DataTexture(rows.slice(0,h*1024),256,h,T.RGBAIntegerFormat,T.UnsignedShortType);
    releaseScratch(rows);releaseScratch(references);
    map.internalFormat='RGBA16UI';map.needsUpdate=true;
    uniforms.details.value=map;
    while(tilt.length<4)tilt.push(0);
    uniforms.tiltAngles.value.fromArray(tilt);
  }
  return {find,finish,encode};
}
const CELL=64;
const extent=n=>Math.round(Math.sqrt(n/256)*65535);
const angle=(a,turn)=>Math.round(a*turn/(Math.PI*2))&(turn-1);

function streetMaterial(materials){
  return new T.ShaderMaterial({
    uniforms:{day,details:{value:null},shapeCount:{value:0},tiltAngles:{value:new T.Vector4()},
      pigments:{value:materials.map(m=>m.color)},
      lamps:{value:materials.map(m=>m.emissive?.clone().multiplyScalar(m.emissiveIntensity)??new T.Color(0))}
    },
    vertexShader:`
      uniform float day;attribute vec4 locationYaw;
      uniform int shapeCount;
      uniform highp usampler2D details;
      uniform vec4 tiltAngles;
      uniform vec3 pigments[16],lamps[16];
      varying vec3 light;
      varying vec2 edge;
      varying vec3 slant;
      flat varying vec2 pane;
      ${boxFaces}
      mat2 turn(float r) {float c=cos(r),s=sin(r);return mat2(c,s,-s,c);}
      void main(){
        vec4 loc=locationYaw.wyzx;
        if(int(locationYaw.x)>=shapeCount){
          int i=int(locationYaw.x);
          uvec4 row=texelFetch(details,ivec2(i&255,i>>8),0);
          loc=vec4(float(row.w),locationYaw.y,float(row.z),float(row.x));
        }
        int key=int(loc.w);
        uvec4 entry=texelFetch(details,ivec2(key&255,key>>8),0);
        int idx=int((entry.x>>15u)+((entry.y>>15u)<<1u));
        vec2 angles=vec2(float(entry.w)/65536.,tiltAngles[idx]/4096.)*6.28318531;
        int slot=int(entry.z>>12u);
        mat2 yaw=turn(-angles.x),tilt=turn(angles.y);
        vec3 extent=vec3(entry.xyz&uvec3(32767u,32767u,4095u))/65535.;
        vec3 n=normal;
        n.xz=yaw*n.xz; n.yz=tilt*n.yz;
        vec3 anchor=loc.xyz*(64./65535.);
        float side=boxSide((modelMatrix*vec4(anchor,1.)).xyz,n);
        vec3 p=boxCorner(side)*extent*extent*256.;
        p.xz=yaw*p.xz; p.yz=tilt*p.yz;
        p+=anchor;n*=side;
        vec3 eye=normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz);
        float fres=pow(1.-clamp(dot(eye,n),0.,1.),3.);
        float sun=max(0.,dot(n,vec3(-.524,.804,.28)));
        float fill=max(0.,dot(n,vec3(.4,.13,-.90)));
        vec3 ambient=mix(vec3(.27,.142,.094),vec3(.17,.234,.357),n.y*.5+.5);
        light=pigments[slot]*(ambient+vec3(.092,.16,.278)*sun+vec3(.12,.052,.02)*fill)
             +lamps[slot]+vec3(.005,.012,.021)*fres;
        if(day>.5)light=pigments[slot]*(.94+.21*max(n.y,0.))+lamps[slot]*.051+vec3(.025,.042,.053)*fres;
        edge=uv;
        pane=vec2(abs(normal.z)>.8?float(slot):-1.,fract((loc.x+loc.z)*.32971));
        vec3 tangent=vec3(yaw[0].x,0.,yaw[0].y);
        slant=vec3(dot(eye,tangent),eye.y,fres);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 light;
      varying vec2 edge;
      varying vec3 slant;
      flat varying vec2 pane;
      vec3 interior(vec2 uv,vec3 perspective,float key){
        // A rear wall and shelf move a little behind the front glass.
        vec2 q=uv-perspective.xy*vec2(.121,.235);
        vec2 v=vec2(q.x*11.+key,q.y*3.42);
        float id=fract(dot(floor(v),vec2(.716,.229))+key);
        vec2 u=fract(v);
        float shelf=1.-smoothstep(.015,.049,abs(u.y-.115));
        float jar=step(.121,u.y)*step(u.y,.26+.49*id)*step(abs(u.x-.5),.19+.14*id);
        float rack=1.-smoothstep(.70,.736,q.y);
        vec3 c=mix(vec3(.096,.036,.014),vec3(.54,.288,.11),uv.y)*(.74+.46*key);
        c*=1.-rack*(.46*jar+.75*shelf);
        c+=rack*vec3(.115,.061,.012)*step(.92,u.y);
        float x=q.x-.32-.31*key;
        float cord=step(.75,q.y)*step(abs(x),.007);
        float shade=step(.65,q.y)*step(q.y,.763)*step(abs(x),.072+.67*(.78-q.y));
        c*=1.-.69*cord-.73*shade;
        c+=vec3(1.,.61,.23)*exp(-abs(q.y-.65)*42.-x*x*89.);
        return c;
      }
      void main(){
        // Narrow, filtered highlights on the wet lips of awnings and frames.
        vec2 d=min(edge,1.-edge),fw=max(fwidth(edge),vec2(.0001));
        vec2 trim=(1.-smoothstep(vec2(.0),vec2(.015)+fw,d))*(1.-smoothstep(vec2(.035),vec2(.23),fw));
        vec3 c=light;
        float near=1.-smoothstep(.039,.25,max(fw.x,fw.y));
        if((pane.x==7.||pane.x==8.)&&near>.0){
          vec2 p=edge-slant.xy*.135;
          float streak=smoothstep(.15,.19,p.x-p.y*.39)*(1.-smoothstep(.32,.43,p.x-p.y*.39));
          float reflection=.3+.64*slant.z+.44*streak;
          vec3 glazing=vec3(.019,.039,.056)*reflection;
          if(pane.x==8.)c=mix(c,interior(edge,slant,pane.y)+glazing,near);
          else{
            float blind=smoothstep(.36,.83,pane.y)*step(.65,p.y);
            vec3 tint=vec3(.16,.092,.04)*(.24+.76*pane.y)*max(.07,p.y);
            c=mix(c,.43*c+tint*(1.-.77*blind)+glazing,near);
          }
        }
        gl_FragColor=vec4(c+vec3(.013,.015,.017)*max(trim.x,trim.y),1.);
      }`
  });
}

export function streetInstances(palette){
  const materials=Object.values(palette);
  if(materials.length!==16)throw Error('Street material table must contain 16 entries');
  const materialsLit=materials.map(m=>m.emissiveIntensity&&m.emissive?.getHex());
  const styles=new Map(materials.map((m,i)=>[m,i]));
  const cells=new Map(),shape=threeFaces();
  const material=streetMaterial(materials),library=partBook();
  function cube(w,h,d,m,x,y,z,yaw=0,rx=0){
    if(Math.min(w,h,d)<=0)return;
    const cx=Math.floor(x/CELL)*CELL,cy=Math.floor(y/CELL)*CELL,cz=Math.floor(z/CELL)*CELL;
    const id=cx+cy*256+cz*65536,style=styles.get(m);
    if(style===undefined || !(Math.max(w,h,d)<=256) || !Number.isFinite(x+y+z+yaw+rx))
      throw Error('Invalid street component in '+id);
    let cell=cells.get(id);
    if(!cell){
      cell={cx,cy,cz,parts:[null,null,null],bounds:new T.Box3(),size:0};
      cells.set(id,cell);
    }
    // Store tiny unlit mouldings last. They can leave the draw range when
    // even the nearest one in the cell has a subpixel cross section.
    const breadth=Math.max(Math.min(w,h),Math.min(d,Math.max(w,h)));
    const tier=materialsLit[style]||Math.max(w,h,d)>3?0:breadth<.036?2:breadth<.080?1:0;
    const part=cell.parts[tier]??={data:new Uint16Array(256),k:0};
    if(part.k===part.data.length){
      const old=part.data;part.data=new Uint16Array(old.length*2);part.data.set(old);releaseScratch(old);
    }
    const a=part.data,k=part.k;
    // Store the shape first. A two-word record instead starts with a stack ID.
    a[k+3]=Math.round((x-cx)*65535/CELL);a[k+1]=Math.round((y-cy)*65535/CELL);
    a[k+2]=Math.round((z-cz)*65535/CELL);
    a[k]=library.find(extent(w),extent(h),extent(d),angle(yaw,65536),angle(rx,4096),style);
    part.k+=4;cell.size++;
    const r=.5*Math.sqrt(w*w+h*h+d*d)+.003;
    const {min,max}=cell.bounds;
    min.x=Math.min(min.x,x-cx-r);max.x=Math.max(max.x,x-cx+r);
    min.y=Math.min(min.y,y-cy-r);max.y=Math.max(max.y,y-cy+r);
    min.z=Math.min(min.z,z-cz-r);max.z=Math.max(max.z,z-cz+r);
  }
  function flush(put,add){
    for(const {cx,cy,cz,parts,bounds,size} of cells.values()){
      const values=new Uint16Array(4*size),counts=[];let n=0;
      for(const part of parts){
        if(part){values.set(part.data.subarray(0,part.k),n);n+=part.k;releaseScratch(part.data);}
        counts.push(n/4);
      }
      const g=new T.InstancedBufferGeometry();
      g.setIndex(shape.index);
      for(const [name,attr] of Object.entries(shape.attributes))g.setAttribute(name,attr);
      g.setAttribute('locationYaw',library.encode(values));
      g.instanceCount=size;
      g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      const mesh=put(new T.Mesh(g,material),cx,cy,cz);
      mesh.userData.noMerge=true;mesh.userData.noReflection=true;
      add(mesh,g.boundingSphere.center.clone().add(mesh.position),g.boundingSphere.radius,counts);
    }
    library.finish(material.uniforms);
    cells.clear();
  }
  return {cube,flush};
}

export function streetLights(mesh,emit){
  const {array:a,itemSize}=mesh.geometry.attributes.locationYaw;
  const table=mesh.material.uniforms.details.value.image.data;
  const colors=mesh.material.uniforms.lamps.value;
  const {x,y,z}=mesh.position,k=CELL/65535;
  for(let i=0;i<a.length;i+=itemSize){
    const short=itemSize===2,b=short?table:a,j=short?a[i]*4:i;
    const c=colors[table[4*b[j]+2]>>12];
    if(c.r>.32)emit(x+b[j+3]*k,y+a[i+1]*k,z+b[j+2]*k,c,.34,2.63);
  }
}
