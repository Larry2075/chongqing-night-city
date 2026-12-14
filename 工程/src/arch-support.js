import {archPiers,archHalf as half,pivot,archToes} from './arch-plan.js';
import {bridgeZ,archDeck} from './river-route.js';

// Fig. 3 in Meng et al., Water Transport Engineering (2013): two
// hollow shafts tied by a deep transverse lintel, with splayed reveals
// beneath it. The game has different bank heights at the two ends.
export function archSupports({civil,box,beam,district},shop){
 const {red,vermilion,dark,plate,steel,zinc,copper,lamp,filament,seal}=shop;
 const {section,bearing,soil}=civil;
 const a=Math.PI*.5;
 for(let i=0;i<archPiers.length;i++){
   const x=archPiers[i],z=bridgeZ(x),main=i===1||i===2;
   const [fx,fz]=archToes[i];
   const pin=archDeck(x)+pivot;
   const wet=i<2,seat=main?pin-.783:archDeck(x)-6.006;
   const under=seat-(main?1.404:1.242);
   let ground=Infinity;
   // Include the toe and the water side of sloping revetments.
   for(let u=-6;u<=6;u++)for(let v=-12;v<=12;v++)
     ground=Math.min(ground,soil(x+u*fx/6,z+v*fz/12));
   const bottom=ground-.803,waterline=wet?.916:ground+.173;
   const cast=(o,lo,hi,w,d,W=w,D=d,type=0)=>section(x,z+o,a,lo,hi,w,d,W,D,type);
   const solid=(o,lo,hi,w,d)=>{
     const shape=[[-1,-.78],[-.78,-1],[.78,-1],[1,-.78],[1,.78],[.78,1],[-.78,1],[-1,.78]];
     district.polygon([shape.map(([k,j])=>[x+j*d*.5,z+o+k*w*.5])],lo,hi);
   };
   if(wet){
     cast(0,bottom,waterline-.16,2*fz-.084,2*fx-.063,2*fz-.084,2*fx-.063,1);
     cast(0,waterline-.186,waterline,2*fz,2*fx,2*fz,2*fx,3);
     cast(0,waterline-.035,waterline+.263,2*fz-.088,2*fx-.091,2*fz-.581,2*fx-.683);
     solid(0,bottom,waterline+.263,2*fz,2*fx);
   }
   const base=wet?waterline+.164:bottom;
   const stem=main?3.534:2.67,reach=main?5.498:4.451;
   const depth=main?5.44:3.354,lip=main?4.112:3.53;
   const h=Math.min((under-base)*.58,main?1.527:2.703);
   const top=main?15.047:14.217;
   for(const s of [-1,1]){
     const o=s*reach;
     cast(o,base,under+.053,stem,depth,stem-.114,depth-.204,5);
     solid(o,base,under+.053,stem,depth);
     if(!wet){
       const lo=soil(x,z+o)+.256;
       cast(o,bottom-.007,lo,stem+.483,depth+.665,stem+.483,depth+.665,1);
       cast(o,lo-.043,lo+.149,stem+.523,depth+.713,stem+.131,depth+.219);
       solid(o,bottom,lo+.149,stem+.491,depth+.675);
     }
     // A short, deep cheek meets each jamb. The exposed bevel makes
     // the corner readable from both banks, even below the lintel.
     const reveal=s*(reach-stem*.5+.092);
     cast(reveal,under-h,under+.069,.154,depth-.531,main?2.743:3.17,depth-.373,5);
     if(!main){
       cast(o,under-h,under+.052,stem-.083,depth-.149,lip+1.041,depth+.671,5);
       cast(o,under-h-.298,under-h-.129,stem+.047,depth-.074,stem+.047,depth-.074,1);
     }
     for(const t of [-1,1]){
       const u=x+t*(depth*.5-.076);
       box(.113,h*.836,.081,plate,u,under-h*.367,z+o+s*.966);
       box(.14,.116,.278,lamp,u,under+.192,z+o+s*.966);
       if(wet){
         const v=z+o+s*(stem*.5+.048);
         box(.133,.205,.237,steel,x+t*depth*.292,waterline+.356,v);
         box(.107,.086,.203,filament,x+t*depth*.292,waterline+.483,v);
       }
     }
   }
   const cap=depth+(main?.007:1.343);
   cast(0,under,seat-.151,top-.348,cap-.114,top,cap,main?0:1);
   cast(0,seat-.188,seat-.108,top+.072,cap+.064,top+.072,cap+.064,2);
   cast(0,seat-.135,seat,top+.04,cap+.056,top+.04,cap+.056);
   solid(0,under,seat,top,cap);
   for(const s of [-1,1]){
     box(cap*.718,.077,.105,filament,x,seat-.344,z+s*(top*.5-.006));
     if(!main){
       for(const off of [2.032,4.4,half])bearing(x,z+s*off,a,seat+.335,off===half?1.086:.817,2.549,.335);
       continue;
     }
     const v=z+s*half;
     // Heavy steel rocker, cheek plates and a pinned keeper. Their
     // centres coincide with the ends of the compound bottom chord.
     bearing(x,v,a,pin-.446,1.33,2.09,.365);
     box(1.981,.133,1.25,plate,x,pin-.38,v);
     box(1.452,.493,1.035,dark,x,pin-.103,v);
     for(const t of [-1,1]){
       const hand=t*.72,front=v+t*.523;
       beam([x+hand,pin-.291,v],[x+t*.347,pin+.435,v],.219,vermilion,.986);
       for(let j=0;j<3;j++)
         box(.865,.865,.104,red,x,pin,front).rotateZ(Math.PI*j/6);
       box(.514,.514,.133,seal,x,pin,front+t*.043).rotateZ(Math.PI*.25);
       for(let j=0;j<2;j++)
         box(.394,.394,.125,copper,x,pin,front+t*.089).rotateZ(Math.PI*j*.25);
       box(.255,.255,.125,steel,x,pin,front+t*.121);
       box(.115,.115,.077,zinc,x,pin,front+t*.168).rotateZ(Math.PI*.25);
       for(const k of [-1,1])box(.123,.137,.126,zinc,x+hand*1.244,pin-.312,v+k*.508);
     }
   }
 }
}
