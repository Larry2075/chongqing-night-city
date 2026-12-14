import {sciencePaths,axis} from '../data/science-paths.js';
import {creekPaths} from '../data/creek-paths.js';
import {parkPaths} from '../data/park-paths.js';
import {qianIndex} from './river-route.js';
import {bridgeHikes} from './bridge-trails.js';
import {roofView,tradeLift,arrival as tradeApproach,exit as highWalk} from './trade-plan.js';
import {art,arrival,museumWalk,park as terracePlan,terraces} from './guotai-plan.js';
import {wfcLift,terrace,upper,approach as doorstep} from './wfc-plan.js';
import {walkUp,approach} from './flower-stair.js';
import {platforms,inStation,stationOffset} from './metro-plan.js';
import {beachStep} from './tidal-plan.js';
import {theatreWalk} from './theatre-approach.js';
import {terraceAccess} from './market-network.js';
import {localX,localDepth,snackTrail,riverTrail,galleryYaw} from './market-route.js';
import {gardenPath,gardenLook} from './beibin.js';
import {quayAccess} from './hongya-port.js';
import {ports} from './harbours.js';
import {galleryTrail} from './kuixing-route.js';
import {flights,stationAccess,northTrail} from './trails.js';
import {cableStops} from './platforms.js';
import {spawnPoint} from './ground.js';
import {jiabinZ} from './bank.js';
import {levels} from '../data/site-survey.js';
import {section} from './nanbin-bank.js';
import {here,towerLift,liftU,liftV,skyDeck} from './crystal-plan.js';
import {local,point,bearing,roof as gatewayRoof,grade as plazaLevel,first,run,landing,rise,last} from './gateway-plan.js';
import {square} from './central-grade.js';

function stop(label,description,place,park,zone='渝中区',cable=false){
 return {label,description,...place,place,park,parking:spawnPoint(...park),zone,cable};
}
export const visits=[
 stop('解放碑广场','步行街　·　民族路口',
   {x:-53.39,y:square.level+.059,z:-176.44,yaw:-2.546,pitch:.638},['central',493,.61,1]),
 stop('洪崖洞','嘉滨路　·　临江步道',
   {x:-21,y:levels.jiabin,z:jiabinZ(-21)+4.05,yaw:2.17,pitch:.681},['hongya',663,1.8,1]),
 stop('戴家巷','老街　·　崖壁步道',
   {x:-86.35,y:26.53,z:-45.05,yaw:.324,pitch:.386},['central',216,.51,1]),
 stop('朝天门码头','长江与嘉陵江交汇处',
   {x:277,y:levels.riverwalk,z:184.2,yaw:-2.175,pitch:.269},['marina',996,-1.83,-1]),
 stop('重庆大剧院','江北嘴　·　滨江步道',
   {x:119,y:levels.bankRoad,z:256,yaw:-.717,pitch:.597},['qian',807,-1.93,-1],'江北区'),
 ...cableStops.map(({i,station,road,dir,place,name})=>
   stop('索道 · '+name,'长江索道　·　前往'+cableStops[1-i].name+'站',place,[road.id,station,dir*.75,dir],i?'南岸区':'渝中区',true)),
 stop('南滨亲水步道','南滨路　·　临江看索道',{...section(179,1.52),yaw:-1.61,pitch:.227},['south',161,-2.616,-1],'南岸区'),
 stop('江北嘴江滩公园','千厮门北岸　·　隔江望洪崖洞',{...northTrail[qianIndex[29]],yaw:-2.85,pitch:.243},['qian',807,-1.93,-1],'江北区'),
 stop('魁星楼','临江门　·　空中连廊',{...galleryTrail.at(-1),yaw:2.57,pitch:.077},['beiqu',22.86,.814,1])
];
visits.at(-1).trail=galleryTrail;
for(const [i,stop] of visits.filter(v=>v.cable).entries())stop.trail=stationAccess[i];
const bank=visits.find(v=>v.label==='南滨亲水步道');
bank.trail=[...flights[1],bank.place];
const theatre=visits.find(v=>v.label==='重庆大剧院');
theatre.trail=[...northTrail,theatre.place];
visits.find(v=>v.label==='江北嘴江滩公园').trail=northTrail.slice(0,qianIndex[29]+1);
const harbour=stop('客运码头观江台','洪崖洞　·　江上看台',{...quayAccess.at(-1),yaw:1.03,pitch:.22},ports[0].park);
harbour.trail=quayAccess;
const garden=stop('拾阶花园','北滨二路　·　山坡小店',{...gardenPath.at(-1),yaw:gardenLook,pitch:.289},['north',356.9,-2.126,-1],'江北区');
garden.trail=gardenPath;
const market=stop('洪崖洞市集','四楼　·　临江小吃街',{...snackTrail.at(-1),yaw:galleryYaw+Math.PI-.32,pitch:-.088},['hongya',709.20,2.064,1]);
market.trail=snackTrail;market.food=true;market.levelGoal=0;
const gallery=stop('九楼回廊','洪崖洞　·　山城梯道',{...riverTrail.at(-1),yaw:-.187,pitch:.124},market.park);
gallery.trail=riverTrail;gallery.levelGoal=1;
const roof=stop('城市阳台','洪崖洞十一楼　·　沧白路入口',{...terraceAccess.at(-1),yaw:-.131,pitch:-.19},['cangbai',21.5,.686,1]);
roof.trail=terraceAccess;roof.levelGoal=2;
visits.push(harbour,garden,market,gallery,roof);
// A continuous walk from the taxi drop-off to the roof via the west flight.
// Route heights use each landing rather than a straight chord through the mall.
function civic(u,t,h=plazaLevel){
 const [x,y,z]=point(u,h,t);return {x,y,z};
}
const squareWalk=[...ports[1].trail.slice(0,5),{x:275,y:3.5,z:183},{x:294,y:3.5,z:203.07},
 {x:295.32,y:3.5,z:202.56},{x:296,y:3.5,z:201},{x:303,y:plazaLevel,z:185},
 civic(-16.15,-21.48),civic(-14.29,-16.879),civic(0,-16.824)];
const court=stop('朝天门广场','古渝雄关　·　来福士大梯道',{...squareWalk.at(-1),yaw:bearing-Math.PI,pitch:.288},ports[1].park);
court.trail=squareWalk;
const roofWalk=[...squareWalk,civic(0,first)];
for(let j=0;j<8;j++){
 const t=first+run+j*(run+landing),height=plazaLevel+18*(j+1)*rise;
 roofWalk.push(civic(0,t,height));
 if(j!==7)roofWalk.push(civic(0,t+landing,height));
}
roofWalk.push(civic(0,last+1,gatewayRoof),civic(0,48.58,gatewayRoof));
const park=stop('来福士屋顶花园','朝天门　·　穿过天窗长廊',{...roofWalk.at(-1),yaw:bearing-.27,pitch:.118},ports[1].park);
park.trail=roofWalk;
const overlook=stop('来福士水晶连廊','屋顶花园西端　·　按 E 乘观景电梯',
 {...here(-49.83,0),yaw:bearing-Math.PI*.5,pitch:-.208},ports[1].park);
overlook.lift=towerLift;
overlook.trail=[...roofWalk,
 ...[-4.07,-30.71,-45.96].map(u=>civic(u,48.716,gatewayRoof)),
 here(liftU,liftV-1.121,gatewayRoof),towerLift];
overlook.exit=[here(liftU,liftV),here(liftU,0),overlook.place];
const foyer=stop('大剧院观江台','江北嘴　·　沿步桥上四号门平台',
  {...theatreWalk.at(-1),yaw:Math.PI,pitch:-.028},theatre.park,'江北区');
foyer.theatreDoor=true;foyer.trail=[...northTrail,...theatreWalk];
const shoal=stop('两江交汇','朝天门　·　沿临江大台阶下到江滩',
  {x:329.6,y:.666,z:239.7,yaw:.087,pitch:-.035},ports[1].park);
shoal.trail=[...squareWalk.slice(0,7),...[0,.24,.377,.56,.714,.914,.999,1.072].map(t=>beachStep(3,t)),
  {x:302,y:.328,z:225},{x:311,y:.328,z:226.54},{x:318.1,y:.328,z:227.1},{x:324.8,y:.342,z:228.1},
  {x:329,y:.446,z:231.5},shoal.place];
visits.push(court,park,overlook,foyer,shoal);
const railway=platforms.map(({side,place,park,trail,lift,exit})=>{
 const v=stop(side===1?'溉澜溪站':'溉澜溪西站台','9 号线　·　'+lift.highLabel,place,park,'江北区');
 return Object.assign(v,{trail,lift,exit,platform:side});
});
visits.push(railway[1]);
const incline=walkUp();
export const blossoms=stop('对山花坡','朝天门大桥北岸　·　花坡观景台',
 {...incline.at(-1),yaw:1.752,pitch:-.025},['north',approach,-2.144,-1],'江北区');
blossoms.trail=incline;
visits.push(blossoms);
export const huixian=stop('会仙楼观景台','环球金融中心　·　乘观景梯到 74 楼',
 {...terrace,yaw:.704,pitch:-.204},['central',438,.607,1]);
Object.assign(huixian,{trail:doorstep,lift:wfcLift,exit:upper});
visits.push(huixian);
export const museum=stop('国泰艺术中心','国泰广场　·　重庆美术馆',
 {...arrival,yaw:art.yaw+Math.PI/2,pitch:.226},['central',214,.613,1]);
museum.trail=museumWalk();
visits.push(museum);
export const skyline=stop('世贸天台 131','邹容路　·　乘外挂观光梯到露天平台',
 {...roofView,yaw:.497,pitch:-.179},['central',108,.643,1]);
Object.assign(skyline,{trail:tradeApproach,lift:tradeLift,exit:highWalk});
visits.push(skyline);
export const bridgeVisits=bridgeHikes.map(({label,text,place,zone,park,path})=>{
 const v=stop(label,text,place,park,zone);
 v.trail=path;
 return v;
});
visits.push(...bridgeVisits);
const riversideLane=parkPaths.find(v=>v.way===1211293842&&v.kind===2).p;
const parkApproach=riversideLane.slice(8,-1).reverse().map(([x,y,z])=>({x,y,z}));
export const meadowStop=stop('江滩漫步道','江北嘴　·　沿嘉陵江看千厮门大桥',
 {...parkApproach.at(-1),yaw:1.632,pitch:.13},['qian',807,-1.93,-1],'江北区');
meadowStop.trail=northTrail.slice(0,qianIndex[24]+1).concat(parkApproach);
visits.push(meadowStop);
const creekApproach=creekPaths[0].p.concat(creekPaths[2].p.slice(1,3)).map(([x,y,z])=>({x,y,z}));
export const creekStop=stop('溉澜溪绿道','江溉大道　·　桥下看轨道列车',
 {...creekApproach.at(-1),yaw:-1.415,pitch:.319},platforms[1].park,'江北区');
creekStop.trail=platforms[1].trail.slice(0,2).concat(creekApproach);
visits.push(creekStop);
const lawn=sciencePaths[0].p.map(([x,y,z])=>({x,y,z}));
const [courtX,courtZ]=axis(2.4);
lawn.push({x:courtX,y:lawn.at(-1).y,z:courtZ});
export const science=stop('重庆科技馆','桂花街　·　经中央公园到 A 区',
 {...lawn.at(-1),yaw:2.363,pitch:.237},['north',32,1.01,1],'江北区');
science.trail=lawn;
visits.push(science);
const jb={label:'嘉滨路',zone:'渝中区'},stopName={label:'嘉滨路洪崖洞站',zone:'渝中区'};
const artHall={label:'重庆美术馆',zone:'渝中区'},guotai={label:'国泰广场',zone:'渝中区'};
// The Chinese label works for every walk. Short aliases keep public
// links stable when a description changes or the menu is reordered.
export function walkingEntry(name){
 const [gate,huguang,longmen,jiangbei,danzishi,parkGate,guild,citywall]=bridgeVisits;
 const aliases={gate,huguang,longmen,jiangbei,danzishi,park:parkGate,guild,citywall,
   gailan:creekStop,jiangtan:meadowStop,flowers:blossoms,wfc:huixian,guotai:museum,rooftop:skyline,
   science,theatre,foyer,crystal:overlook,raffles:park,plaza:court,confluence:shoal,
   gallery,market,balcony:roof,garden,station:railway[1],clock:visits[0]};
 return Object.hasOwn(aliases,name)?aliases[name]:visits.find(v=>v.label===name);
}
export function walkingPlace(p){
 if(p.x> -71&&p.x< -14&&p.z>=308&&p.z<382&&p.y>16&&p.y<23)return science;
 if(p.x> -318&&p.x< -218&&p.z>1198&&p.z<1244&&p.y<9.68)return creekStop;
 if(p.x> -279&&p.x< -53&&p.z>187&&p.z<235&&p.y<5.23)return meadowStop;
 if(p.x>194.1&&p.x<234.86&&p.z>901.31&&p.z<945.22&&p.y>6.7&&p.y<10.46)return bridgeVisits[5];
 for(const stop of bridgeVisits){
   if(Math.abs(stop.y-p.y)<1.04&&(stop.x-p.x)**2+(stop.z-p.z)**2<86)return stop;
 }
 if(Math.abs(p.y-skyline.y)<.4&&Math.hypot(p.x-skyline.x,p.z-skyline.z)<25)return skyline;
 if(p.x> -125&&p.x< -40&&p.z< -67&&p.z> -169&&p.y>30.64){
    const [x,v]=art.local([p.x,p.z]);
    if(Math.abs(museum.y-p.y)<.11&&x>=-18.271&&x< -6.297&&Math.abs(v)<5.648)return artHall;
    const [u,t]=terracePlan.local([p.x,p.z]);
    if(Math.abs(u)<16.5&&t> -1.3&&t<66.16&&Math.abs(p.y-terraces(t))<.08)return guotai;
 }
 if(inStation(p))return railway[Number(stationOffset(p.x,p.z)>0)];
 if(p.x>292&&p.x<356&&p.z>186&&p.z<248&&p.y<3.478)return shoal;
 if(p.x>40&&p.x<116.87&&p.z>268.8&&p.z<321.89&&p.y>8.69)return foyer;
 if(p.x>207&&p.x<352&&p.z>39&&p.z<213){
   if(Math.abs(p.y-skyDeck)<1.13)return overlook;
   if(Math.abs(p.y-gatewayRoof)<.17&&p.z<167)return park;
   const [u,t]=local(p.x,p.z);
   if(p.y>=plazaLevel-.11&&p.y<=gatewayRoof&&Math.abs(u)<3.27&&t>0&&t<last)return court;
   if(p.z>155.6&&p.x>=281&&p.x<342&&p.y>plazaLevel-.31||p.x>291&&p.z>=184&&p.y>3.29)return court;
 }
 // The wharf terrace, cliff path and bus stop sit inside the same 75 m
 // label radius. Use the actual bank offset to distinguish the pavement.
 if(p.x>=-162&&p.x< -35&&Math.abs(p.y-levels.jiabin)<.33){
   const d=p.z-jiabinZ(p.x);
   if(Math.abs(d)<5.37){
      if(d< -2.8&&Math.abs(p.x+68.72)<2.5||d>2.8&&Math.abs(p.x+65.97)<1.24)return stopName;
      if(p.x< -40)return jb;
   }
 }
 if(Math.abs(p.x)<48&&Math.abs(p.z)<49){
    const x=localX(p.x,p.z),z=localDepth(p.x,p.z);
    if(x>=-23.39&&x<=35.8){
       if(Math.abs(market.y-p.y)<.38&&z>1.28&&z<7.732)return market;
       if(Math.abs(gallery.y-p.y)<.38&&z>-1.73&&z<5.35)return gallery;
       if(Math.abs(roof.y-p.y)<.38&&z>-17.2&&z<-3.041&&x>25.14)return roof;
    }
 }
 return visits.find(v=>Math.abs(v.y-p.y)<2.63&&(v.x-p.x)**2+(v.z-p.z)**2<(v.cable?86:748));
}
