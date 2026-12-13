import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {routes} from './scenic-roads.js';
import {coreHeight} from '../data/site-survey.js';
import {along,localX,cityFloor,laneFloor,marketFloor,balconyFloor} from './market-route.js';

// The edge nearest the upper gate follows the surveyed bend of Cangbai
// Road. The inner edge wraps around the timberwork rather than falling
// down to the bare terrain. Both elevations use the same stone material.
export function marketPaving({put,district},stone){
 const r=routes.cangbai,xyz=[],info=[],idx=[],crown=coreHeight(cityFloor);
 const v=(p,u=0,h=.57,d=-1)=>{
    xyz.push(...p);info.push(Math.round(32*u),Math.round(64*h),Math.round(64*d));
 };
 const quad=(a,b,c,d,x=0,X=1,h)=>{
   const i=xyz.length/3;
   if(h!==undefined){v(a,x,0,h);v(b,X,0,h);v(c,x,h,0);v(d,X,h,0);}
   else{v(a,x);v(b,X);v(c,x);v(d,X);}
   idx.push(i,i+1,i+2,i+2,i+1,i+3);
 };
 const wall=(a,b,d,u,U)=>quad([a[0],a[1]-d,a[2]],[b[0],b[1]-d,b[2]],a,b,u,U,d);
 const section=(l,r,h,z,Z)=>quad(along(l,h,z),along(r,h,z),along(l,h,Z),along(r,h,Z));
 const ring=[],inside=[];
 let old=0,q,p;
 for(let t=15.5;t<=71;t+=.5){
   const s=r.sample(t,r.widthAt(t)*.5+.584);
   const x=localX(s.x,s.z),base=[s.x,s.y+.066,s.z];
   const end=along(x,cityFloor,x< -15?-16.7:Math.min(-12.983,-14.16+Math.max(0,x-28)*.38));
   if(q){
     quad(q,base,p,end,old,x);
     wall(p,end,1.259,old,x);
   }
   ring.push([s.x,s.z]);inside.push([end[0],end[2]]);
   old=x;q=base;p=end;
 }
 district.terrain(ring.concat(inside.reverse()),crown,true);
 for(const [l,u,h,z,Z] of [
   [-23.234,34.68,marketFloor,4.871,6.921],[-19.24,35.61,balconyFloor,3.028,5.082],
   [29.03,35.43,cityFloor,-12.965,-4.66],[32.975,35.412,cityFloor,-4.678,-3.13],
   [-28.02,23.89,laneFloor,3.02,6.711],[23.958,33.93,laneFloor,2.784,6.74]]){
   section(l,u,h+.015,z,Z);
 }
 // Solid rear lintels prevent the hill from showing between small shops.
 wall(along(-27.54,4.13,3.342),along(23.563,4.13,3.342),1.31,-27.54,23.56);
 wall(along(23.56,4.13,3.34),along(23.56,4.13,-3.587),1.42,1,7.947);
 const g=new T.BufferGeometry();
 const {center,scale}=gridPosition(g,xyz,832);g.setIndex(idx);
 g.setAttribute('cut',new T.Int16BufferAttribute(info,3));
 const o=put(new T.Mesh(g,stone),...center);o.scale.setScalar(scale);
 o.userData.noMerge=true;o.userData.noReflection=true;
}
