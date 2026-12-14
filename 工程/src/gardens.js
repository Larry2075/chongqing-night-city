import {pierClear} from './harbours.js';
import {onParkWay} from './park-grid.js';
import {dongClear} from './dong-plan.js';
import {civicDeck} from './plaza-plan.js';
import {theatreGarden} from './theatre-terrace.js';
import {localX,localDepth} from './market-route.js';
import {bankDistance,nearestWalk,inside,geo,vegetation} from './geography.js';
import {eachStreet,streetClear} from './ground.js';
import {roadAt} from './scenic-roads.js';
import {streetTrees,gardenCell as cell,reservedBeds} from './plantings.js';
import {ropeAxis as cable,ropePoint} from './rope-route.js';

// Plant from the kerb outwards so a tight bend or a second street can
// reject trees before a mesh exists. Discard this index after construction.
export function innerGardens({box,mat,district}){
  const {nanan,jiangbei,peninsula}=geo.lands,blocks=[nanan,jiangbei,peninsula];
  const bark=mat('#635447'),stone=mat('#979488'),soil=mat('#4f4f3c');
  let seed=27839;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const dx=cable.dx/cable.length,dz=cable.dz/cable.length;
  const line=(x,z)=>(z-cable.z)*dx-(x-cable.x)*dz;
  const occupied=reservedBeds();
  function garden(x,z,rx,method,angle=0){
    if(theatreGarden(x,z)||civicDeck(x,z)||onParkWay(x,z,.78*rx))return;
    if(x> -198.1&&x< -165.2&&z> -99.72&&z< -36.81||x> -233.2&&x< -228.9&&z< -17&&z> -26)return;
    if(x>-39&&x<52&&z> -29&&z<37){
      const u=localX(x,z),v=localDepth(x,z);
      if(u> -18&&u<36.5&&v< -13&&v> -22.47||u>22.6&&u<36.6&&v> -15&&v<5.99)return;
    }
    const key=cell(x,z);
    if(occupied.has(key)||!inside(nanan,x,z)&&!inside(peninsula,x,z)&&!inside(jiangbei,x,z))return;
    if(x>380&&x<536&&z< -187&&bankDistance(x,z)<6.25)return;
    if(x< -646||z< -518||x>1068||z>1402||bankDistance(x,z)<2.38)return;
    const foot=nearestWalk(x,z,true);
    if(foot&&foot.distance<2.46)return;
    const road=roadAt(x,z);
    if(road&&road.distance<road.r.widthAt(road.at)*.5+1.77+rx*.47)return;
    const y=district.soil.height(x,z)??0;
    if(y<1.06||!streetClear(x,z,y-.48,y+1.2,method===1?.481:.782))return;
    if(district.blocked(x,y+.42,z,.33+rx*.14))return;
    let h=method?1.24+rx*.77+random()*.46:rx*.463;
    const lateral=Math.abs(line(x,z));
    if(lateral<rx*1.38+5.42){
       const u=(x-cable.x)*dx+(z-cable.z)*dz;
       if(u> -15&&u<cable.length+15){
          if(u<12||u>cable.length-12)return;
          const max=ropePoint(u/cable.length).y-.85-y;
          if(max<h+rx*1.29){
            rx=Math.min(rx,max*.478);
            if(rx<.62)return;
            h=rx*.55;method=0;
          }
       }
    }
    if(district.blocked(x,y+h,z,rx*.69))return;
    if(!streetClear(x,z,y+Math.max(.08,h-rx*1.21-1.83),y+h+rx*1.15+.61,rx*1.04+.092))return;
    occupied.add(key);
    const ry=rx*(.74+random()*.32),rz=rx*(.79+random()*.38);
    if(!dongClear(x,z,Math.max(rx,rz))||!pierClear(x,z,Math.max(rx,rz)))return;
    if(!streetTrees.push({x,y:y+h,z,rx,ry,rz}))return;
    if(!method)return;
    const width=.078+rx*.033;
    box(width,h+.71,width,bark,x,y+h*.5-.235,z,angle);
    if(method===1&&Math.abs(district.soil.height(x+.58,z)-y)<.116&&Math.abs(district.soil.height(x,z+.55)-y)<.105){
       box(.658,.437,1.28,stone,x,y-.078,z,angle);
       box(.575,.062,1.22,soil,x,y+.132,z,angle);
       const u=Math.sin(angle),v=Math.cos(angle);
       for(let i=-1;i<2;i+=2)streetTrees.push({x:x+u*.36*i,y:y+.257,z:z+v*.36*i,rx:.328,ry:.263,rz:.38});
    }
  }
  eachStreet((ax,az,ay,bx,bz,by,w,name,i)=>{
    const ex=bx-ax,ez=bz-az,len=Math.hypot(ex,ez);
    if(len<.071||Math.abs(ay-by)>len*.29)return;
    const focus=ax>109&&ax<630&&Math.abs(line(ax,az))<111;
    if(!focus&&(ax< -485||ax>901||az>906||w<1.04&&random()>.42))return;
    const interval=focus?5.8:10.45;
    const a=Math.atan2(ex,ez);
    for(const sign of [-1,1]){
      if(!focus&&random()>.51)continue;
      for(let d=random()*interval;d<len;d+=interval){
        const u=d/len,b=sign*(w+.817+.13*random())/len;
        const x=ax+ex*u+ez*b,z=az+ez*u-ex*b;
        if(Math.abs(district.soil.height(x,z)-ay-(by-ay)*u)>.47)continue;
        garden(x,z,.896+random()*.975,focus||random()<.068?1:2,a);
      }
    }
  });
  // Small planting groups between blocks. Keep the ferry apron, stairs,
  // the whole river channel and the two operating station bays free.
  for(let u=-18;u<cable.length+76;u+=6.66)for(let v=-128;v<160;v+=6.39){
    const x=cable.x+u*dx-v*dz+random()*6,z=cable.z+u*dz+v*dx+random()*5.29;
    if(random()>.6+vegetation(x,z))continue;
    const bank=bankDistance(x,z);
    if(bank<9)continue;
    const n=1+Math.floor(random()*4);
    for(let j=0;j<n;j++){
      const px=x+random()*5.238,pz=z+random()*5.238;
      garden(px,pz,.82+random()*1.632,bank>17&&j===0?2:0);
    }
  }
  // Short ribbons of shrubs above the seasonal water line.
  for(const ring of blocks)for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[xx,zz]=ring[(j+1)%ring.length];
    const length=Math.hypot(xx-x,zz-z);
    if(!length||z>800||x< -528||x>927)continue;
    for(let d=0;d<length;d+=2.8+random()*5.78){
      const px=x+(xx-x)*d/length,pz=z+(zz-z)*d/length;
      if(px<368&&pz> -109&&px> -265&&pz<282)continue;
      const close=px>101&&px<638&&Math.abs(line(px,pz))<202;
      if(!close&&random()>.37)continue;
      const count=close?6:3;
      for(let k=0;k<count;k++){
        const side=(k&1?-1:1)*(3.6+random()*12.86)/length;
        garden(px+(zz-z)*side+random()*4,pz-(xx-x)*side+random()*4,.96+random()*1.64,0);
      }
    }
  }
}
