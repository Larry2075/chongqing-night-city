import {routes} from '../src/scenic-roads.js';
import {fuxing,roadCrossing,court,courtLocal,parkEntry,terrace,runBase,parkRadius,lanePoint,circuit,trackRadius,plazaLevel} from '../src/fuxing-plan.js';
import {dongWest,dongEast,hallPoint,hallY,hallCoords,hallApproach,wallPaths,wallEast,wallWest} from '../src/dong-plan.js';

// Seed both shoulders so a long TIN facet never bridges the steps.
// The top of the underpass is a separate motor road. Only cut the soil.
function each(visit){
 for(const path of [dongEast,dongWest,fuxing,parkEntry,hallApproach,...wallPaths]){
   const n=path===dongWest?25:path.length;
   for(let i=1;i<n;i++){
     if(path===fuxing&&roadCrossing(i))continue;
     const [x,y,z]=path[i-1],[X,Y,Z]=path[i];
     const l=Math.hypot(X-x,Z-z),dx=(X-x)/l,dz=(Z-z)/l;
     visit({x,z,y,l,dx,dz,dy:(Y-y)/l,w:path===dongWest&&i===10?.854:.691});
   }
 }
}
export function seedDong(add){
 for(let s=1347;s<1491;s+=1.26)for(const u of [3.663,4.512,6.71,8.782,11.768,14.22]){
   const a=routes.peninsula.sample(s,u);add(a.x,a.z);
 }
 for(const v of [-3.61,-2.01,-1.12,-.76,0,1.21,2.04,3.32,4.6,5.07,6.65]){
   for(const u of [-3.911,-2.438,-1.293,-.74,.74,1.293,2.438,3.911]){
     const [x,,z]=hallPoint(u,0,v);add(x,z);
   }
 }
 for(let j=0;j<72;j++)for(const off of [-1.75,-.856,.856,1.75,3.53]){
   const [x,,z]=lanePoint(circuit*j/72,off);add(x,z);
 }
 for(let v=-4.5;v<=5;v+=.934)for(const u of [-5.33,-4.773,-3,0,3,4.75,5.24,7.23,9.39,11.22,12]){
   const [x,,z]=court(u,v);add(x,z);
 }
 for(const z of [913.3,913.77,914.1,915.4,917.01,918.45,918.76,919.23]){
   for(const x of [243,244.73,245.12,246.543,247.98,249.294,249.59,250.178])add(x,z);
 }

 each(({x,z,l,dx,dz,w})=>{
    const n=Math.ceil(l/.582);
    for(let j=0;j<=n;j++){
      const u=j*l/n;
      for(const f of [-1.69,-1,0,1,1.69]){
        add(x+u*dx-w*f*dz,z+u*dz+w*f*dx);
      }
    }
 });
}
// Set a narrow foot of green between the river street and the city
// wall. At the crest the path owns the walkable surface. At its toe
// the lower pavement and the ramp foundations must stay independent.
function cityWall(p){
 const {x,z}=p;
 if(x<246||x>335||z< -260||z> -118)return;
 const street=routes.peninsula,s=street.nearest(x,z,1328,1504),q=street.sample(s);
 const u=(x-q.x)*q.fz-(z-q.z)*q.fx;
 if(u<3.31||u>18||s<1347||s>1491)return;
 const fade=(t,w=1)=>Math.min(1,Math.max(0,t/w));
 const blend=Math.min(fade(s-1347,6),fade(1491-s,9),fade(17-u,5),fade(u-3.51,.825));
 if(!blend)return;
 const crest=s<1383?11.31:s<1392?13.21:s<1426?10.75:11.42;
 p.c=Math.max(p.c,Math.round(15*blend*fade(crest-u,2.63)));
 // One short stretch of road is on fill. Transition back to the
 // original surface before reaching the East Gate and the ramp bent.
 if(s<1384){
   const g=Math.min(fade(s-1347,3.26),fade(1384-s,3.9),fade(8.31-u,3.72));
   p.y=Math.round(128*(p.y+g*Math.max(0,q.y-.16+.126*(u-3.67)-p.y)))/128;
   return;
 }
 if(s>1424||s<1390||u<3.71)return;
 const edge=s<1411?wallEast:wallWest;
 let distance=1e6,signed;
 for(let i=1;i<=(s<1411?3:7);i++){
   const [a,,b]=edge[i-1],[X,,Z]=edge[i];
   const dx=X-a,dz=Z-b,k=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
   const h=Math.hypot(x-a-k*dx,z-b-k*dz);
   if(h<distance){
     distance=h;
     signed=(s<1411?1:-1)*(dz*(x-a)-dx*(z-b))/Math.hypot(dx,dz);
   }
 }
 const t=Math.min(fade(signed+.223,.78),fade(s-1390,9),fade(1424-s,4),blend);
 const toe=q.y+.058+.092*(u-3.65);
 p.y=Math.round((p.y+t*Math.min(0,toe-p.y))*128)/128;
}

export function shapeDong(vertices){
 for(const p of vertices)cityWall(p);
 for(const p of vertices){
   const {x,z}=p;
   if(x<191||x>252||z<898||z>956)continue;
   const lerp=(to,k)=>{p.y=Math.round((p.y+(to-p.y)*Math.max(0,Math.min(1,k)))*128)/128;};
   if(x<235&&z>899.5){
     const r=parkRadius(x,z);
     const k=Math.min(1,(x-193.6)*.62,(z-899.8)*.44,(235-x)*.44,(954-z)*.37);
     p.c=Math.max(p.c,Math.round(14*Math.max(0,k)));
     lerp(runBase(x,z)-.029,(trackRadius+3.44-r)*.63);
     const [u,v]=courtLocal(x,z);
     const edge=Math.max(-4.79-u,u-4.84,-3.33-v,v-4.262);
     lerp(terrace-.077,(1.616-edge)*.678);
     if(u>4.65)lerp(terrace-.08+.13*(u-4.65),
        Math.min(u-4.65,(12.566-u)*.736,(3.987-Math.abs(v))*.71));
   }
   if(x>241&&z<921){
     const r=Math.max(244.813-x,x-249.41,913.68-z,z-918.5);
     lerp(plazaLevel-.131,(.875-r)*1.12);
   }
 }

 for(const p of vertices){
   if(p.x<280||p.x>297||p.z< -157||p.z> -136)continue;
   const [u,v]=hallCoords(p.x,p.z);
   const k=Math.max(0,Math.min(1,3.989-Math.abs(u),v+3.326,7.23-v));
   const h=hallY-.136-.641*Math.max(0,Math.min(1,(v-3.248)/1.533));
   p.y=Math.round((p.y+(h-p.y)*k)*128)/128;
 }
 const list=vertices.filter(p=>p.x>244&&p.x<326&&p.z> -191&&p.z< -119||
                              p.x>542&&p.x<560&&p.z> -203&&p.z< -189||p.x>193&&p.x<250&&p.z>894&&p.z<920);
 each(({x,z,y,l,dx,dz,dy,w})=>{
   for(const p of list){
     const a=p.x-x,b=p.z-z;
     const u=Math.max(0,Math.min(l,a*dx+b*dz));
     const r=Math.hypot(a-dx*u,b-dz*u);
     if(r>w+.6)continue;
     const t=Math.min(1,Math.max(0,(w+.6-r)/.5));
     p.y=Math.round(128*(p.y+Math.min(0,y+u*dy-.111-p.y)*t))/128;
   }
 });
}
