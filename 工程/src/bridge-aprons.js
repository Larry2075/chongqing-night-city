import {routes} from './scenic-roads.js';

// Stations at the ends of the straight sidewalks. The deck still
// carries the traffic lanes up to each skew abutment.
export const longmenJoint=557.864;
export const qianJoint=side=>side<0?35.2:25.84;
function section(point,w){
 return {at:point,w,mid:point(w*.5,0)};
}
export function corners(plan,east,side){
 const p=plan.frame,rows=[];
 const q=(s,o=2.73,w=1.05,h=.072)=>
   rows.push(section((d,y)=>p(s,side*(o+d),h+y),w));
 const street=(r,s,width,sign,top)=>{
   const {x,y,z,fx,fz}=r.sample(s,sign*(r.widthAt(s)*.5+.014));
   rows.push(section((d,h)=>[x+fz*d*sign,y+top+h,z-fx*d*sign],width));
 };
 if(east){
   q(longmenJoint,2.73,1.352);
   // Ease from the steelwork onto the first paved row of Longmen Rd.
   for(let i=1;i<=5;i++){
     const t=i*.2;
     street(routes.longmen,6.134*t,1.352-.539*t,-side,.037+.04*t);
   }
 }else if(side<0){
   // Up-ramp on the east: start in the open, clear of the tunnel arch.
   for(let j=0;j<=13;j++)street(routes.qianUp,66.11+1.86*j,1.05,1,j?.041:.021);
   q(33.4,2.773);q(qianJoint(side));
 }else{
   // West exit through the bend towards Hongya. The first regular
   // paving section is cut off short on the inside of this turn.
   for(let j=4;j>=1;j--)street(routes.cangbai,1.52*j+.044,.813+(4-j)*.052,1,.077-.009*j*(4-j));
   q(22.846,2.806,1.01,.084);q(qianJoint(side));
 }
 return rows;
}
function border({district,beam},shop,rows){
 const {fence,run,red,steel,stone,copper,grit,trim,plate}=shop;
 // One ruled segment per pair of adjacent normals. Support and parapet
 // share precisely the same terminal points, even at a change in width.
 for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],w=(a.w+b.w)*.5;
   const strip=(t,h,d,H,m,lap=.105)=>run(a.at(a.w*t,h),b.at(b.w*t,h),d,H,m,lap);
   strip(.5,-.138,w+.136,.273,grit,.266);
   strip(.017,.026,.13,.125,trim);
   strip(.185,.005,.097,.014,copper);
   strip(.84,-.297,.375,.221,red);
   strip(.84,-.369,.461,.061,plate);
   run(a.at(-.41,-.218),a.at(a.w,-.218),.161,.171,steel);
   beam(a.at(-.39,-.275),a.at(a.w*.79,-.362),.104,red);
   const rim=(k,o,h)=>{
     const x=a.at(a.w+o,h),y=b.at(b.w+o,h);
     return x.map((v,j)=>v+(y[j]-v)*k);
   };
   fence(rim,0,1,1,0,0,rows.length>11&&i%6===3,2);
   if(i%2)run(a.at(.12,.005),a.at(a.w-.072,.005),.019,.009,stone);
   district.path([a.mid,b.mid],w-.018,true);
 }
}
export function approaches(kit,shop,plan,east,start){
 const {run,plate,grit,steel,zinc,copper,trim,filament}=shop;
 const {frame:p}=plan;
 for(const side of [-1,1]){
   const rows=corners(plan,east,side);
   border(kit,shop,rows);
   if(east){
     // Carry the outer rail through to the first highway guardrail.
     const a=rows.at(-1),r=routes.longmen,s=6.743;
     const end=r.sample(s,-side*(r.widthAt(s)*.5+.776));
     for(const h of [.064,.194,.356])kit.beam(a.at(a.w,h),[end.x,end.y+.037+h,end.z],h<.1?.097:.048,steel);
     kit.beam(a.at(a.w,.023),a.at(a.w,.474),.048,zinc);
     continue;
   }
   const K=(s,o,h)=>p(s,side*o,h);
   // The parallel rails end before the junctions: neither the old
   // fixed-width pavement nor its lamp posts may cross an entry lane.
   const nose=side<0?23.258:14.439;
   run(K(start,2.748,.119),K(nose,2.748,.119),.167,.201,grit);
   run(K(start,2.748,.292),K(nose,2.748,.292),.086,.084,steel);
   run(K(start,2.748,.176),K(nose,2.748,.176),.182,.037,copper);
   const count=Math.ceil((nose-start)/1.52);
   for(let j=0;j<=count;j++){
     const s=start+(nose-start)*j/count;
     kit.beam(K(s,2.748,.091),K(s,2.748,.306),.049,zinc);
   }
   run(K(nose-.242,2.748,.193),K(nose+.04,2.748,.193),.263,.338,plate);
   for(const h of [.118,.258])run(K(nose-.266,2.748,h),K(nose+.061,2.748,h),.284,.046,filament);
   if(side>0)continue;
   // A filled gore and tapered white hatching below the joining lane.
   const width=s=>.144+(nose-s)*.118;
   for(let j=0;j<10;j++){
     const a=start+(nose-start)*j*.1,b=start+(nose-start)*(j+1)*.1;
     const mid=s=>K(s,2.667+width(s)*.5,-.113);
     run(mid(a),mid(b),width(a)+.22,.291,grit,.206);
     if(j<8)run(K(a,2.86,.046),K(b-.219,2.628+width(b),.046),.104,.014,trim);
   }
 }
}
