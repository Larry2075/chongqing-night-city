import {fuxing,parkEntry,circuit,lanePoint} from './fuxing-plan.js';
import {dongEast,dongWest,gateRoad,hallApproach,hallMarker,hallYaw,wallPaths,wallSteps,wallStation} from './dong-plan.js';
import {riverwalks,bridgeZ,archDeck,eastBridgeZ} from './river-route.js';
import {routes} from './scenic-roads.js';

const terrace=(road,station,offset,h)=>{
 const {x,y,z}=routes[road].sample(station,offset);
 return [x,y+h,z];
};
// Cross the gap between the Beibin kerb and the twin lift landing.
// The Nanbin paths use the two existing crosswalks.
export const northSill=[terrace('north',582.6,3.715,.077),
  [-128.51,8.554,886.244],[-125.361,8.05,886.364,9],[-124.621,8.05,886.413]];
export const southSill=[terrace('south',1581,4.31,.037),riverwalks.nanan[43]];
export const longmenSill=[terrace('south',358.75,4.243,.037),[543.967,8.214,-193.31]];
const westKerb=terrace('peninsula',gateRoad,2.614,.03);
const toWest=[westKerb,...dongWest.slice(1,26).reverse()];
const trail=points=>points.map(([x,y,z])=>({x,y,z}));
export const bridgeHikes=[
 ['东水门古城门','穿过石拱　·　下行至长滨路','渝中区',
  ['marina',gateRoad,1.867,1],.35,.093,
  toWest.slice(0,-16).concat([[310.364,9.19,-133.735]])],
 ['湖广会馆观光梯','上行至东水门大桥　·　渝中桥头','渝中区',
  ['marina',gateRoad,1.867,1],-1.364,.057,
  toWest.concat([[277.922,16.633,-133.182]])],
 ['龙门浩观光梯','上行至东水门大桥　·　南岸桥头','南岸区',
  ['south',358.75,2.721,1],1.857,.046,
  [...longmenSill,...dongEast.slice(1,-1).reverse(),[556.717,15.08,-200.676]]],
 ['江北观光梯','朝天门大桥北岸　·　跨江人行道','江北区',
  ['north',582.6,2.221,1],-.07874,.068,northSill],
 ['弹子石观光梯','朝天门大桥南岸　·　跨江人行道','南岸区',
  ['south',1581,2.721,1],-.074,.058,
  [southSill[0],...fuxing.slice(0,-1),[247.932,9.186,915.691]]],
 ['朝天门大桥公园','弹子石　·　羽毛球场与健身跑道','南岸区',
  ['south',1581,2.721,1],2.845,.084,
  [southSill[0],...fuxing.slice(0,6),parkEntry[0]]],
 ['重庆湖广会馆','东水门　·　穿过门楼进院','渝中区',
  ['marina',gateRoad,1.867,1],hallYaw-Math.PI,.487,
  toWest.slice(0,-5).concat(hallApproach.slice(1,hallMarker+1))],
 ['东水门城墙','长滨路　·　沿老城墙走到湖广会馆','渝中区',
  ['marina',wallStation,1.917,1],1.06,.376,
  [terrace('peninsula',wallStation,2.589,.03),...wallSteps]]
].map(([label,text,zone,park,yaw,pitch,points])=>{
 const path=trail(points);
 return {label,text,zone,park,place:{...path.at(-1),yaw,pitch},path};
});
export const bridgeMapLines=[
 ...bridgeHikes.slice(1,5).map(a=>a.path),trail(parkEntry),trail(hallApproach),...wallPaths.map(trail),
 trail(Array.from({length:39},(_,i)=>lanePoint(circuit*i/38))),
 trail(dongWest.slice(25)),trail(riverwalks.yuzhong.slice(21)),
 trail([-124,242.67,247.2].map(x=>[x,archDeck(x),bridgeZ(x)-7.4])),
 trail([[277,23.36,-131.14],[290,23.08,-133.2],
        [309,23.07,eastBridgeZ(309)-3.47],[557,23.07,eastBridgeZ(557)-3.47]]),
 trail([[309,23.07,eastBridgeZ(309)+3.47],[557,23.07,eastBridgeZ(557)+3.47]])
];
