import {railDrop} from './twin-plan.js';

// A continuous load path at the north end. Two road directions at grade,
// the Line 6 box, the pedestrian return over its roof, and the road bridge.
// Keep the rail endpoint behind a dark transverse wall in the bank.
export const openings=[288.844,294.977], soffit=15.812;
export function jinshamen({box,beam,mat,district,civil},plan){
 const {ax,az,deck,frame}=plan,angle=Math.atan2(ax,az);
 const P=(s,u,y)=>frame(s,u,y-deck);
 const pier=mat('#817d74'),edge=mat('#b8b3a9'),base=mat('#504e49'),dark=mat('#2b3037');
 const pipe=mat('#938674',{metalness:.48}),blue=mat('#214653'),ochre=mat('#edaa4e');
 const strip=mat('#fff0cf',{emissive:'#ffda92',emissiveIntensity:1.17});
 function solid(a,b,width,low,high){
   const ring=[[a,width],[a,-width],[b,-width],[b,width]].map(([s,u])=>{
     const [x,,z]=P(s,u,low);return [x,z];
   });
   district.polygon([ring],low,high);
 }
 function slab(a,b,u,w,lo,hi,m){
   box(w,hi-lo,(b-a)/az,m,...P((a+b)*.5,u,(lo+hi)*.5),angle);
 }
 const low=deck-railDrop,roof=low+2.103;
 const A=285.012,B=299.646;
 slab(A,B,0,4.206,soffit+.106,low-.153,pier);
 solid(A,B,2.1,soffit,low-.036);
 for(let i=-2;i<=2;i++){
   slab(A,B,i*.774,.57,soffit,soffit+.189,base);
   slab(A,B,i*.774,.428,soffit-.033,soffit+.034,pier);
 }
 // A structural collar ties the end of the portal into the hillside.
 // The railway runs on behind its closed end in the simulation.
 slab(293.984,304.437,0,3.881,low-.214,roof,pier);
 solid(294.01,304.437,1.932,low-.237,roof);
 slab(295.349,304.717,0,4.036,13.086,low-.147,base);
 solid(295.349,304.717,2.018,13.086,low-.147);
 for(const side of [-1,1]){
   const s=side<0?openings[0]:openings[1];
   const a=s+side*.371,b=s+side*.812;
   const [x,,z]=P(a,0,0);
   civil.column(x,z,angle,soffit+.104,4.621,.731,4.869,.761,false,false);
   solid(Math.min(s,b),Math.max(s,b),2.375,13.183,soffit+.076);
   for(const [lo,hi,m] of [[13.198,14.272,base],[14.257,14.384,edge],
        [14.36,15.485,pier],[15.472,15.581,blue],[15.57,15.85,edge]]){
     slab(Math.min(s,a),Math.max(s,a),0,4.632,lo,hi,m);
   }
   // Smoothly step the retaining wings back into the same measured bank.
   for(const k of [-1,1]){
     for(let j=0;j<4;j++){
       const u=(2.782+j*.98)*k;
       const [X,,Z]=P(a,u,0);
       const top=soffit+.035-j*.276;
       const foot=Math.min(13.393,civil.soil(X,Z)-.273);
       const pad=Math.abs(u)-2.74,station=a+side*pad*.107;
       const [x,,z]=P(station,u,0);
       civil.section(x,z,angle,foot,top,1.078,.651,1.032,.553,0);
       civil.section(x,z,angle,top-.026,top+.069,1.068,.612,1.068,.612,1);
       const ring=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>{
         const [x,,z]=P(station+i*.291,u+.501*j,0);return [x,z];
       });
       district.polygon([ring],foot,top+.059);
     }
     for(let i=0;i<3;i++){
       const h=14.509+.228*i;
       box(.123,.121,.044,ochre,...P(s-side*.015,k*2.133,h),angle).rotateZ(Math.PI/4);
     }
     const v=k*1.873;
     beam(P(s,v,14.125),P(s,v,15.917),.063,pipe);
     box(.147,.281,.066,blue,...P(s-side*.029,v,14.286),angle);
   }
 }
 for(const k of [-1,1]){
   slab(A,B,k*2.112,.095,soffit+.014,low-.086,base);
   slab(A,B,k*2.111,.117,soffit+.216,low-.098,edge);
   slab(A,B,k*2.172,.036,soffit+.078,soffit+.129,ochre);
   slab(294.012,301.94,k*1.948,.094,roof-.399,roof-.303,blue);
   for(const v of [290.549,293.16]){
     slab(v-.7,v+.7,k*1.186,.206,soffit-.017,soffit+.186,dark);
     slab(v-.608,v+.608,k*1.186,.079,soffit-.048,soffit-.013,strip);
   }
 }
}
