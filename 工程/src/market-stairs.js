import {standFittings} from './stalls.js';
import {coreHeight} from '../data/site-survey.js';
import {bankPoint,bankAngle} from './bank.js';
import {marketFrame} from './market-frame.js';
import {publicStairs,marketFloor as low,balconyFloor as high,cityFloor as top,laneFloor as street} from './market-route.js';

// The three switchbacks step out from the rock, like the gallery and
// observation platforms. There is a flat rest in the middle of each run.
export function marketStairs({mat,box,beam,panel,district,details}){
 const dark=mat('#3c241c'),wood=mat('#80422d'),red=mat('#9c3823'),bronze=mat('#a37640',{metalness:.39});
 const block=mat('#393638'),slab=mat('#695e55'),side=mat('#48413c'),light=details.dim;
 const taupe=mat('#94836c');
 marketFrame({mat,box,beam,panel,district,details,dark,wood,red,bronze,block,slab,side,light});
 standFittings({mat,box,beam,panel,district,details});
 const run=publicStairs,span=1.474;
 const inside=(u,v,t)=>u+(v-u)*t;
 function boundary(a,b,r,base,peak){
   const dx=b[0]-a[0],dz=b[2]-a[2],k=r/Math.hypot(dx,dz);
   district.polygon([[[a[0]+dz*k,a[2]-dx*k],[b[0]+dz*k,b[2]-dx*k],
     [b[0]-dz*k,b[2]+dx*k],[a[0]-dz*k,a[2]+dx*k]]],base,peak);
 }
 function guard(a,b,solid=false){
    const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),n=Math.ceil(len/.84);
    const p=(t,h)=>[a[0]+t*dx,inside(a[1],b[1],t)+h,a[2]+t*dz];
    for(const [h,d,m] of [[.213,.061,dark],[.557,.037,wood],[.698,.03,light],[.76,.083,red]])beam(p(0,h),p(1,h),d,m);
    for(let i=0;i<=n;i++){
       const thick=i===0||i===n;
       if(thick){
          box(.116,.872,.116,wood,...p(i/n,.382));
          box(.135,.069,.135,bronze,...p(i/n,.831));
       }else beam(p(i/n,.0),p(i/n,.779),.055,dark);
       if(i<n){
          for(const q of [-1,1])beam(p((i+.5)/n,.575),p((i+.5+q*.414)/n,.216),.036,wood);
       }
    }
    if(solid)boundary(a,b,.049,Math.min(a[1],b[1])-.14,Math.max(a[1],b[1])+.815);
 }
 function landing(x0,x1,y,z0,z1){
   const w=x1-x0,d=z1-z0,x=(x1+x0)/2,z=(z0+z1)/2;
   box(w,.253,d,side,x,y-.1265,z);
   box(w+.066,.197,d+.058,wood,x,y-.262,z);
   box(w+.072,.037,d+.073,light,x,y-.268,z);
 }
 for(let i=1;i<run.length;i++){
   const a=run[i-1],b=run[i];
   if(i===1||i>run.length-4)continue;
   if(a[2]!==b[2]||Math.min(a[0],b[0])<26.43||Math.max(a[0],b[0])>32.91)continue;
   const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.abs(dx),z=a[2],cx=(a[0]+b[0])/2;
   const at=(t,h,s)=>[a[0]+dx*t,a[1]+dy*t+h,z+s];
   const n=dy?Math.ceil(dy/.1014):1;
   for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      const place=(t,h,w,depth)=>{
        const [x,y,z]=at(t,h,0);
        district.treads.box(...bankPoint([x,coreHeight(y),z]),w,depth,-bankAngle);
      };
      place(t,0,length/n+.006,span);
      if(dy)place((j+.116)/n,.0115,.016,span-.076);
      box(length/n+.006,.145,span,j%5?slab:taupe,...at(t,-.0725,0));
      if(dy)box(.016,.015,span-.076,bronze,...at((j+.116)/n,.004,0));
   }
   for(const s of [-1,1]){
     const k=s*(span/2-.018);
     guard(at(0,0,k),at(1,0,k));
     beam(at(0,-.179,k),at(1,-.179,k),.156,dark);
     beam(at(0,-.16,.417*s),at(1,-.16,.417*s),.161,wood);
     beam(at(0,-.217,k+.088*s),at(1,-.217,k+.088*s),.033,light);
   }
   if(!dy)for(const s of [-1,1]){
      const offset=s*.526;
      const h=a[1]-(z>0?2.19:z> -2?4.3:9.07);
      box(.187,h,.208,dark,cx,a[1]-.232-h*.5,z+offset);
      for(const t of [-1,1])beam([cx,a[1]-1.493,z+offset],[cx+t*.832,a[1]-.635,z+offset],.102,wood);
   }
 }
 district.path(run,1.212,true);
 district.path([[32.21,top,-12.227],[32.21,top,-6.076]],5.734,true);
 // Each landing has enough free space to turn before the next flight.
 landing(23.53,26.43,street,2.69,5.891);
 landing(32.91,34.702,low,.877,4.435);
 landing(24.53,26.43,13.35,-.942,2.388);
 landing(32.91,35.629,high,-2.769,.588);
 landing(24.53,26.43,23.30,-4.585,-1.261);
 landing(29.01,35.46,top,-13.52,-4.58);
 landing(32.91,35.46,top,-4.58,-3.067);

 const bar=(x,y,z,X,Z)=>guard([x,y,z],[X,y,Z],true);
 for(const [x,y,z,Z] of [[34.648,low,.927,4.412],[24.61,13.35,-.89,2.316],[35.55,high,-2.72,3.02],
   [24.61,23.30,-4.51,-1.32],[35.39,top,-13.52,-3.116]]){
   bar(x,y,z,x,Z);
   const k=x>32?32.91:26.43;
   if(y!==top)bar(x,y,z,k,z);
   if(x<32||y===top)bar(x,y,Z,k,Z);
 }
 bar(32.91,high,.55,34.123,.55);
 bar(34.123,high,.55,34.123,2.997);
 bar(29.07,top,-4.635,32.89,-4.635);
 bar(29.07,top,-4.635,29.07,-12.773);

 // Landing supports end in the lower stone plinth, clear of the treads.
 for(const [x,y,z,bottom] of [
   [33.1,low,4.188,1.86],[34.55,low,4.19,1.86],[34.55,low,.981,1.86],
   [24.665,13.35,2.176,1.86],[24.665,13.35,-.767,2.19],[26.246,13.35,-.767,2.19],
   [35.488,high,-2.643,2.16],[35.488,high,.417,1.88],[35.464,high,4.857,1.88],
   [24.671,23.3,-4.384,8.32],[24.671,23.3,-1.45,4.86],[26.21,23.3,-4.41,7.99],
   [35.276,top,-3.222,9],[32.996,top,-3.268,9],[29.292,top,-4.753,10]
 ]){
    const h=y-bottom-.239;
    box(.221,h,.213,dark,x,bottom+h*.5,z);
    for(const u of [.271,.594])box(.273,.165,.268,bronze,x,bottom+u,z);
    box(.286,.336,.283,red,x,y-.366,z);
    district.block(x,z,.22,.21,bottom,y-.237);
 }
 for(const [x,X,y,z] of [[-23.26,34.702,low,5.899],[-19.26,35.63,high,4.05]]){
    const w=X-x,cx=(x+X)/2,d=2.114;
    const Z=z+d/2;
    landing(x,X,y,z-d/2,Z);
    for(const [l,r] of [[x,x+.18],[X-.142,X]])district.block((l+r)*.5,z,r-l,2.17,y-.164,y+.946);
    bar(x+.123,y,Z-.074,x+.123,z-.999);
    bar(X-.117,y,Z-.074,X-.117,z-.999);
    details.rail(cx,y,Z-.048,w);
    district.block(cx,Z-.046,w,.071,y-.198,y+.89);
    for(let a=x+.632;a<X-.6;a+=2.57){
       box(.153,.223,d+.067,wood,a,y-.34,z);
       if(y===high&&Math.abs(a+3)<5.5)continue;
       if(a>23.51&&a<26.68&&y===low)continue;
       beam([a,y-2.893,z-2.12],[a,y-.352,z+.72],.133,dark);
    }
    district.path([[x+.53,y,z],[X-.819,y,z]],1.914,true);
 }
 landing(32.91,34.702,low,4.403,4.864);
 landing(34.046,35.63,high,.556,3.012);
 bar(32.963,low,4.195,32.963,4.826);
 bar(34.648,low,4.394,34.648,4.907);
 district.path([[33.8,low,3.45],[33.8,low,5.9]],1.347,true);
 district.path([[33.8,high,-.19],[34.86,high,-.19],[34.86,high,4.05]],1.269,true);
 for(const [x,y,z,bg,guide] of [[25,street,5.11,'#6c2419','山城梯道'],[33.79,low,4.978,'#7f2916','四楼市集'],[34.82,high,3.067,'#532918','九楼回廊'],[33.68,top,-11.06,'#44251a','城市阳台']]){
    const w=2.157;
    for(const s of [-1,1]){
       const u=x+s*(w/2-.113);
       district.block(u,z,.143,.144,y-.163,y+2.423);
       box(.124,2.407,.15,wood,u,y+1.202,z);
       box(.183,.323,.198,block,u,y+.161,z);
       box(.194,.071,.2,bronze,u,y+.342,z);
       details.lantern(x+s*.779,y+2.335,z+.304,.754,.076);
    }
    box(w+.55,.161,.464,dark,x,y+2.374,z);
    box(w+.74,.077,.657,side,x,y+2.466,z);
    box(w+.701,.03,.683,light,x,y+2.461,z);
    box(1.466,.549,.159,red,x,y+2.185,z+.098);
    panel(guide,x,y+2.18,z+.18,1.399,.458,{bg,fg:'#ffe2a4'});
    if(y!==street)panel(y===low?'一楼 · 嘉滨路':y===high?'四楼 · 市集':'洪崖洞',x,y+2.18,z-.06,1.499,.448,{angle:Math.PI,bg,fg:'#ffe2a4'});
 }
}
