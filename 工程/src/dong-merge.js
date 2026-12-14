import {routes,dongJoint,dongStart} from './scenic-roads.js';
import {transportRoutes} from './transport.js';

// The two slip lanes rise separately from the Yuzhong end. Project
// their edges on the surveyed span and wrap the outside gallery around
// them. The splayed angles are different in the two directions.
export const splitEnd=309;
export function slipLine(road,plan,side){
 const {az,ax,line}=plan;
 const first=transportRoutes.find(r=>r.sourcewayId===(side<0?464099743:1414226581));
 const street=first.path.points.slice(),ramp=road.path.points.slice();
 if(side>0){street.reverse();ramp.reverse()}
 const rows=street.slice(0,-1).concat(ramp);
 const list=[];
 for(let j=0;j<rows.length;j++){
   const [x,y,z]=rows[j],a=rows[j-1]||rows[j],b=rows[j+1]||rows[j];
   // Follow the local normal even where the one-lane approach turns
   // through 40 degrees. Ease into the second lane over the joint.
   const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
   const nx=-dz/l,nz=dx/l;
   const w=.716+.609*Math.min(1,Math.max(0,(j-street.length+4)/3));
   let u=x+nx*side*w,v=z+nz*side*w;
   if(!j&&side<0){
     // Cut back to the edge of Jiefang East Road at the abutment.
     u=225.353;v=-134.397;
   }
   const o=(v-line(u))*ax;
   list.push({s:u+az*o,edge:o*side,h:y-plan.deck-(j===0&&side<0?.04:0),nx,nz});
 }
 const q=list.at(-1);
 list.push({s:(q.s+splitEnd)*.5,edge:2.819,h:.035},{s:splitEnd,edge:2.73,h:.031});
 return list;
}
export function slipPoint(plan,side,q,o,h=0){
 const [x,y,z]=plan.frame(q.s,side*q.edge,h+q.h+.041);
 return [x+(q.nx??-plan.az)*o,y,z+(q.nz??plan.ax)*o];
}

export function dongLandings({box,beam,district},shop,plan){
 const {run,red,plate,steel,zinc,copper,filament,grit,trim,fence}=shop;
 const {frame:p}=plan;
 const r=routes.crossing;
 // The uphill ramp sits well above this edge at the tunnel mouth.
 // Continue the kerb and box beam until the first truss panel.
 for(const side of [-1,1]){
   const off=side<0?2.727:3.83;
   const start=side<0?1385.44:1396.23;
   const point=(s,o,h)=>{
     const k=r.sample(s,-side*o);return [k.x,k.y+h,k.z];
   };
   const n=Math.ceil((dongJoint-start)/2.24);
   for(let i=0;i<n;i++){
     const a=start+(dongJoint-start)*i/n,b=start+(dongJoint-start)*(i+1)/n;
     const A=(s,h)=>point(s,off,h);
     run(A(a,.081),A(b,.081),.171,.222,grit,.045);
     run(A(a,.306),A(b,.306),.087,.087,steel,.052);
     beam(A(a,.128),A(a,.308),.043,zinc);
     if(side<0||i===n-1)run(A(a,-.134),A(b,-.134),.273,.31,plate,.046);
     if(i%3===0)run(A(a,.191),A(a+.442,.191),.187,.044,filament);
   }
   if(side>0){
     run(point(dongJoint,2.706,.068),point(dongJoint,off,.068),.172,.118,grit);
     run(point(dongJoint-1.54,3.309,-.052),point(dongJoint,3.309,-.052),1.249,.248,plate);
     run(point(dongJoint,2.706,.306),point(dongJoint,off,.306),.075,.087,steel);
   }
   const ramp=transportRoutes.find(r=>r.sourcewayId===(side<0?533423647:533423652));
   const list=slipLine(ramp,plan,side);
   const at=(q,o,h=0)=>slipPoint(plan,side,q,o,h);
   // Carry a continuous handrail around the outside. Cross frames
   // attach the edge girder to the stringers under the ramp.
   const gallery=list.map(q=>at(q,side*.615));
   district.path(gallery,1.278,true);
   for(let i=1;i<list.length;i++){
     const a=list[i-1],b=list[i];
     // shop.fence samples arbitrary chainages; here one bay is [0,1].
     const section=(k,o,h)=>{
       const A=at(a,o,h),B=at(b,o,h);
       return A.map((u,j)=>u+(B[j]-u)*k);
     };
     const rail=(o,h,w,H,m)=>run(at(a,side*o,h),at(b,side*o,h),w,H,m,.083);
     rail(.647,-.119,1.435,.241,grit);
     // Seal the wedge where the single lane widens, including just
     // below the flare of the sidewalk lining.
     if(i<8)rail(-.279,-.237,.835,.324,grit);
     if(i>1)rail(.029,.036,.134,.114,trim);
     rail(.237,.006,.093,.012,copper);
     rail(.963,-.26,.299,.229,red);
     rail(.963,-.363,.34,.064,plate);
     run(at(a,side*1.331,-.217),at(a,-side*.365,-.217),.221,.198,steel);
     beam(at(a,side*1.17,-.218),at(a,-side*.914,-.478),.134,red);
     const edge=i=>i===list.length-1?1.352:1.318;
     if(side<0&&a.s<278.2&&b.s>279.54){
       // The sill spans the skew gap beside the Yuzhong lift. Taper
       // both fascia beams to the level platform at mid-height.
       const joint=section(.5,side*1.593,-.139);
       for(const t of [0,1])run(section(t,side*1.217,-.176),joint,.352,.216,steel);
     }else fence(section,0,1,side,edge(i),0,i%6===2,2);
     if(i===1){
       run(at(a,side*1.32,-.124),at(a,0,-.124),.095,.243,steel);
       run(at(a,side*1.317,-.31),at(a,-side*.38,-.31),.381,.238,plate);
     }
     if(a.s>300){
       const taper=(q,o,h)=>p(q.s,side*(o+.5*(q.edge+2.621)),h);
       run(taper(a,0,-.043),taper(b,0,-.043),a.edge-2.381,.173,grit,.13);
     }
   }
   // The taper on the south side narrows for 20 m before the two
   // surfaces meet. Keep the nose out of both running lanes.
   const tip=side<0?286.43:277.16;
   const P=(s,o,h)=>p(s,side*o,h);
   const K=(s,h)=>P(s,2.752,h);
   const D=tip-dongStart;
   run(K(dongStart,.078),K(tip,.078),.154,.206,trim);
   run(K(dongStart,.347),K(tip,.347),.082,.076,steel);
   run(K(dongStart,.172),K(tip,.172),.17,.044,copper);
   for(let j=0;j<=Math.ceil(D/1.636);j++){
     const s=dongStart+D*j/Math.ceil(D/1.636);
     beam(K(s,.136),K(s,.349),.058,zinc);
   }
   run(K(tip-.339,.204),K(tip,.204),.215,.369,plate);
   for(const h of [.126,.229,.332])run(K(tip-.334,h),K(tip+.016,h),.231,.052,filament);
   if(side<0){
     for(let i=0;i<12;i++){
       const a=dongStart+D*i/12,b=dongStart+D*(i+1)/12;
       const edge=s=>Math.min(3.945,2.861+(tip-s)*.165);
       const mid=s=>(2.606+edge(s))*.5;
       run(P(a,mid(a),-.084),P(b,mid(b),-.084),edge(a)-2.483,.214,grit,.153);
       run(P(a,edge(a),.12),P(b,edge(b),.12),.138,.199,grit,.058);
       run(P(a,edge(a),.229),P(b,edge(b),.229),.114,.047,zinc,.059);
       if(i<9)run(P(a+.104,2.831,.03),P(b-.307,edge(b)-.14,.03),.113,.014,trim);
     }
   }
 }
}
