import {kuixingLevel as top,kuixingLane as lane} from './linjiang.js';

// Use the mapped outlines on both sides of the chasm. Their original
// unsurveyed 6.6 m default represents neither an open roof nor a through
// drive. Vertical subdivisions and tower setbacks are visual estimates.
const tiers=new Map([
 [439938682,24.21],[439938684,32.87],[439938688,36.38],[439938690,26.1],
 [809713491,33.18],[809713492,38.2],[809713493,47.9]
]);
export function kuixingBlocks(p,fabric,district){
 const id=Number(p.id);
 if(id===1430314851)return true; // timber gateway, clear passage beneath
 if(id===809713490||id===1504446988){
   const north=id===809713490;
   const side={...p,bottom:5.76,base:lane+.066,top:top-.019,heightMeters:66,
      floors:22,kind:north?'apartments':'commercial',brick:north,detailed:true,style:1};
   fabric.add(side);district.polygon(side.rings,side.bottom,side.top);
   district.terrain(side.rings[0],top);
   if(north){
     // The elevator fronts project over an inset pedestrian gallery.
     function tower(x,z,w,d,n,seed){
       const h=n*1.062;
       const ring=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[x+w*a/2,z+d*b/2+w*a*.011]);
       fabric.add({...side,rings:[ring],x,z,seed,heightMeters:h/.35,
           base:top-.04,bottom:top-.04,top:top+h,floors:n});
       district.polygon([ring],top-.03,top+h);
     }
     tower(-199.21,-31.14,7.94,10.12,13,801);
     tower(-188.94,-32.65,11.59,5.19,11,813);
     tower(-177.92,-32.45,10.26,5.23,11,805);
     tower(-168.38,-30.91,8.13,10.68,13,809);
   }
   return true;
 }
 const est=tiers.get(id);
 if(est){
    const base=p.bottom+1.02;
    const shape={...p,base,heightMeters:(est-base)/.35,top:est,kind:'apartments',brick:id===809713491};
    fabric.add(shape);district.polygon(shape.rings,shape.bottom,est);
    return true;
 }
 return false;
}
