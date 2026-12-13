import {channel} from './texture-packing.js';
import * as T from 'three';
import {day} from './sun.js';
// Two scalar fields in a single small, mipmapped tile. The green field stores
// infrequent stone chips and bitumen repairs. World-space modulation prevents
// tile boundaries and repetition on a long straightaway.
function aggregate(){
 const size=192,b=new Uint8Array(size*size*2);
 let seed=9182437;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 for(let i=0;i<b.length;i+=2){
   const k=(rand()-.5)*.60+(rand()-.5)*.48+(rand()-.5)*.36;
   b[i]=Math.min(255,Math.max(0,128+k*209));
   b[i+1]=Math.floor(95+rand()*65);
 }
 function dab(x,y,r,v,strength){
   for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
     let t=Math.max(0,1.-Math.hypot(x-i,y-j)/r);
     let n=2*((size+j%size)%size*size+(size+i%size)%size)+1;
     b[n]+=(v-b[n])*t*strength;
   }
 }
 for(let i=0;i<932;i++)dab(rand()*size,rand()*size,.61+rand()*2.6,rand()>.56?242:8,.87);
 for(let i=0;i<18;i++){
   let x=rand()*size,y=rand()*size,a=rand()*6.28;
   for(let k=0;k<rand()*19+4;k++){
     dab(x,y,.77+rand(),34,.72);a+=rand()*1.44-.72;x+=Math.cos(a);y+=Math.sin(a)*.86;
   }
 }
 const tex=channel(b,size,size,true,2);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
export const streetPaint={day,aggregateMap:{value:null}};
export function setupAggregate(){streetPaint.aggregateMap.value=aggregate();}
export const roadCode=`
uniform sampler2D aggregateMap;
uniform float day;
float pigment(vec2 a){
 vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float rf(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(pigment(i),pigment(i+vec2(1.,0.)),f.x),mix(pigment(i+vec2(0.,1.)),pigment(i+1.),f.x),f.y);
}
vec3 bitumen(vec3 p,float u,float v,float edge,float rubber){
 vec2 q=p.xz;
 float near=1.-smoothstep(.009,.132,length(fwidth(q)));
 vec2 micro=texture2D(aggregateMap,q*.747).rg-.5;
 vec2 detail=texture2D(aggregateMap,q*.281).rg-.5;
 float mixPatch=rf(q*.493);
 float warmth=rf(vec2(u*.592,v*.063));
 float seam=rf(q*.201+mixPatch*.39);
 float line=1.-smoothstep(.243,.262,abs(seam));
 float old=rf(q*3.71+2.17*seam)-.5;
 // Concrete patches, tyre scuffing, fine gravel and grit near the kerb.
 float layer=1.+.94*micro.r+.74*micro.g+.44*detail.r+.45*detail.g;
 layer+=.23*(mixPatch-.5)+.17*(warmth-.5)+.146*old*near;
 vec3 base=mix(vec3(.083,.086,.092),vec3(.117,.112,.107),warmth);
 base=mix(base,vec3(.067,.074,.082),line*.597);
 float verge=1.-smoothstep(.0,.46,edge);
 float contact=1.-smoothstep(.01,.14,edge);
 float scar=1.-smoothstep(.0,.007+length(fwidth(q))*.031,abs(seam-.38+old*.014));
 layer*=1.-.45*contact-.24*rubber-.16*verge-.29*scar*near;
 vec3 c=base*max(layer,.12);
 c+=verge*vec3(.011,.008,.004)*(1.+2.*detail.g);
 float horizon=pow(1.-clamp(abs(normalize(cameraPosition-p).y),0.,1.),3.);
 c+=vec3(.023,.034,.043)*horizon*(.13+.91*rubber+.16*seam);
 return c;
}
float weathering(vec2 q){
 vec2 spot=texture2D(aggregateMap,q*.54).rg;
 float edge=rf(q*3.5);
 return (.82+.24*spot.x-.35*step(.82,spot.y)*step(edge,.46))*(.52+.48*smoothstep(.019,.26,edge));
}`;
