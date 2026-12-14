import * as T from 'three';
import {channel} from './texture-packing.js';

// A repeatable two-channel height and albedo stamp, generated from the
// cross sections of overlapping, water-worn pebbles. The same map is used
// at two scales on the bars, and sparingly in the earth between grasses.
export function gravel(){
 const size=256,field=new Uint8Array(size*size*2);
 let state=96525;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<field.length;i+=2){field[i]=rand()*13+14;field[i+1]=61+rand()*66;}
 for(let k=0;k<2240;k++){
   const x=rand()*size,y=rand()*size,t=rand()*6.28,c=Math.cos(t),s=Math.sin(t);
   const r=1.31+rand()**3*7.97,h=r*(.39+.51*rand()),v=43+rand()**1.135*178;
   const high=46+18*r,chip=.29*rand();
   for(let i=Math.floor(x-r);i<=x+r;i++)for(let j=Math.floor(y-r);j<=y+r;j++){
     const a=((i-x)*c+(j-y)*s)/r,b=((j-y)*c-(i-x)*s)/h;
     const q=a*a+b*b*(1+a*chip);
     if(q>=1)continue;
     const p=2*((i&255)+(j&255)*size),d=24+high*Math.sqrt(1-q);
     if(field[p]>d)continue;
     field[p]=Math.min(255,d);
     field[p+1]=Math.min(255,(v+rand()*18-9)*(1-.17*q));
   }
 }
 const map=channel(field,size,size,true,2);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true;
 return map;
}
export const scrub=`
 uniform sampler2D aggregateMap,pebbles;
 uniform vec3 sun;
 vec3 naturalBank(vec3 original,vec3 n,float d,float coat,float tide){
   float estuary=smoothstep(176.,199.,p.z)*(1.-smoothstep(121.,183.,p.x))
     *(1.-smoothstep(274.,322.,p.z))*smoothstep(-277.,-250.,p.x);
   float north=smoothstep(635.,705.,p.z)*(1.-smoothstep(-73.,-45.,p.x))
     *(1.-smoothstep(1155.,1209.,p.z))*smoothstep(-202.,-158.,p.x);
   float hill=smoothstep(610.,844.,p.x)*smoothstep(21.,41.,p.y);
   float beach=max(north,estuary)*(1.-smoothstep(6.4,10.8,p.y));
   float rockBar=smoothstep(196.,221.,p.z)*smoothstep(277.,300.,p.x)
     *(1.-smoothstep(349.,369.,p.x))*(1.-smoothstep(244.,252.,p.z))*(1.-smoothstep(1.92,3.35,p.y));
   float wild=max(max(beach,hill),rockBar);
   float depth=1.-smoothstep(101.,324.,d);
   if(depth<.001||n.y<.48)return original;
   vec2 q=mat2(.921,.389,-.389,.921)*p.xz;
   vec2 fine=texture2D(aggregateMap,q*.593).rg-.5;
   vec2 tufts=texture2D(aggregateMap,p.xz*.072).rg-.5;
   float coarse=noise(q*.192),grain=noise(p.xz*2.37),clump=noise(q*.74);
   float weight=.53*coarse+.24*clump+.23*grain;
   float moss=smoothstep(.285,.673,weight+tufts.g*.4);
   float grass=mix(coat,1.,hill*.83);
   float shelf=smoothstep(1.48,3.663,p.y+.77*(clump-.5)+1.38*(coarse-.46));
   grass=mix(grass,shelf,beach);
   float cover=smoothstep(.204,.812,grass-.187+weight*.51+tufts.r*.27+fine.y*.31);
   float ripple=.51+.33*cos(9.*p.y+.37*q.y+clump*2.12+grain);
   float grit=mix(.23,.95,max(1.-shelf,ripple*.73));
   vec2 small=texture2D(pebbles,.447*q).rg;
   vec2 rock=texture2D(pebbles,p.xz*.182+vec2(1.,-.42)*coarse*.32).rg;
   vec2 stones=mix(small,rock,clamp(grit-.41+coarse,0.,1.));
   float lift=stones.r+.19*fine.r;
   float sharp=1.-smoothstep(.017,.168,length(fwidth(p)));
   vec3 g1=dFdx(p),g2=dFdy(p),side1=cross(g2,n),side2=cross(n,g1);
   float den=dot(g1,side1);
   vec3 grad=side1*dFdx(lift)+side2*dFdy(lift);
   vec3 normal=normalize(max(abs(den),.0000001)*n-sign(den)*grad*.044);
   float diffuse=.62+.63*max(0.,dot(sun,normal));
   vec3 pebble=mix(vec3(.059,.048,.032),vec3(.531,.488,.427),stones.g);
   pebble*=mix(.724,1.14,smoothstep(.04,.4,stones.r))*diffuse;
   vec3 clay=mix(vec3(.156,.116,.067),vec3(.309,.251,.167),weight);
   clay*=.75+.46*ripple+.341*fine.r+.22*grain;
   vec3 sand=mix(clay,pebble,sharp*grit*.875);
   float damp=1.-smoothstep(.46,1.77,p.y+coarse*.31+.062*grain);
   sand=mix(sand,sand*vec3(.461,.498,.534),damp);
   // Thin beds of river sandstone break up the gravel at the point.
   if(rockBar>.001){
     float face=q.x*.262+q.y*.596+coarse*1.34+.138*clump+.063*grain;
     float folded=noise(vec2(face*2.5+.32*clump,q.x*.307+coarse));
     float split=abs(fract(face)-.5);
     float edge=1.-smoothstep(.025,.151,split+.089*(grain-.53));
     vec3 ledge=mix(vec3(.082,.064,.054),vec3(.336,.283,.233),weight+.491*fine.x);
     ledge*=.83+.38*folded-.26*edge+.31*tufts.y;
     ledge=mix(ledge,ledge*vec3(.37,.43,.42),smoothstep(.44,.77,.46*coarse+.54*folded+.124*clump));
     vec3 shingle=mix(ledge,pebble,sharp*(.17+.44*moss));
     sand=mix(sand,shingle*(1.-damp*.395),rockBar);
   }
   vec3 turf=mix(vec3(.029,.053,.016),vec3(.154,.224,.056),moss);
   turf=mix(turf,vec3(.217,.192,.071),.74*smoothstep(.48,.81,clump+.21*tufts.r-.14*coarse));
   turf*=.962+.39*fine.r+.36*tufts.r+.49*fine.g+.38*tufts.g;
   turf*=.587+.83*noise(q*.083)+.21*grain;
   vec3 c=mix(sand,turf,cover);
   c*=mix(vec3(.163,.194,.223),vec3(.76+.25*max(0.,dot(n,sun))),day);
   float mask=mix(.949,1.,wild)*smoothstep(.558,.846,n.y);
   float green=max(cover*.831,smoothstep(.032,.361,coat)*.518);
   float fluvial=(1.-smoothstep(2.15,4.7,p.y))*smoothstep(.69,1.,n.y);
   vec3 outColor=mix(original,c,mask*max(max(green,wild),fluvial));
   float clean=1.-max(wild,green);
   vec2 cells=q*vec2(1.736,2.93);cells.x+=mod(floor(cells.y),2.)*.5;
   vec2 f=abs(fract(cells)-.5);
   float seam=max(smoothstep(.477,.495,f.x),smoothstep(.464,.494,f.y));
   float terrace=1.+(.34*fine.r+.187*tufts.r+.381*fine.g+.16*(hash(floor(cells))-.5)-.384*seam)*sharp;
   outColor*=mix(1.,terrace,clean);
   return mix(original,outColor,depth);
 }
`;
