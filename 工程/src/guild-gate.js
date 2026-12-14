import * as T from 'three';
import {hallPoint as P,hallY,hallYaw as A} from './dong-plan.js';

// Scaled stage entrance on the mapped attraction point. Only solid pieces
// block the visitor. The upper gallery spans the walk under the beam.
export const gateRoofs=[
//   u,     v,   eave, width, depth
 [5.018,1.518,.65,1.886,.755],[-5.018,1.518,2.28,1.886,.755],
 [   0,  -.06,  2.75, 3.34, 1.823],
 [   0,    .6,  1.62, 3.77,  .982],
 [   0,  -.91,  1.62, 3.77,  .847],
 [-2.36,   .0,  1.58, 1.26, 1.106],
 [ 2.36,   .0,  1.58, 1.26, 1.106]
];
export function hallGate({box,mat,district,put,panel}){
 const ash=mat('#645d56'),ochre=mat('#cb8629'),
  dark=mat('#30292a'),red=mat('#842d1c'),brown=mat('#602e20'),black=mat('#272222'),
  jade=mat('#1a5755'),gold=mat('#ce9553',{metalness:.42}),tile=mat('#454445'),
  lamp=mat('#c73521',{emissive:'#e12303',emissiveIntensity:.77}),
  lit=mat('#eca447',{emissive:'#e7851c',emissiveIntensity:.689});
 const rect=(u,h,v,w,t,d,m)=>box(w,t,d,m,...P(u,h,v),A);
 const footprint=(L,R,low,high,a,b)=>{
   const points=[[L,a],[R,a],[R,b],[L,b]];
   district.polygon([points.map(([u,v])=>{const [x,,z]=P(u,0,v);return [x,z]})],hallY+low,hallY+high);
 };
 const post=new T.CylinderGeometry(1,1,1,10);
 const rod=(u,h,v,r,H,m)=>put(new T.Mesh(post,m),...P(u,h,v),0,A).scale.set(r,H,r);
 const lantern=new T.LatheGeometry([[.049,-.153],[.091,-.137],[.133,-.091],[.155,-.038],[.156,.04],[.135,.098],[.091,.139],[.055,.153]].map(q=>new T.Vector2(...q)),16);
 const coin=new T.TorusGeometry(.226,.017,5,22);
 function light(u,h,v){
   put(new T.Mesh(lantern,lamp),...P(u,h,v),0,A);
   rod(u,h+.235,v,.009,.166,black);
   for(const s of [-1,1]){
     rod(u,h+s*.154,v,.088,.033,gold);
     rod(u,h+s*.109,v,.124,.012,lit);
   }
   rod(u,h-.198,v,.021,.07,gold);
   rod(u,h-.266,v,.032,.093,red);
 }
 // Two grades of stone paving meet the noses of the eleven lower risers.
 for(const [from,to,level,n] of [[-2.47,3.29,0,12],[4.742,6.51,-.641,4]]){
   for(let j=0;j<n;j++){
     const v=from+(to-from)*(j+.5)/n;
     for(const s of [-1,1]){
       rect(s*1.054,level-.143,v,.874,.276,(to-from)/n-.008,ash);
       rect(s*1.594,level-.143,v,.204,.286,(to-from)/n-.007,tile);
     }
   }
   rect(0,level-.181,(to+from)/2,3.21,.311,to-from,ash);
 }
 footprint(-.743,.743,1.137,3.32,-1.037,1.028);
 rect(0,1.368,-.038,3.527,.468,1.821,brown);
 rect(0,2.202,-.06,3.278,1.08,1.766,dark);
 rect(0,2.714,-.06,3.376,.113,1.873,red);
 for(const s of [-1,1]){
   footprint(s*.718,s*2.968,-1.23,1.924,-.79,.793);
   footprint(s*.75,s*1.637,1.823,2.831,-.938,.841);
   // Stone feet and dark red timber door leaves, open towards the court.
   rect(s*1.853,.549,0,2.214,2.02,1.172,ochre);
   rect(s*1.816,-.261,0,2.27,1.079,1.206,ash);
   rect(s*1.829,.323,0,2.272,.126,1.23,dark);
   rect(s*.882,.582,-.043,.171,1.235,1.50,red);
   rect(s*.731,.596,0,.057,1.19,1.092,brown);
   for(let j=0;j<5;j++){
     rect(s*.697,.16+.198*j,-.097,.033,.022,.779,gold);
   }
   rect(s*.694,.573,0,.047,.099,.079,black);
   // Circular gilt reliefs with eight diamond petals.
   for(const dir of [-1,1]){
     const v=dir*.625,u=s*2.315,y=.892;
     put(new T.Mesh(coin,black),...P(u,y,v),0,A);
     for(let j=0;j<8;j++){
       const a=j*Math.PI/4;
       rect(u+Math.cos(a)*.124,y+Math.sin(a)*.124,v,.175,.059,.067,brown).rotateZ(a);
     }
     rect(u,y,v,.101,.101,.074,gold).rotateZ(.7854);
   }
   rect(s*2.887,.954,0,.148,1.265,1.23,red);
   rect(s*2.321,1.515,0,1.345,.172,1.292,black);
   for(let j=0;j<4;j++)rect(s*(1.937+j*.255),1.396,.636,.064,.162,.121,j%2?brown:jade);
   for(const v of [-.744,.744])for(const x of [.834,1.554]){
     const u=x*s;
     rod(u,.087,v,.147,.397,ash);rod(u,.243,v,.12,.117,dark);
     rod(u,.834,v,.083,1.145,red);rod(u,1.337,v,.096,.058,gold);
     rect(u,1.422,v,.184,.126,.214,brown);
     rect(u,1.491,v,.37,.067,.37,jade);
     rect(u,1.549,v,.552,.068,.51,brown);
   }
   // Short stone cheek and climbing yellow wall to each side of the entrance.
   function wing(u,h,v,U,H,V,cap){
     const a=P(s*u,h,v),b=P(s*U,H,V),dx=b[0]-a[0],dz=b[2]-a[2];
     const yaw=Math.atan2(-dz,dx),L=Math.hypot(dx,dz),mid=a.map((q,i)=>(q+b[i])*.5);
     let low=Infinity;
     for(let j=0;j<=6;j++)low=Math.min(low,district.soil.height(a[0]+j*dx/6,a[2]+j*dz/6));
     low-=.312;
     const W=.214,top=mid[1]+cap;
     const course=(height,t,d,m)=>box(L+.052,t,d,m,mid[0],height,mid[2],yaw);
     course((low+top)*.5,top-low,W,ochre);
     course((low+mid[1])*.5+.16,mid[1]-low+.338,W+.041,ash);
     course(top-.046,.11,.267,black);course(top+.033,.063,.351,tile);
     course(top+.114,.104,.198,dark);
     const foot=[[0,-1],[1,-1],[1,1],[0,1]].map(([t,k])=>[a[0]+dx*t-dz*k*W*.57/L,a[2]+dz*t+dx*k*W*.57/L]);
     district.polygon([foot],low,top+.112);
   }
   wing(2.938,0,.172,4.2,-s*.801,1.477,1.375);
   for(let j=1;j<4;j++){
     const f=i=>[4.2+1.63*i,-s*(.801+.449*i),1.477+.079*i];
     wing(...f(j),...f(j+1),1.423);
   }
   // Two narrow side openings where the uphill lanes meet the apron.
   // The outer jamb sits much lower than the threshold on the east slope.
   const h=s===1?-.718:.912,u=s*5.018,v=1.518;
   for(const k of [-1,1]){
     const q=u+k*.737,[X,,Z]=P(q,0,v);
     const foot=Math.min(h-.211,district.soil.height(X,Z)-hallY-.276);
     const H=h+1.237-foot;
     rect(q,foot+H*.5,v,.172,H,.244,red);
     rect(q,(foot+h+.149)*.5,v,.216,h+.149-foot,.295,ash);
     rect(q,h+.176,v,.185,.064,.268,dark);
     rect(q,h+1.115,v,.217,.067,.298,brown);
     rect(q,h+1.17,v,.304,.067,.357,jade);
     rect(q,h+1.217,v,.439,.043,.366,black);
     footprint(q-.093,q+.093,foot,h+1.276,v-.133,v+.133);
   }
   rect(u,h+1.273,v,1.762,.145,.439,brown);
   rect(u,h+1.355,v,1.903,.049,.502,black);
   rect(u,h+1.314,v,1.818,.017,.457,gold);
   for(const k of [-1,1]){
     rect(u,h+1.273,v+k*.224,.871,.112,.023,jade);
     for(let j=-2;j<=2;j++){
       rect(u+j*.17,h+1.271,v+k*.239,.062,.062,.014,gold).rotateZ(.7854);
     }
     if(s===1||k===1){
       light(u+k*.491,h+.931,v+k*.311);
       rect(u+k*.491,h+1.246,v+k*.263,.063,.051,.244,black);
     }
   }
   footprint(u-.871,u+.871,h+1.196,h+1.713,v-.286,v+.286);
   // Stone drum and bracketed lanterns with brass collars.
   rod(s*1.137,.167,1.362,.165,.521,ash);
   rod(s*1.137,.401,1.362,.181,.066,dark);
   rod(s*1.137,.462,1.362,.15,.063,ash);
   light(s*1.302,1.075,1.064);
   rect(s*1.302,1.395,.941,.044,.058,.445,black);
   for(const d of [-1,1]){
     const v=d>0?.84:-.959;
     if(s===1)rect(0,1.612,v,3.88,.089,.172,black);
     for(let j=0;j<4;j++){
       const u=s*(.211+j*.407);
       rect(u,2.212,v,.383,.733,.084,brown);
       rect(u,2.248,v+d*.041,.311,.509,.047,jade);
       rect(u,2.244,v+d*.073,.303,.054,.034,gold);
       for(let k=-1;k<=1;k++){
         rect(u+.087*k,2.244,v+d*.067,.019,.531,.03,black);
       }
       for(const k of [-1,1]){
         rect(u,2.243+.133*k,v+d*.067,.287,.021,.031,red);
         rect(u,2.243+.133*k,v+d*.094,.108,.103,.025,gold).rotateZ(Math.PI/4);
         rect(u,2.243+.133*k,v+d*.102,.066,.064,.031,brown).rotateZ(Math.PI/4);
       }
       rect(u,2.571,v+d*.05,.149,.112,.161,brown);
       rect(u,2.663,v+d*.099,.312,.063,.252,jade);
     }
   }
 }
 for(const d of [-1,1]){
   const v=d>0?.992:-1.059;
   for(const [h,w,t,m] of [[1.179,3.521,.099,black],[1.498,3.744,.11,red],[1.568,3.788,.031,gold]]){
     rect(0,h,v-d*.173,w,t,.321,m);
   }
   rect(0,1.397,v,1.567,.396,.076,black);
   rect(0,1.394,v+d*.043,1.465,.348,.029,gold);
   panel('湖廣會館',...P(0,1.392,v+d*.063),1.393,.307,
    {angle:A+(d>0?0:Math.PI),bg:'#39251b',fg:'#ffda76'});
 }
}
