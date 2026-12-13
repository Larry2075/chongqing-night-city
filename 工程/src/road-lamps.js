import {roadAt} from './scenic-roads.js';
import * as T from 'three';

// A single buffer holds both the lights and their very thin supporting posts.
// The position is the light source on the street, never an arbitrary screen dot.
export function roadLamps(){
  const xyz=[],tones=[],sample={p:[0,0,0]};
  function add(road,width,spacing){
    if(road.key||road.detail||road.name==='嘉陵江滨江路'&&road.bridge)return;
    const tone=road.kind==='residential'?.38:road.kind.startsWith('trunk')?.94:.76;
    for(let d=spacing*.5,i=0;d<road.path.length-.54;d+=spacing,i++){
      const {p,yaw}=road.path.sample(d,sample),x=p[0],y=p[1],z=p[2];
      if(x>-170&&x<145&&z>-177&&z<16)continue;
      const offset=(i%2?1:-1)*(width*.5-.11);
      const a=x+Math.sin(yaw)*offset,b=z+Math.cos(yaw)*offset;
      const roadHere=roadAt(a,b,y);
      if(roadHere&&roadHere.distance<roadHere.r.widthAt(roadHere.at)*.5+.23&&Math.abs(y-roadHere.height)<.83)continue;
      xyz.push(a,y+2.7,b);
      tones.push(Math.round(255*tone));
    }
  }
  function finish(scene){
    if(!xyz.length)return;
    const positions=new T.Float32BufferAttribute(xyz,3);
    const g=new T.BufferGeometry();
    g.setAttribute('position',positions);
    g.setAttribute('power',new T.Uint8BufferAttribute(tones,1,true));
    const light=new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      uniforms:{pixels:{value:1}},
      vertexShader:`
        attribute float power;
        uniform float pixels;
        varying float strength;
        varying vec3 tint;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float reach=pixels*projectionMatrix[1][1]/max(.1,-p.z);
          float fade=1.-smoothstep(550.,1330.,-p.z);
          strength=power*fade*(.35+.65*smoothstep(.4,8.,reach));
          tint=mix(vec3(1.,.51,.19),vec3(1.,.85,.62),step(.91,power));
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(2.75+.76*reach,2.,52.);
        }`,
      fragmentShader:`
        varying float strength;
        varying vec3 tint;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          float d=length(p);
          if(d>.83||strength<.025)discard;
          float core=exp(-d*d*18.);
          gl_FragColor=vec4(tint*(2.84*core+.24*exp(-3.55*d))*strength,1.);
        }`
    });
    const bulbs=new T.Points(g,light);
    bulbs.onBeforeRender=renderer=>{light.uniforms.pixels.value=renderer.getRenderTarget()?.height??renderer.domElement.height;};
    bulbs.name='山城街灯';
    scene.add(bulbs);
    // Extrude one camera-facing sliver per pole only at pedestrian distance.
    const posts=new T.InstancedBufferGeometry();
    posts.setAttribute('position',new T.Float32BufferAttribute([-.024,0,0,.024,0,0,-.024,-2.85,0,.024,-2.85,0],3));
    posts.setIndex([0,2,1,1,2,3]);
    posts.setAttribute('base',new T.InstancedBufferAttribute(positions.array,3));
    posts.instanceCount=xyz.length/3;
    xyz.length=tones.length=0;
    const metal=new T.ShaderMaterial({
      vertexShader:`
        attribute vec3 base;
        void main(){
          vec4 p=modelViewMatrix*vec4(base+vec3(0.,position.y,0.),1.);
          p.x+=position.x*(1.-smoothstep(45.,135.,-p.z));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:'void main(){gl_FragColor=vec4(.042,.048,.058,1.);}'
    });
    const m=new T.Mesh(posts,metal);
    m.frustumCulled=false;m.userData.noReflection=true;
    scene.add(m);
  }
  return {add,finish};
}

// Share the car transform stream. A low mesh casts the two headlight pools and
// a shorter red spill onto the road. The projection tilts with each vehicle.
export function vehicleLights(scene,body){
  const g=new T.PlaneGeometry(4.95,1.67).rotateX(-Math.PI/2).translate(.91,.046,0);
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 q;
      varying float fade;
      void main(){
        q=position.xz;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        fade=1.-smoothstep(80.,265.,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 q;
      varying float fade;
      void main(){
        float u=abs(q.x)-.75, v=abs(q.y)-.205;
        if(u<0.||fade<.015)discard;
        float cone=smoothstep(0.,.19,u)*exp(-v*v/(.021+.057*u));
        float h=1.-smoothstep(.21,2.57,u);
        float t=1.-smoothstep(.03,.79,u);
        vec3 c=q.x>0.?vec3(.174,.161,.119)*h*h:vec3(.135,.012,.006)*t;
        gl_FragColor=vec4(c*cone*fade,1.);
      }`
  });
  const lights=new T.InstancedMesh(g,m,body.count);
  lights.instanceMatrix=body.instanceMatrix;
  lights.frustumCulled=false;lights.userData.noMerge=true;
  scene.add(lights);
}
