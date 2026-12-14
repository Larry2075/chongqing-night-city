import {tieHeight,pierDrop} from './twin-plan.js';

// Standard panels are 16 m. Beam axes at the stays must line up with
// the keys under the deck, including the skew on the map. Shorten only
// the end panels where the mapped approaches meet the straight span.
export function panels(plan,start,end){
 const {towers,ds}=plan;
 const points=[start,end];
 for(const {anchors,s} of towers){
   points.push(s);
   for(const p of anchors)points.push(p.along);
 }
 const stops=[start];
 points.sort((a,b)=>a-b);
 for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j],n=Math.max(1,Math.round((b-a)/(16*ds)));
   for(let k=1;k<n;k++)stops.push(a+(b-a)*k/n);
   stops.push(b);
 }
 return stops;
}
const bottom=-.47-tieHeight;
export const webAxis=2.625;
export const qianWeb=[22.69,285.117];
export function trussDeck({beam,box},shop,plan,points,edge){
 const {frame:p,ax,az}=plan,along=Math.atan2(-az,ax);
 const {run,red,dark,vermilion,steel,zinc,copper,plate,tread,ruby,filament,lamp}=shop;
 const start=points[0],end=points.at(-1),b=bottom,o=webAxis;
 const stringer=(off,y,w,h,m)=>run(p(start,off,y),p(end,off,y),w,h,m,.06);
 stringer(0,b+.027,4.555,.229,tread);
 for(const side of [-1,1]){
   const bar=(u,y,w,h,m)=>stringer(side*u,y,w,h,m);
   bar(o,-.47,.421,.419,red);
   bar(o,-.652,.477,.071,dark);
   bar(o,b,.42,.552,red);
   bar(o,b+.236,.468,.091,vermilion);
   bar(o,b-.254,.479,.089,dark);
   bar(o+.236,b-.167,.042,.069,ruby);
   bar(o+.222,-.378,.049,.061,filament);
   // Maintenance catwalk outside the train envelope, hung from the
   // lower chord. The centre divider is above the third stringer.
   bar(1.942,b+.168,.814,.131,steel);
   bar(2.257,b+.637,.035,.039,zinc);
   bar(2.257,b+.451,.029,.028,steel);
   bar(1.332,b-.063,.251,.372,dark);
   bar(1.332,b-.26,.308,.053,red);
   bar(.514,-.443,.142,.207,steel);
   bar(1.747,-.459,.141,.249,steel);
   bar(2.112,-.457,.084,.104,copper);
 }
 for(let i=0;i<points.length;i++){
   const a=points[i],u=points[i+1],h=(a+u)*.5;
   // Diaphragms sit directly below the attachment clevis. There is
   // always a matching lower frame at the two abutments.
   run(p(a,-o-.15,b-.06),p(a,o+.15,b-.06),.362,.402,dark);
   run(p(a,-o-.17,b-.26),p(a,o+.17,b-.26),.386,.072,red);
   const w=plan.towers.length===2&&a<309?2.817:edge-.08;
   run(p(a,-w,-.433),p(a,w,-.433),.251,.203,red);
   run(p(a,-w,-.538),p(a,w,-.538),.296,.052,vermilion);
   if(u==null)continue;
   run(p(h,-o,-.414),p(h,o,-.414),.191,.154,dark);
   run(p(h,-o,b-.053),p(h,o,b-.053),.226,.274,red);
   for(const side of [-1,1]){
     const at=(s,t,y)=>p(s,side*t,y);
     for(const j of [a,u]){
       run(at(j,o,-.471),at(h,o,b),.403,.362,vermilion);
       run(at(j,o+.191,-.47),at(h,o+.191,b),.049,.278,red);
     }
     beam(at(a,o,b-.151),at(u,-o,b-.151),.117,red);
     beam(at(a,o,-.872),at(a,w-.031,-.352),.123,red);
     for(const j of [a,h]){
       beam(at(j,2.257,b+.158),at(j,2.257,b+.651),.037,steel);
       const y=j===h?b+.171:-.659;
       box(.978,.798,.083,dark,...at(j,o+.202,y),along);
       box(.858,.688,.081,red,...at(j,o+.228,y),along);
       for(const k of [-1,1]){
         const delta=k*.273;
         box(.066,.069,.071,copper,...at(j+delta,o+.276,y),along);
       }
     }
     if(i%3===1){
       box(.234,.103,.167,plate,...at(a,1.751,-.591),along);
       box(.158,.053,.164,lamp,...at(a,1.751,-.649),along);
     }
   }
 }
}
export function trussSeats({civil,box},shop,plan,east,end){
 const {frame:p,ax,az,deck}=plan,theta=Math.atan2(ax,az);
 const {lamp,steel,run,grit,plate,filament}=shop;
 // Keep columns off the Chaotianmen tunnel / riverside streets.
 for(const s of east?[305.52,522,556]:[24.41,218.15,245.41,268.1]){
   const [x,,z]=p(s,0),seat=deck-pierDrop;
   civil.table(x,z,theta,seat,6.576,[-2.18,2.18],true);
   for(const f of [-1,1]){
     box(.296,.091,.241,lamp,...p(s,f*2.702,-pierDrop-.233),theta);
     box(.462,.126,.441,steel,...p(s,f*2.702,-pierDrop-.337),theta);
   }
 }
 // The shallower upper box continues above the enclosed end of the
 // metro. Rock and the rear wall take over from the last steel girder.
 if(east){
   const [x,,z]=p(end,0);
   civil.column(x,z,theta,deck-pierDrop+.046,5.877,1.091,6.241,1.348);
 }else{
   const [x,,z]=p(284.924);
   civil.column(x,z,theta,deck-pierDrop+.085,5.897,1.151,6.126,1.378);
   // End the open web over its bearing. The shorter, shallower
   // approach boxes leave the pedestrian undercrossing clear at 289.
   for(const [a,b] of [[10.47,22.81],[285.024,end]]){
     const near=a<20;
     for(const f of [-1,1]){
       const at=(s,o,h)=>p(s,o*f,h);
       run(at(a,2.44,-.465),at(b,2.44,-.465),.507,.372,grit);
       run(at(a,3.61,-.362),at(b,3.61,-.362),.308,.177,plate);
       run(at(a,3.758,-.416),at(b,3.758,-.416),.031,.04,filament);
       const s=near?20.682:286.426;
       const [u,,v]=at(s,2.563,0);
       civil.column(u,v,theta,deck-.608,.764,.941,1.107,1.257);
       run(at(s,2.36,-.581),at(s,3.625,-.368),.33,.242,steel);
     }
     if(!near){
       const [u,,v]=p(297.35);
       civil.table(u,v,theta,deck-.611,5.88,[-2.519,2.519]);
       run(p(297.35,-2.638,-.461),p(297.35,2.638,-.461),.74,.401,grit);
     }
   }
 }
}
