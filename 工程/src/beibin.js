import * as T from 'three';
import {routes} from './scenic-roads.js';
import {terrainHeight} from './geography.js';
import {streetTrees} from './plantings.js';
import {gridPosition} from './grid-position.js';

// Original hillside infill. The lower edge follows the mapped kerb. The
// upper apron sits between two surveyed shop entrances on the 15-unit contour
// of the model. Renderers, pedestrians and route finding share the frame.
const road=routes.north,origin=road.sample(356.9),yaw=origin.heading-Math.PI*.5;
const base=origin.y+.078,deck=14.982,half=.937,start=3.692;
const {x,z,fx,fz}=origin;
export const gardenPoint=(u,d,y=deck)=>[x+fx*u-fz*d,y,z+fz*u+fx*d];
const at=gardenPoint;
const runs=[[start,base],[start+1.6,base+(deck-base)*16/49],
  [start+2.112,base+(deck-base)*16/49],[start+3.712,base+(deck-base)*32/49],
  [start+4.224,base+(deck-base)*32/49],[start+5.924,deck]];
export const gardenPath=[at(0,2.02,origin.y+.033),at(0,3.27,base),...runs.map(([d,h])=>at(0,d,h)),
   at(0,10.291),at(3.924,10.291)].map(([x,y,z])=>({x,y,z}));
export const gardenLook=yaw+Math.PI;

export function beibin({put,box,beam,mat,panel,district},shader){
 const edging=mat('#a49984'),tread=mat('#b9b5a9'),dark=mat('#373e3b'),metal=mat('#50504a');
 const brass=mat('#ae7439',{metalness:.42}),timber=mat('#875235'),leaf=mat('#385048');
 const lit=mat('#fde5ad',{emissive:'#ffb94f',emissiveIntensity:1.58});
 const sign=mat('#384c49'),soil=mat('#614e3c');
 const pos=[],mark=[],idx=[];
 function quad(a,b,c,d,l,r,paved=false){
   const i=pos.length/3,point=(p,u,h,t)=>{
     pos.push(...p);mark.push(Math.round(32*u),Math.round(64*h),paved?-256:Math.round(64*t));
   };
   point(a,l,0,b[1]-a[1]);point(b,l,b[1]-a[1],0);
   point(c,r,0,d[1]-c[1]);point(d,r,d[1]-c[1],0);
   idx.push(i,i+1,i+2,i+1,i+3,i+2);
 }
 const solid=(p,h,t)=>district.polygon([p.map(([x,y,z])=>[x,z])],h,t);
 const area=(a,b,d,e,h,t)=>solid([at(a,d),at(b,d),at(b,e),at(a,e)],h,t);
 const block=(u,d,h,w,v,l,m)=>box(w,v,l,m,...at(u,d,h),yaw);
 let seed=3838;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const crown=([x,y,z],r,h=r,w=r)=>streetTrees.push({x,y,z,rx:r,ry:h,rz:w});
 // A smooth collision ribbon lies half way through each individual riser.
 const spine=runs.map(([d,y])=>at(0,d,y));
 district.path([...spine,at(0,10.456)],2*half-.093,true);
 for(let i=1;i<runs.length;i++){
   const [d,y]=runs[i-1],[end,h]=runs[i],n=i%2===0?1:i===5?17:16;
   const stride=(end-d)/n,climb=(h-y)/n;
   for(let j=0;j<n;j++){
     const w=d+(j+.5)*stride,v=y+(j+1)*climb;
     block(0,w,v-.056,half*2,.11,stride+.002,i%2?tread:edging);
     if(n>1){
       block(0,w-stride*.5+.008,v,half*2-.095,.005,.019,j===0||j===n-1?brass:metal);
     }else{
       for(const s of [-1,1])block(0,w+.137*s,h,1.58,.004,.045,brass);
     }
   }
   for(const s of [-1,1]){
     const edge=half*s,t=s*(half-.014),p=(a,b)=>at(t,a,b);
     quad(at(edge,d,base-.54),at(edge,d,y+.066),at(edge,end,base-.54),at(edge,end,h+.066),d,end);
     beam(p(d,y-.097),p(end,h-.097),.192,edging);
     beam(p(d,y+.036),p(end,h+.036),.094,tread);
     beam(p(d,y+.378),p(end,h+.378),.037,timber);
     beam(p(d,y+.23),p(end,h+.23),.014,metal);
     beam(at(t*.958,d,y+.081),at(t*.958,end,h+.081),.015,lit);
     for(let j=0;j<(n>1?4:1);j++){
       const k=j/4;
       block(t,d+(end-d)*k,y+(h-y)*k+.192,.027,.356,.031,dark);
     }
     area(t-.056,t+.056,d,end,base-.61,h+.52);
   }
 }
 // Two flights of turned rail border the open notch on the street side.
 function rail(a,d,b,e){
   const n=Math.ceil(Math.hypot(b-a,e-d)/.83);
   for(let i=0;i<=n;i++)block(a+(b-a)*i/n,d+(e-d)*i/n,deck+.172,.036,.425,.041,metal);
   for(const h of [.132,.211,.303,.391])beam(at(a,d,deck+h),at(b,e,deck+h),h>.38?.038:.012,h>.38?timber:dark);
   beam(at(a,d,deck+.028),at(b,e,deck+.028),.106,edging);
   area(Math.min(a,b)-.045,Math.max(a,b)+.045,Math.min(d,e)-.045,Math.max(d,e)+.045,deck-.66,deck+.436);
 }
 function apron(a,b,d,e,drop){
   const f=at(a,d),g=at(b,d);
   const outline=[f,g,at(b,e),at(a,e)].map(([x,y,z])=>[x,z]);
   district.terrain(outline,deck,true);
   quad(f,at(a,e),g,at(b,e),a,b,true);
   quad(at(a,d,drop),f,at(b,d,drop),g,a,b);
   for(const u of [a,b])quad(at(u,d,drop),at(u,d),at(u,e,drop),at(u,e),d,e);
 }
 apron(-8.411,-half,8.768,12.788,13.44);
 apron(half,8.457,8.951,12.071,13.114);
 apron(-half,half,runs.at(-1)[0],12.274,14.835);
 for(const s of [-1,1]){
   const end=s<0?-8.35:8.36,d=s<0?8.811:8.994;
   rail(half*s,runs.at(-1)[0],half*s,d);rail(half*s,d,end,d);rail(end,d,end,s<0?12.5:11.05);
   // Clustered planters, small downlights and windbreaks shelter the terrace.
   for(const u of [2.542*s,5.368*s,7.582*s]){
     block(u,d+.351,deck+.096,1.38,.24,.418,metal);
     block(u,d+.351,deck+.229,1.398,.03,.451,brass);
     area(u-.693,u+.693,d+.15,d+.556,deck-.34,deck+.54);
     for(let i=-2;i<=2;i++)crown(at(u+i*.275,d+.348,deck+.255),.239,.148+.08*rand());
     for(const t of [-1,1])block(u+t*.555,d-.047,deck-.179,.228,.087,.082,lit);
   }
 }
 // A small shared courtyard connects the two storefronts.
 rail(-3.761,11.863,-.931,12.251);rail(-.931,12.251,.935,12.251);rail(.935,12.251,2.756,11.758);
 for(const s of [-1,1]){
   const u=s*1.587,d=11.586;
   block(u,d,deck+.146,.781,.296,.737,edging);
   block(u,d,deck+.288,.698,.028,.662,soil);
   block(u,d,deck+.819,.088,1.37,.092,timber);
   area(u-.392,u+.392,d-.366,d+.364,deck-.18,deck+.77);
   crown(at(u,d,deck+1.786),1.211,.956,1.083);
   crown(at(u-s*.535,d,deck+1.414),.665,.495,.628);
 }

 function post(u,d,h){
   block(u,d,h+.605,.049,1.246,.059,dark);
   block(u,d,h+1.134,.143,.272,.159,lit);
   for(const i of [-1,1])block(u,d,h+1.134+.141*i,.186,.036,.208,metal);
   block(u,d,h+.059,.142,.187,.144,dark);
 }
 for(const s of [-1,1]){
   post(half*s,3.897,base+.161);
   post(half*s,8.976,deck-.027);
   post(s*7.16,s<0?8.83:9.006,deck);
 }
 // Small signs are typeset into the same mask atlas as Hongya Cave.
 const name=(txt,sub,u,h,d,w,v,s)=>{
   block(u,d,h,w+.081,v+.09,.059,sign);
   panel(txt,...at(u,d-.034,h),w,v,{subtitle:sub,bg:'#123735',fg:'#ffeccd',angle:yaw+Math.PI});
   block(u,d-.043,h+v*.5+.024,w+.068,.016,.058,lit);
   if(s)for(const i of [-1,1])block(u+w*.401*i,d+.015,h-.481,.043,.959,.05,dark);
 };
 name('北滨二路','BEIBIN 2ND RD',-1.952,base+1.162,4.32,1.504,.422,true);
 name('拾阶花园','HILLSIDE GARDEN',3.898,deck+.288,8.9,2.514,.435,false);
 // Where the pavement almost touches a shop, turn its stairs parallel
 // to the street. Leave a level bay at both ends for turning the corner.
 function stoop(station,end,level,back){
   const q=road.sample(station),h=q.y+.067,lo=h-.53,run=end-1.44;
   const p=(s,d,y=level)=>[q.x+s*q.fx-d*q.fz,y,q.z+s*q.fz+d*q.fx];
   const space=(a,b,c,d)=>[p(a,c),p(b,c),p(b,d),p(a,d)];
   const surface=(a,b,c,d,y)=>{
     const ring=space(a,b,c,d).map(([x,y,z])=>[x,z]);
     district.terrain(ring,y,true);quad(p(a,c,y),p(a,d,y),p(b,c,y),p(b,d,y),a,b,true);
   };
   const face=(s,d,r,t,y=level,m=y)=>quad(p(s,d,lo),p(s,d,y),p(r,t,lo),p(r,t,m),s+d,r+t);
   const handrail=(a,d,b,e,y=level,m=y)=>{
     const n=Math.ceil(Math.hypot(b-a,e-d)/.624);
     for(let i=0;i<=n;i++){
       const k=i/n,u=a+(b-a)*k,v=d+(e-d)*k,t=y+(m-y)*k;
       beam(p(u,v,t-.056),p(u,v,t+.376),.024,dark);
     }
     for(const h of [.146,.259,.382])beam(p(a,d,y+h),p(b,e,m+h),h>.3?.032:.012,h>.3?brass:dark);
     beam(p(a,d,y),p(b,e,m),.091,edging);
     beam(p(a,d,y+.069),p(b,e,m+.069),.016,lit);
     solid(space(Math.min(a,b)-.03,Math.max(a,b)+.03,Math.min(d,e)-.03,Math.max(d,e)+.03),lo,Math.max(y,m)+.51);
   };
   const start=.987,front=3.897,edge=5.074,center=(front+edge)*.5;
   const count=Math.round((level-h)/.058),a=Math.floor(count/2),gap=.423,dt=(run-start-gap)/count,dh=(level-h)/count;
   surface(.07,start,3.644,edge,h);
   face(.07,edge,.07,3.64,h);face(.07,edge,start,edge,h);
   handrail(.091,edge,start,edge,h);
   handrail(.083,3.809,.083,edge,h);
   let u=start,v=h;const spine=[p(.105,center,h),p(u,center,h)];
   for(const n of [a,0,count-a]){
     const w=n?dt:gap,z=n?dh:0;
     for(let j=0;j<Math.max(1,n);j++){
        box(edge-front,.142,w+.003,n?tread:edging,...p(u+(j+.5)*w,center,v+(j+1)*z-.07),q.heading);
     }
     const b=u+w*Math.max(1,n),m=v+z*n;
     face(u,front,b,front,v,m);face(u,edge,b,edge,v,m);
     handrail(u,front,b,front,v,m);handrail(u,edge,b,edge,v,m);
     u=b;v=m;spine.push(p(b,center,m));
   }
   spine.push(p(run+.85,center));
   district.path(spine,edge-front-.065,true);
   surface(run,end,front,edge,level);surface(.071,end,edge,back,level);
   face(run,front,end,front);face(end,front,end,back);face(.071,edge,.071,back);face(.071,edge,run,edge);
   handrail(run,front,end,front);handrail(end,front,end,back);handrail(.071,edge,.071,back);
   // Planting strip along the upper landing and a short downlight.
   const left=.20,right=run-.076;
   beam(p(left,edge+.141,level+.075),p(right,edge+.141,level+.075),.245,soil);
   handrail(.08,edge+.072,run,edge+.072);
   for(let i=left;i<right;i+=.265)crown(p(i,edge+.116,level+.206),.212,.137+.104*rand());
   beam(p(run+.262,front-.039,level-.236),p(end-.262,front-.039,level-.236),.062,lit);
   for(const k of [.08,end]){
     const d=k===end?front:edge;
     beam(p(k,d),p(k,d,level+.872),.049,dark);
     box(.102,.233,.123,lit,...p(k,d,level+.83),q.heading);
     box(.161,.035,.169,metal,...p(k,d,level+.959),q.heading);
   }
 }
 stoop(375.45,6.448,13.124,7.731);
 stoop(395.35,5.307,12.013,7.832);
 stoop(404.526,6.438,11.88,7.28);

 function bed(a,b,d,depth){
   let prev;
   const n=Math.ceil((b-a)/2.68);
   for(let i=0;i<=n;i++){
     const s=a+(b-a)*i/n,q=road.sample(s),f=road.sample(s,-d),g=road.sample(s,-d-depth);
     const foot=q.y-.34,cap=Math.max(q.y+.361,terrainHeight(g.x,g.z)+.176,terrainHeight(f.x,f.z)+.312);
     const A=[f.x,foot,f.z],B=[f.x,cap,f.z],C=[g.x,cap,g.z],D=[g.x,foot,g.z];
     if(!i||i===n){
       quad(A,B,D,C,0,depth);beam(B,C,.114,edging);
     }
     if(i){
       const [a0,b0,c0,d0,r]=prev;
       quad(a0,b0,A,B,r,s);quad(b0,c0,B,C,r,s,true);
       quad(d0,c0,D,C,r,s);beam(b0,B,.142,edging);
       solid([a0,A,D,d0],Math.min(a0[1],foot),Math.max(b0[1],cap)+.28);
       const plant=(u,v,y)=>[0,1,2].map(j=>((1-v)*b0[j]+v*c0[j])*(1-u)+((1-v)*B[j]+v*C[j])*u+(j===1?y:0));
       for(let k=0;k<5;k++){
         const u=(k+.41)/5,v=.226+rand()*.421,r=.339+.203*rand();
         crown(plant(u,v,.125),r,.185+rand()*.297,r*1.225);
       }
       if(depth>1.04&&i%3===1&&Math.abs(s-356.9)>3.8){
         const h=1.13+rand()*.815,r=.745+rand()*.457;
         beam(plant(.54,.715,-.109),plant(.54,.715,h),.089,timber);
         beam(plant(.54,.715,h*.41),plant(.69,.673,h-.16),.054,timber);
         crown(plant(.57,.704,h),r,.797*r,1.117*r);
       }
       if(i%2){
         const lo=plant(.237,-.059,-.176),hi=plant(.508,-.059,-.176);
         beam(lo,hi,.078,dark);
         beam(plant(.264,-.082,-.188),plant(.48,-.082,-.188),.039,lit);
       }
     }
     prev=[A,B,C,D,s];
   }
 }
 for(const [a,b,m] of [[289.4,333.86,1.93],[347.79,355.783,2.433],[358.022,375.26,2.419],[382.24,388.3,2.151],[393.16,395.208,1.522],[400.886,404.35,1.669],[411.44,425.581,1.989],[438.22,465.35,1.983]])bed(a,b,3.88,m);
 const g=new T.BufferGeometry();
 const {center,scale}=gridPosition(g,pos,256);
 g.setAttribute('cut',new T.Int16BufferAttribute(mark,3));g.setIndex(idx);
 const draws=put(new T.Mesh(g,shader),...center);draws.scale.setScalar(scale);
 draws.userData.noMerge=true;
}
