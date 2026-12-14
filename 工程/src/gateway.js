import {routes} from './scenic-roads.js';
import {inside} from './geography.js';
import {arcadeFront} from './gateway-front.js';
import {point,rect,yard,local,bearing,grade,roof,first,tread,rise,run,landing,last,stairLevel,stairWidth,gatewayPlan} from './gateway-plan.js';
import {gardenWalk} from './gateway-park.js';

function gallery(kit,plan){
 const {district,box,mat,solid,stone,floor}=kit;
 const {ground,basement,approach}=plan;
 const lintel=mat('#565457'),concrete=mat('#a2a099'),base=mat('#605955');
 const glow=mat('#ffefc6',{emissive:'#ffd999',emissiveIntensity:1.34});
 const gold=mat('#d99c61',{emissive:'#e98c34',emissiveIntensity:.53});
 const soffit=grade-.193;
 solid(basement,4.82,soffit-4.8,stone);
 district.polygon([basement],4.82,soffit-.01);
 solid(ground,soffit,grade-soffit-.014,stone,base);
 district.polygon([ground],soffit,grade-.048);
 solid(approach,grade-.039,.039,floor,stone);
 district.terrain(approach,grade);
 const r=routes.peninsula;
 const over=(s,u)=>{const p=r.sample(s,u);return inside(ground,p.x,p.z)&&!inside(basement,p.x,p.z);};
 function cap(s,u){
   const {x,z,heading}=r.sample(s,u);
   const foot=Math.min(district.soil.height(x,z)??5.45,6.92)-.37;
   box(.462,soffit-foot,.613,concrete,x,(soffit+foot)*.5,z,heading);
   box(.555,7.483-foot,.72,base,x,(7.483+foot)*.5,z,heading);
   box(.576,.071,.746,gold,x,7.513,z,heading);
   box(.621,.196,.846,base,x,soffit-.084,z,heading);
   box(1.096,.127,1.135,concrete,x,soffit-.037,z,heading);
   for(const side of [-1,1]){
     const {x,z}=r.sample(s+side*.311,u);
     box(.218,.83,.031,lintel,x,8.033,z,heading);
     box(.053,.742,.039,glow,x,8.041,z,heading);
   }
   district.block(x,z,.598,.617,foot,soffit);
 }
 for(let s=935.55;s<1151;s+=3.36){
   if(!over(s-.41,4.1)||!over(s+.41,4.1))continue;
   cap(s,4.112);
   const {x,z,heading}=r.sample(s,4.32);
   box(.246,.108,3.39,base,x,7.33,z,heading);
 }
 // The arcade carries the broad crossing over both carriageways. Keep
 // its river piers behind the outer pavement and root them in the bank.
 for(let s=1025.24;s<1055.1;s+=3.23){
   cap(s,-4.736);
   const {x,z,heading}=r.sample(s,-.313);
   box(9.39,.109,.495,lintel,x,soffit-.052,z,heading);
   for(const u of [-1.7,1.7]){
     const p=r.sample(s,u);
     box(1.256,.034,.217,glow,p.x,soffit-.111,p.z,heading);
   }
 }
 for(let s=936.6;s<1151;s+=1.654){
   for(const u of [3.334,2.097,-3.55]){
     if(!over(s-.595,u)||!over(s+.595,u))continue;
     const {x,z,heading}=r.sample(s,u);
     box(.188,.065,1.221,base,x,soffit-.028,z,heading);
     box(.066,.03,1.19,glow,x,soffit-.069,z,heading);
   }
 }
}

function stairway({box,mat,beam,panel,district,solid,floor},cut){
 const dark=mat('#464546'),bronze=mat('#9e805e',{metalness:.72,roughness:.27});
 const coping=mat('#cbbda5',{metalness:.36,roughness:.37}),rail=mat('#4b4d56');
 const lamp=mat('#ffde98',{emissive:'#ffb554',emissiveIntensity:1.26});
 const light=mat('#efebd6',{emissive:'#fff2bc',emissiveIntensity:.73});
 const stone=mat('#7f7772'),tint=mat('#384850');
 const bx=(u,h,t,w,H,d,m)=>box(w,H,d,m,...point(u,h,t),bearing);
 const half=stairWidth*.5;
 const entry=[cut[0],yard(half,first),yard(-half,first),cut[3],yard(.9,.07)];
 solid(entry,grade-.044,.044,floor);
 district.terrain(entry,grade);
 // Separate the overhead stairs from the soil. An observer or car
 // below the overpass must not acquire the stair's elevation.
 district.terrain(rect(-half,first,half,last),(x,z)=>stairLevel(local(x,z)[1]),false,true);
 const stringers=[-.972,.972,-2.838,2.838];
 for(let j=0;j<8;j++){
   const a=first+j*(run+landing),b=a+run,low=grade+j*18*rise,top=low+18*rise;
   for(let i=0;i<18;i++){
     const y=low+rise*(i+1),t=a+tread*(i+.5);
     bx(0,(grade+y)*.5-.019,t,stairWidth,y-grade+.014,tread+.0035,stone);
     bx(0,y-.017,t,stairWidth-.073,.034,tread+.003,coping);
     district.treads.box(...point(0,y,t),stairWidth-.073,tread+.003,bearing);
     district.treads.box(...point(0,y+.004,t-.053),stairWidth-.183,.022,bearing);
     bx(0,y-.007,t-.053,stairWidth-.183,.022,.022,bronze);
     for(const side of [-1,1])if(i%3===1)bx(side*2.487,y-.04,t-.064,.334,.02,.014,lamp);
   }
   // Continuous flights are solid down to the base slab. Only the thin
   // centre dividers are obstacles at the height of the next step.
   if(j<7){
     bx(0,(grade+top)*.5-.021,b+landing/2,stairWidth,top-grade+.004,landing+.002,stone);
     bx(0,top-.014,b+landing/2,stairWidth,.028,landing+.002,dark);
     for(let i=0;i<8;i++)bx(0,top-.006,b+landing*(i+.5)/8,stairWidth-.09,.014,landing/8-.005,coping);
     for(let u of [-1,1]){
       bx(2.862*u,top+.278,b+landing/2,.193,.551,.237,bronze);
       bx(2.862*u,top+.532,b+landing/2,.207,.114,.248,light);
     }
   }
   for(const u of stringers){
     const p=(t,level,dy)=>point(u,level+dy,t);
     const stick=(x,y,z,k,h,w,m)=>beam(p(x,y,h),p(z,k,h),w,m);
     const outside=Math.abs(u)>2;
     stick(a,low,b,top,.393,.034,bronze);
     stick(a,low,b,top,.18,.019,rail);
     if(outside){
       stick(a,low,b,top,.065,.129,dark);
       stick(a,low,b,top,.123,.039,lamp);
       if(j!==7)for(const [h,w,m] of [[.393,.034,bronze],[.065,.129,dark],[.123,.039,lamp]])stick(b,top,b+landing,top,h,w,m);
     }
     for(let k=0;k<=6;k++)bx(u,low+(top-low)*k/6+.196,a+run*k/6,.029,.403,.035,rail);
     district.polygon([rect(u-.028,a,u+.028,b+(outside&&j!==7?landing:0))],grade-.022,top+.398);
   }
 }
 // A lantern-like portal spanning the forecourt, with paired supports
 // and an open line of sight from the steps to the sky.
 for(let side of [-1,1]){
   const u=3.618*side;
   for(let t of [-1.934,-.354]){
     bx(u,grade+1.432,t,.228,2.87,.229,bronze);
     bx(u,grade+1.441,t-.12,.052,2.462,.042,light);
     bx(u,grade+.133,t,.328,.266,.328,dark);
     district.polygon([rect(u-.132,t-.132,u+.132,t+.132)],grade,grade+2.886);
   }
   beam(point(u,grade+2.178,-1.934),point(u*.825,grade+2.858,-1.934),.085,bronze);
   bx(side*3.618,grade+2.87,-1.092,.179,.18,2.389,bronze);
 }
 for(let k=0;k<10;k++){
   bx(0,grade+2.941,-2.233+.233*k,8.615,.094,.119,bronze);
   if(k%3===0)bx(0,grade+2.874,-2.233+.233*k,7.25,.044,.047,lamp);
 }
 bx(0,grade+2.723,-2.277,8.658,.526,.137,bronze);
 bx(0,grade+2.723,-2.35,8.169,.444,.026,tint);
 panel('重庆来福士',...point(0,grade+2.722,-2.372),3.271,.405,{angle:bearing,bg:'#26343b',fg:'#ffefca'});
 for(const u of [-2.844,2.844]){
    panel('↑  屋顶花园',...point(u,grade+2.722,-2.372),1.55,.368,{angle:bearing,bg:'#26343b',fg:'#ffefca',subtitle:'GATEWAY  PARK'});
 }
}

export function gateway(kit,ring){
 const {solid,district,floor,stone}=kit;
 const plan=gatewayPlan(ring);
 gallery(kit,plan);
 solid(plan.upper,grade-.02,roof-grade+.02,floor,stone);
 district.polygon([plan.upper],grade-.019,roof-.041);
 district.terrain(plan.upper,roof);
 arcadeFront(kit,plan.upper);
 stairway(kit,plan.cut);
 gardenWalk(kit,plan.approach);
}
