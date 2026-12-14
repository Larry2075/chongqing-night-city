import {day} from './sun.js';
import {luminaires} from './structure-data.js';
import {roadAt} from './scenic-roads.js';
import * as T from 'three';

// A single buffer holds both the lights and their very thin supporting posts.
// The position is the light source on the street, never an arbitrary screen dot.
export function roadLamps(){
  const xyz=[],tones=[],lengths=[],query={},sample={p:[0,0,0]};
  function add(road,width,spacing){
    if(road.key||road.detail||road.name==='嘉陵江滨江路'&&road.bridge)return;
    const tone=road.kind==='residential'?.38:road.kind.startsWith('trunk')?.94:.76;
    for(let d=spacing*.5,i=0;d<road.path.length-.54;d+=spacing,i++){
      const {p,yaw}=road.path.sample(d,sample),x=p[0],y=p[1],z=p[2];
      if(x>-170&&x<145&&z>-177&&z<16)continue;
      const offset=(i%2?1:-1)*(width*.5+.046);
      const a=x+Math.sin(yaw)*offset,b=z+Math.cos(yaw)*offset;
      const roadHere=roadAt(a,b,y,null,query);
      if(roadHere&&roadHere.distance<roadHere.r.widthAt(roadHere.at)*.5+.23&&Math.abs(y-roadHere.height)<.83)continue;
      const h=(luminaires[road.id]?.[i]??691)/256;
      const id=road.sourcewayId;
      if((id===230585722||id===464522015)&&a>-73.6&&a< -54.3)continue;
      if(a>234&&a<246&&b>904.7&&b<914.8)continue;
      if(id===497715801&&d>194&&d<243||id===1537557907||id===137433740&&x<452||id===137433738&&x<439)continue;
      if(id===458576568||id===458576613&&d<22)continue;
      if(id===1177468135||id===1177468136||id===810851427&&d>78)continue;
      // The merge itself is lit by the outer bridge standards.
      if((id===345984418||id===345984424)&&z>183&&z<272)continue;
      if((id===39933918||id===43546530||id===176330525)&&roadHere?.distance<7.61)continue;
      if(id===533423647||id===533423652||id===1414226581||id===464099743)continue;
      const f=-Math.sign(offset)*Math.min(1,h*.67,road.lanes*.796);
      const u=f*Math.sin(yaw),v=f*Math.cos(yaw);
      xyz.push(a+.424*u,y+h,b+.424*v);
      lengths.push(Math.round(16384*u),Math.round((h+.052)*4096),Math.round(16384*v));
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
    // A tapered shaft and a short return arm hold the light above the
    // edge lane. Both parts use the same measured rise at a flyover.
    const profile=[],indices=[];
    function strip(a,b,c,d,kind){
      const i=profile.length/4;
      for(const [h,u,w] of [a,b,c,d])profile.push(h,u,w,kind);
      indices.push(i,i+1,i+2,i+2,i+1,i+3);
    }
    strip([0,0,-.023],[0,0,.023],[.99,0,-.014],[.99,0,.014],0);
    strip([0,0,-.047],[0,0,.047],[.098,0,-.043],[.098,0,.043],1);
    strip([.948,0,-.017],[.974,0,.017],[1,.358,-.016],[1.018,.358,.016],2);
    strip([.789,0,-.012],[.814,0,.012],[.981,.274,-.013],[1,.274,.013],2);
    strip([.988,.324,-.041],[1.029,.324,.041],[1,.522,-.046],[1.024,.522,.046],3);
    strip([.972,.346,-.031],[.994,.346,.031],[.985,.503,-.034],[1.007,.503,.034],4);
    const posts=new T.InstancedBufferGeometry();
    const shape=new T.InterleavedBuffer(new Float32Array(profile),4);
    posts.setAttribute('position',new T.InterleavedBufferAttribute(shape,3,0));
    posts.setAttribute('part',new T.InterleavedBufferAttribute(shape,1,3));
    posts.setIndex(indices);
    posts.setAttribute('base',new T.InstancedBufferAttribute(positions.array,3));
    posts.setAttribute('bracket',new T.InstancedBufferAttribute(new Int16Array(lengths),3));
    posts.instanceCount=xyz.length/3;
    // The running traffic callback can keep this builder's closure alive.
    // The buffer now owns the lamp arms and heights as well as their tones.
    xyz.length=tones.length=lengths.length=0;
    const metal=new T.ShaderMaterial({
      uniforms:{day},side:T.DoubleSide,
      vertexShader:`
        attribute vec3 base,bracket;attribute float part;
        varying vec2 form;
        void main(){
          float r=bracket.y/4096.;
          vec2 offset=bracket.xz/16384.;
          vec2 move=offset*(position.y-.424);
          vec4 p=modelViewMatrix*vec4(base+vec3(move.x,(position.x-1.)*r,move.y),1.);
          float fade=1.-smoothstep(70.,210.,-p.z);
          p.x+=position.z*fade;
          form=vec2(part,position.z/.044);
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`uniform float day;
        varying vec2 form;
        void main(){
          vec3 c=mix(vec3(.035,.045,.062),vec3(.178,.179,.198),day);
          if(form.x<.5)c+=.148*day*(.562+.953*form.y);
          if(form.x>2.5)c*=.483;
          if(form.x>3.5)c=vec3(1.,.798,.437)*(2.4-day*1.68);
          gl_FragColor=vec4(c,1.);
        }`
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
