import {UNIT} from '../data/site-survey.js';

// The six surveyed vertices include a pair of collinear party walls.
// u faces Minzu Road and v looks northeast, roughly towards the confluence.
export const cx=-32.146,cz=-117.78,angle=.624;
const c=Math.cos(angle),s=Math.sin(angle);
export const plan=(u,v)=>[cx+c*u+s*v,cz-s*u+c*v];
export const at=(u,h,v)=>[cx+c*u+s*v,h,cz-s*u+c*v];
export const here=(u,v,y=viewLevel)=>({x:cx+c*u+s*v,y,z:cz-s*u+c*v});
export const across=([x,z])=>[(x-cx)*c-(z-cz)*s,(x-cx)*s+(z-cz)*c];
export const turn=(i,u,v)=>i===0?[u,v]:i===1?[v,-u]:i===2?[-u,-v]:[-v,u];

export const grade=28.415,crown=grade+339*UNIT,viewLevel=crown-3.5;
export const door=1.4,lift=3.106;
export const wfcLift={...here(lift,0,grade),id:'huixian',glass:true,
  name:'环球金融中心 · 会仙楼观景梯',low:grade,high:viewLevel,
  lowLabel:'民族路',highLabel:'74 楼观景台',yaw:angle+Math.PI/2,rotation:angle,duration:7.6};
export const windowSeat=here(-2.034,7.223);
export const watch=here(2.57,6.662);
export const approach=[
 [38.976,-8.417,30.216],[37.77,-8.81,30.249],[35,-9,30.005],
 [29,-9,29.74],[26,-9,29.62],[23,-5,29.188],[21,-3,29.043],
 [18,0,28.632],[16,0,28.514],[14.417,0,grade],[11,0,grade],[lift,0,grade]
].map(q=>here(...q));
export const terrace=here(.013,7.684);
export const upper=[here(lift,0),here(5.026,0),here(5.026,4.763),here(2.923,5.162),terrace];

// Only destinations with a verified sightline. Compare angular distance
// from the centre of the lens. The two FOVs share the same world targets.
const views=[
 [299,98,122,'来福士水晶连廊'],[82,25,292,'重庆大剧院'],
 [55,49,910,'朝天门大桥'],[-5,35,128,'千厮门大桥'],
 [-166,101,532,'重庆国金中心'],[430,34,-167,'东水门大桥']
].map(([x,y,z,title])=>{
 const dx=x-watch.x-1.586*Math.sin(.933),dz=z-watch.z-1.586*Math.cos(.933);
 return {yaw:Math.atan2(dx,dz),pitch:Math.atan2(y-watch.y-.55,Math.hypot(dx,dz)),title};
});
export function focusName(p,wide){
 let best=wide?.0156:.0055,name;
 for(const v of views){
    const diff=((p.yaw-v.yaw)*Math.cos(v.pitch))**2+(p.pitch-v.pitch)**2;
    if(diff<best){best=diff;name=v.title;}
 }
 return name;
}
