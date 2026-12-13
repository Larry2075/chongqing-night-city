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
import {square} from './central-grade.js';

function stop(label,description,place,park,zone='渝中区',cable=false){
 return {label,description,...place,place,park,parking:spawnPoint(...park),zone,cable};
}
export const visits=[
 stop('解放碑广场','步行街　·　民族路口',
   {x:-53.39,y:square.level+.058,z:-176.44,yaw:-2.546,pitch:.638},['central',493,.61,1]),
 stop('洪崖洞','嘉滨路　·　临江步道',
   {x:-21,y:levels.jiabin,z:jiabinZ(-21)+4.05,yaw:2.17,pitch:.681},['hongya',663,1.8,1]),
 stop('戴家巷','老街　·　崖壁步道',
   {x:-86.35,y:26.53,z:-45.05,yaw:.324,pitch:.386},['central',216,.51,1]),
 stop('朝天门码头','长江与嘉陵江交汇处',
   {x:277,y:levels.riverwalk,z:184.2,yaw:-2.175,pitch:.269},['marina',996,-1.83,-1]),
 stop('重庆大剧院','江北嘴　·　滨江步道',
   {x:119,y:levels.bankRoad,z:256,yaw:-.61,pitch:.482},['qian',807,-1.93,-1],'江北区'),
 ...cableStops.map(({i,station,road,dir,place,name})=>
   stop('索道 · '+name,'长江索道　·　前往'+cableStops[1-i].name+'站',place,[road.id,station,dir*.75,dir],i?'南岸区':'渝中区',true)),
 stop('南滨亲水步道','南滨路　·　临江看索道',{...section(179,1.52),yaw:-1.61,pitch:.227},['south',161,-2.616,-1],'南岸区'),
 stop('江北嘴江滩公园','千厮门北岸　·　隔江望洪崖洞',{...northTrail[29],yaw:-2.85,pitch:.243},['qian',807,-1.93,-1],'江北区'),
 stop('魁星楼','临江门　·　空中连廊',{...galleryTrail.at(-1),yaw:2.57,pitch:.077},['beiqu',22.86,.814,1])
];
visits.at(-1).trail=galleryTrail;
for(const [i,stop] of visits.filter(v=>v.cable).entries())stop.trail=stationAccess[i];
const bank=visits.find(v=>v.label==='南滨亲水步道');
bank.trail=[...flights[1],bank.place];
const theatre=visits.find(v=>v.label==='重庆大剧院');
theatre.trail=[...northTrail,theatre.place];
visits.find(v=>v.label==='江北嘴江滩公园').trail=northTrail.slice(0,30);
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
const jb={label:'嘉滨路',zone:'渝中区'},stopName={label:'嘉滨路洪崖洞站',zone:'渝中区'};
export function walkingPlace(p){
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
