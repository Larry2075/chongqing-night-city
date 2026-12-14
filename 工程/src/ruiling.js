import * as T from 'three';
import {roofPlan} from './roof-plan.js';

// The doorway uses the same axes as the tiled roofs. Public photographs
// document the colours, threshold, columns and twin flanking approaches.
// Width, stair count and details are approximations.
export function ruiling(p,{box,beam,put,mat,panel,district}){
 const f=roofPlan(p),a=Math.PI/2-f.angle;
 const cinnabar=mat('#a13425'),red=mat('#78221d'),plaster=mat('#ce6042'),
   green=mat('#236559'),blue=mat('#1d4259'),gold=mat('#cf9e54',{metalness:.46}),
   slate=mat('#716d62'),sand=mat('#c2b497'),stone=mat('#aa9e87'),ebony=mat('#251715');
 const base=p.base-.132,at=(u,y,t)=>{
   const [x,z]=f.point(6.355+t,.078-u);return [x,y+base,z];
 };
 const ground=(u,t)=>{const [x,,z]=at(u,0,t);return [x,z];};
 const soil=(u,t)=>district.soil.height(...ground(u,t))-base;
 const band=(u,h,v,w,b,d,m)=>box(w,b,d,m,...at(u,h,v),a);
 const footprint=(u,v,w,d)=>[ground(u-w/2,v-d/2),ground(u+w/2,v-d/2),ground(u+w/2,v+d/2),ground(u-w/2,v+d/2)];
 const pillar=new T.CylinderGeometry(1,1,1,12);
 const shaft=(u,t,h,w,d,m)=>put(new T.Mesh(pillar,m),...at(u,h,t)).scale.set(w,d,w);
 const blocks=(u,t,w,d,l,h)=>district.polygon([footprint(u,t,w,d)],base+l,base+h);
 // Wall panel and double studded doors below the painted lintel.
 band(0,.859,.036,3.101,1.902,.096,plaster);
 band(0,.645,.071,1.441,1.364,.084,ebony);
 for(const k of [-1,1]){
   band(k*.33,.627,.106,.64,1.237,.051,red);
   for(let i=0;i<4;i++)for(let j=0;j<5;j++)band(k*(.077+.163*i),.116+j*.252,.146,.031,.032,.027,gold);
   band(k*.113,.633,.15,.107,.104,.036,gold).rotateZ(.7854);
   for(const d of [.171,1.071]){
     const u=1.076*k;
     band(u,.086,d,.315,.276,.311,stone);
     shaft(u,d,.225,.154,.098,slate);shaft(u,d,.943,.103,1.391,cinnabar);
     shaft(u,d,1.189,.114,.079,gold);shaft(u,d,1.321,.117,.202,green);
     for(let i=0;i<3;i++)band(u,1.449+i*.087,d,.32+.166*i,.089,.27+.163*i,i%2?red:green);
     blocks(u,d,.236,.23,-.061,1.589);
   }
   band(1.08*k,1.605,.619,.183,.155,1.491,green);
 }
 band(0,1.67,.614,3.35,.159,1.328,cinnabar);
 band(0,1.674,1.295,3.367,.086,.129,green);
 band(0,1.487,1.048,2.276,.221,.153,blue);
 for(let i=-9;i<=9;i++){
   band(i*.174,1.782,1.319,.077,.107,.16,i%2?green:red);
   band(i*.174,1.647,1.36,.049,.05,.033,gold);
 }
 band(0,1.416,1.213,1.85,.418,.131,ebony);
 panel('明玉珍皇帝陵',...at(0,1.407,1.284),1.801,.371,{angle:a,bg:'#182e2e',fg:'#ffe197'});
 for(const y of [1.214,1.613])band(0,y,1.281,1.855,.029,.052,gold);
 blocks(0,.639,3.306,1.429,1.527,2.582);
 // Each side stair meets a different contour. Sink every foundation
 // into the lowest corner, and query the same stones for shoe placement.
 const front=1.632,width=2.815;
 function stoneSlab(u,w,y){
   const corners=footprint(u,.801,w,front);
   const bottom=Math.min(...corners.map(pt=>district.soil.height(...pt)))-base-.166;
   band(u,(y+bottom)/2-.027,.801,w,y-bottom-.036,front,slate);
   band(u,y-.035,.801,w,.07,front,sand);
   district.terrain(corners,y+base,true);
   district.treads.box(...at(u,y,.801),w,front,a);
 }
 function post(u,y){
   band(u,y+.208,1.554,.108,.459,.109,sand);
   band(u,y+.431,1.554,.133,.077,.135,stone);
   shaft(u,1.554,y+.512,.044,.102,sand);
 }
 stoneSlab(0,width,0);
 for(const u of [-1.358,0,1.358])post(u,0);
 for(const y of [.136,.344])band(0,y,1.554,2.718,.059,.069,sand);
 blocks(0,1.573,width,.143,-.219,.491);
 for(const k of [-1,1]){
   const run=.147,start=width/2;
   let n=5;
   for(let j=0;j<8;j++)n=Math.max(1,Math.min(32,Math.round(-soil(k*(start+run*n),.829)/.053)));
   const fall=-soil(k*(start+run*n),.829)/n;
   const rail=(s,h)=>at(k*(start+s*run),h-s*fall,1.554);
   for(let j=0;j<n;j++){
     const u=k*(start+(j+.5)*run);
     stoneSlab(u,run,-fall*(j+1));
     if(j%4===3||j===n-1)post(u,-fall*(j+1));
   }
   for(const h of [.136,.344])beam(rail(0,h),rail(n,h),.064,sand);
   blocks(k*(start+run*n*.5),1.55,n*run,.13,-fall*n-.16,.461);
 }
}
