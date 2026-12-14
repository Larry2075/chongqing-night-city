import * as T from 'three';
import {levels} from '../data/site-survey.js';
import {grove} from './plantings.js';
import {packedNormals} from './surface-normals.js';

// Inferred garden access between the surveyed river trail and the terrace.
// Each station is a section perpendicular to the Z axis. Its exact corners
// are shared by the walk surface, side beams, barriers and floor queries.
const start=252,end=269.86,run=end-start,n=32;
const grade=levels.bankRoad,landing=8.829,apron=253.642,lip=277.426;
const field=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
function section(z){
 const t=field((z-252.62)/15.241);
 return {x:99.38-7.38*t,z,y:grade+.005+(landing-grade-.005)*Math.max(0,(z-apron)/(end-apron)),
   w:1.282+.143*Math.sin(t*Math.PI)+1.518*field((z-266.77)/3.09)};
}
export function gardenAccess(x,z){
 return z>=250.91&&z<=278.61&&x>87.11&&x<103.06&&
   Math.abs(x-section(z).x)<(z>265.26?4.82:3.444);
}
export const firstGrade=(soil,x)=>(soil.height(x,278)??10.7)+.012;
export const theatreWalk=[
 ...[253.775,255.1,257,259,261,263,265,266.98,end].map(z=>{const {x,y}=section(z);return {x,y,z};}),
 {x:92.884,y:9.448,z:272.459},{x:93.165,y:10.052,z:275.187},{x:93.165,y:10.661,z:277.667},
 {x:93.165,y:10.644,z:278},{x:93.165,y:13.8,z:281.8},{x:93.165,y:13.8,z:282.589},
 {x:94.8,y:13.8,z:282.589},{x:98.585,y:15.72,z:282.589},{x:102.3,y:17.64,z:282.589},
 {x:103.693,y:17.64,z:282.589},
 {x:103.693,y:17.64,z:285.79},{x:87,y:17.64,z:285.79}
];

export function theatreApproach({put,mat,box,beam,district,panel,floor,stone,cap,steel,frame,dark,light}){
 const soil=district.soil;
 const wood=mat('#896149'),sun=mat('#f3cc8e',{emissive:'#ffb464',emissiveIntensity:.82});
 const lipMetal=mat('#b4aea0',{metalness:.583}),plinth=mat('#7e7e79');
 const paint=mat('#e8e2d5',{roughness:.61}),alu=mat('#465d69',{metalness:.32});
 const coords=[],uv=[],idx=[];
 const plan=([x,y,z])=>[x,z];
 const post=(a,x,h=0)=>[a.x+x,a.y+h,a.z];
 const row=(a,d=0,m=0)=>post(a,d*(a.w-m));
 const span=(a,b,u,v,f=0)=>[plan(row(a,u,f)),plan(row(b,u,f)),plan(row(b,v,f)),plan(row(a,v,f))];
 const solid=(a,b,h0,h1,w=0)=>district.polygon([span(a,b,-1,1,w)],h0,h1);
 const piers=[];
 let prior=section(start);
 for(let i=0;i<=n;i++){
   const a=prior,b=section(start+i*run/n);
   const j=coords.length/3;
   // One shaded, tiled slab with actual side and lower faces.
   for(const [d,y] of [[-1,0],[1,0],[1,-.239],[-1,-.239],[-1,0]]){
     coords.push(...post(b,d*b.w,y));uv.push(b.x+b.w*d+y,b.z+y*2.072);
   }
   if(i===0)continue;
   for(let k=j;k<j+4;k++)idx.push(k-5,k,k+1,k-5,k+1,k-4);
   const z0=a.z,z1=b.z,dy=b.y-a.y;
   // At a shallow abutment the soil is just below the paving. Replace
   // it there only and keep the lower level available in the open span.
   district.terrain(span(a,b,-1,1),(x,z)=>a.y+dy*(z-z0)/(z1-z0),i<=8||i>=27,true);
   solid(a,b,a.y-.238,a.y-.036);
   const yaw=Math.atan2(b.x-a.x,z1-z0);
   for(const k of [-1,1]){
     const at=(p,y,m=.076)=>post(p,k*(p.w-m),y);
     const edge=(y,m,w,mat)=>beam(at(a,y,m),at(b,y,m),w,mat);
     // Leave the upstream ramp and the pier route open from both sides.
     if(i>3){
       edge(.023,.072,.123,cap);edge(.363,.077,.021,lipMetal);
       edge(.424,.077,.048,wood);edge(.173,.077,.019,alu);edge(.261,.077,.017,alu);
       for(const q of i===n?[a,b]:[a])box(.032,.403,.041,frame,...at(q,.215),yaw);
       if(i%5===0){
         box(.071,.395,.089,alu,...at(a,.209),yaw);
         box(.089,.082,.106,sun,...at(a,.288),yaw);
       }
       district.polygon([[plan(at(a,0,.016)),plan(at(b,0,.016)),plan(at(b,0,.142)),plan(at(a,0,.142))]],a.y-.062,b.y+.466);
     }
     edge(-.168,.025,.141,paint);
     edge(-.235,.046,.028,sun);
     edge(-.327,.382,.272,alu);
     edge(-.462,.381,.102,lipMetal);
     if(i%2===0)beam(at(a,.003,.194),at(a,.003,a.w-.742),.014,steel);
     edge(.001,.52,.029,steel);
   }
   if(i%3===0)beam(post(b,.37-b.w,-.316),post(b,b.w-.37,-.316),.127,alu);
   if([5,13,21,29].includes(i))piers.push(b);
   prior=b;
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setIndex(idx);packedNormals(mesh);
 put(new T.Mesh(mesh,floor),0,0,0);
 // Flared, anchored piers. A support foot always extends beneath the
 // lowest of its four soil samples, even on the steep apron.
 for(const a of piers){
   const {x,y,z,w}=a;
   const bottom=Math.min(...[-.772,.772].flatMap(u=>[-.496,.496].map(v=>soil.height(x+u,z+v))))-.228;
   const high=y-.461;
   box(1.497,.411,.89,plinth,x,bottom+.172,z);
   if(high>bottom){
     box(.713,high-bottom,.591,plinth,x,(bottom+high)/2,z);
     district.block(x,z,.721,.609,bottom,high+.196);
     for(const k of [-1,1]){
       beam(post(a,.197*k,Math.max(bottom-y,-1.528)),post(a,(w-.377)*k,-.532),.222,paint);
       box(.438,.15,.464,frame,...post(a,(w-.377)*k,-.473));
     }
   }
   box((w-.139)*2,.19,.473,plinth,...post(a,0,-.611));
 }
 // Encased abutments tie both ends into the bank.
 for(const [a,b,h] of [[section(252.15),section(254.786),5.063],[section(267.46),section(end),6.294]]){
   const height=a.y-.112-h;
   const ring=span(a,b,-1,1,.167);
   const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)));
   const abut=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:1});
   put(new T.Mesh(abut,stone),0,h,0,-Math.PI/2);
   district.polygon([ring],h,a.y-.113);
 }
 // The first stair and last landing have a common crossfall. Sampling the
 // two edges here also makes the last paving strip match the slope.
 const outer=2.8;
 const left=firstGrade(soil,92-outer),right=firstGrade(soil,92+outer);
 const finish=x=>left+(right-left)*(x+outer-92)/(2*outer);
 const cuts=[];
 for(let j=0;j<3;j++){
   const delta=((lip-end)-2*.694)/3,base=end+j*(delta+.694);
   for(let i=1;i<=11;i++)cuts.push([base+delta*(i-1)/11,base+delta*i/11,(11*j+i)/33]);
   if(j<2)cuts.push([base+delta,base+delta+.694,(j+1)/3]);
 }
 cuts.push([lip,278,1]);
 function height(x,t){return landing+(finish(x)-landing)*t;}
 for(const [a,b,t] of cuts){
   const y=height(92,t),H=y-6.557;
   const roll=Math.atan((height(94.8,t)-height(89.2,t))/5.6);
   const step=(z,dy,w,h,d,m)=>{
      box(w,h,d,m,92+Math.sin(roll)*h*.5,y+dy-Math.cos(roll)*h*.5,z).rotateZ(roll);
      if(dy>0)district.treads.banked(92,y+dy,z,w*Math.cos(roll),d,Math.tan(roll));
   };
   step((a+b)/2,-.029,5.617,H,b-a+.005,plinth);
   step((a+b)/2,.004,5.638,.052,b-a+.006,cap);
   step(a+.018,.009,5.342,.013,.028,b-a>.33?sun:dark);
 }
 const ring=[[89.2,end],[94.8,end],[94.8,278],[89.2,278]];
 district.terrain(ring,(x,z)=>{
    let i=0;
    while(i<cuts.length-1&&cuts[i][1]<=z)i++;
    return height(x,cuts[i][2]);
 },true);
 // The solid volume under each short flight follows its lowest tread.
 for(let j=0;j<=2;j++){
   const a=cuts[j*12][0],b=j===2?278:cuts[j*12+11][1];
   district.block(92,(a+b)/2,5.61,b-a,6.52,height(94.8,j/3)-.059);
 }
 for(const k of [-1,1]){
   const x=92+2.723*k;
   for(let j=0;j<3;j++){
     const z=cuts[j*12][0],a=cuts[j*12+10][1],b=j<2?cuts[j*12+11][1]:278;
     const y=height(x,j/3),high=height(x,(j+1)/3);
     for(const [h,w,m] of [[.076,.14,lipMetal],[.131,.024,sun],[.245,.02,steel],[.423,.041,wood]]){
       beam([x,y+h,z],[x,high+h,a],w,m);
       beam([x,high+h,a],[x,high+h,b],w,m);
     }
     for(let i=0;i<5;i++)box(.034,.384,.039,alu,x,y+.217+(high-y)*i/4,z+(a-z)*i/4);
     district.block(x,(z+b)/2,.141,b-z,6.54,high+.461);
     const X=x+k*.835,Z=(z+b)/2,W=1.388,D=b-z-.133;
     const bottom=y-1.91;
     box(W,high+.149-bottom,D,plinth,X,(bottom+high+.149)/2,Z);
     box(W+.083,.079,D+.058,cap,X,high+.183,Z);
     box(W-.146,.088,D-.182,mat('#495c31'),X,high+.24,Z);
     for(let row=0;row<2;row++)for(let i=0;i<6;i++){
       const phase=Math.sin(x+j*17+i*2.4+row*54);
       grove(X+(row?.267:-.267)+phase*.081,high+.348,Z+(i-2.5)*D/6,.37,.275+.11*phase,.399);
     }
     if(j!==1){
       const t=X-.377*k;
       box(.114,.736,.114,alu,t,high+.512,Z);
       box(.191,.23,.188,light,t,high+.968,Z);
       box(.239,.044,.24,frame,t,high+1.099,Z);
     }
     district.block(X,Z,W,D,bottom,high+.695);
   }
 }
 // Wayfinding is on the plaza-facing shoulder, outside the handrails.
 for(const [x,z,y,w,capt,en] of [[101.873,254.012,grade,2.343,'大剧院  ↑','GRAND  THEATRE'],[88.506,276.872,finish(89.905)+.359,1.342,'江滩  ↓','RIVERSIDE']]){
   const a=x>100?Math.PI:0;
   const ground=x>100?Math.min(soil.height(x-.834,z),soil.height(x+.834,z),grade):y-.86;
   const t=x>100?.42:.31;
   for(const v of [-.327,.327]){
     const X=x+w*v;
     box(.062,y+1.014-ground+.15,.062,steel,X,(y+1.014+ground-.15)/2,z);
     district.block(X,z,.079,.079,ground-.235,y+1.185);
   }
   box(w+.061,t+.038,.107,frame,x,y+.904,z);
   panel(capt,x,y+.904,z+Math.cos(a)*.061,w,t,{angle:a,bg:'#1e3644',fg:'#ffedc6',subtitle:en});
 }
}
