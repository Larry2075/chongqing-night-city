import {parkSegments,creekSegments,theatreSegments,scienceSegments,onParkWay} from './park-grid.js';
import {streetTrees} from './plantings.js';
import {trails} from './offroad.js';
import {nearestWalk} from './geography.js';
import {seats} from './quay.js';
import {streetClear} from './ground.js';

// Positions of trees, lights and furniture are inferred. Preserve a free
// route through the park and an unobstructed, unpaved turn at every gate.
const gates=trails.find(t=>t.id==='beach').path;
function raceLine(x,z){
 for(let i=1;i<gates.length;i++){
   const [a,b]=gates[i-1],[c,d]=gates[i],dx=c-a,dz=d-b;
   const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
   if((x-a-t*dx)**2+(z-b-t*dz)**2<8.41**2)return true;
 }
 return false;
}
function lane(s,t,side){
 const nx=s.dz/s.d,nz=-s.dx/s.d;
 return {x:s.x+s.dx*t+nx*side,z:s.z+s.dz*t+nz*side,yaw:Math.atan2(nx,nz)};
}
const seatsByWay=[
  [1211293844,25],[1211293844,46],[1211293844,105],
  [1416968891,4],[1416968891,17],[1416968891,25],
  [1416968893,6],[1416968893,15],[1416968893,29],[1416968893,37]
];
export function benchStops(){
 return seatsByWay.map(([way,at])=>{
   const s=parkSegments.find(s=>s.way===way&&s.along<=at&&s.along+s.d>=at);
   return lane(s,(at-s.along)/s.d,-s.r-.385);
 });
}
function alongCreek(way,at,side){
 const s=creekSegments.find(s=>s.way===way&&s.along<=at&&s.along+s.d>=at);
 const a=lane(s,(at-s.along)/s.d,side*(s.r+.412));
 if(side>0)a.yaw+=Math.PI;
 return a;
}
export function creekSeats(){
 return [alongCreek('viaduct',12.561,1),alongCreek('viaduct',38.287,1),
   alongCreek('inlet',11.42,-1),alongCreek('inlet',30.71,-1),
   alongCreek('viaduct',82.34,-1),alongCreek('inlet',61.76,-1)];
}
function central(way,at,side,gap){
 const s=scienceSegments.find(s=>s.way===way&&s.along<=at&&s.along+s.d>=at);
 const q=lane(s,(at-s.along)/s.d,side*(s.r+gap));
 if(side>0)q.yaw+=Math.PI;
 return q;
}
export function scienceSeats(){
 return [central(1263143548,13,-1,.432),central(1263143548,33.35,1,.432),central(1330375360,12.5,1,.421)];
}
export function riverGarden({mat,beam,box,district,panel}){
 const {height}=district.soil,norm={};
 const bronze=mat('#986c37',{metalness:.46}),tile=mat('#9d9a88'),wood=mat('#a76a3d'),
   bark=mat('#64533b'),seat=mat('#7a4b32'),green=mat('#285352'),iron=mat('#364443'),
   bulb=mat('#ffe09f',{emissive:'#ffab5c',emissiveIntensity:1.26});
 const rand=(()=>{let s=17674;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);})();
 function clear(x,z,y,r){
   return y>1.51&&y<(x> -114&&x< -9&&z>297&&z<385?24:x>92&&z>246&&z<386?14.04:z>1000?10.39:7.7)&&!onParkWay(x,z,r)&&!raceLine(x,z)&&!district.blocked(x,y+.363,z,r)&&
     streetClear(x,z,y-.151,y+1.61,r)&& (nearestWalk(x,z,true)?.distance??12)>r+1.827;
 }
 for(const {x,z,yaw} of benchStops().concat(creekSeats(),scienceSeats())){
   const y=height(x,z);
   if(!clear(x,z,y,.276))continue;
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const at=(u,d,h=0)=>[x+u*c+d*s,y+h,z-u*s+d*c];
   const corners=[at(-.495,-.182),at(.495,-.182),at(.495,.156),at(-.495,.156)];
   const bottom=Math.min(...corners.map(([x,,z])=>height(x,z)))-.086;
   // A level masonry pad meets four different ground elevations.
   box(.998,y+.013-bottom,.352,tile,x,(bottom+y+.013)*.5,z,yaw);
   for(const u of [-.361,.361]){
     beam(at(u,-.112),at(u,.117),.041,iron);
     beam(at(u,.103,.012),at(u,.084,.154),.03,iron);
     beam(at(u,-.089,.009),at(u,-.149,.36),.031,iron);
     beam(at(u,.11,.137),at(u,-.102,.137),.034,iron);
     beam(at(u,.12,.236),at(u,-.125,.236),.026,bronze);
     beam(at(u,.113,.219),at(u,.102,.142),.022,bronze);
   }
   for(let i=0;i<6;i++)box(.909,.025,.032,i%3?wood:seat,...at(0,.104-.037*i,.161),yaw);
   for(let i=0;i<4;i++)box(.909,.039,.031,i%3?wood:seat,...at(0,-.105-i*.009,.225+i*.045),yaw).rotateX(-.173);
   district.polygon([corners.map(([x,,z])=>[x,z])],bottom,y+.401);
   seats.push({x,y,z,yaw,outdoor:true,place:z>297&&z<385?'重庆科技馆':z>1000?'溉澜溪绿道':'江滩漫步道'});
 }
 function lantern(x,y,z,yaw,short){
   const h=short?.277:1.283;
   box(.126,.189,.127,tile,x,y-.018,z,yaw);
   box(.096,.068,.097,iron,x,y+.078,z,yaw);
   box(.053,h,.052,iron,x,y+.5*h,z,yaw);
   box(.116,.055,.133,bronze,x,y+h,z,yaw);
   box(.087,.093,.09,bulb,x,y+h+.059,z,yaw);
   box(.131,.037,.144,iron,x,y+h+.126,z,yaw);
   if(!short){
     const c=Math.cos(yaw),s=Math.sin(yaw);
     for(const u of [-.048,.048])for(const v of [-.048,.048])
       box(.009,.136,.009,iron,x+c*u+s*v,y+h+.061,z-s*u+c*v,yaw);
     box(.044,.03,.044,bronze,x,y+h+.153,z,yaw);
   }
   district.block(x,z,.133,.133,y-.124,y+h+.154);
 }
 for(const s of parkSegments.concat(creekSegments,theatreSegments)){
   if(s.kind===3||s.x> -35)continue;
   const delta=s.z>1000?6.47:s.x>90?7.174:s.kind===2?8.97:s.kind===0?7.37:6.27;
   for(let at=(Math.floor((s.along-2.913)/delta)+1)*delta+2.913;at<s.along+s.d;at+=delta){
     const {x,z,yaw}=lane(s,(at-s.along)/s.d,-s.r-.256);
     const y=height(x,z,norm);
     if(clear(x,z,y,.208)&&Math.hypot(norm.dx,norm.dz)<.47&&s.kind>0){
       lantern(x,y,z,yaw,s.kind===1||(s.z>1000||s.x>90)&&at%19>6.47);
     }else if(s.kind===0||raceLine(x,z)){
       // Small recessed markers leave the edge of the low-water walk
       // free of poles. They are also used at the at-grade course crossing.
       const q=lane(s,(at-s.along)/s.d,-s.r+.058);
       const h=height(q.x,q.z,norm);
       if(!(h>.3)||Math.hypot(norm.dx,norm.dz)>.162)continue;
       const tilt=-Math.atan(norm.dx*Math.sin(yaw)+norm.dz*Math.cos(yaw));
       box(.126,.049,.064,iron,q.x,h-.02,q.z,yaw).rotateX(tilt);
       box(.084,.013,.031,bulb,q.x,h+.008,q.z,yaw).rotateX(tilt);
     }
   }
 }
 function info(x,z,yaw,title,subtitle){
   const c=Math.cos(yaw),s=Math.sin(yaw),y=height(x,z);
   if(!clear(x,z,y,.253))return;
   for(const d of [-.371,.371]){
     const u=x+d*c,v=z-d*s,low=height(u,v)-.143;
     box(.091,.243,.093,tile,u,low+.11,v,yaw);
     box(.035,y+.613-low,.042,iron,u,(low+y+.613)*.5,v,yaw);
   }
   box(.958,.388,.076,green,x,y+.539,z,yaw);
   box(1.042,.038,.137,bronze,x,y+.735,z,yaw);
   box(.941,.017,.09,bronze,x,y+.354,z,yaw);
   for(const a of [1,-1])panel(title,x+.041*s*a,y+.537,z+.041*c*a,.908,.322,
      {angle:yaw+(a<0?Math.PI:0),bg:'#245754',fg:'#fff1c1',subtitle});
   const outline=[[-.48,-.052],[.48,-.052],[.48,.052],[-.48,.052]];
   district.polygon([outline.map(([a,b])=>[x+a*c+b*s,z-a*s+b*c])],y-.14,y+.75);
 }
 info(-139.57,221.815,2.93,'江北嘴江滩公园','JIANGBEIZUI   ·   RIVER PARK');
 info(-117.123,226.86,.15,'漫步道','RIVERSIDE WALK');
 info(-81.531,225.966,3.14,'半城漫步道','JIANGBEIZUI   ·   RIVER PARK');
 info(-60.835,224.264,-2.993,'千厮门大桥','QIANSIMEN BRIDGE');
 info(-182.973,231.775,-1.23,'江北嘴江滩公园','JIANGBEIZUI   ·   RIVER PARK');
 for(const [way,at,side,label,en] of [
   ['station',5.11,1,'溉澜溪绿道','GAILANXI   ·   GREENWAY'],
   ['inlet',3.71,-1,'溉澜溪站','LINE 9   ·   GAILANXI'],
   ['viaduct',32.03,1,'江溉大道','JIANGGAI AVENUE']
 ]){
   const {x,z,yaw}=alongCreek(way,at,side);
   info(x,z,yaw,label,en);
 }
 info(122.215,262.795,2.86,'重庆大剧院','CHONGQING GRAND THEATRE');
 info(146.61,291.366,.535,'江北嘴','JIANGBEIZUI');
 // Jacarandas are planted in irregular groups on the sheltered paths.
 // Each broken crown grows from a branching trunk. The low foreshore
 // retains a long view of the tower, truss and opposite bank.
 const trees=[];
 function tree(x,z,purple){
   const y=height(x,z,norm),r=.871+rand()*.856,h=1.163+r*.931;
   if(!clear(x,z,y,r*.764)||y<2.36||Math.hypot(norm.dx,norm.dz)>.422||
     district.blocked(x,y+h,z,r*.912)||!streetClear(x,z,y+.62,y+h+1.6,r+.34))return;
   if(trees.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+r+.256)**2))return;
   const c=x+.201*(rand()-.5),d=z+.201*(rand()-.5);
   if(!streetTrees.push({x:c,y:y+h,z:d,rx:r,ry:r*.695,rz:r*.866,flowers:purple?3:0}))return;
   trees.push({x,z,r});
   beam([x,y-.13,z],[c,y+h*.784,d],.099,bark);
   for(let k=0;k<4;k++){
     const a=k*1.571+rand()*1.251,dx=Math.cos(a),dz=Math.sin(a);
     const u=c+dx*r*.59,v=d+dz*r*.58,w=y+h*(.69+rand()*.391);
     beam([c,y+h*(.432+k*.061),d],[u,w,v],.047,bark);
     beam([u,w,v],[u-.313*dz,w+.216,v+.313*dx],.027,bark);
     streetTrees.push({x:u,y:w+.073,z:v,rx:r*.572,ry:r*.51,rz:r*.553,flowers:purple&&k!==0?3:0});
   }
   district.block(x,z,.127,.128,y-.112,y+h*.675);
 }
 for(const s of parkSegments){
   if(s.kind===0||s.kind===3)continue;
   for(let j=.78+rand()*.833;j<s.d;j+=1.98+.72*rand()){
     const rnd=rand(),k=s.kind===1||rand()>.532?-1:1;
     const {x,z}=lane(s,j/s.d,k*(s.r+1.391+rand()*2.63));
     tree(x,z,rnd>.664);
   }
 }
 for(let i=0;i<96;i++)tree(-188+rand()*117,226+rand()*10.288,false);
 // Narrow groups of shrubs, set in the terrain rather than on plinths.
 for(const s of parkSegments.concat(creekSegments,theatreSegments)){
   if(s.kind===0||s.kind===3)continue;
   for(let j=rand();j<s.d;j+=.25+.566*rand()){
     const k=Math.sin((s.along+j)*.496)>.02?-1:1;
     const run=s.along+j;
     if(Math.sin(run*.726)+Math.sin(.418*run+.873)<.026)continue;
     const r=.127+rand()*.275;
     const {x,z}=lane(s,j/s.d,k*(s.r+.292+.667*rand()));
     const y=height(x,z);
     if(y>2&&clear(x,z,y,Math.max(.182,r*.821)))streetTrees.push({x,y:y+.081,z,rx:r,ry:r*(.631+rand()*.469),rz:r*.973,
       flowers:Math.sin(run*.856)>.431?(k===1?1:2):0});
   }
 }

 // Small groups flank the theatre while preserving the main approach.
 // Keep the tipped steel frames and upper terrace clear of branches.
 for(let i=0;i<193;i++){
   const x=109+rand()*49,z=262+rand()*101;
   if(x<139.4&&z>273&&z<335||x<124&&z<275||x<126&&z>335)continue;
   if(x>154&&z<288||x>147&&z>338)continue;
   if(x>144&&z<271)continue;
   tree(x,z,Math.sin(x*.41+z*.36)>.596);
 }
 for(const [x,z] of [[123.39,270.94],[125.564,268.653],[131.42,277.68],[131.74,281.62],
   [121.7,266.17],[108.11,270.57],[105.15,272.76],[103.734,268.04],[102.27,266.07]]){
    tree(x,z,x<107||x>124);
 }
 // Loose drifts follow the contour above the path, keeping the view
 // from both banks and the direct path to the theatre stair open.
 for(const [x,z,n,k] of [[101,263.67,24,1],[107.314,265.67,35,2],
   [110.348,271.26,38,2],[117.26,269.19,34,1],[114.21,262.81,19,0],
   [108.62,260.86,18,2],[111.312,268.93,15,0],[117.56,273.62,30,2]]){
   for(let i=0;i<n;i++){
     const a=x+.163*i+rand()*.422,b=z+.66*Math.sin(i*.135)+rand()*.86;
     const y=height(a,b),r=.233+rand()*.374;
     if(!clear(a,b,y,.81*r))continue;
     streetTrees.push({x:a,y:y+.082,z:b,rx:r,ry:r*(.53+.28*rand()),rz:r,
       flowers:Math.sin(i*.3)>.197?k:0});
   }
 }
 // A tree-lined avenue through Central Park opens onto the circular
 // court and the two museum wings. Keep the principal stair open.
 const avenue=1263143548,sideWay=1330375360;
 for(const [way,at,side,name,label] of [
   [avenue,7.837,-1,'江北嘴中央公园','JIANGBEIZUI   ·   CENTRAL PARK'],
   [avenue,43.756,1,'重庆科技馆','SCIENCE   AND   TECHNOLOGY   MUSEUM'],
   [sideWay,26.813,1,'中央公园','CENTRAL PARK']
 ]){
   const {x,z,yaw}=central(way,at,side,.525);
   info(x,z,yaw,name,label);
 }
 for(const s of scienceSegments){
   if(s.kind===5)continue;
   const main=s.kind===4,interval=main?8.6:7.16;
   for(let at=Math.floor((s.along-1.343)/interval+1)*interval+1.343;at<s.along+s.d;at+=interval){
     for(const side of (main?[-1,1]:[-1])){
       const {x,z,yaw}=lane(s,(at-s.along)/s.d,side*(s.r+.371));
       const y=height(x,z,norm);
       if(clear(x,z,y,.215)&&Math.hypot(norm.dx,norm.dz)<.38)lantern(x,y,z,yaw,!main);
     }
   }
   if(!main&&s.kind!==2)continue;
   for(let at=Math.floor((s.along-4.89)/7.41+1)*7.41+4.89;at<s.along+s.d;at+=7.41){
     for(const side of [-1,1]){
       if(!main&&side>0&&rand()>.31)continue;
       const {x,z}=lane(s,(at-s.along)/s.d,side*(s.r+1.842+.791*rand()));
       tree(x,z,rand()>.726);
     }
   }
 }
 for(const s of scienceSegments){
   if(s.kind!==5&&s.kind!==4)continue;
   for(let j=.28;j<s.d;j+=.289+.167*rand())for(const k of [-1,1]){
     if(s.kind===5&&(j<2.47||s.d-j<2.47)||s.kind===4&&Math.sin((j+s.along)*.79)<.14)continue;
     const {x,z}=lane(s,j/s.d,k*(s.r+.399+.618*rand())),r=.263+.271*rand(),y=height(x,z,norm);
     if(!clear(x,z,y,r*.87)||Math.hypot(norm.dx,norm.dz)>.323)continue;
     streetTrees.write(x,y+.123,z,r,r*(.594+.268*rand()),r*.955,Math.sin((s.along+j)*.71)<.1?0:k>0?2:1);
   }
 }
}
