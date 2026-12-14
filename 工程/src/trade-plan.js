import {frame} from './local-frame.js';
import {UNIT} from '../data/site-survey.js';

// OSM way 1430534886. The observation shaft is on the northeast facet,
// normal to the edge from (-150.01, -158.83) to (-138.52, -164.33).
export const trade=frame(-144.265,-161.58,Math.atan2(5.5,11.49));
export const grade=31.447,deck=grade+262*UNIT,tip=grade+283.1*UNIT,podium=grade+13.612;
export const well=.805,span=1.821,lip=8.947,start=9.772,tread=(start-lip)/5;
export function stair(v){
 if(v<=lip)return grade;
 return grade-.0464*Math.min(5,Math.ceil((v-lip)/tread));
}
const {site,yaw}=trade;
export const tradeLift={
 ...site(0,well,grade),id:'shimao',name:'世贸大厦 · 外挂观光梯',glass:true,
 low:grade,high:deck,lowLabel:'邹容路',highLabel:'天台 131',duration:8.9,
 rotation:yaw,yaw
};
export const roofView=site(-3.418,-.248,deck);
export const arrival=[
 [-23.68,10.604,31.221],[-21.124,11.1,31.159],[-15.1,11.375,31.111],
 [-3.566,11.322,31.17],[0,10.94,31.17],[0,9.769,stair(9.769)],[0,8.88,grade],[0,well,grade]
].map(p=>site(...p));
export const exit=[site(0,well,deck),site(0,-1.614,deck),site(-3.418,-1.616,deck),roofView];
export const starlight=[[-5.174,-.387,.097],[4.846,-.407,.009],[-6.931,-2.367,-.914],[6.841,-2.762,1.133]];
export function rooftopSeat([u,v,q]){
 return {...site(u,v,deck),yaw:yaw+q,place:'世贸天台 131',sky:true,outdoor:true};
}
