import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {sunlight} from './sun.js';
import {glazing} from './glazing.js';

// Intersect a horizontal footprint with a half plane. The five cuts
// below the continuous public roof follow the mapped two-lane passage.
export function clip(ring,offset){
 const result=[];
 let a=ring.at(-1),h=offset(a);
 for(const b of ring){
    const y=offset(b);
    if(h*y<0){
       const t=h/(h-y);
       result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
    if(y>=0)result.push(b);
    a=b;h=y;
 }
 return result;
}

export const STONE=0,STAIR=1,SKIRT=2,WINDOW=3,MARBLE=4,COVE=5,CEILING=6,REVEAL=7,PANEL=8,LID=9;
export function construction(put){
 const xyz=[],uv=[],indices=[];
 const vertex=([x,y,z],u,v,type)=>{
   xyz.push(x,y,z);uv.push(Math.round(128*u),Math.round(128*v),type);
 };
 function quad(a,b,c,d,type,start=0,end=Math.hypot(c[0]-b[0],c[2]-b[2])+start){
    const k=xyz.length/3;
    vertex(a,start,a[1],type);vertex(b,start,b[1],type);vertex(c,end,c[1],type);vertex(d,end,d[1],type);
    indices.push(k,k+1,k+2,k+2,k+3,k);
 }
 const floor=(poly,y,type,coord,holes=[])=>{
    const k=xyz.length/3;
    const path=ring=>ring.map(p=>{
       const [u,v]=coord.local(p);vertex([p[0],y,p[1]],u,v,type);
       return new T.Vector2(...p);
    });
    for(const face of T.ShapeUtils.triangulateShape(path(poly),holes.map(path)))for(const i of face)indices.push(k+i);
 };
 const wall=(a,b,h,y,type,start,end)=>quad([a[0],h,a[1]],[a[0],y,a[1]],[b[0],y,b[1]],[b[0],h,b[1]],type,start,end);
 function finish(title='国泰 · 台地'){
   const g=new T.BufferGeometry();
   const {center,scale}=gridPosition(g,xyz,512);
   g.setAttribute('surface',new T.Int16BufferAttribute(uv,3));
   g.setIndex(indices);
   xyz.length=uv.length=indices.length=0;
   const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...sunlight},vertexShader:`
     attribute vec3 surface;
     varying vec2 uvw;
     varying vec3 p;
     flat varying float type;
     void main(){
       vec4 w=modelMatrix*vec4(position,1.);
       uvw=surface.xy/128.;type=surface.z;p=w.xyz;
       gl_Position=projectionMatrix*viewMatrix*w;
     }`,fragmentShader:material()});
   const mesh=put(new T.Mesh(g,m),...center);mesh.scale.setScalar(scale);
   mesh.userData.noMerge=true;mesh.name=title;
 }
 return {quad,floor,wall,finish};
}

// Terrace, canopy, stair fascia and shop windows share one vertex format.
// Derivatives keep the thin bronze nosings from aliasing in aerial views.
function material(){return `
 ${glazing}
 varying vec2 uvw;
 varying vec3 p;
 flat varying float type;
 float line(float x,float w){
   float u=abs(fract(x+.5)-.5),aa=max(.0001,fwidth(x));
   return clamp((w-u)/aa+.5,0.,min(1.,2.*w/aa));
 }
 void main(){
   vec3 eye=normalize(cameraPosition-p),n=normalize(cross(dFdx(p),dFdy(p)));
   n*=sign(dot(n,eye));
   vec2 t=uvw;
   float g=towerHash(dot(floor(t*59.),vec2(18.371,2.15)));
   float shade=clamp(dot(n,sun),0.,1.);
   vec3 bronze=vec3(.471,.226,.067),glow=vec3(1.,.556,.218);
   vec3 c;
   if(type==3.){
      vec2 tile=t*vec2(1.621,1.049);
      float seed=towerHash(floor(tile.x)+floor(tile.y)*39.);
      float rim=max(line(tile.x,.032),line(tile.y,.018));
      vec2 light=vec2(t.x*.5+dot(eye,cross(vec3(.0,1.,0.),n))*.276,(t.y-.49-.188*eye.y)*.516);
      float lamp=line(light.y,.012)*step(.42,fract(light.x*3.));
      float posts=line(light.x*.601,.019);
      float band=step(.819,fract(light.y));
      float gable=.37+.56*fract(light.y)+.047*cos(83.*light.x);
      float tint=1.-smoothstep(.19,.32,abs(fract(light.x*.813)-.5));
      vec3 room=mix(vec3(.112,.041,.012),vec3(.342,.225,.128),tint);
      room*=.426+.574*step(.251,fract(light.x*5.17));
      room=room*gable*(1.-band*.792)*(1.-.892*posts)+glow*lamp*.878;
      vec3 screen=vec3(.011,.017,.031);
      if(day>.5)screen=glazing(eye,n,37.,seed,.23,fwidth(tile.x))*.68;
      c=screen*(.7+.36*seed)+room*mix(.68,.32,day);
      c=mix(c,vec3(.062,.079,.091)*(.481+.36*day),rim);
      c+=bronze*line(tile.x*.25,.007);
   }else if(type>=8.){
      bool wall=type==8.;
      float u=t.x,h=t.y-32.734;
      vec2 bay=vec2(fract((u-.814)*.283)-.5,.678-h*.223);
      float spot=pow(max(0.,1.-length(bay*vec2(2.7,1.541))),1.2);
      float frame=line(u*.503,.0032);
      float light=.6+.14*day+.05*g+.1*smoothstep(.0,.4,h)-.4*smoothstep(3.31,3.51,h);
      if(wall)c=vec3(.793,.709,.593)*(.714*light+.51*spot)*(1.-frame*.27);
      else{
         vec2 a=fract(t*vec2(.511,.993))-.5;
         c=vec3(.37,.321,.276)*(.39+.22*day+.039*g);
         c+=vec3(1.,.858,.621)*pow(max(0.,1.-length(a)*3.411),4.);
         c*=1.-.61*max(line(t.x*.511,.021),line(t.y*.993,.057));
      }
   }else{
      bool deck=type==0.||type==4.;
      vec2 tile=t*(deck?vec2(1.751,2.84):vec2(1.05,2.453));
      if(type==2.)tile.x+=.5*mod(floor(tile.y),2.);
      float key=towerHash(dot(floor(tile),vec2(36.043,13.063)));
      float grain=.857+.122*key+.111*g;
      float joint=max(line(tile.x,.007),line(tile.y,.014));
      c=mix(vec3(.363,.344,.309),vec3(.301,.267,.219),key);
      if(type==4.){
        c=vec3(.622,.561,.484)*(.978+.068*sin(t.y*2.71+sin(t.x*7.41)+g*.182));
        c=mix(c,bronze,line(t.x*.278,.012));
      }else if(type==0.){
         float edge=abs(t.x);
         float lane=1.-smoothstep(.124,.163,abs(edge-2.369));
         c=mix(c,vec3(.104,.121,.146),lane);
         c=mix(c,bronze,line((edge-2.369)*.14,.0032));
      }else if(type==2.)c=mix(vec3(.19,.162,.142),vec3(.223,.222,.211),key);
      else if(type==5.)c=vec3(.121,.089,.072)*(.54+.674*key);
      else if(type==6.)c=vec3(.089,.102,.12);
      else if(type==7.)c=vec3(.163,.142,.116);
      else c=vec3(.248,.231,.195);
      c*=grain*(1.-joint*.311)*mix(.97,.64+.33*shade,day);
      vec3 dim=c*vec3(.187,.224,.289);
      float scatter=pow(.5+.5*cos(.831*t.x+sin(.922*t.y)),4.);
      if(deck)dim+=glow*(.057+.041*scatter);
      else if(type==5.)dim+=glow*(.092+.111*scatter);
      else if(type==7.)dim+=glow*(.041+.166*scatter);
      else if(type==2.)dim+=glow*(.013+.054*scatter);
      c=mix(dim,c,day);
      if(type==4.){
         vec2 d=vec2(min(-6.22-t.x,t.x+18.53),5.514-abs(t.y));
         float contact=smoothstep(-.026,.392,min(d.x,d.y));
         vec2 pools=fract((t+vec2(1.35,.44))*vec2(.293,.348))-.5;
         float spot=max(0.,1.-length(pools)*2.3);
         c=c*(.559+.441*contact)+vec3(.187,.118,.063)*(.61+.39*contact+.834*spot)*(.82-.52*day);
      }
   }
   gl_FragColor=vec4(c,1.);
 }
`;}
