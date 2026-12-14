import {archDeck,bridgeZ,eastFork,eastJoint} from './river-route.js';
import {profile} from './bank.js';

// Danzishi. Keep this curb tangent to the outer lane of OSM 1537557907.
// The first part of the ramp shares the through slab. It has no fence
// across the exit and a separate beam only after it clears the shoulder.
const exitLine=[[eastFork,924.43],[409.339,921.455],[420.224,919.869]];
export function eastApproach(kit,b){
 const {box,beam,panel,district}=kit;
 const {run,fence,grit,stone,seal,steel,zinc,trim,copper,lamp,filament}=b;
 const point=(x,u=0,h=0)=>[x,archDeck(x)+.061+h,bridgeZ(x)+u];
 const ramp=x=>profile(exitLine,x);
 const rim=x=>Math.min(bridgeZ(x)-5.53,ramp(x)-1.428);
 const outside=(x,u,h)=>[x,archDeck(x)+h,rim(x)+u];
 // A single run of rail follows the outside of the splay. Close the
 // bevelled fascia at the old red railing and support the new edge.
 for(let i=0;i<10;i++){
   const s=j=>eastFork+(eastJoint-eastFork)*j/10,x=s(i),t=s(i+1);
   const w=Math.max(.18,bridgeZ(t)-5.12-rim(t));
   const pad=(x,h)=>outside(x,w*.5-.09,h);
   run(pad(x,-.237),pad(t,-.237),w+.16,.45,stone,.037);
   run(outside(x,0,.054),outside(t,0,.054),.164,.107,trim);
   fence(outside,x,t,-1,0,.057,!(i%3),3);
   const ring=[[x,rim(x)-.059],[x,rim(x)+.073],[t,rim(t)+.073],[t,rim(t)-.059]];
   district.polygon([ring],archDeck(x)-.31,archDeck(t)+.51);
   if(i>3){
     const at=(a,h)=>outside(a,.359,h);
     run(at(x,-.642),at(t,-.642),.634,.496,grit,.032);
     if(i%2===0)beam(outside(x,.33,-.621),point(x,-3.917,-1.692),.239,stone);
   }
 }
 // A painted V opens into the narrow concrete nose between the two
 // lanes. Lift the markings only enough to clear the packed asphalt.
 const tip=(x,k,h=.023)=>{
   const left=bridgeZ(x)-4.239;
   return [x,archDeck(x)+.061+h,left+(ramp(x)+1.074-left)*k];
 };
 for(let i=0;i<9;i++){
   const a=407.27+i*1.37,c=a+1.37;
   for(const k of [0,1])run(tip(a,k),tip(c,k),.065,.009,trim);
   const x=c-.46;
   if(i)for(const k of [0,1])run(tip(x-.36,.5),tip(x,k),.076,.009,trim);
 }
 const at=(x,h=0)=>tip(x,.53,h);
 for(let i=0;i<4;i++){
   const a=416+i,t=a+1;
   run(at(a,.117),at(t,.117),.289,.294,grit);
   run(at(a,.265),at(t,.265),.303,.044,trim);
   beam(at(a,.261),at(a,.465),.083,seal);
   beam(at(a,.377),at(a,.468),.087,filament);
 }
 const [X,H,Z]=at(416);
 box(.574,.264,.36,seal,X,H+.115,Z);
 for(let i=0;i<3;i++)box(.083,.263,.371,copper,X-.19+.18*i,H+.121,Z).rotateZ(-.437);
 const [U,,V]=at(420);
 district.polygon([[[X-.28,Z-.185],[X-.28,Z+.185],[U,V+.152],[U,V-.152]]],H-.144,archDeck(U)+.459);
 // The paired overhead signs stand on a bolted steel truss, with a
 // separate frame and front light over each panel.
 const x=352.94;
 const a=(d,h,dx=0)=>point(x+dx,d,h);
 for(const u of [-.038,-5.095]){
   box(.41,.189,.286,stone,...a(u,.078));
   for(const dx of [-.117,.117]){
     beam(a(u,.077,dx),a(u,3.292,dx),.096,steel);
     beam(a(u,2.073,dx),a(u+(u< -4?.588:-.588),2.794,dx),.069,zinc);
     beam(a(-.038,3.241,dx),a(-5.095,3.241,dx),.077,steel);
     beam(a(-.038,2.793,dx),a(-5.095,2.793,dx),.071,steel);
   }
   for(const h of [.261,1.013,1.81,2.39,2.819,3.246])beam(a(u,h,-.18),a(u,h,.18),.081,steel);
 }
 for(let j=0;j<10;j++)beam(a(-.04-.505*j,j%2?2.796:3.244,.123),a(-.545-.505*j,j%2?3.244:2.796,.123),.046,zinc);
 for(const [u,w,name,subtitle] of [[-1.31,2.208,'↑  峡江路','Xiajiang Rd.'],[-3.713,2.31,'腾龙大道  ↗','Tenglong Ave.']]){
   const h=2.843;
   box(.097,.764,w+.061,seal,...a(u,h,-.184));
   panel(name,...a(u,h,-.244),w,.717,{angle:-Math.PI*.5,bg:'#125875',fg:'#eef2eb',subtitle});
   for(const k of [-.33,.33]){
     beam(a(u+w*k,h+.458,-.126),a(u+w*k,h+.458,-.459),.039,zinc);
     box(.094,.045,.317,lamp,...a(u+w*k,h+.41,-.42));
   }
 }
 // Cable trays, drainage and work lights on the eastern box girders.
 for(const side of [-1,1]){
   const anchors=[327.032,340,351,364,eastFork,383,393,402,412,eastJoint];
   for(let i=1;i<anchors.length;i++){
     const x=anchors[i-1],t=anchors[i];
     const p=(x,u,h)=>point(x,u*side,h);
     run(p(x,4.39,-.811),p(t,4.39,-.811),.116,.135,zinc);
     run(p(x,.675,-1.856),p(t,.675,-1.856),.171,.212,seal);
     run(p(x,.649,-1.982),p(t,.649,-1.982),.215,.084,steel);
     const n=Math.ceil((t-x)/4.71);
     for(let k=0;k<n;k++){
       const d=x+(t-x)*(k+.5)/n;
       beam(p(d,4.008,-.654),p(d,4.483,-.885),.065,steel);
       if(k%2)continue;
       box(.924,.102,.184,steel,...p(d,2.078,-2.087));
       box(.797,.039,.142,lamp,...p(d,2.078,-2.155));
     }
   }
 }
}

// Weiguo Rd bends twice under the approach. Keep a continuous toe
// beneath the bank and a short concrete kerb where the bank is low.
export function weiguo(road,{beam,mat,box,district}){
 const stone=mat('#777773'),dark=mat('#313338'),ivory=mat('#bcb7ad');
 const amber=mat('#e29920',{emissive:'#e3a034',emissiveIntensity:.41});
 const {lengths,points}=road.path;
 for(const sign of [-1,1]){
   let last;
   for(let i=1;i<points.length-1;i++){
     const s=lengths[i];
     if(s<189||s>249)continue;
     const [x,y,z]=points[i],a=points[i-1],c=points[i+1];
     const angle=Math.atan2(c[0]-a[0],c[2]-a[2]),dx=Math.cos(angle)*sign,dz=-Math.sin(angle)*sign;
     const p=(u,h)=>[x+dx*u,y+h,z+dz*u];
     const toe=p(1.371,0),lip=p(1.476,0);
     if(last){
       const connect=(u,h,w,m)=>beam(last(u,h),p(u,h),w,m);
       connect(1.421,-.095,.246,stone);
       connect(1.391,.071,.129,ivory);
       connect(1.401,.146,.074,dark);
       connect(1.388,.209,.087,ivory);
       connect(1.403,.261,.038,dark);
       district.polygon([[last(1.339,0),last(1.486,0),lip,toe].map(a=>[a[0],a[2]])],
           a[1]-.137,y+.306);
       box(.083,.077,.243,dark,...p(1.388,.307),angle);
       box(.092,.082,.093,amber,...p(1.388,.314),angle);
       if(i%3===0){
         // Slotted drains along the base of the slope.
         for(const off of [-.109,-.052,.005,.062,.119])
           box(.127,.015,.025,dark,x+dx*1.226-dz*off,y+.011,z+dz*1.226+dx*off,angle);
       }
     }
     last=p;
     if(sign<0&&s>=204&&s<237&&i%2===0){
       const q=u=>p(1.375,u);
       beam(q(.231),q(.936),.052,dark);
       box(.453,.392,.081,dark,...q(.928),angle-.357);
       // Clockwise in the approach direction, anticlockwise on
       // the way back. Both sides of a reflector have a painted face.
       const normal=angle-.357;
       for(const face of [-1,1]){
         const mark=(u,h)=>[q(0)[0]+Math.cos(normal)*u-Math.sin(normal)*.047*face,
           y+.928+h,q(0)[2]-Math.sin(normal)*u-Math.cos(normal)*.047*face];
         for(const side of [-1,1])beam(mark(.085,0),mark(-.09,side*.138),.066,amber);
       }
     }
   }
 }
}
