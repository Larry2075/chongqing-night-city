import {corridorBuildingProfiles,corridorRestoredBuildings,buildings as coreBuildings,buildingSurvey,waterfrontHeightOverrides,waterfrontPlaces,waterfrontRestoredBuildings} from './site-tables.js';
import {cityBuildings} from '../data/city-buildings.js';
import {terrainHeight,coreGround,inside,geo} from './geography.js';
import {riverwalks,lowerQuay} from './river-route.js';


export const hashId=id=>String(id).split('').reduce((n,c)=>(n*31+c.charCodeAt(0))%65521,0);
const paths=[...['yuzhong','jiangbei','nanan','qiansimenLanding'].map(k=>riverwalks[k]),lowerQuay];
// Six coordinates and a denominator per segment. Avoid transient arrays
// for each candidate when projecting every corner of every footprint.
function edges(){
 let n=0;
 for(const path of paths)n+=path.length-1;
 const data=new Float64Array(7*n);
 let i=0;
 for(const path of paths)for(let k=1;k<path.length;k++){
    const a=path[k-1],b=path[k],dx=b[0]-a[0],dz=b[2]-a[2];
    data[i++]=a[0];data[i++]=a[1];data[i++]=a[2];
    data[i++]=dx;data[i++]=b[1]-a[1];data[i++]=dz;
    data[i++]=dx*dx+dz*dz;
 }
 return data;
}
const waterfrontLines=edges();
export function closestWaterfront(x,z,distanceOnly=false){
 const line=waterfrontLines;
 let best=Infinity,px=0,pz=0,height=0;
 for(let j=0;j<line.length;j+=7){
   const ax=line[j],az=line[j+2],dx=line[j+3],dz=line[j+5];
   const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/line[j+6]));
   const u=ax+dx*t,v=az+dz*t,d=(u-x)*(u-x)+(v-z)*(v-z);
   if(d<best){best=d;px=u;pz=v;height=line[j+1]+line[j+4]*t;}
 }
 const distance=Math.sqrt(best);
 return distanceOnly?distance:{distance,x:px,y:height,z:pz};
}
export function districtStyle(x,z){
 if(inside(geo.lands.jiangbei,x,z))return {key:'jiangbei',street:'北滨二路',style:4};
 if(inside(geo.lands.nanan,x,z)){
  if(z<0)return {key:'longmen',street:'南滨路 · 龙门浩',style:2};
  if(z<240)return {key:'museum',street:'南滨路 · 故宫南迁',style:2};
  if(z<470)return {key:'ciyun',street:'南滨路 · 慈云寺',style:1};
  if(z<740)return {key:'danzishi',street:'南滨路 · 弹子石',style:5};
  return {key:'fuxing',street:'南滨路 · 复兴街',style:1};
 }
 if(x<-35&&z>-85&&z<0)return {key:'daijia',street:'戴家巷',style:1};
 if(z<-80&&x>190)return {key:'huguang',street:'长滨路 · 东水门',style:1};
 if(x>290&&z<75)return {key:'changbin',street:'长滨路',style:1};
 if(x>205&&z>45)return {key:'chaotian',street:'朝天门 · 长江滨江路',style:4};
 return {key:'jiabin',street:'嘉滨路',style:1};
}
const corridorById=new Map(corridorBuildingProfiles.map(p=>[String(p.id),p]));
import {beneathCable} from './rope-route.js';
export const waterfrontRecords=new Map();
function footing(rings,id){
 const ring=rings[0],n=ring.length,x=ring.reduce((v,p)=>v+p[0]/n,0),z=ring.reduce((v,p)=>v+p[1]/n,0);
 // The mapped Nanbin tunnel passes below the exhibition centre.
 const hall=id!=null&&String(id)==='1055574267';
 const base=Math.max(hall?10.65:0,terrainHeight(x,z));
 let low=base;
 if(!hall)for(let i=0;i<n;i++)low=Math.min(low,terrainHeight(ring[i][0],ring[i][1]));
 const bottom=hall?Math.max(10.36,base-.12):low-.12;
 return {x,z,base,bottom};
}
// No storefront survey, sloping roof, named venue or special footing.
// The build verifies every reconstructed wall and navigation height.
export function ordinaryBuilding(seed,heightMeters,style,rings){
 const {x,z,base,bottom}=footing(rings);
 return {rings,x,z,base,bottom,top:base+heightMeters*.35,seed,heightMeters,style,detailed:false};
}
export function record(id,rings,heightMeters,method,source,name,core=false){
 // On Line 9 the open ground storey carries two roadways. Rebuilt
 // separately as a station instead of extruding its outline as a tower.
 if(id===1026750586)return null;
 // OSM 1263143549 is the circular pedestrian court in Central Park.
 if(id==='eb751359-e8cb-4910-834c-214a74e06f49')return null;
 // Two footprints overlap the open-air car park. A third falls within
 // the raised forecourt. Model the narrow mapped roof on the podium.
 if(id===923516022||id==='6e2927fc-831e-41b1-af34-76ef1dee1b60'||
    id==='9596c65a-1bf2-4322-b664-c3e84fb5eaf4'||id==='c08465a4-8a0b-4992-8248-18d3f4866988')return null;
 // Four machine-detected footprints conflict with mapped public walkways or roads.
 // They remain in the source survey, without a speculative solid building.
 if(id==='0af85039-616c-4db0-b220-55e1ff3fa63a'||id==='d19e5249-98fd-4c22-af61-8f5a63094102'||
    id==='80fbe16d-e2fe-4076-a911-41e070aa7380'||id==='40938fab-3ac3-42bf-bdb8-ac6489f3382a')return null;
 const ring=rings[0],{x,z,base,bottom}=footing(rings,id);
 const corridor=corridorById.get(String(id));
 const height=waterfrontHeightOverrides[id]||{},seed=hashId(id);
 heightMeters=corridor?.heightMeters||height.heightMeters||heightMeters;
 let edgeDistance=closestWaterfront(x,z,true);
 for(let i=0;i<ring.length;i++)edgeDistance=Math.min(edgeDistance,closestWaterfront(ring[i][0],ring[i][1],true));
 const region=districtStyle(x,z);
 if(!corridor&&!height.heightMeters&&method?.endsWith('estimate')&&z< -135&&x>95&&x<540){
   const adjusted=beneathCable(id,base,heightMeters);
   if(adjusted!==heightMeters){heightMeters=adjusted;method='cable-clearance-estimate';}
 }
 const style=height.style??(heightMeters>42?(region.key==='jiangbei'?4:1):region.style);
 const historical=height.historic||/兵营|千佛寺|故宫|书院|文物|福音堂|东水门|会馆/.test(name);
 const detailed=!!corridor||edgeDistance<80||(core&&z>-105)||!!height.style;
 const known=waterfrontPlaces.filter(p=>p.buildingId!==undefined&&String(p.buildingId)===String(id));
 const roofProfile=height.roofProfile;
 const topAt=(x,z)=>base+(roofProfile?.type==='linear' ? roofProfile.maxMeters+(roofProfile.minMeters-roofProfile.maxMeters)*Math.max(0,Math.min(1,((roofProfile.axis==='z'?z:x)-roofProfile.highAt)/(roofProfile.lowAt-roofProfile.highAt))) : heightMeters)*.35;
 return {corridor,id,rings,x,z,base,bottom,top:base+heightMeters*.35,topAt,roofProfile,zone:height.zone,heritage:height.historic,heightMeters,method:height.method||method,name:height.name||name,seed,region,style,detailed,edgeDistance,historical,known,core,roof:height.roof||null};
}
for(const b of [...cityBuildings,...waterfrontRestoredBuildings,...corridorRestoredBuildings]){const r=record(...b);if(r)waterfrontRecords.set(String(r.id),r);}
export const coreWaterfrontRecords=[];
for(const [id,rings,oldHeight,kind,name] of coreBuildings){
 const s=buildingSurvey[id];const r=record(id,rings,s?.heightMeters||oldHeight/.35,s?.method,'osm',name,true);
 if(r.detailed)coreWaterfrontRecords.push(r);
}
corridorById.clear();
export const waterfrontStats={buildings:[...waterfrontRecords.values()].filter(r=>r.detailed).length,coreBuildings:coreWaterfrontRecords.length,heightCorrections:Object.keys(waterfrontHeightOverrides).length};
