import * as T from 'three';
import {day} from './sun.js';

// One draw for roof tiles, stone paving, the two curved footways and
// perforated balustrades. Short local coordinates share the position grid
// with the walking samples. No unique panorama or baked light textures.
export function kuixingSkin(put){
 const pos=[],st=[],triangles=[];
 function vertex(x,y,z,u,v,type){
   pos.push(Math.round((x+184)*384),Math.round((y-20)*384),Math.round((z+62)*384));
   st.push(Math.round(u*256),Math.round(v*256),type);
 }
 function patch(type,n,m,sample){
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const k=pos.length/3;
     vertex(...sample(i/n,j/m),type);
     if(i&&j)triangles.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
   }
 }
 function paving(ring,y,type=0){
   const start=pos.length/3;
   const faces=T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]);
   for(const [x,z] of ring)vertex(x,y,z,x+183,z+67,type);
   for(const f of faces)triangles.push(start+f[0],start+f[2],start+f[1]);
 }
 function finish(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Int16BufferAttribute(pos,3));
   g.setAttribute('course',new T.Int16BufferAttribute(st,3));
   g.setIndex(triangles);
   const m=new T.ShaderMaterial({
     side:T.DoubleSide,uniforms:{day},
     vertexShader:`
       attribute vec3 course;
       varying vec3 uvw,world;
       void main(){
         uvw=course/vec3(256.,256.,1.);
         world=(modelMatrix*vec4(position,1.)).xyz;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
     fragmentShader:`
       varying vec3 uvw,world;
       uniform float day;
       float hash(vec2 p){
         vec3 a=fract(p.xyx*vec3(.1631,.1031,.1733));
         a+=dot(a,a.zxy+31.32);return fract((a.x+a.z)*a.y);
       }
       void main(){
         vec3 eye=normalize(cameraPosition-world);
         vec2 uv=uvw.xy,fw=max(fwidth(uv),.0002);
         float close=1.-smoothstep(.034,.187,length(fw));
         float grain=hash(floor(uv*137.))-.5;
         vec3 blue=vec3(.154,.202,.293),amber=vec3(1.,.508,.183);
         vec3 c;
         if(uvw.z>2.5){
           // Swept hipped roofs with glazed end caps and overlapping courses.
           vec2 q=uv*vec2(11.4,7.8);
           vec2 f=fract(q);
           float a=6.283185*f.x;
           float fade=1.-smoothstep(.4,1.12,length(fw*vec2(11.,8.)));
           float cap=pow(max(.0,cos(a)),2.);
           float seam=1.-smoothstep(.008,.065,min(f.y,1.-f.y));
           float scale=.86+fade*(.21*sin(a)+.092*cap-.235*seam);
           c=mix(vec3(.171,.055,.012),vec3(.559,.199,.054),day)*scale*(.97+.09*hash(floor(q)));
           c+=vec3(.774,.369,.082)*fade*.35*cap;
           c+=amber*exp(-uv.y*7.2)*(.31-.25*day);
         }else if(uvw.z>1.5){
           // Rows of light holes cut through the sheet. Integrate to a
           // single sheet as the pattern approaches the pixel footprint.
           vec2 q=uv*27.;
           q.x+=.5*mod(floor(q.y),2.);
           float star=dot(fract(q)-.5,fract(q)-.5);
           if(star<.105&&max(fw.x,fw.y)<.021)discard;
           c=mix(vec3(.122,.163,.197),vec3(.453,.469,.461),day);
           c*=.81+.21*uv.y+.23*grain*close;
           c+=amber*(1.-day)*.27*(exp(-uv.y*11.)+exp((uv.y-.31)*14.));
         }else{
           bool bridge=uvw.z>.5;
           bool lower=uvw.z<-.5;
           vec2 q=uv*(bridge?vec2(6.8,1.89):vec2(2.14,3.21));
           if(!bridge)q.x+=mod(floor(q.y),2.)*.5;
           vec2 f=abs(fract(q)-.5),aa=min(fwidth(q),.095);
           vec2 line=smoothstep(.478-aa,.497+aa,f);
           float joint=max(line.x,line.y)*close;
           float slate=.82+hash(floor(q))*.281+grain*.19*close;
           float ring=length(vec2(uv.x,uv.y-2.));
           float theta=atan(uv.y-2.,uv.x+.000001);
           float flower=abs(cos(theta*4.));
           float petals=abs(ring-2.44-.673*flower);
           float axis=abs(fract(theta*5.093)-.5);
           float filigree=abs(ring-3.97)-sin(theta*32.)*.142;
           float edge=max(1.-smoothstep(.057,.108,petals),1.-smoothstep(.034,.089,abs(filigree)));
           edge=max(edge,step(.36,axis)*smoothstep(3.27,3.62,ring));
           edge=max(edge,1.-smoothstep(.067,.092,min(abs(ring-1.36),abs(ring-4.52))));
           edge=max(edge,step(ring,.867+.238*flower));
           float medallion=(1.-smoothstep(4.76,4.8,ring));
           vec2 b=abs(fract(uv*.305)-.5);
           float band=step(.455,max(b.x,b.y));
           float d=abs(mod(uv.x+1.83,3.66)-1.83);
           vec3 base=mix(vec3(.352,.345,.325),vec3(.16,.154,.137),band*.64);
           base=mix(base,mix(vec3(.194,.203,.194),vec3(.493,.378,.211),edge),medallion);
           float glow=exp(-d*d*.94-abs(uv.y-20.63)*1.47);
           glow+=.45*exp(-abs(ring-3.93)*1.78);
           if(bridge){
             base=mix(vec3(.334,.257,.177),vec3(.136,.155,.154),step(.574,abs(uv.y)));
             glow=exp(-max(0.,.685-abs(uv.y))*4.3);
           }
           if(lower){
             base=vec3(.163,.164,.155);
             glow=.65*exp(-abs(uv.y-22.3)*.92-d*d*.6);
             glow+=.49*exp(-abs(uv.y-28.17)*1.38-d*d);
           }
           float sheen=pow(max(.0,1.-abs(eye.y)),4.);
           c=base*slate*(1.-.43*joint)*mix(blue,vec3(1.),day);
           c+=sheen*vec3(.038,.054,.083)*(.64+.34*slate);
           c+=amber*glow*(1.-day)*(.16+sheen*.22)*slate;
         }
         gl_FragColor=vec4(c,1.);
       }`
   });
   const mesh=put(new T.Mesh(g,m),-184,20,-62);
   mesh.scale.setScalar(1/384);mesh.userData.noMerge=true;
   mesh.name='魁星楼 · 临江门双层广场';
 }
 return {paving,patch,finish};
}
