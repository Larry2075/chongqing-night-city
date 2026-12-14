// The narrow roof follows OSM 923516022 (© OpenStreetMap contributors).
// Supports, seating, curtain wall and lighting are interpretive details.
import {theatreBase as base} from './theatre-plan.js';
import {seats} from './quay.js';
import {grove} from './plantings.js';

const yaw=.514,S=Math.sin(yaw),C=Math.cos(yaw);
const frame=(u,h,t)=>[123.25+C*u+S*t,base+h,288.32-S*u+C*t];
const ground=(u,t)=>[123.25+C*u+S*t,288.32-S*u+C*t];
export const loggiaSeats=()=>[-4.6,0,4.6].map(t=>{
 const [x,z]=ground(-.891,t);
 return {x,y:base,z,yaw:yaw+Math.PI*.5,place:'大剧院观江台',sky:true,outdoor:true};
});

export function loggia({box,beam,mat,district,frame:iron,light,cap,steel,dark}){
 const glass=mat('#8caeb4',{roughness:.202,metalness:.58,emissive:'#37626d',emissiveIntensity:.38});
 const wood=mat('#835337'),grain=mat('#a06d49');
 const bronze=mat('#937352',{metalness:.58});
 const roof=mat('#c7d8d5',{roughness:.231,metalness:.534,emissive:'#4d8998',emissiveIntensity:.461});
 const put=(w,h,d,m,u,y,t)=>box(w,h,d,m,...frame(u,y,t),yaw);
 const block=(u,t,w,d,h,bottom=0)=>{
   w*=.5;d*=.5;
   district.polygon([[
     ground(u-w,t-d),ground(u-w,t+d),ground(u+w,t+d),ground(u+w,t-d)
   ]],base+bottom,base+h);
 };
 // A shallow butterfly roof drains towards the stainless centre gutter.
 for(const k of [-1,1]){
   const pane=put(1.561,.042,14.723,k>0?glass:roof,k*.792,1.581,0);
   pane.rotateZ(k*.108);
   put(.05,.126,14.741,cap,1.55*k,1.64,0);
   put(.048,.032,14.734,light,1.549*k,1.562,0);
   put(.042,.078,14.734,iron,.779*k,1.529,0);
   for(let i=-9;i<=9;i++){
     const t=i*7.334/9;
     beam(frame(.0,1.472,t),frame(1.562*k,1.644,t),.048,iron);
   }
   for(const t of [-6.9,-2.3,2.3,6.9]){
     put(.237,.119,.247,cap,k*1.228,.058,t);
     put(.132,.232,.132,steel,k*1.228,.127,t);
     put(.093,1.291,.093,iron,k*1.228,.847,t);
     for(const j of [-1,1])beam(frame(k*1.228,1.062,t),frame(k*1.228,1.554,t+j*.689),.072,iron);
     beam(frame(k*1.228,1.129,t),frame(k*.357,1.492,t),.058,steel);
     put(.127,.044,.127,light,k*1.228,1.04,t);
     block(k*1.228,t,.195,.195,1.56);
   }
   put(.086,.108,14.64,iron,k*1.227,1.547,0);
   put(.045,.006,14.74,bronze,k*1.336,.002,0);
 }
 put(.153,.127,14.78,iron,0,1.474,0);
 put(.055,.019,14.691,light,0,1.406,0);
 block(0,0,3.13,14.741,1.704,1.417);
 for(const t of [-4.6,0,4.6]){
   for(const s of [-.521,.521]){
     const p=(u,h)=>frame(u,h,t+s);
     beam(p(-1.013,.018),p(-.792,.018),.036,iron);
     beam(p(-.792,.018),p(-.793,.158),.034,iron);
     beam(p(-.986,.017),p(-1.025,.387),.035,iron);
     beam(p(-.793,.142),p(-1.008,.142),.029,iron);
   }
   for(let i=0;i<5;i++)put(.04,.025,1.386,i===1?grain:wood,-.983+i*.043,.165,t);
   for(let i=0;i<3;i++)put(.031,.052,1.386,i===1?grain:wood,-.988-i*.011,.239+i*.061,t).rotateZ(.176);
   block(-.899,t,.252,1.386,.382);
   for(const s of [-1,1]){
     const v=t+s*1.365;
     put(.486,.246,.863,dark,-.947,.119,v);
     put(.52,.055,.892,cap,-.947,.251,v);
     for(const j of [-1,0,1])grove(...frame(-.947,.31,v+j*.242),.237,.143+.085*(1-j*j),.258);
     put(.11,.073,.397,light,-.736,.169,v);
     block(-.947,v,.50,.876,.381);
   }
 }
 seats.push(...loggiaSeats());

 // Tall side walls are the lower lobby, service floor and retaining wall.
 // Keep their glazing above the highest measured ground in each bay.
 const glass2=mat('#386575',{emissive:'#335d6c',emissiveIntensity:.67,metalness:.5,roughness:.25});
 const honey=mat('#617b79',{emissive:'#febc6c',emissiveIntensity:.614,metalness:.32});
 return function wall(i,L,pt,angle,panel){
   if(i<0||i===3||i===4||i===6)return;
   const n=Math.ceil(L/3.8),w=L/n;
   const high=i===1||i===2||i===9||i===10||i===13;
   const bottom=high?-2.882:-1.686;
   const set=(w,h,d,m,s,y,o)=>box(w,h,d,m,...pt(s/L,y,o),angle);
   const band=(y,h,d,m)=>set(L,h,d,m,.5*L,y,d*.5-.004);
   band(bottom,.215,.228,cap);
   band(bottom-.155,.106,.142,dark);
   band(-.478,.245,.253,dark);
   band(-.596,.057,.262,bronze);
   for(let j=0;j<n;j++){
     const x=(j+.5)*w,H=-bottom-.56;
     const middle=bottom+H*.5;
     set(w-.073,H,.035,iron,x,middle,.022);
     const step=(w-.309)/5;
     for(let k=-2;k<=2;k++){
       const lit=(i*15+j*29+k*13)%31;
       const m=lit>=16&&lit<=24?honey:lit%3===0?glass:glass2;
       set(step-.032,H-.137,.024,m,x+step*k,middle,.048);
     }
     set(w-.095,.042,.073,bronze,x,-.985,.084);
     if(high)set(w-.198,.03,.041,iron,x,bottom+.572,.068);
     if((j+i)%4===1||i===7||i===8){
       for(let k=-4;k<=4;k++)set(.037,H,.157,steel,x+k*w*.098,middle,.13);
     }
     for(const s of [-1,1])set(.077,H,.174,cap,x+s*(w*.5-.129),middle,.081);
     set(w-.488,.024,.066,light,x,-.63,.166);
     if(high&&j%2===0){
       const s=x-.5*w+.218;
       set(.239,1.08,.154,dark,s,bottom-.968,.071);
       set(.047,.811,.054,light,s,bottom-.948,.158);
     }
   }
   if(i===8){
     set(9.486,1.86,.222,dark,L*.5,-2.928,.107);
     for(const k of [-1,1])set(9.531,.041,.313,bronze,L*.5,-2.928+k*.907,.145);
     panel('重庆大剧院',...pt(.5,-2.928,.224),9.345,1.73,
       {angle:angle+Math.PI,bg:'#23343c',fg:'#fae7c8',subtitle:'CHONGQING  GRAND  THEATRE'});
   }
 };
}
