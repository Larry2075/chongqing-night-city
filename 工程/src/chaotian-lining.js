import * as T from 'three';
import {streetPaint} from './asphalt.js';
import {sun} from './sun.js';

// One chart for both tubes. The local vertical coordinate stays in the
// cross section through the changes of grade. The two ribbon colours
// represent the Jialing and Yangtze directions, not surveyed decoration.
export function lining(routes){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{...streetPaint,sun},
  vertexShader:`
   attribute vec4 course;
   varying vec4 v;
   varying vec3 eye;
   void main(){
     v=course/vec4(128.,4096.,4096.,1.);
     vec4 p=modelMatrix*vec4(position,1.);
     eye=cameraPosition-p.xyz;
     gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   uniform float day;
   uniform vec3 sun;
   uniform sampler2D aggregateMap;
   varying vec3 eye;
   varying vec4 v;
   float line(float x,float w,float a){
     return 1.-smoothstep(max(.0,w-a),w+a,abs(x));
   }
   float grain(vec2 st){return texture2D(aggregateMap,st).r-.5;}
   void main(){
     float s=v.x,u=v.y,h=v.z,d=abs(v.w),k=sign(v.w);
     float across=abs(u);
     float depth=min(s,(k>0.?${routes[0].l.toFixed(4)}:${routes[1].l.toFixed(4)})-s);
     vec3 enamel=k>.0?vec3(.018,.341,.319):vec3(.88,.417,.077);
     vec3 warm=vec3(1.,.778,.534),cool=vec3(.659,.836,1.);
     float lateral=clamp(.47+u*.48,.0,1.);
     vec3 lamp=mix(warm,cool,lateral);
     vec3 f=max(vec3(.0001),.5*fwidth(v.xyz));
     float close=1.-smoothstep(.03,.207,f.x);
     float mask=fract(s/3.72+.5)-.5;
     float rib=1.-smoothstep(.019,.041,abs(mask));
     float bay=cos(mask*6.28318);
     float daylit=(1.-smoothstep(.0,12.,depth))*day;
     float enter=mix(.0,.72,daylit);
     float glow=.491+.21*bay+.18*cos(s*.31)+enter;
     if(d>2.5){
       vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
       vec2 st=vec2(s,abs(n.y)>.6?u:h);
       vec2 t=abs(fract(st*vec2(.74,1.24)+.5)-.5);
       float gap=line(min(t.x,t.y),.009,.007);
       float mark=line(abs(t.x-.182)+abs(t.y-.184),.017,.014);
       float leak=smoothstep(.047,.231,grain(st*vec2(.167,.02)));
       vec3 stone=mix(vec3(.204,.209,.213),vec3(.372,.344,.29),smoothstep(-.11,1.74,h));
       stone*=.85+.31*grain(st*.47)-.284*leak-close*(.26*gap+.481*mark);
       if(d>3.5){
         float cut=line(fract(s+.5)-.5,.019,max(.009,f.x));
         stone=d>4.5?vec3(.078,.087,.094):vec3(.414,.373,.298);
         stone*=.968-.59*cut+.33*grain(vec2(u,h)*.87)+.054*cos(floor(s)*5.57);
       }
       stone*=.712+.36*max(.0,dot(n,sun))+.18*n.y;
       vec3 c=mix(stone*.161,stone,day);
       c+=vec3(.487,.245,.087)*line(h-2.055,.016,.011)*(.81-.77*day);
       if(d>3.5&&d<4.5)c+=vec3(.49,.264,.17)*(.43-.4*day);
       gl_FragColor=vec4(c,1.);return;
     }
     vec3 c;
     if(d<1.5){
       vec2 uv=vec2(s,u);
       float sand=grain(uv*.592);
       float wear=grain(uv*.152+3.41);
       float wheel=smoothstep(.061,.205,abs(abs(across-.61)-.265));
       float repairs=texture2D(aggregateMap,uv*vec2(.095,.17)).g;
       float track=.82+.15*wheel+(.73*sand+.16*wear)*close-.192*repairs;
       vec3 mixLight=mix(vec3(.882,.847,.805),cool,.136);
       c=mixLight*(.068+enter*.116+.013*bay)*track;
       float seam=line(abs(fract(s/22.32)-.5),.00143,f.x*.047);
       c*=1.-.44*seam*close;
       float stripe=line(u,.024,f.y)*line(fract((s+.67)/3.72)-.5,.206,f.x*.27);
       float edge=line(across-1.198,.021,f.y);
       float mark=(fract(k*s/29.76)-.5)*29.76;
       float lane=across-.605;
       float stem=line(lane,.031,f.y)*line(mark+.291,.462,f.x);
       float head=line(lane,max(0.,.189*(.651-mark)),f.y)*line(mark-.309,.345,f.x);
       float paint=max(max(edge,stripe),max(stem,head));
       c=mix(c,vec3(.471,.477,.448)*(.794+.328*glow),paint*(.87+.26*sand));
       float bounce=pow(max(.0,1.-abs(across-.861)),4.);
       c+=lamp*(1.-smoothstep(-.89,.0,normalize(eye).y-1.))*bounce*(.022+.021*bay);
       float grate=line(across-1.341,.056,f.y);
       c=mix(c,vec3(.046)*(.68+.32*line(fract(s*18.)-.5,.248,.093)),grate);
     }else if(h<.215&&across>1.27){
       float rail=step(.055,h)*step(h,.183);
       float teeth=step(.5,fract(2.271*s-.98*h));
       c=mix(vec3(.08,.079,.077),mix(vec3(.039,.029,.022),vec3(.794,.404,.05),teeth),rail);
       c*=.61+glow*.49;
       c+=vec3(1.6,.686,.104)*line(h-.1,.026,.01)*rib;
     }else{
       vec2 st=vec2(s,h);
       float slip=.31*grain(st*.87)+.169*grain(st*vec2(.33,.054));
       float stripe=h-.723-.049*sin(s*.321+.471*k);
       vec2 q=abs(fract(st*vec2(4.84,8.94))-.5);
       float grout=smoothstep(.451,.497,max(q.x,q.y));
       float pole=line(stripe,.146,f.z);
       vec3 tile=mix(vec3(.538,.553,.529),enamel,pole);
       tile=mix(tile,enamel*.67,line(abs(stripe)-.221,.017,f.z));
       tile=mix(tile,vec3(.144,.159,.152),1.-smoothstep(.241,.31,h));
       float chevron=line(abs(stripe)*.92+
         (fract(s*.134+.5)-.5)*k*1.74-.069,.026,.013)*pole;
       tile*=.88+slip-.299*grout*close;
       tile+=vec3(.526,.617,.58)*chevron;
       float conduit=line(h-1.23,.028,f.z);
       tile=mix(tile,vec3(.064,.069,.071),conduit);
       float arch=smoothstep(1.328,1.364,h);
       vec3 vault=vec3(.134,.126,.118)*(.92-.44*rib+.33*slip);
       if(h>1.5){
         float pipe=max(line(across-.251,.049,f.y),line(across-.364,.04,f.y));
         vault=mix(vault,vec3(.064,.061,.053),pipe);
       }
       c=mix(tile,vault,arch)*(.391+.371*glow+.19*enter);
       float frame=line(across-.916,.108,f.y)*step(1.52,h);
       float slot=line(across-.916,.051,f.y)*line(mask,.298,f.x*.27)*step(1.52,h);
       c=mix(c,vec3(.044,.041,.038),frame);
       c+=lamp*(slot*3.64+frame*.11+.24*pow(max(.0,1.-abs(across-.916)),5.)*arch*(1.+.45*bay));
       float led=line(h-.37,.017,f.z)*line(mask,.094,f.x*.27);
       c+=cool*led*.738;
     }
     gl_FragColor=vec4(c,1.);
   }`
 });
}
