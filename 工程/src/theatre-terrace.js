import {loggia} from './theatre-loggia.js';
import {theatreParking} from './theatre-parking.js';
import {theatreApproach,gardenAccess,firstGrade} from './theatre-approach.js';
import {apronRing as outer,theatreBase} from './theatre-plan.js';
export {theatreBase};
export const theatreGarden=(x,z)=>x>29&&x<138&&z>275.3&&z<333||gardenAccess(x,z)||x>48&&x<86&&z>262&&z<275.5;
export function theatreTerrace({put,box,beam,mat,solid,district,paving,panel}){
 const base=theatreBase;
 const floor=paving(['#ada799','#bdb8ad','#a8a8a2','#b0afad','#b2ab9f'],false,[.61,.61]);
 const stone=paving(['#8e8780','#847f79','#777779','#948d85','#858178'],true,[.316,.344]);
 const cap=mat('#c1b9a6',{roughness:.43}),frame=mat('#435158',{metalness:.46}),steel=mat('#978c77',{metalness:.65});
 const light=mat('#ffdfac',{emissive:'#ffb667',emissiveIntensity:1.76});
 const dark=mat('#434243'),gasket=mat('#2b3034'),beds=mat('#655e55');
 theatreParking({district,beam,box,panel,put,solid,mat,light,cap,frame,steel});
 theatreApproach({put,mat,box,beam,district,panel,floor,stone,cap,steel,frame,dark,light});
 const rectangle=(x,z,u,v)=>[[x,z],[x,v],[u,v],[u,z]];
 function slab(r,top,low){
   solid(r,low,top-low,floor,stone);
   district.terrain(r,top,true);
   district.polygon([r],low,top-.091);
 }
 slab(outer,base,1.18);
 const facade=loggia({box,beam,mat,district,frame,light,cap,steel,dark});
 function parapet(a,b,high=base){
   const [x,z]=a,dx=b[0]-x,dz=b[1]-z,L=Math.hypot(dx,dz),n=Math.ceil(L/.82);
   const pt=(t,y,f=0)=>[x+t*dx+dz/L*f,high+y,z+t*dz-dx/L*f];
   const bar=(y,r,m,f)=>beam(pt(0,y,f),pt(1,y,f),r,m);
   bar(.014,.168,cap);bar(.416,.043,frame);bar(.214,.021,steel);
   bar(-.344,.15,dark,.014);
   bar(-.38,.023,light,.091);
   for(let i=0;i<n;i++)box(.034,.389,.037,frame,...pt(i/n,.218));
   for(let i=0;i<L/3.8;i++){
     const k=i/Math.ceil(L/3.8);
     beam(pt(k,-.246,.057),pt(k,1.28-high,.057),.148,beds);
   }
   facade(outer.indexOf(a),L,pt,Math.atan2(-dz,dx),panel);
   const px=.081*dz/L,pz=-.081*dx/L;
   district.polygon([[[x+px,z+pz],[x-px,z-pz],[b[0]-px,b[1]-pz],[b[0]+px,b[1]+pz]]],high-.22,high+.502);
 }
 for(let i=0;i<outer.length;i++){
   const a=outer[i],b=outer[(i+1)%outer.length];
   if(i===5)continue;
   if(i===4){parapet(a,[81.7,281.8]);continue;}
   if(i===6){parapet([102.3,281.8],b);continue;}
   parapet(a,b);
 }
 // Entrance plaza returns behind the fork. A solid stone cheek supports
 // the upper landing, not just a collision ramp below the glass.
 const mid=13.8;
 slab(rectangle(89.2,281.8,94.8,284.6),mid,8.2);
 function stairs(a,z,u,v,width,start,end,runs,front){
   const length=Math.hypot(u-a,v-z),dx=(u-a)/length,dz=(v-z)/length;
   const half=width/2,parts=runs*2+1,tread=length/parts;
   const p=(s,t,h)=>[a+dx*s+dz*t,h,z+dz*s-dx*t];
   const pt=(s,t)=>{const [x,,z]=p(s,t,0);return [x,z];};
   const yaw=Math.atan2(-dz,dx);
   const left=front?firstGrade(district.soil,a-half):start;
   const right=front?firstGrade(district.soil,a+half):start;
   const rise=(i,t)=>{
     const bottom=left+(right-left)*(.5+t/width);
     const k=i>runs?i-1:i;
     return bottom+(end-bottom)*k/(runs*2);
   };
   const ring=[pt(0,-half),pt(length,-half),pt(length,half),pt(0,half)];
   district.terrain(ring,(x,b)=>{
     const d=(x-a)*dx+(b-z)*dz,t=(x-a)*dz-(b-z)*dx;
     return rise(Math.min(parts,1+Math.floor(d/tread)),t);
   },true);
   // Slab depth is continuous down to the upper bank. Fit the first
   // flight to the slight road crossfall at the bottom of the steps.
   for(let i=0;i<parts;i++){
     const x=(i+.5)*tread,y=rise(i+1,0),low=front?8.76:6.6;
     const roll=Math.atan((rise(i+1,half)-rise(i+1,-half))/width);
     const h=y-low,sideShift=front?h*Math.sin(roll)*.5:0;
     const mount=box(tread+.003,h,width,stone,...p(x,sideShift,(low+y)*.5),yaw);
     if(front)mount.rotateX(roll);
     const step=box(tread+.004,.042,width-.014,cap,...p(x,0,y-.02),yaw);
     if(front)step.rotateX(roll);
     const edge=box(.014,.007,width-.198,i===runs||i%11===0?steel:dark,...p(x-tread*.5+.011,0,y+.002),yaw);
     if(front){
       edge.rotateX(roll);
       district.treads.banked(a,y,z+x,(width-.014)*Math.cos(roll),tread+.004,Math.tan(roll));
       district.treads.banked(a,y+.0055,z+x-tread*.5+.011,(width-.198)*Math.cos(roll),.014,Math.tan(roll));
     }else{
       district.treads.box(...p(x,0,y),tread+.004,width-.014,yaw);
       district.treads.box(...p(x-tread*.5+.011,0,y+.0055),.014,width-.198,yaw);
     }
   }
   // Side stringers and handrails, interrupted only at the landings.
   for(const t of [-half+.019,0,half-.019]){
     for(const [a,b] of [[0,runs],[runs,runs+1],[runs+1,parts]]){
       const k=(i,h)=>p(i*tread,t,rise(i,t)+h);
       beam(k(a,.408),k(b,.408),.033,steel);
       if(t){
          beam(k(a,.029),k(b,.029),.118,stone);
          beam(k(a,.087),k(b,.087),.029,light);
          beam(k(a,.204),k(b,.204),.018,frame);
       }
       for(let i=a;i<b;i+=5)box(.028,.423,.028,frame,...k(i,.206));
     }
     box(.027,.41,.031,frame,...p(length,t,end+.201));
     const wall=[pt(0,t-.031),pt(length,t-.031),pt(length,t+.031),pt(0,t+.031)];
     district.polygon([wall],6.1,end+.415);
   }
 }
 stairs(92,278,92,281.8,5.6,10.94,mid,22,true);
 stairs(89.2,283.2,81.7,283.2,2.8,mid,base,35,false);
 stairs(94.8,283.2,102.3,283.2,2.8,mid,base,35,false);
 // The upper stair wall gets a recessed light line and bronze characters.
 box(20.62,.18,.196,steel,92,base-.115,284.612);
 box(20.62,.032,.061,light,92,base-.228,284.55);
 box(5.66,1.05,.086,gasket,92,mid+1.58,284.48);
 panel('重庆大剧院',92,mid+1.58,284.405,5.5,.99,{angle:Math.PI,bg:'#23343c',fg:'#fae7c8',subtitle:'CHONGQING  GRAND  THEATRE'});
 for(const x of [90.24,91.31,92.68,93.75])box(.36,.041,.21,light,x,mid+.019,284.21);
 // Planters, seats and uplights make the platform read at street scale.
 const hedge=mat('#435732'),leaf=mat('#64774b'),timber=mat('#85573d');
 for(const [x,z,w] of [[59.48,282.44,6.1],[69.6,281.1,5.7],[88,324.3,5],[102.7,324.43,4.61],
    [108,284.52,3.87],[51.7,317.58,6.21],[77.8,324.91,5.84]]){
    box(w,.308,1.23,beds,x,base+.13,z);
    box(w+.043,.071,1.263,cap,x,base+.286,z);
    box(w-.16,.105,1.09,hedge,x,base+.353,z);
    for(let i=0;i<Math.floor(w*3);i++)box(.33,.091+.15*Math.sin(i*.56)**2,.944,i%3?hedge:leaf,x-w/2+.306+i*.313,base+.433,z,i*.02);
    for(let k=0;k<4;k++)box(w*.61,.037,.052,timber,x,base+.163,z+.65+k*.055);
    for(const side of [-1,1])box(.081,.144,.2,frame,x+w*.267*side,base+.072,z+.744);
    district.block(x,z+.107,w,1.438,base,base+.491);
 }
 for(const x of [51,63,76,79.27,104.25,106.31]){
   const z=x<54?284.1:x<80?281.76:282.03;
   box(.16,.071,.16,frame,x,base+.035,z);
   box(.068,.892,.068,frame,x,base+.455,z);
   box(.113,.134,.113,light,x,base+.851,z);
   box(.151,.053,.144,steel,x,base+.927,z);
   district.block(x,z,.127,.127,base,base+.935);
 }
}
