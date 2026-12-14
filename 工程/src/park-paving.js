import {parkIndex} from './park-grid.js';
import * as T from 'three';

export function parkTexture(){
 const data=parkIndex();
 const map=new T.DataTexture(data,64,data.length/256,T.RGBAIntegerFormat,T.ShortType);
 map.needsUpdate=true;
 return map;
}

// Draw in terrain space, including at three-way junctions. Road widths
// stay metric on a sloping surface. No separate ribbon, depth bias or
// overlap with another walkable floor. Smooth markings across subpixels.
export const parkPaving=`
 uniform highp isampler2D parkMap;
 ivec4 laneWord(int i){
   return texelFetch(parkMap,ivec2(i&63,i>>6),0);
 }
 vec3 parkColor(vec3 base,vec3 n,float near){
   bool creek=p.z>1000.;
   bool theatre=p.x>0.;
   bool campus=p.x<0.&&p.z>280.&&!creek;
   vec2 local=p.xz+(creek?vec2(120.,-1008.):campus?vec2(-128.,-96.):theatre?vec2(-352.,-56.):vec2(0.));
   ivec2 id=ivec2(floor((local+vec2(280.,-184.))*.125));
   id.y+=campus?36:theatre?18:creek?8:0;
   ivec4 header=laneWord(id.x+32*id.y);
   if(header.y==0)return base;
   float px=clamp(length(fwidth(p.xz))*.371,.0019,.189);
   float best=1.,run=0.,across=0.,radius=0.;
   int path=-1;
   vec2 here=local+vec2(150.,-216.);
   for(int j=0;j<header.y;j++){
     int k=laneWord(header.x+(j>>2))[j&3];
     vec4 a=vec4(laneWord(k))*(1./128.);
     ivec4 m=laneWord(k+1);
     vec2 v=here-a.xy;
     float t=clamp(dot(v,a.zw)/dot(a.zw,a.zw),0.,1.);
     float r=float(m.r)*(1./2048.);
     float side=length(v-t*a.zw);
     float edge=side-r;
     // At a crossing, carry the continuous cycle lane across the junction.
     if(edge<best&&(path!=1||m.g==1||best>0.)||m.g==1&&path!=1&&edge<0.){
       best=edge;run=(float(m.b)+t*float(m.a))/64.;
       across=side*sign(dot(v,vec2(a.w,-a.z)));
       radius=r;path=m.g;
     }
   }
   if(best>.294)return base;
   float aa=1.-smoothstep(.015,.089,px);
   vec2 detail=texture2D(aggregateMap,p.xz*.914).rg-.5;
   float dirt=noise(p.xz*1.372)+.23*detail.y;
   float stain=noise(p.xz*4.8);
   float under=1.-smoothstep(.043,.096+px,best+.022*(dirt-.5));
   float join=1.-smoothstep(-px,px,best);
   float rim=1.-smoothstep(.031-px,.036+px,abs(best+.012));
   vec2 tile=path==3?vec2(run*5.24,across*1.29+.5):vec2(run*2.66,across*4.01);
   tile.x+=mod(floor(tile.y),2.)*.5;
   vec2 seam=abs(fract(tile)-.5);
   float crack=smoothstep(.452,.495,max(seam.x,seam.y));
   float fleck=hash(floor(tile));
   vec3 color=path==0?vec3(.234,.209,.164):path==3?vec3(.184,.123,.082):vec3(.246,.245,.23);
   if(campus&&path>=4){
     vec2 block=vec2(run*1.949,across*2.93);
     block.x+=.5*mod(floor(block.y),2.);
     tile=block;fleck=hash(floor(block));
     float band=abs(abs(across)-1.375);
     color=mix(vec3(.31,.29,.269),vec3(.101,.105,.101),1.-smoothstep(.091,.117,band));
     crack=smoothstep(.432,.482,max(abs(fract(block)-.5).x,abs(fract(block)-.5).y));
   }
   if(creek)color=mix(vec3(.305,.152,.089),vec3(.26,.231,.18),.668*smoothstep(.109,.166,abs(across)));
   color*=.886+.15*dirt+.09*stain+aa*(.32*(fleck-.5)-.47*crack+.35*detail.r+.23*detail.g);
   if(path==1){
     float scuff=smoothstep(.52,.91,.37*dirt+.73*stain+detail.y*.41);
     float tyre=1.-smoothstep(.023,.157,abs(abs(across)-.321));
     color=mix(vec3(.334,.052,.022),vec3(.239,.109,.075),.32*tyre+.48*scuff);
     color*=.841+.174*dirt+.13*stain+aa*(.21*detail.x+.316*detail.y);
     float bar=abs(fract(run*.564)-.5);
     float center=abs(across)+.42*max(0.,bar-.227);
     float ink=1.-smoothstep(.012-px,.019+px,min(center,abs(best+.081)));
     vec2 mark=vec2(abs(across)-.32,abs(fract((run*sign(across)+.67)/10.)-.5)*10.);
     float arrow=max(abs(mark.x)-.095,abs(mark.y-.071-abs(mark.x))-.021);
     ink=max(ink,1.-smoothstep(-px,px,arrow));
     color=mix(color,vec3(.831,.748,.593),ink*(1.-.47*scuff)*(.398+.602*aa));
   }
   float course=hash(vec2(floor(run*3.5),sign(across)));
   vec3 border=vec3(.281,.269,.231)*(.86+.11*dirt+.19*course);
   border*=1.-aa*.49*smoothstep(.434,.5,abs(fract(run*3.5)-.5));
   color=mix(color,border,rim);
   color*=mix(vec3(.119,.148,.192),vec3(.722+.26*max(0.,dot(n,sun))),day);
   return mix(base*(1.-.37*under*near),color,max(join,rim)*near);
 }
`;
