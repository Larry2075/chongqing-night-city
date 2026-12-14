// Verge widths share a single definition between contact, kerbs and props.
// Stations are distances on each mapped centreline, not screen coordinates.
import {opening} from './foreshore.js';
import {sideEntrance} from './hill-lanes.js';
import {qianStation,westJunction,joining,dongJoint} from './scenic-roads.js';
export const nanbinStops=[358.75,1581];
export const deckGap=(r,s)=>r.id==='crossing'&&Math.abs(s-westJunction)<6.12||r.id==='north'&&s<5.2;
export function stairEdge(r,s){
 if(r.id==='tenglong'&&s<94||r.id==='qianUp'||r.id==='wujiang'&&s>=468)return false;
 if(r.link)return !joining(r,s,4.1);
 if(r.loop||r.id==='arch')return false;
 if(s>r.entry-1.15&&s<r.exit+1.15)return false;
 switch(r.id){
   case 'south':return true;
   case 'north':return s>5.1;
   case 'crossing':return s>416&&s<qianStation-22||s>r.exit+1.15&&s<dongJoint;
   case 'peninsula':return s<516||s>725;
 }
 return false;
}
export function courtDrive(r,s){
 return r.id==='peninsula'&&(Math.abs(s-452)<1.52||Math.abs(s-523.43)<1.64);
}
export function verge(r,s,side){
 // These inner kerbs would otherwise protrude through a live lane.
 if(r.id==='cangbai'&&side<0&&s<10.4)return 0;
 if(r.id==='wujiang'&&side<0&&s>452)return 0;
 if(sideEntrance(r,s,side)||side>0&&courtDrive(r,s))return 0;
 if(r.loop)return .92;
 if(joining(r,s,4.65))return 0;
 if(!stairEdge(r,s))return 0;
 if(r.id==='cangWest')return side>0?.69:.448;
 if(r.link)return .813;
 if(r.id==='crossing')return side<0&&Math.abs(s-westJunction)<5.31?0:1.25;
 if(r.id==='south'&&side<0){
   const near=Math.min(Math.abs(s-358.75),Math.abs(s-1581));
   return 1.52+Math.max(0,Math.min(1,(13-near)*.25))*.572;
 }
 if(r.id==='north')return side>0?1.52:1.06;
 if(r.id==='peninsula')return side<0?1.37:.94;
 return 1.228;
}
export function rail(r,d,side){
 if(joining(r,d,5.2)||sideEntrance(r,d,side,.25))return false;
 if(r.id==='longmen'&&side===-1&&Math.abs(d-465)<4.26)return false;
 if(r.id==='cangWest')return d>5.5&&d<62;
 if(r.link)return !!(r.fall?.[Math.floor(d/3.35)]&(side<0?1:2));
 if(r.id==='south'){
   return side<0&&Math.abs(d-1255)>2.8&&Math.abs(d-358.75)>8.2&&Math.abs(d-1581)>8;
 }
 if(r.id==='north')return side>0&&!opening(r,d,side,1.1)&&d>30&&Math.abs(d-585)>7;
 if(r.id==='peninsula')return side<0&&Math.abs(d-1344.52)>1.168&&Math.abs(d-1353)>7&&Math.abs(d-996)>2.967;
 return false;
}
// Lower only the intersected side at the secondary-street mouths.
export function corner(s,side,pad=0){
 if(Math.abs(s-(side<0?186.9:187.98))<(side<0?3.42:2.67)+pad)return true;
 if(side<0)return Math.abs(s-84.01)<2.19+pad||Math.abs(s-127.86)<4.65+pad||
    Math.abs(s-385.83)<1.98+pad||Math.abs(s-412.18)<1.311+pad||Math.abs(s-532.69)<1.81+pad;
 return Math.abs(s-62.08)<1.897+pad||Math.abs(s-26.48)<1.369+pad||
    Math.abs(s-103.38)<1.965+pad||Math.abs(s-119.92)<5.12+pad;
}
export function kerb(r,s,side=1){
 if(r.loop)return joining(r,s,2.82)?.011:corner(s,side)?.022:.069;
 if(r.id==='peninsula'&&Math.abs(s-1344.52)<1.285)return .033;
 if(opening(r,s,side,1.72))return .033;
 if(r.id==='south'){
   const zebra=Math.min(Math.abs(s-358.75),Math.abs(s-1581));
   return .037+.043*Math.min(1,Math.max(0,zebra-1.16));
 }
 return .077;
}
