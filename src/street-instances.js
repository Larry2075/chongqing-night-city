import * as T from 'three';

// The street kit uses two 4-component ushort attributes instead of a matrix
// and a separate material batch. All coordinates are local to 64-unit cells.
// The last word packs a 12-bit roof tilt and the 4-bit material index.
const CELL=64;
const extent=n=>Math.round(Math.sqrt(n/256)*65535);
const angle=(a,turn)=>Math.round(a*turn/(Math.PI*2))&(turn-1);

function streetMaterial(materials){
  return new T.ShaderMaterial({
    uniforms:{
      pigments:{value:materials.map(m=>m.color)},
      lamps:{value:materials.map(m=>m.emissive?.clone().multiplyScalar(m.emissiveIntensity)??new T.Color(0))}
    },
    vertexShader:`
      attribute vec4 locationYaw, sizeStyle;
      uniform vec3 pigments[16],lamps[16];
      varying vec3 light;
      varying vec2 edge;
      varying vec3 slant;
      flat varying vec2 pane;
      mat2 turn(float r) {float c=cos(r),s=sin(r);return mat2(c,s,-s,c);}
      void main(){
        vec2 angles=vec2(locationYaw.w/65536.,floor(sizeStyle.w/16.)/4096.)*6.28318531;
        int slot=int(mod(sizeStyle.w,16.));
        mat2 yaw=turn(-angles.x),tilt=turn(angles.y);
        vec3 extent=sizeStyle.xyz/65535.;
        vec3 p=position*extent*extent*256.,n=normal;
        p.xz=yaw*p.xz; p.yz=tilt*p.yz;
        n.xz=yaw*n.xz; n.yz=tilt*n.yz;
        p+=locationYaw.xyz*(64./65535.);
        vec3 eye=normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz);
        float fres=pow(1.-clamp(dot(eye,n),0.,1.),3.);
        float sun=max(0.,dot(n,vec3(-.524,.804,.28)));
        float fill=max(0.,dot(n,vec3(.4,.13,-.90)));
        vec3 ambient=mix(vec3(.27,.142,.094),vec3(.17,.234,.357),n.y*.5+.5);
        light=pigments[slot]*(ambient+vec3(.092,.16,.278)*sun+vec3(.12,.052,.02)*fill)
             +lamps[slot]+vec3(.005,.012,.021)*fres;
        edge=uv;
        pane=vec2(abs(normal.z)>.8?float(slot):-1.,fract((locationYaw.x+locationYaw.z)*.32971));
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
  const styles=new Map(materials.map((m,i)=>[m,i]));
  const cells=new Map(),shape=new T.BoxGeometry();
  const material=streetMaterial(materials);
  function cube(w,h,d,m,x,y,z,yaw=0,rx=0){
    if(Math.min(w,h,d)<=0)return;
    const cx=Math.floor(x/CELL)*CELL,cy=Math.floor(y/CELL)*CELL,cz=Math.floor(z/CELL)*CELL;
    const id=cx+','+cy+','+cz,style=styles.get(m);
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
    const tier=m.emissiveIntensity&&m.emissive?.getHex()||Math.max(w,h,d)>3?0:breadth<.036?2:breadth<.080?1:0;
    const part=cell.parts[tier]??={data:new Uint16Array(256),k:0};
    if(part.k===part.data.length){
      const old=part.data;part.data=new Uint16Array(old.length*2);part.data.set(old);
    }
    const a=part.data,k=part.k;
    a[k]=Math.round((x-cx)*65535/CELL);a[k+1]=Math.round((y-cy)*65535/CELL);
    a[k+2]=Math.round((z-cz)*65535/CELL);a[k+3]=angle(yaw,65536);
    a[k+4]=extent(w);a[k+5]=extent(h);a[k+6]=extent(d);a[k+7]=angle(rx,4096)*16+style;
    part.k+=8;cell.size++;
    const r=.5*Math.sqrt(w*w+h*h+d*d)+.003;
    const {min,max}=cell.bounds;
    min.x=Math.min(min.x,x-cx-r);max.x=Math.max(max.x,x-cx+r);
    min.y=Math.min(min.y,y-cy-r);max.y=Math.max(max.y,y-cy+r);
    min.z=Math.min(min.z,z-cz-r);max.z=Math.max(max.z,z-cz+r);
  }
  function flush(put,add){
    for(const {cx,cy,cz,parts,bounds,size} of cells.values()){
      const values=new Uint16Array(8*size),counts=[];let n=0;
      for(const part of parts){
        if(part){values.set(part.data.subarray(0,part.k),n);n+=part.k;}
        counts.push(n/8);
      }
      const data=new T.InstancedInterleavedBuffer(values,8);
      const g=new T.InstancedBufferGeometry();
      g.setIndex(shape.index);
      for(const [name,attr] of Object.entries(shape.attributes))g.setAttribute(name,attr);
      g.setAttribute('locationYaw',new T.InterleavedBufferAttribute(data,4,0));
      g.setAttribute('sizeStyle',new T.InterleavedBufferAttribute(data,4,4));
      g.instanceCount=size;
      g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      const mesh=put(new T.Mesh(g,material),cx,cy,cz);
      mesh.userData.noMerge=true;mesh.userData.noReflection=true;
      add(mesh,g.boundingSphere.center.clone().add(mesh.position),g.boundingSphere.radius,counts);
    }
    cells.clear();
  }
  return {cube,flush};
}

export function streetLights(mesh,emit){
  const a=mesh.geometry.attributes.locationYaw.data.array;
  const colors=mesh.material.uniforms.lamps.value;
  const {x,y,z}=mesh.position,k=CELL/65535;
  for(let i=0;i<a.length;i+=8){
    const c=colors[a[i+7]&15];
    if(c.r>.32)emit(x+a[i]*k,y+a[i+1]*k,z+a[i+2]*k,c,.34,2.63);
  }
}
