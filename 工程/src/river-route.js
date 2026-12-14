import {dongEast} from './dong-plan.js';
import {jiabinZ,localZ} from './bank.js';
import { levels, coreHeight } from '../data/site-survey.js';
// Least-squares centerline of OSM ways 345984427 and 804790928, in scene coordinates.
export const qiansimenX = z => 52.73471188 - .40226658 * z;
export const bridgeHeight = levels.archNorth;
// The modest eastward climb beyond the steelwork is a fitted vertical
// curve into Xiajiang Rd. Do not change the two published deck datums.
export const archDeck = x => levels.archNorth+(levels.archSouth-levels.archNorth)*(x+128)/405+
 .000264*Math.min(90,Math.max(0,x-360))**2;
export const eastFork=377.419,eastJoint=420;
export const eastPiers=[351,364,383,402];
export const approachLegs=x=>x===364?[-3.377,2.186]:x===383?[-3.45,4.57]:[-3.377,3.377];
// Mean of the mapped opposing road axes; shared by deck, cars and bridge walks.
const axis=[[-197.22,890.598],[242.67,925.184],[286,927.8],[330,928.0],[420,926.74]];
export const bridgeZ = x => {
 let i=1;
 while(i<axis.length-1&&axis[i][0]<=x)i++;
 const a=axis[i-1],b=axis[i];
 return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
};
export const eastBridgeZ=x=>-130.7405+(x-300.4345)*(-77.508/263.028);


export const lowerQuay=[[145,3.5,20],[145,3.5,40],[125,3.5,47],[119,3.5,55],[103,3.5,62],[82,3.5,56],[57,3.5,50],[42,3.5,40.7],[22,3.5,34.6]];

export const riverwalks = {
  yuzhong: [[140,2.12,20],[140.5,2.20,34],[160.5,2.8,67],[164,2.96,76],[197,3.6,107],
    [222,4.2,134],[244,5.5,158],[275,6.4,183],[294,7.4,203.07],[312,8.6,205],
    [334,8.6,198.2],[350,7.95,150],[361,7.95,97],[365,8,-12],[353,7.95,-65],[331,7.95,-132],
    [337.4,8,-132.24],[340.8,8,-138.28],[347,8,-145],[358,8,-144.054]],
  // Use the land side of the seasonal outline. At the narrowest
  // Nanbin section the walk shares the cantilever over the river wall.
  jiangbei: [[99,252],[119,256],[142,258],[163,287],[168,309],[146,347],[120,389],[98,434],
    [88,441],[87.8,453.5],[76,487],[66,537],[46,541],[31,544],[24,550],[14,574],
    [9,583],[-2,595],[-19,606],[-34,614],[-42,620],[-53,634],[-62,648],[-69,666],
    [-72,684],[-71,726],[-72,754],[-83,806],[-108,845],[-114,864],[-124,879],
    [-124,bridgeZ(-124)-7.4]].map(([x,z])=>[x,levels.bankRoad,z]),
  nanan: [[551,-195],[544,-191],[535,-186],[535,-168],[539,-47],[541,51],
    [536.41,90],[533.58,120],[529.87,148],[524.32,190],[519.79,224],[515,252],
    [508,282],[501,301],[491,323],[479,344],[465,363],[449,380],[432.3,398],[416,415],
    [399,432.5],[379,450],[363.2,466],[350,485],[333,504],[311,525],[286,545],[259,566],
    [251,572.2],[244,575.4],[239.66,581.2],[231.8,586.2],[216,591],[205,593],[197,605],
    [187,624],[181,644],[173.5,679],[175.9,718],[175,760],[175,800],[175,864],
    [180,894],[196,896]].map(([x,z])=>[x,levels.bankRoad,z]),
  bridgewalk: [[-128,29,899],[-122,29,892],[245,29,926.4],[250,29,936],[277,29,937]],
  dongshuimen: [[358,8,-153],[378,14.8,-155],[394,23,-156],[526,23,-192],[537,17,-194],[547,9.43,-195],[551,9.43,-195]]
};
riverwalks.yuzhong=riverwalks.yuzhong.map(([x,y,z])=>[x,levels.riverwalk,z]);
// Footway 1499726159 and its mapped western approach: avoid cutting through the riverside buildings.
riverwalks.yuzhong=[...[[145,20],[145,38],[142,39.3],[137.9,39.3],[138.7,43.1],[139.9,46.4],[143.4,51],[170.1,62.4],[186.4,70.4],[191.4,75.3],[191.5,77.2],[198.4,104.6]].map(([x,z])=>[x,levels.riverwalk,z]),...riverwalks.yuzhong.slice(5)];
riverwalks.bridgewalk=[[-128,archDeck(-128),bridgeZ(-128)],[-124,archDeck(-124),bridgeZ(-124)-7.4],
  [245,archDeck(245),bridgeZ(245)-7.4],[250,archDeck(250),bridgeZ(250)],[277,archDeck(277),bridgeZ(277)]];
// OSM pedestrian graph: real north-side detour, flights of steps and park paths.
const northAccess=[
 [-58.84,289.77,0],[-52.2,292.22,1],[-52.72,293.55,0],[-58.61,291.22,0],[-68.54,286.96,0],
 [-68.06,285.96,0],[-67.59,284.98,0],[-61.16,269.41,0],[-59.72,265.7,0],[-53.76,252.13,1],
 [-52.09,248.38,1],[-51.43,246.83,0],[-50.14,243.28,0],[-70.71,235.73,0],[-71.23,236.91,0],
 [-83.28,233.21,1],[-83.28,231.84,0],[-69.47,232.29,0],[-58.31,233.29,0],[-54.35,222.65,1],[-54.79,214.32,1],
 [-53.36,213.86,0],[-52.07,212.88,0],[-51.7,211.62,0],[-41.83,210.54,1],[-31.28,210.38,1],
 [-26.7,201.29,1],[-14.66,206.51,0],[-2.13,206.65,0],[5.3,204.06,0],[8.43,202.96,0],
 [23.35,204.33,0],[34.27,207.71,0],[44.45,211.02,0],[50.92,219.08,0],[57.63,228.71,0],
 [63.37,230.28,0],[68.47,233.26,0],[68.51,235.07,0],[70.79,235,0],[74.99,237.95,0],
 [87.46,234.1,0],[95.95,247.72,0],[99.62,250.12,0],[99,252,0]
];
// Estimated vertical profile on the mapped footway. The switchback starts
// at the bridge deck, passes ABOVE the Line 6 portal and below the
// road box, then descends on the west side, clear of both tracks.
const northProfile=[
  coreHeight(27.25)+.062,19.172,19.172,19.027,18.897,18.819,18.731,15.36,15.03,
  11.821,10.945,10.943,10.902,9.39,9.34,7.084,7.084,6.622,6.305,5.101,4.071,
  4.03,4.,3.95,3.721,3.506,2.824,2.818,2.892,2.903,2.898,2.978,
  3.27,3.56,4.19,4.88,5.27,5.66,5.746,5.811,6.175,6.953,7.77,8.028,levels.bankRoad
];
// Give the two overlapping stair returns their own landing across
// the centreline, and join the walking strip clear of motor traffic.
// Four of the park paths join the west rail. The two stair flights
// shared a point here. Keep the footprints, but fit a level landing
// between them. Road mesh, physics, route planning and the map use the
// same sampled centreline. Indices in the source survey stay stable.
const openings={20:[0,1.16],21:[1.023,1.135],22:[.67,0],24:[0,.901],25:[1.066,0],27:[0,1.526],28:[.761,0]};
const northNodes=[[-60.06,coreHeight(27.25)+.071,289.27],
 ...northAccess.map(([x,z],i)=>[x,northProfile[i],z])];
riverwalks.qiansimenLanding=[northNodes[0]];
export const qianStages=[{id:0,station:0}],qianIndex=[0];
export const qiansimenStepSegments=new Set();
for(let i=1;i<northNodes.length;i++){
 const [x,y,z]=northNodes[i-1],[a,h,b]=northNodes[i];
 const run=Math.hypot(a-x,b-z),[from,to]=openings[i]||[0,0];
 function push(t,level,open){
   if(!open&&northAccess[i-1][2])qiansimenStepSegments.add(qianStages.length);
   qianStages.push({id:i,station:i-1+t,open});
   riverwalks.qiansimenLanding.push(t===1?northNodes[i]:[x+t*(a-x),level,z+t*(b-z)]);
 }
 if(from)push(from/run,y,true);
 if(to)push(1-to/run,h,false);
 push(1,h,to>0);
 qianIndex.push(qianStages.length-1);
}
// OSM 13448014958, 13451889408 and the outline of 1381166544. The
// Jiangbei shaft location and all sill levels are fitted estimates.
// x,z give the car centre, not the centre of the walk on the bridge.
export const liftConnections=[
 {id:'arch-north',name:'朝天门大桥 · 江北观光电梯',x:-124.706,z:887.488,low:levels.bankRoad,high:archDeck(-124),lowLabel:'北滨二路',highLabel:'朝天门大桥人行道',rotation:-.07874,yaw:1.183,second:1.506},
 {id:'arch-south',name:'朝天门大桥 · 南岸观光电梯',x:247.946,z:916.773,low:9.186,high:archDeck(247.2),lowLabel:'复兴街 · 南滨路',highLabel:'朝天门大桥人行道',rotation:-.07431,yaw:-.921,second:-1.506},
 {id:'east-north',name:'东水门大桥 · 渝中观光电梯',x:276.884,z:-132.968,low:16.633,high:23.369,lowLabel:'湖广会馆 · 东水门',highLabel:'东水门大桥人行道',rotation:.20347,yaw:1.872},
 {id:'east-south',name:'东水门大桥 · 南岸观光电梯',x:557.734,z:-200.976,low:15.08,high:23.072,lowLabel:'龙门浩 · 南滨路',highLabel:'东水门大桥人行道',rotation:.28655,yaw:-1.514}
];
export const liftPoint=(lift,u,y,v)=>{
 const c=Math.cos(lift.rotation),s=Math.sin(lift.rotation);
 return [lift.x+c*u+s*v,y,lift.z-s*u+c*v];
};
export const shafts=liftConnections.flatMap(L=>{
 const a={...L,glass:true,duration:L.second?5.54:3.68};
 if(!L.second)return [a];
 const [x,,z]=liftPoint(L,L.second,0,0);
 return [a,{...a,id:L.id+'-2',x,z}];
});
riverwalks.plazaAccess=[[312,levels.riverwalk,205],[327,levels.riverwalk,198],[321,levels.square,183]];
riverwalks.hongyaQuayAccess=[lowerQuay.at(-1),[16,levels.riverwalk,33.16],[16,levels.jiabin,jiabinZ(16)+4.32],[22,levels.jiabin,jiabinZ(22)+4.32]];
// Keep signs on the outer walkway, outside the through lanes.
riverwalks.dongshuimen=[309,378,394,526,537,547,558].map(x=>[x,23.072,eastBridgeZ(x)+3.096]);
const archSide=x=>[x,archDeck(x),bridgeZ(x)-7.4];
riverwalks.archWestRamp=[-146,-124].map(archSide);
riverwalks.archEastRamp=[245,286,327].map(archSide);
riverwalks.eastSouthAccess=dongEast;

export const riverMarkers = [
  {title:'青草坝 · 江北桥头', next:'观光电梯上桥 · 江滩步道向南', route:'jiangbei', at:18},
  {title:'江北嘴江滩公园', next:'沿江 → 三洞桥', route:'jiangbei', at:14},
  {title:'三洞桥一带', next:'沿江 → 重庆大剧院', route:'jiangbei', at:8},
  {title:'重庆大剧院 · 江滩', next:'沿江 → 千厮门大桥', route:'jiangbei', at:3},
  {title:'千厮门大桥 · 江北桥头', next:'经公园梯道 → 千厮门大桥', route:'jiangbei', at:0},
  {title:'两江汇滨江步道', next:'沿嘉陵江 → 洪崖洞 · 嘉滨路', route:'yuzhong', at:8},
  {title:'朝天门码头', next:'两江汇步道 → 千厮门大桥', route:'yuzhong', at:12},
  {title:'朝天门广场', next:'嘉陵江一侧 → 洪崖洞', route:'yuzhong', at:14},
  {title:'长江侧亲水步道', next:'往半岛尖 → 朝天门广场', route:'yuzhong', at:17},
  {title:'朝天门大桥 · 南岸桥头', next:'沿南滨路 → 东水门大桥', route:'nanan', at:18},
  {title:'南滨路 · 长嘉汇一带', next:'沿长江上行 → 东水门大桥', route:'nanan', at:11},
  {title:'东水门大桥', next:'过桥 → 长江侧两江汇步道', route:'dongshuimen', at:3},
  {title:'两江汇步道 · 长江侧', next:'沿江 → 朝天门广场', route:'yuzhong', at:23}
];

for(const marker of riverMarkers){
 if(marker.route==='yuzhong'&&marker.at>=1)marker.at+=2;
 if(marker.route==='jiangbei'&&marker.at>=8)marker.at=marker.at===8?8:marker.at===14?26:29;
 if(marker.route==='nanan')marker.at=marker.at===18?43:28;
}

export function riverArea(x,y,z) {
  if(z>880 && x>=-155 && x<279 && y>23) return ['朝天门长江大桥','江北岸 → 千厮门大桥　南岸 → 东水门大桥'];
  if(x>367 && x<547 && z<-142 && z>-206 && y>9) return ['东水门大桥','往渝中岸 → 两江汇步道 · 朝天门广场'];
  if(z>22 && z<286 && Math.abs(x-qiansimenX(z))<12 && y>18 && y<24) {
    return ['千厮门大桥','过江 → 洪崖洞 · 沧白路'];
  }
  let nearest=null;
  let best=52**2;
  for(const marker of riverMarkers){
    const [px,py,pz]=riverwalks[marker.route][marker.at];
    const distance=(px-x)**2+(pz-z)**2+((py-y)*.7)**2;
    if(distance<best){best=distance;nearest=marker;}
  }
  if(nearest) return [nearest.title,nearest.next];
  if(x>205 && x<364 && z>48 && z<183) return ['重庆来福士','沿广场大梯道 → 朝天门码头'];
  if(z<-16 && x<-35 && x>-116 && z>-80) return ['戴家巷','下崖壁步道 → 嘉滨路'];
  if(x>-35 && x<40 && z>-46 && z<jiabinZ(x)+10) return [localZ(x,z)<-17?'沧白路':'洪崖洞 · 嘉滨路','沿江向东 → 朝天门广场'];
  if(z>197 && z<890 && x<195) return ['江北岸 · 江滩步道','向千厮门大桥 → 洪崖洞'];
  if(x>395 || (x>169 && z>490)) return ['南岸 · 长江沿岸','朝天门大桥 → 江北岸'];
  return ['重庆 · 两江沿岸',''];
}
