import {releaseScratch} from './scratch.js';
import {channel} from './texture-packing.js';
import * as T from 'three';
import {dusk} from './atmosphere.js';
export const lighting=[
 {name:'晴空',time:'15:36',angle:-1.22,alt:.769,warmth:.08},
 {name:'落日',time:'18:42',angle:-1.68,alt:.273,warmth:1},
 {name:'夜雨',time:'21:15',angle:-1.68,alt:.273,warmth:0,night:true},
 {name:'晨光',time:'08:20',angle:1.76,alt:.52,warmth:.39},
];
export const sun={value:new T.Vector3()};
export const day={value:1},gold={value:.08},mode={value:0};
export const skyTex={value:null};
export const sunlight={sun,day,gold,skyTex};
const skySource=typeof window!=='undefined'&&window.cqBin?createImageBitmap(
 new Blob([window.cqBin('sky')],{type:'image/webp'})
):null;
export async function skyReady(){
 if(!skySource)return;
 const bitmap=await skySource;
 // Store logarithmic light only. Derive air colour from optical depth, sun
 // separation and elevation at draw time. No floating point sky texture.
 const {width,height}=bitmap,canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=64;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const data=new Uint8Array(width*height);
 for(let y=0;y<height;y+=64){
   ctx.drawImage(bitmap,0,-y);
   const rgba=ctx.getImageData(0,0,width,64).data;
   for(let x=0;x<rgba.length;x+=4)data[y*width+(x>>2)]=rgba[x];
   releaseScratch(rgba);
 }
 bitmap.close();canvas.width=canvas.height=0;
 const t=skyTex.value=channel(data,width,height,false);
 t.wrapS=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;
 t.needsUpdate=true;
}
export function setTime(index){
 mode.value=index;
 const s=lighting[index];
 const c=Math.cos(s.alt);
 sun.value.set(Math.sin(s.angle)*c,Math.sin(s.alt),Math.cos(s.angle)*c);
 day.value=s.night?0:1;gold.value=s.warmth;dusk.value=day.value;
}
setTime(0);
export const skyCode=`
uniform sampler2D skyTex;
uniform vec3 sun;
uniform float day,gold;
vec3 sunColor(){return mix(vec3(1.14,1.013,.842),vec3(1.73,.754,.258),gold);}
vec3 airColor(vec3 d){
 float h=max(.0,d.y);
 float f=pow(max(dot(d,sun),0.),4.);
 vec3 a=mix(vec3(.569,.739,.873),vec3(.152,.346,.565),smoothstep(.0,.45,h));
 vec3 b=mix(vec3(.977,.515,.268),vec3(.124,.236,.386),smoothstep(-.04,.43,h));
 return mix(a,b,gold)+sunColor()*(.07+gold*.33)*f;
}
vec3 daylightSky(vec3 dir){
 float f=max(0.,dot(dir,sun));
 float elev=max(.0,dir.y);
 vec2 h=vec2(dot(dir.xz,vec2(sun.z,-sun.x)),dot(dir.xz,sun.xz));
 float a=atan(h.x,h.y);
 float t=asin(min(.9999,elev)),ts=asin(sun.y);
 float height=(t<ts)?t*.839/ts:.839+(t-ts)*(.732/(1.571-ts));
 float u=.59497+a*.159154943;
 float v=clamp(1.-height*.63662,.001,.999);
 float L=max(.016,exp2((texture2D(skyTex,vec2(u,v)).r-.69)*6.25)-.005);
 float clear=.078+.17*exp(-height*6.)+.037*height+.075*f*f;
 float cloud=smoothstep(clear+.016,clear*1.65+.135,L);
 vec3 blue=mix(vec3(.17,.47,1.15),vec3(.46,.79,1.26),f*.69+.31*exp(-t*6.));
 vec3 high=mix(vec3(.029,.152,.49),vec3(.025,.09,.238),gold);
 vec3 low=mix(vec3(.172,.479,.936),vec3(.865,.465,.321),gold);
 vec3 c=mix(low,high,smoothstep(.045,.737,elev));
 c*=.82+.18*clamp(L/clear,.3,2.2);
 float lobes=.96-abs(1.-f);
 vec3 lit=mix(vec3(.965,1.029,1.082),mix(vec3(.442,.423,.473),vec3(1.62,.67,.237),.23+.77*lobes),gold);
 vec3 vapour=lit*min(L*(1.42+.5*cloud),6.);
 c=mix(c,vapour,cloud*.94)+sunColor()*(.109+.25*gold)*pow(f,6.);
 c=mix(airColor(dir),c,smoothstep(.001,.162,elev));
 float d2=dot(dir-sun,dir-sun);
 c+=sunColor()*((.0025+.0015*gold)/(.0024+d2)+.38*exp(-d2*64.)+24.*(1.-smoothstep(.000026,.000054,d2)));
 return c;
}`;
