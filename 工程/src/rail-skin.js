import {day} from './sun.js';
import {gridPosition} from './grid-position.js';
import * as T from 'three';

// Section coordinates are shared along each run. Each bevel, rebate or
// acoustic panel continues through the bends without a chain of loose boxes.
export function flyoverSkin(put){
 const positions=[],st=[],ix=[];
 function span(frames,contour,kind,closed=false){
    const n=contour.length;
    for(let j=0;j<frames.length;j++){
      const f=frames[j],start=positions.length/3;
      for(const [u,h] of contour){
        const v=typeof h==='function'?h(f,u):h;
        positions.push(...f.at(u,v));
        st.push(Math.round(f.d*88),Math.round(v*512),kind);
      }
      if(j===0)continue;
      for(let i=0;i<n-(closed?0:1);i++){
        const a=start+i,b=start+(i+1)%n;
        ix.push(a-n,b-n,b,b,a,a-n);
      }
    }
    if(!closed)return;
    const end=positions.length/3-n,start=end-(frames.length-1)*n;
    for(let i=1;i<n-1;i++)ix.push(start,start+i,start+i+1,end,end+i+1,end+i);
 }
 function flush(){
   if(!ix.length)return;
   const g=new T.BufferGeometry();
   const {center,scale}=gridPosition(g,positions,128);
   g.setIndex(ix);g.setAttribute('profile',new T.Int16BufferAttribute(st,3));
   const m=new T.ShaderMaterial({
     side:T.DoubleSide,uniforms:{day},
     vertexShader:`
       attribute vec3 profile;
       varying vec3 p,v;
       void main(){
         p=(modelMatrix*vec4(position,1.)).xyz;
         v=profile/vec3(88.,512.,1.);
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
     fragmentShader:`
       varying vec3 p,v;
       uniform float day;
       float joint(float x,float w){
         float a=max(.0001,fwidth(x));
         return (1.-smoothstep(w-.37*a,w+.72*a,abs(fract(x+.5)-.5)))*(1.-smoothstep(.18,.56,a));
       }
       float speck(vec2 p){
         vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);
         return fract((q.x+q.y)*q.z);
       }
       void main(){
         vec3 n=normalize(cross(dFdx(p),dFdy(p)));
         vec3 eye=normalize(cameraPosition-p);
         float fres=pow(1.-clamp(dot(n,eye),0.,1.),3.);
         float grain=speck(floor(vec2(v.x,p.y+.35*p.x)*30.))-.5;
         float fine=1.-smoothstep(.022,.17,length(fwidth(p)));
         float runoff=speck(floor(vec2(v.x*6.7,sin(v.y*2.31))))-.5;
         vec3 c=vec3(.314,.309,.286),lights=vec3(0.);
         if(v.z<.5){
           float seam=joint(v.x/3.03,.003)+joint(v.y*3.722,.043);
           c*=.89+.105*runoff+.085*grain*fine-.32*min(1.,seam);
           c*=.65+.35*smoothstep(-.55,-.25,v.y);
         }else if(v.z<1.5){
           vec2 q=vec2(v.x*1.54+mod(floor(v.y*3.),2.)*.5,v.y*3.);
           float seam=max(joint(q.x,.017),joint(q.y,.036));
           c=vec3(.235,.202,.164)*(.79+.28*speck(floor(q))+.17*grain*fine);
           c*=1.-.58*seam;
           c*=.76+.14*runoff+.2*smoothstep(-3.,0.,v.y);
         }else if(v.z<2.5){
           c=vec3(.432,.038,.035)+vec3(.035,.042,.047)*fres;
           lights=vec3(.028,.003,.001);
         }else if(v.z<3.5){
           c=vec3(.595,.641,.649)*(1.-.16*joint(v.x/.682,.013)-.27*joint(v.y*9.,.082));
         }else if(v.z<4.5){
           vec3 r=reflect(-eye,n);
           float stripe=step(-.13+.22*sin(r.x*3.+r.z*4.),r.y);
           float shade=.8+.16*speck(floor(vec2(v.x*1.2,3.)));
           c=mix(vec3(.022,.049,.088),vec3(.198,.37,.455),stripe)*shade+vec3(.21,.25,.278)*fres;
           c*=1.-.62*joint(v.x/.885,.026);
           lights=vec3(.092,.069,.046)*shade*(1.-.85*joint(v.x/.885,.034));
         }else c=vec3(.056,.066,.078)*(1.+.11*grain*fine);
         float side=.8+.16*dot(n,vec3(-.6,.62,.421))+.08*max(0.,n.y);
         float wash=.44+.56*pow(max(.001,.5+.5*cos(v.x*.65)),7.);
         vec3 night=c*vec3(.136,.149,.175)*wash+vec3(.04,.03,.015)*wash*max(0.,-n.y)+lights;
         gl_FragColor=vec4(mix(night,c*side,day),1.);
       }`
   });
   const mesh=put(new T.Mesh(g,m),...center);
   mesh.name='溉澜溪 · 并置箱梁与隔声屏';mesh.scale.setScalar(scale);mesh.userData.noMerge=true;
   positions.length=st.length=ix.length=0;
 }
 return {span,flush};
}
