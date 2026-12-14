import {nearestWalk} from './geography.js';
import {streetTrees} from './plantings.js';
import {roadAt} from './scenic-roads.js';
import {streetClear} from './ground.js';
import {bridgeZ} from './river-route.js';
import {apartmentZone} from './jiangbei-homes.js';

// Sweeps on the Duishan approach and the south embankment. The small
// flowers near the eye and the coarse shrub groups follow the same bands.
// Widths and planting positions are scenic, rather than surveyed assets.
export function flowerPlot(x,z){
  if(z<758||z>978||x< -324||x>398)return 0;
  if(x< -141){
    if(z<867){
      if(!apartmentZone(x,z))return 0;
      const s=Math.cos(x*.657+z*.218)+Math.sin(.328*z-.173*x);
      return s>1.27?s>1.66?1:3:0;
    }
    const v=z-bridgeZ(x);
    if(v>72||v< -18||Math.abs(v)<7.18)return 0;
    const a=v+.106*(x+208)+6.91*Math.sin(x*.0694+2.69)+3.47*Math.sin((x-z)*.122);
    const b=Math.sin(z*.22+x*.087)+Math.cos(x*.312-z*.113);
    const patch=Math.sin(.31*z+x*.167)+.87*Math.cos(x*.162-z*.089)+.53*Math.sin(.54*x+.32*z);
    if(v>0&&patch<-.81)return patch< -1.48?0:3;
    if(v<0)return b>.26?1:b>-.48?3:0;
    if(Math.abs(a-12.6)<2.03+.465*b||Math.abs(a-26.1)<2.15+.419*b)return 1;
    if(Math.abs(a-18.8)<3.46+.581*b||Math.abs(a-34.9)<3.34+.77*b)return 2;
    if(x> -178&&v>31&&b>1.16)return 1;
    if(v<43&&b>-.51||b>.65)return 3;
  }else if(x>293&&z>895){
    const v=z-bridgeZ(x);
    const a=Math.cos(.16*x+.127*z)+.53*Math.sin(.347*z-.137*x);
    if(Math.abs(v)<6.74||Math.abs(v)>38)return 0;
    if(Math.abs(v-11.6+2.46*a)<2.06)return 2;
    return a>.79?1:a>.01?3:0;
  }
  return 0;
}

export function rampBeds(district){
  let state=53849;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const soil={},stats=[0,0,0,0];
  for(const [a,b,c,d,step] of [[-321,-141,865,963,1.23],[294,397,896,974,1.42],[-286,-130,759,865,1.47]]){
    for(let u=a;u<b;u+=step)for(let v=c;v<d;v+=step){
      // Snap *before* sampling the final triangulation, including steep
      // patches below the upper deck. Lower the roots into the ground.
      const x=Math.round((u+rnd()*step)*16)/16,z=Math.round((v+rnd()*step)*16)/16;
      const bed=flowerPlot(x,z);
      if(!bed||bed===3&&rnd()<.44)continue;
      const y=district.soil.height(x,z,soil);
      if(!(y>4.5)||Math.hypot(soil.dx,soil.dz)>.85)continue;
      const radius=.594+rnd()*(bed===3?.673:.378);
      const h=radius*(bed===1?.53+rnd()*.28:bed===2?.275+rnd()*.153:.51+rnd()*.443);
      const r=roadAt(x,z),walk=nearestWalk(x,z,true);
      if(r&&r.distance<r.r.widthAt(r.at)*.5+1.35+radius&&Math.abs(r.height-y)<2.76)continue;
      if(walk&&walk.distance<1.83+radius&&Math.abs(walk.height-y)<2.71)continue;
      if(!streetClear(x,z,y-.82,y+h*1.73+1.12,radius*1.1+.41))continue;
      if(district.blocked(x,y+.24,z,radius*1.13))continue;
      if(streetTrees.push({x,y:y+h*.286,z,rx:radius,ry:h,rz:radius*(.816+.246*rnd()),
         flowers:bed===3||rnd()<.21?0:bed}))stats[bed]++;
    }
  }
  return stats.slice(1);
}
