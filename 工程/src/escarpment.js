import {localX} from './market-route.js';
import {grove} from './plantings.js';
import {sunlight,day,gold} from './sun.js';
import * as T from 'three';
import {jiabinZ,jiabinGrade} from './bank.js';
import {terrainHeight} from './geography.js';
import {roadAt} from './scenic-roads.js';
import {gridPosition} from './grid-position.js';

// Hongya Dicui. Its presence at the first level and the cliff-waterfall
// relationship are documented. Width, rock detail, season and fall rate
// are illustrative. Everything follows the same local Jiabin road grade.
export function buildEscarpment({mat,box,put,beam,panel,TICK,district}){
 const bx=-32.25,floor=jiabinGrade(bx)-.025;
 let seed=787;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const wood=mat('#392e26'),rail=mat('#95754d');
 const lamp=mat('#ffd8a0',{emissive:'#ffaf5f',emissiveIntensity:1.67});
 const curb=mat('#564641'),pool=mat('#315162',{emissive:'#2c7c89',emissiveIntensity:.47});
 function foliage(x,y,z,r,h){
   grove(x,y,z,r,h,r*.81);
 }
 // Broken horizontal sandstone beds. Interpolate a broad rock apron into
 // the terrain, with a slightly sheltered alcove behind the water.
 function cliff(x,h){
   const notch=Math.exp(-((x-bx)**2)*.69);
   const a=Math.sin(x*1.45+h*.39),b=Math.sin(2.85*x-h*.15);
   const ledge=.16*Math.sin(6.6*h+x*.29)+.104*Math.sin(11.3*h+x*.16);
   const foot=1.61*Math.exp(-.96*h);
   const rim=.73*Math.exp(-((h-7.65)**2)*1.63);
   return jiabinZ(x)-8.37+.35*a+.27*b+ledge+foot+rim-.34*h-notch*(.73+.61*Math.sin(.48*h));
 }
 const v=[],indices=[];
 for(let i=0;i<=56;i++){
   const t=i/56,x=bx-9.5+t*15.52;
   const top=10.4+3.48*Math.sin(t*Math.PI)+1.28*Math.sin(x*.64);
   for(let j=0;j<=54;j++){
     const h=j/54*top-.16;
     const tuck=4.9*(Math.abs(2*t-1)**4)+9.8*(j/54)**11;
     const k=v.length/3;
     v.push(x,floor+h,cliff(x,h)-tuck);
     if(i&&j)indices.push(k-56,k-1,k,k-56,k,k-55);
   }
 }
 const rock=new T.BufferGeometry();
 const {center,scale}=gridPosition(rock,v,512);
 rock.setIndex(indices);rock.computeVertexNormals();
 rock.setAttribute('normal',new T.BufferAttribute(Int8Array.from(rock.attributes.normal.array,x=>Math.round(x*127)),3,true));
 const stone=new T.ShaderMaterial({side:T.DoubleSide,
   uniforms:{fall:{value:new T.Vector2(bx,floor)}},
   vertexShader:`varying vec3 p,n;
     void main(){n=normal;p=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
     uniform vec2 fall;
     varying vec3 p,n;
     float hash(vec2 v){vec3 a=fract(v.xyx*vec3(.1031,.1043,.1237));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
     float noise(vec2 q){
       vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
     }
     void main(){
       vec2 q=p.xy-fall;
       vec3 N=normalize(n);
       float a=noise(p.xy*1.3+p.z*.38);
       float b=noise(p.xy*vec2(3.3,11.2)+a*.57);
       float crack=noise(p.xy*vec2(1.37,.24)+a*.49);
       float joint=smoothstep(.41,.76,noise(vec2(p.x*.56,5.3*p.y+a*.84)));
       float damp=exp(-abs(q.x)*.87)*(1.-smoothstep(7.3,8.9,q.y));
       vec3 bed=mix(vec3(.081,.059,.047),vec3(.031,.051,.04),smoothstep(.53,.75,crack));
       vec3 glow=mix(vec3(.56,.247,.068),vec3(.018,.20,.22),damp);
       float wash=max(.0,cos(1.54*(q.x+.16*q.y)))*exp(-q.y*.149);
       vec3 c=bed*(.41+joint*.51+a*.27)*(.29+b*1.3)+glow*wash*(.16+.42*b);
       c*=.50+.51*max(0.,dot(N,normalize(vec3(.5,-.72,.6))));
       c+=damp*vec3(.012,.062,.071)*b;
       gl_FragColor=vec4(c,1.);
     }`
 });
 put(new T.Mesh(rock,stone),...center).scale.setScalar(scale);
 const body=[];
 const apronX=bx+.06,apronZ=jiabinZ(bx)-7.63;
 const angle=-Math.atan(.344);
 box(6.3,.23,3.49,curb,apronX,floor+.10,apronZ,angle);
 box(6,.061,3.24,pool,apronX,floor+.226,apronZ,angle);
 const point=(d,h,s)=>[bx+.945*d-.326*s,floor+h,apronZ+.326*d+.945*s];
 for(let j=-3;j<=3;j++){
   const p=point(j,.245,1.79);
   beam(p,point(j,.659,1.79),.057,wood);
   if(j<3){
     beam(point(j,.65,1.79),point(j+1,.65,1.79),.069,rail);
     beam(point(j,.42,1.79),point(j+1,.42,1.79),.038,wood);
     beam(point(j,.17,1.67),point(j+1,.17,1.67),.069,lamp);
   }
 }
 for(const p of [point(-3,0,-1.63),point(-3,0,1.79),point(3,0,1.79),point(3,0,-1.63)])body.push([p[0],p[2]]);
 district.polygon([body],floor-.1,floor+1.25);
 panel('洪崖滴翠',...point(2.29,2.08,.69),.57,2.42,{vertical:true,angle,bg:'#30372e',fg:'#ffdf9c'});
 const sheet=new T.BufferGeometry(),pos=[],uv=[],tri=[];
 for(let i=0;i<=34;i++){
   const t=i/34,h=8.07-7.84*t*t;
   for(let j=0;j<=16;j++){
     const a=j/16-.5,d=a*(1.41+1.33*t*t);
     const p=point(d-.32+.333*t*t,h,-1.76+1.83*t-.32*a*a);
     const k=pos.length/3;pos.push(...p);uv.push(j/16,1-t);
     if(i&&j)tri.push(k-18,k-17,k,k-18,k,k-1);
   }
 }
 sheet.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 sheet.setAttribute('uv',new T.Float32BufferAttribute(uv,2));sheet.setIndex(tri);
 const water=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:{value:0}},
   vertexShader:`varying vec2 st;
     void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;uniform float clock;
     float hash(vec2 v){vec3 a=fract(v.xyx*vec3(.1031,.1043,.1237));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
     float band(vec2 s){
       vec2 i=floor(s),f=fract(s);f*=f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
     void main(){
       float t=st.y+clock*.51;
       float u=st.x+.02*sin(t*12.)+.018*band(vec2(9.*st.x,12.*t));
       float a=band(vec2(u*21.,t*6.)),b=band(vec2(u*82.,t*19.));
       float veil=smoothstep(.28,.81,.7*a+.38*b);
       float spray=exp(-19.*st.y)*(.49+.51*b);
       float edge=1.-smoothstep(.29,.496,abs(u-.5));
       vec3 col=mix(vec3(.027,.184,.192),vec3(.65,.787,.823),b*veil+spray*.4);
       gl_FragColor=vec4(col,(veil+spray)*edge*(1.-smoothstep(.955,1.,st.y)));
     }`
 });
 put(new T.Mesh(sheet,water),0,0,0);
 TICK.push((_,t)=>water.uniforms.clock.value=(t??_)*.001);
 // Shrubs over hanging strata and rooted trees at both sides of the
 // timber galleries, including the east approach to Qiansimen Bridge.
 for(let i=0;i<76;i++){
   const x=bx-7.32+random()*11.2,h=3.1+random()*8.28;
   if(Math.abs(x-bx)<1.64&&h<8.6)continue;
   const y=floor+h,z=cliff(x,h)-.22;
   foliage(x,y,z,.4+random()*.91,.71+random()*.41);
 }
 for(let i=0;i<232;i++){
   const x=i<158?23+random()*82:-54+random()*15;
   const z=jiabinZ(x)-7.9-random()*14;
   const y=terrainHeight(x,z);
   const near=roadAt(x,z,y);
   if(near&&near.distance<near.r.width*.5+3.5||x>33&&x<55&&z<16)continue;
   if(district.blocked(x,y+1.03,z,.5))continue;
   const r=.85+random()*1.31;
   // Leave the actual vertical envelope of the timber switchbacks clear.
   if(x>19&&x<46&&localX(x,z)<35.671+r)continue;
   beam([x,y-.81,z],[x+.13,y+1.31,z+.44],.135,wood);
   foliage(x+.13,y+1.48,z+.44,r,.9*r+.21);
 }
}
