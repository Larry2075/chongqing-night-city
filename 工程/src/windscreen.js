import * as T from 'three';
import {day} from './sun.js';

// The cleared area and the two blades share the same angular coordinates
// in the windscreen plane. Compute time since the last pass analytically,
// without a pair of persistent, per-pixel simulation textures.
export function windscreen(){
 const time={value:0},wetness={value:1};
 const geo=new T.PlaneGeometry(1,1,12,4);
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
   const v=pos.getY(i)+.5;
   const x=.361+pos.getX(i)*(1.529-.365*v);
   pos.setXYZ(i,x,-.278+.656*v,1.082-.704*v-.123*(x-.361)**2);
 }
 geo.computeBoundingSphere();
 const mat=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time,wetness},
   vertexShader:`
     varying vec2 pane;
     void main(){
       pane=vec2(position.x,(position.y+.278)*1.506);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 pane;uniform float time,wetness;
     vec3 hash(vec2 p){
       vec3 v=fract(p.xyx*vec3(.11369,.13597,.12146));
       v+=dot(v,v.zxy+19.19);
       return fract((v.xxy+v.yzz)*v.zyx);
     }
     vec3 beads(vec2 p,float scale,float strength,float t){
       vec2 uv=p*scale;
       vec3 noise=hash(floor(uv));
       float cycle=fract(t*(.42+noise.x*.828)+noise.z+noise.y*.147);
       float age=min(cycle/.083,(1.-cycle)*3.4);
       vec2 w=fract(uv)-.5-(noise.xy-.5)*.63;
       w.y+=(.139*cycle*cycle-.052)*noise.y;
       float radius=(.066+.132*noise.x)*min(1.,age);
       w.y*=.92-.29*cycle;
       float k=length(w);
       float width=max(fwidth(k),.013);
       float m=(1.-smoothstep(radius-width,radius+width,k))*strength*smoothstep(.2,.48,noise.z)*smoothstep(.019,.132,radius);
       float spec=1.-smoothstep(.0,width+.074,length(w+vec2(.038,-.065)));
       float glint=smoothstep(.01,.19,-w.y)*.63;
       return vec3(m,(.061+glint+spec*.86)*m,m*clamp(-w.y*5.,0.,1.));
     }
     vec3 sweep(vec2 p,float phase){
       float lengthTo=length(p);
       float theta=atan(p.y,p.x);
       float traverse=clamp(phase/.858,0.,1.);
       float angle=.066+1.68*(.5-.5*cos(6.283185*traverse));
       float hit=acos(1.-2.*clamp((theta-.066)/1.68,0.,1.))*.136555;
       float back=.858-hit;
       float last=phase>=back?back:phase>=hit?hit:back-1.;
       float age=phase-last;
       float area=smoothstep(.061,.104,lengthTo)*(1.-smoothstep(.82,.826,lengthTo))*smoothstep(.063,.070,theta)*(1.-smoothstep(1.739,1.749,theta));
       float film=mix(1.,smoothstep(.05,.783,age)*.9,area);
       float radial=abs(theta-angle)*lengthTo;
       float edge=1.-smoothstep(.0042,.009,radial);
       float blade=edge*(1.-smoothstep(.818,.826,lengthTo));
       float stem=(1.-smoothstep(.008,.013,radial))*(1.-smoothstep(.478,.488,lengthTo));
       float face=max(blade,stem);
       float line=edge*step(.0048,radial)*.161;
       return vec3(film,face,line);
     }
     void main(){
       float phase=fract(time*.634+.907);
       vec3 a=sweep(pane-vec2(-.376,.016),phase);
       vec3 b=sweep(pane-vec2(.391,.016),phase);
       float wet=min(a.x,b.x);
       vec3 d=beads(pane,26.,.593*wet,time);
       d+=beads(pane+vec2(3.71,.11),61.,.442*wet,time*.71);
       float wipe=max(a.y,b.y);
       float k=.018+wet*.018;
       vec3 c=vec3(.123,.156,.22)*k+vec3(.648,.833,1.17)*d.y+vec3(.271,.177,.049)*d.z;
       float alpha=min(1.,d.x+k);
       c=mix(c/max(alpha,.0001),vec3(.004,.006,.012)+a.z+b.z,wipe);
       gl_FragColor=vec4(c,max(wipe,alpha)*wetness);
     }`
 });
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=30;
 return {mesh,update(t,dry=0){time.value=t;wetness.value=1-dry;mesh.visible=!day.value&&dry<.994;}};
}
