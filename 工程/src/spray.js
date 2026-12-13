import * as T from 'three';
import {day} from './sun.js';
import {propeller,skiff} from './vehicle-state.js';

// One strip segment and six droplets per instance. Every segment keeps its
// world-space origin when the hull turns. Lifetime, not distance travelled,
// controls decay so a hard stop leaves a pool of foam that slowly settles.
const count=44,period=.057;
export function churn(mount){
 const g=new T.InstancedBufferGeometry();
 const pts=[],idx=[];
 for(let i=0;i<7;i++){
   const j=pts.length/3;
   pts.push(-1,0,i,1,0,i,-1,1,i,1,1,i);idx.push(j,j+1,j+2,j+1,j+2,j+3);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 g.setIndex(idx);g.instanceCount=count;
 const samples=new Float32Array(count*12);
 const data=new T.InstancedInterleavedBuffer(samples,12).setUsage(T.DynamicDrawUsage);
 for(const [i,name] of ['head','tail','stamp'].entries())g.setAttribute(name,new T.InterleavedBufferAttribute(data,4,i*4));
 const clock={value:0};
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{day,now:clock,skiff:{value:skiff},drive:{value:propeller}},
  vertexShader:`
  uniform float now;
  uniform vec4 skiff,drive;
  attribute vec4 head,tail,stamp;
  varying vec4 signal;
  varying vec2 world;
  flat varying int spray;
  float hash(float p){
    p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);
  }
  void main(){
    vec2 coord=vec2(position.x,position.y*2.-1.);
    spray=int(position.z+.1);
    if(spray==0){
      vec4 pose=mix(head,tail,position.y);
      vec2 d=mix(stamp.xy,stamp.zw,position.y);
      float age=max(0.,now-d.x);
      float w=.838+age*(.53+2.12*d.y);
      if(d.x<.0){d.y=0.;age=8.;}
      world=pose.xy+pose.zw*w*position.x;
      signal=vec4(coord.x,age,d.y,w);
      gl_Position=projectionMatrix*viewMatrix*vec4(world.x,-.004,world.y,1.);
      return;
    }
    float spd=max(0.,drive.x),rate=smoothstep(1.1,21.8,spd);
    float seed=float(gl_InstanceID*6+spray);
    float side=mod(seed,2.)<.5?-1.:1.;
    float a=hash(seed+.636),b=hash(seed+77.892),c=hash(seed-3.21);
    float span=.129+.269*b;
    float age=fract(now/span+seed*.762);
    float time=age*span;
    float push=clamp(-side*drive.y*rate,-1.,1.);
    float z=.679-c*1.845-spd*time*(.091+.116*a);
    float d=(.433+.052*c+time*(.28+1.76*rate)*(.51+.79*a+push*.41))*side;
    float y=.009+1.717*time*(span-time)*(.23+rate*(1.729+push*.62));
    vec2 p=skiff.xy+skiff.zw*z+vec2(skiff.w,-skiff.z)*d;
    vec4 view=viewMatrix*vec4(p.x,y,p.y,1.);
    float mist=step(.648,c);
    float width=mix(.005+.013*b,(.024+.093*b)*(.73+age),mist);
    float energy=(1.-smoothstep(.26,1.,age))*rate*(.82+.21*push);
    signal=vec4(coord,energy,mist);world=p;
    view.xy+=coord*width*vec2(1.14,.92);
    gl_Position=projectionMatrix*view;
  }`,
  fragmentShader:`
  uniform float day,now;
  varying vec4 signal;
  varying vec2 world;
  flat varying int spray;
  float hash(vec2 q){
    vec3 p=fract(q.xyx*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float cells(vec2 q){
    vec2 a=floor(q),f=fract(q);f=f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
  }
  void main(){
    vec3 tint=mix(vec3(.577,.753,.812),vec3(.83,.954,.933),day);
    if(spray!=0){
      float d=dot(signal.xy,signal.xy);
      float opacity=mix(.786,.113,signal.w)*signal.z*(1.-smoothstep(.039,1.,d));
      gl_FragColor=vec4(tint,opacity);return;
    }
    float age=signal.y,power=signal.z,d=abs(signal.x);
    float alpha=(1.-smoothstep(.485,2.44,age))*power;
    if(alpha<.002||d>.997)discard;
    mat2 basis=mat2(1.718,-1.033,1.033,1.718);
    vec2 q=basis*world+now*.136;
    float roll=cells(q*1.7);
    vec2 r=basis*(q*2.33+roll*vec2(1.2,1.63)-now*.068);
    float swirl=cells(r);
    float grit=cells(basis*(r*2.13+swirl*.79));
    float flakes=hash(floor(world*123.81+now*.86));
    float rough=.327*roll+.243*swirl+.34*grit+.09*flakes;
    float center=.843*exp(-age*2.93-d*d*3.1);
    float dist=(d-.594)*signal.w+(rough-.536)*.387;
    float ridge=exp(-abs(dist)*4.78/(1.+age*.883));
    float wing=.48*exp(-abs(dist-.207-age*.174)*11.1);
    float c=(1.-smoothstep(.76,1.,d))*(center+.591*ridge+wing);
    float bubbles=smoothstep(.442,.801,rough+.243*c);
    float strength=(.117+.818*bubbles)*c*alpha;
    gl_FragColor=vec4(tint*(.73+.37*rough),clamp(strength,0.,.797));
  }`
 });
 m.forceSinglePass=true;
 const mesh=new T.Mesh(g,m);
 mesh.frustumCulled=false;mesh.renderOrder=12;mesh.visible=false;mount(mesh);
 let last=-1,owner=null,fade=0;
 function sample(a,t){
   if(!a){owner=null;mesh.visible=false;return;}
   const power=Math.min(1,Math.max(0,(a.speed-.33)*.073));
   if(power>0)fade=t+2.57;
   const x=a.x-a.fx*1.08,z=a.z-a.fz*1.08;
   if(a!==owner){
     owner=a;fade=last=t;
     for(let k=0;k<samples.length;k+=4){
       if(k%12===8)samples.set([t,0,t,0],k);
       else samples.set([x,z,a.fz,-a.fx],k);
     }
   }
   const move=t-last>=period;
   if(move){
     samples.copyWithin(12,0,samples.length-12);
     samples.copyWithin(4,0,4);
     samples[10]=samples[8];samples[11]=samples[9];last=t;
   }
   samples[0]=x;samples[1]=z;samples[2]=a.fz;samples[3]=-a.fx;samples[8]=t;samples[9]=power;
   mesh.visible=t<fade;
 }
 function draw(time){clock.value=time;if(mesh.visible)data.needsUpdate=true;}
 return {sample,draw};
}
