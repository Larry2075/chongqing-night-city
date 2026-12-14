import * as T from 'three';
import {day} from './sun.js';
import {clamp} from './ground.js';

// A fixed pair of circular buffers for rubber, dust, and displaced water.
// The ribbon cross-sections follow the two rear contact patches on the
// profiled road. Particle motion and the fade of old tracks live on the GPU.
export function tyreWake(mount,ground){
 const group=new T.Group(),time={value:0},target={value:810};
 const dynamic=(n,size)=>new T.BufferAttribute(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage);
 const lanes=156,g=new T.BufferGeometry(),indices=[];
 const vertices=dynamic(lanes*8,3),tex=dynamic(lanes*8,3);
 for(let n=0;n<lanes*8;n+=4)indices.push(n,n+1,n+2,n+1,n+3,n+2);
 g.setAttribute('position',vertices);g.setAttribute('track',tex);g.setIndex(indices);
 const strips=new T.Mesh(g,new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
   uniforms:{time},
   vertexShader:`
     attribute vec3 track;
     varying vec3 v;
     uniform float time;
     void main(){
       v=vec3(track.x,track.y*(1.-smoothstep(4.4,9.,time-track.z)),track.z);
       gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec3 v;
     void main(){
       float t=abs(v.x);
       float band=1.-smoothstep(.66,1.,t);
       float tread=1.-.4*(1.-smoothstep(.018,.083,abs(t-.423)));
       float grain=fract(35.7*fract(v.z*793.3+v.x*6.2));
       vec3 color=v.y<0.?vec3(.047,.027,.012):vec3(.003,.004,.006);
       gl_FragColor=vec4(color,abs(v.y)*band*tread*(.72+.28*grain));
     }`
 }));
 const N=120,cloud=new T.BufferGeometry(),points=dynamic(N,3),motion=dynamic(N,4),volume=dynamic(N,2);
 cloud.setAttribute('position',points);cloud.setAttribute('velocity',motion);cloud.setAttribute('volume',volume);
 const mist=new T.Points(cloud,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{day,time,target},
  vertexShader:`
    attribute vec4 velocity;
    attribute vec2 volume;
    uniform float time,target,day;
    varying vec3 plume;
    void main(){
      float t=max(0.,time-velocity.w);
      float wet=step(0.,volume.y);float dust=step(1.,volume.x);
      float dt=t*mix(1.05,2.85,wet);
      float alpha=max(0.,1.-dt);
      vec3 p=position+velocity.xyz*t*(1.-.25*t);
      p.y-=wet*1.47*t*t;
      vec4 q=viewMatrix*vec4(p,1.);
      float w=mix(.229+.751*dt,.152+.393*dt,wet)*(.85+.4*fract(volume.x)+.16*dust);
      gl_PointSize=clamp(w*target*projectionMatrix[1][1]*.5/max(.05,-q.z),1.,198.);
      gl_Position=projectionMatrix*q;
      if(alpha<=0.||volume.y==0.||q.z>-.32)gl_Position.xy=vec2(3.*abs(gl_Position.w)+1.);
      plume=vec3(alpha*abs(volume.y),volume.x,wet);
    }`,
  fragmentShader:`
    varying vec3 plume;
    uniform float day;
    float hash(vec2 p){
      vec3 s=fract(p.xyx*vec3(.117,.321,.213));s+=dot(s,s.zxy+37.77);
      return fract((s.x+s.y)*s.z);
    }
    void main(){
      vec2 v=gl_PointCoord*2.-1.;
      float d=dot(v,v);
      if(d>1.)discard;
      float a=plume.x*(1.-d)*(1.-d);
      float grain=hash(floor(v*46.+plume.y*12.));
      float cloud=hash(floor(v*8.+plume.y*9.));
      float w=plume.z;
      vec3 c=mix(vec3(.401,.432,.485),vec3(.78,.786,.786),day);
      if(plume.y>1.)c=mix(vec3(.193,.118,.074),vec3(.64,.468,.272),day);
      gl_FragColor=vec4(c,a*mix(.72+.22*cloud,.37+.33*cloud+.65*grain*grain,w));
    }`
 }));
 for(const o of [strips,mist]){o.frustumCulled=false;o.visible=false;group.add(o);}
 mist.onBeforeRender=r=>{target.value=r.getRenderTarget()?.height||r.domElement.height;};
 mount(group);
 let used=0,index=0,alive=0,tail=0,stamp=-9,smoke=-2,delay=0,prev=false;
 const a=new Float32Array(12),b=new Float32Array(12);
 function reset(){
   used=index=alive=tail=delay=0;prev=strips.visible=mist.visible=false;stamp=-10;smoke=-2;
 }
 function update(m,game,dt){
   if(!dt)return;
   time.value=game.time;
   const speed=Math.abs(m.speed),slide=game.foot?0:m.tyre,wet=!day.value&&!m.tunnel;
   const spray=wet&&!game.foot?clamp((speed-7)/15,0,1):0;
   const dirt=!!m.type&&m.air<.042&&!game.foot;
   const seed=!game.foot&&m.air<.042&&(dirt?speed>1.1:slide>.09&&m.paved&&speed>2);
   if(!seed)prev=false;
   if((seed||spray>0)&&m.air<.042){
     const {fx,fz}=m,r=m.bike?0:m.taxi?.276:.294,back=m.bike?.256:m.taxi?.482:.507;
     const x=m.x-back*fx,z=m.z-back*fz,y=m.y-back*Math.tan(m.pitch);
     if(seed){
        const gap=Math.hypot(a[0]-x+(r+.042)*fz,a[2]-z-(r+.042)*fx);
        if(!prev||gap>.068||Math.abs(m.slip)>.3){
          for(let i=0;i<4;i++){
            const offset=m.bike?(i>1?.032:i?.032:-.032):(i>1?r:-r)+(i%2?.043:-.043);
            const px=x+fz*offset,pz=z-fx*offset;
            b[i*3]=px;b[i*3+1]=(ground.level(px,pz,y+Math.tan(m.bank)*offset,false,.216)??y)+.006;b[i*3+2]=pz;
          }
          if(prev&&gap<1.94){
             const alpha=dirt?-(.196+.354*slide)*(wet?.617:1.):slide*(wet?.247:.707);
             for(let j=0;j<8;j++){
               const k=index*8+j,old=(j&2)===0,source=old?a:b,l=((j>=4?2:0)+(j&1))*3;
               vertices.setXYZ(k,source[l],source[l+1],source[l+2]);
               tex.setXYZ(k,j&1?1:-1,alpha,old?Math.max(stamp,game.time-.112):game.time);
             }
             stamp=game.time;index=(index+1)%lanes;used=Math.min(used+1,lanes);
             g.setDrawRange(0,used*12);vertices.needsUpdate=tex.needsUpdate=true;
          }
          prev=true;a.set(b);
        }
     }
     delay-=dt;
     if(delay<=0&&game.save.quality!==1){
       const factor=wet?.128*spray+.058*slide:dirt?clamp(speed*.0072+.079*slide,.026,.20):.104*slide;
       const pairs=Math.ceil(clamp(speed*dt*3.26,1,5)),count=2*pairs;
       for(let j=0;j<count;j++){
          const s=j&1?1:-1,rand=Math.random(),lat=(.19+rand*.43)*s+Math.sin(m.slip)*1.17;
          const speed0=wet?-.43-.63*rand:.197+.149*rand;
          const lag=(j>>1)/pairs*dt;
          const back=lag*m.speed*.35;
          points.setXYZ(tail,x+fz*r*s-fx*back,y+.081+Math.tan(m.bank)*r*s-back*Math.tan(m.pitch),z-fx*r*s-fz*back);
          motion.setXYZW(tail,fx*speed0+fz*lat,.271+rand*(wet?.768:.407),fz*speed0-fx*lat,game.time-.056*Math.random()-lag);
          volume.setXY(tail,rand+(dirt&&!wet?1:0),(wet?1:-1)*factor);
          tail=(tail+1)%N;alive=Math.min(N,alive+1);
       }
       delay=wet?.016:.024;smoke=game.time;cloud.setDrawRange(0,alive);
       points.needsUpdate=volume.needsUpdate=motion.needsUpdate=true;
     }
   }
   strips.visible=game.time-stamp<9&&used>0;
   mist.visible=game.time-smoke<1&&alive>0;
 }
 return {reset,update};
}
