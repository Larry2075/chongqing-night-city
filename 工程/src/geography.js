import {hillBench} from './hill-lanes.js';
import {linjiangBench} from './linjiang.js';
import {lowTerrace} from './nanbin-bank.js';
import {centralRelief} from './central-grade.js';
import {lineIndex} from './spatial.js';
import {xinhuaSlope} from './rope-route.js';
import {embankmentCut} from './tidal-plan.js';
import {bankGrade} from './foreshore.js';
import {routes as motorways,streetBench} from './scenic-roads.js';
import { levels,UNIT } from '../data/site-survey.js';
import { geography as geo } from '../data/geography.js';
import * as relief from '../data/relief.js';
import {reliefGrid} from './relief-codec.js';
import {riverwalks,lowerQuay,qiansimenX} from './river-route.js';
import {topLevel,clifftopZ,jiabinZ,jiabinGrade,lerp,rise} from './bank.js';
export {qiansimenX,geo};
export const sceneToGeo = (x,z) => [geo.origin[0]+x/geo.scale[0], geo.origin[1]+z/geo.scale[1]];
export function inside(ring,x,z) {
  let result=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j],ax=a[0],az=a[1],bx=b[0],bz=b[1];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) result=!result;
  }
  return result;
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const dem=reliefGrid(relief),w=relief.width;
function survey(x,z,cover) {
 const u=clamp((x+650)*.1,0,w-1),v=clamp((z+520)*.1,0,relief.height-1);
 const i=Math.min(w-2,Math.floor(u)),j=Math.min(relief.height-2,Math.floor(v)),k=j*w+i;
 const a=dem[k],b=dem[k+1],c=dem[k+w],d=dem[k+w+1];
 if(cover)return lerp(lerp(a&15,b&15,u-i),lerp(c&15,d&15,u-i),v-j)/15;
 return 100+.25*lerp(lerp(a>>4,b>>4,u-i),lerp(c>>4,d>>4,u-i),v-j);
}
export const sourceElevation=(x,z)=>survey(x,z,false);
export const vegetation=(x,z)=>survey(x,z,true);

// Bucket only real shore segments. The four sides of the survey rectangle
// are not banks. Searching a nearby cell avoids rescanning every footway for
// each façade, mesh or collision sample.
function segmentGrid(paths,maximum,shore=false) {
 const segments=[];
 for(const path of paths)for(let i=shore?0:1;i<path.length;i++){
   const a=path[i?i-1:path.length-1],b=path[i];
   const x=a[0],z=a.at(-1),u=b[0],v=b.at(-1),dx=u-x,dz=v-z;
   if(shore&&((dx===0&&(x===-650||x===1100))||(dz===0&&(z===-520||z===1450))))continue;
   if(!dx&&!dz)continue;
   const seg={elevated:path===riverwalks.qiansimenLanding||path===riverwalks.eastSouthAccess,x,z,dx,dz,y:a[1],dy:b[1]-a[1],inv:1/(dx*dx+dz*dz)};
   segments.push(seg);
 }
 return {segments,...lineIndex(segments,maximum)};
}
const paths=[riverwalks.yuzhong,riverwalks.jiangbei,riverwalks.nanan,riverwalks.qiansimenLanding,riverwalks.plazaAccess,riverwalks.hongyaQuayAccess,riverwalks.eastSouthAccess,lowerQuay];
const routes=segmentGrid(paths,8),shores=segmentGrid(Object.values(geo.lands),42,true);
export const shoreSegments=shores.segments;
export function bankDistance(x,z) {
 const cell=shores.bin(x,z);
 let d=42*42;
 for(let i=shores.offsets[cell];i<shores.offsets[cell+1];i++){
   const p=shores.segments[shores.ids[i]];
   const u=x-p.x,v=z-p.z,t=clamp((u*p.dx+v*p.dz)*p.inv,0,1);
   d=Math.min(d,(u-p.dx*t)**2+(v-p.dz*t)**2);
 }
 return Math.sqrt(d);
}
export function nearestWalk(x,z,local=false) {
 let best=Infinity,height=0,cutHeight=Infinity,elevated=false;
 const k=routes.bin(x,z),start=local?routes.offsets[k]:0,end=local?routes.offsets[k+1]:routes.segments.length;
 if(start===end)return null;
 for(let i=start;i<end;i++){
   const p=routes.segments[local?routes.ids[i]:i];
   const u=x-p.x,v=z-p.z,t=clamp((u*p.dx+v*p.dz)*p.inv,0,1);
   const d=(u-p.dx*t)**2+(v-p.dz*t)**2;
   if(d<best){best=d;height=p.y+p.dy*t;elevated=p.elevated;}
   if(d<2.2**2)cutHeight=Math.min(cutHeight,p.y+p.dy*t);
 }
 return {distance:Math.sqrt(best),height,cutHeight,elevated};
}

function hongya(x,z,h) {
 const dz=z-jiabinZ(x),top=topLevel(x);
 const cut=clifftopZ(x);
 const upper=lerp(top,Math.max(top,h),rise(24+38*rise(0,34,x),118,cut-z));
 const deck=jiabinGrade(x)-.095;
 // Mudstone and sandstone form a succession of scarps, not one long
 // uniform ramp. Keep the intermediate landings above exposed bedrock.
 const cliff=1-rise(27,36,Math.abs(x));
 const d=dz+.43*Math.sin(.49*x)+.22*Math.sin(x*1.24);
 const west=.144*rise(-7,-11.4,d)+.321*rise(-11.5,-14.97,d)+.535*rise(-14.51,-18.06,d);
 const east=.21*rise(-6.4,-11.8,d)+.57*rise(-11.1,-15.9,d)+.22*rise(-16,-22,d);
 const shaped=lerp(west,east,rise(-55,21,x));
 const foot=lerp(deck,upper,lerp(shaped,rise(-5.25,cut-jiabinZ(x),dz),cliff));
 const crown=lerp(foot,deck-.55-1.5*rise(6.5,11,dz),rise(4.6,6.7,dz));
 const weight=rise(-208,-117,x)*rise(116,44,x)*rise(155,82,cut-z)*rise(17,9,dz);
 return lerp(h,crown,weight);
}

export function terrainHeight(x,z) {
 let h=Math.max(.22,(sourceElevation(x,z)-geo.waterDatum)*UNIT);
 // Release the steep inland profile gradually. The surveyed waterfront grades
 // remain local. An upper road can pass above a second, walkable lower deck.
 if(x>-208&&x<116&&z>-220&&z<90)h=hongya(x,z,h);
 if(x>=-305&&x<=45){
   const w=rise(-305,-168,x)*rise(45,38,x)*rise(12,5.15,Math.abs(z-jiabinZ(x)));
   h=lerp(h,jiabinGrade(x)-.095,w);
 }
 if(x>178&&x<384&&z>12&&z<242){
   const apron=rise(187,229,x)*rise(377,342,x)*rise(18,93,z)*rise(241,194,z);
   const plaza=lerp(levels.square-.09,levels.plazaLower-.09,rise(164,178,z));
   h=lerp(h,plaza,apron);
 }
 if(x>258&&x<347&&z>184&&z<241){
   const beach=rise(258,283,x)*rise(347,320,x)*rise(184,198,z);
   h=lerp(h,Math.min(h,lerp(3.3,.37,rise(195,224,z))),beach);
 }
 const d=bankDistance(x,z);
 if(d<42){
   // Tidal bench, masonry, upper terrace. Retain a low exposed toe at the
   // seasonal water line instead of dropping the DSM down a vertical cut.
   const limit=.34+d*.50+1.55*rise(2,6,d)+18*rise(12,42,d);
   h=lerp(Math.min(h,limit),h,rise(17,42,d));
   h=lerp(.34,h,rise(0,2.1,d));
 }
 if(x>87&&x<290&&z< -108&&z> -271)h=xinhuaSlope(x,z,h);
 h=hillBench(x,z,streetBench(x,z,centralRelief(x,z,h)));
 if(x> -126&&x< -54&&z> -37&&z<1){
   // Below Daijia Alley, match the exposed rock shelves to the switchbacks
   // while leaving the bottom flight and the Jiabin footway unobstructed.
   // Relative bedding heights are inferred from the stair envelope.
   const d=jiabinZ(x)-z;
   if(d>5.29&&d<19.22){
     const t=d+.103*Math.sin(.914*x+.37*d)+.064*Math.cos(x*1.42-d*.74);
     const k=1.46*rise(5.54,6.94,t)+2.9*rise(7.04,8.52,t)+4.86*rise(8.65,11.14,t)
       +4.11*rise(11.19,13.03,t)+3.14*rise(13.07,15.83,t)+4.26*rise(15.81,18.55,t);
     const w=rise(-126,-103,x)*rise(-54,-69,x)*rise(19.22,18.33,d);
     h=lerp(h,Math.max(h,jiabinGrade(x)-.095+k),w);
   }
 }
 h=bankGrade(x,z,h,d,motorways.north);
 const near=nearestWalk(x,z,true);
 if(near&&near.distance<6.7){
   const walk=(Number.isFinite(near.cutHeight)?near.cutHeight:near.height)-.06;
   // The northern flights pass above Beibin 1st Road. Cut their ledge
   // into high ground without raising the street through the deck.
   const level=near.elevated?Math.min(h,walk):walk;
   h=lerp(h,level,rise(6.7,2.2,near.distance));
 }
 if(x>209&&x<345&&z>121&&z<240){
   const overlook=(u,v)=>rise(9.5,5.25,Math.abs(x-u))*rise(6.5,3.25,Math.abs(z-v));
   const decks=Math.max(overlook(224,135),overlook(330,192));
   h=lerp(h,Math.min(h,levels.riverwalk-.09),decks);
   const landing=rise(5,2.3,Math.abs(x-290))*rise(226,222,z);
   const step=lerp(3.5,1.36,clamp((z-202.25)/19.75,0,1))-.07;
   if(z>=198)h=lerp(h,Math.min(h,step),landing*rise(198,202.25,z));
 }
 return embankmentCut(x,z,lowTerrace(x,z,linjiangBench(x,z,h),d));
}
export const coreGround=terrainHeight;
