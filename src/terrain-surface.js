import * as T from 'three';
import {routes} from './scenic-roads.js';

// Cover is sampled once per vertex from leaf-on and winter reflectance.
// Rock strata, tide marks and small canopy shadows are procedural. No
// aerial photo or full-resolution terrain texture is uploaded to the GPU.
export function terrainSurface(){
 const doors=[],axes=[];
 for(const r of [routes.crossing,routes.south]){
   for(const [d,s] of [[r.entry,1],[r.exit,-1]]){
     const a=r.sample(d),b=r.sample(d+11*s),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
     doors.push(new T.Vector4(a.x,a.y,a.z,r.width*.5+.39));
     axes.push(new T.Vector3(dx/len,(b.y-a.y)/len,dz/len));
   }
 }
 return new T.ShaderMaterial({
  uniforms:{doors:{value:doors},axes:{value:axes}},
  side:T.DoubleSide,
  vertexShader:`
    attribute vec4 surface;
    varying vec4 facet;
    varying vec3 p;
    void main(){
      facet=surface;p=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform vec4 doors[4];
    uniform vec3 axes[4];
    varying vec4 facet;
    varying vec3 p;
    float hash(vec2 q){
      vec3 k=fract(q.xyx*vec3(.1031,.1156,.0973));k+=dot(k,k.yzx+33.33);
      return fract((k.x+k.y)*k.z);
    }
    float noise(vec2 q){
      vec2 a=floor(q),f=fract(q);f*=f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
                 mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
    }
    void main(){
      if(p.y>3.&&p.y<27.&&p.x>38.&&p.x<353.&&p.z<603.){
       for(int i=0;i<4;i++){
         vec3 q=p-doors[i].xyz;
         float s=dot(q.xz,axes[i].xz);
         float x=abs(dot(q.xz,vec2(axes[i].z,-axes[i].x)));
         float y=q.y-s*axes[i].y;
         float w=doors[i].w;
         if(s>-.29&&s<19.&&x<w+.15&&y>-.18&&y<2.83-1.26*smoothstep(w-.96,w+.23,x))discard;
       }
      }
      vec3 n=normalize(facet.xyz);
      float slope=1.-smoothstep(.58,.897,n.y);
      float d=distance(cameraPosition,p);
      float near=1.-smoothstep(90.,470.,d);
      float light=max(0.,dot(n,normalize(vec3(-.62,.96,.63))));
      float crown=noise(p.xz*.50+vec2(1.,.72)*p.y*.24);
      float patchwork=noise(mat2(.084,-.035,.035,.084)*p.xz);
      float cover=smoothstep(.055,.91,facet.w+.19*(crown-.46));
      vec3 grove=mix(vec3(.0035,.012,.013),vec3(.015,.036,.032),.32*patchwork+.68*crown);
      vec3 street=vec3(.019,.022,.029)*(.63+.72*patchwork);
      vec3 ground=mix(street,grove,cover);
      vec2 wall=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
      vec3 cliff=vec3(.027,.029,.032)*(.69+.44*crown);
      if(near>.0){
        vec2 cell=wall*vec2(1.27,3.5);
        cell.x+=.5*mod(floor(cell.y),2.);
        vec2 mortar=smoothstep(vec2(.43),vec2(.486),abs(fract(cell)-.5));
        float grain=noise(wall*vec2(.71,3.4)+2.9*patchwork);
        float bedding=noise(vec2(wall.x*.24,p.y*4.28+.24*wall.x+grain));
        vec3 rock=mix(vec3(.014,.018,.022),vec3(.066,.057,.049),.39*grain+.61*bedding);
        rock=mix(rock,grove,.7*cover*smoothstep(.28,.87,crown));
        vec3 block=cliff*(.82+.39*hash(floor(cell)))*(1.-.36*max(mortar.x,mortar.y));
        float engineered=(1.-smoothstep(4.,13.,p.y))*(1.-cover);
        float gorge=(1.-smoothstep(24.,42.,abs(p.z-.327*p.x-3.)))*(1.-smoothstep(115.,164.,abs(p.x)));
        float bed=sin(p.y*7.7+2.7*grain+p.x*.48+1.15*crown);
        float screen=min(1.,length(fwidth(p))*.82);
        float eroded=smoothstep(.44,.69,noise(wall*vec2(.49,.14))*.67+crown*.33);
        float damp=mix(.79+smoothstep(-.84,.52,bed)*.26,.89,screen);
        float spill=pow(max(0.,cos(p.x*.75+p.y*.047+grain*.45)),8.)*exp(-abs(p.y-9.4)*.18);
        vec3 face=mix(rock*vec3(1.64,1.28,1.01),grove*1.16,eroded)*damp;
        face+=vec3(.24,.101,.035)*spill*(.15+.66*damp)*(.26+.68*grain);
        cliff=mix(cliff,mix(mix(rock,block,engineered),face,gorge),near);
        vec2 paving=p.xz*vec2(3.2,1.57);
        paving.x+=.5*mod(floor(paving.y),2.);
        float course=hash(floor(paving));
        ground*=1.+near*((course-.5)*.17+.13*(grain-.5));
      }
      vec3 c=mix(ground,cliff,slope)*(.53+.53*light);
      // The low-water beach stays dark and damp below the stone embankment.
      float toe=1.-smoothstep(.35,2.1,p.y+.26*crown);
      c=mix(c,vec3(.026,.024,.023)*(.52+.72*crown),toe);
      c*=.67+.33*smoothstep(.11,.67,p.y);
      float edge=max(max(-650.-p.x,p.x-1100.),max(-520.-p.z,p.z-1450.));
      float beyond=smoothstep(-38.,152.,edge);
      float town=beyond*(1.-cover)*(1.-smoothstep(42.,102.,p.y))*(1.-slope*.79);
      float windows=hash(floor(p.xz*vec2(.41,.47)));
      float road=exp(-abs(fract((p.y+.6*patchwork)*.175)-.5)*64.);
      c+=town*(vec3(.125,.069,.031)*smoothstep(.946,1.,windows)+vec3(.086,.038,.011)*road);
      gl_FragColor=vec4(c,1.);
    }`
 });
}
