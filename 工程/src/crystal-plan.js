import {levels,UNIT} from '../data/site-survey.js';
import {bearing,roof} from './gateway-plan.js';

export const radiusY=26.5*UNIT/2,radiusZ=32.5*UNIT/2;
export const half=300*UNIT/2-4.4,cap=4.4,base=levels.rafflesGrade+250*UNIT;
export const bridgeBay=half*5/16;
export const center=base+radiusY,skyDeck=center-2.68,angle=bearing;
const c=Math.cos(angle),s=Math.sin(angle);
export const at=(u,h,v)=>[299+c*u+s*v,h,122-s*u+c*v];
export const here=(u,v,y=skyDeck)=>({x:299+c*u+s*v,y,z:122-s*u+c*v});
export const plan=(u,v)=>[299+c*u+s*v,122-s*u+c*v];
export const across=(x,z)=>[(x-299)*c-(z-122)*s,(x-299)*s+(z-122)*c];
export const liftU=-46.128,liftV=-1.527;
export const towerLift={...here(liftU,liftV,roof),id:'crystal',low:roof,high:skyDeck,
 name:'重庆来福士 · 观景梯',lowLabel:'屋顶花园',highLabel:'水晶连廊',
 yaw:bearing-Math.PI*.5,rotation:bearing,duration:6.14};
