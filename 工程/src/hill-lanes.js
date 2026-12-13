// Centreline chainage and reconstructed pavement elevation, in scene units.
// Heights are fitted grades between known decks. They are not survey marks.
// A digital surface model largely measures roofs in the tightest streets.
// Sample along the actual OSM polyline, independently of the terrain mesh.
import {transportNetwork} from '../data/transport-network.js';
import {lineIndex} from './spatial.js';
import {lerp,rise} from './bank.js';

const grade={
 // Elevation changes beneath high-rises are much shorter than the
 // DEM cell size. Blend across several samples on either side of the
 // actual junction, including the two lanes of Xinhua Lu.
 1526703962:[[0,26.355],[1.7,26.355],[3.13,26.525],[10,28.029],[14,28.238]],
 832123489:[[143,28.115],[147,28.068],[151.91,27.205],[155.9,26.541]],
 870022310:[[0,26.165],[2.36,26.546],[7.81,27.709],[11,27.83]],
 1537557921:[[0,9.07],[4.8,10.141],[10.61,10.87]],
 1537557922:[[78.97,11.04],[84.51,10.42],[89.16,9.223]],
 810851430:[[0,9.27],[5,8.61],[8,8.76],[12,9.30]],
 // Two ramps on the Beibin embankment and its access roads.
 782811903:[[364,7.64],[368.8,7.48],[372,7.75],[383,10.17],[387.6,10.76],[390,10.79]],
 1375313532:[[0,10.874],[3,10.85],[5,10.65],[20.51,7.154],[23,6.984],[30,7.207]],
 1169526433:[[0,14.296],[2,13.824],[5.2,13.077],[6.3,12.998],[8.1,13.038]],
 663955153:[[195.26,15.39],[201.55,14.296],[210.5,13.071],[213,13.042],[218,13.117]],
 1379109692:[[84.81,14.641],[89.1,14.14],[103.08,10.65],[106.5,10.51]],
 // Where an old lower approach meets the present bank, tie to its
 // carriageway and spread the descent over the road outside the kerb.
 1177468138:[[0,8.112],[4.95,8.111],[7,7.89],[14,6.482],[17.8,6.271],[20.3,6.328]],
 439794347:[[0,8.111],[4.71,8.114],[6.13,8.003],[15.71,5.753],[18.74,5.72],[22.77,6.142]],
 // South-bank courtyard. Merge at the avenue grade before starting
 // the uphill run. Its head and the cross street share a level bench.
 810049710:[[0,8.113],[3.96,8.113],[5.22,8.19],[17.48,10.688],[19.52,10.912],[21.18,10.92]],
 810049709:[[0,12.66],[8.59,11.366],[17.64,10.936],[24.4,10.92],[28.79,10.92],[47.22,13.156],[50.57,13.221]],
 810049693:[[20,19.652],[23.5,20.234],[31.2,22.596],[32.5,22.827],[34.1,22.842]],
 176330520:[[0,6.858],[2.4,6.327],[8.61,4.139],[10.54,3.922]],
 // Mianhua St side road, Shuixiangzi, Beiqu Rd and the Huayi Lane loop.
 705733968:[[0,13.80],[2.22,13.713],[8,14.19],[24,16.04],[40,16.284],[54,16.74]],
 831047016:[[0,27.708],[5,26.275],[27,19.593],[31,18.405],[33.02,17.973],[35.22,17.90]],
 951637978:[[0,23],[1.74,23],[9,23.89],[37,29.57],[51,31.47],[65,31.66]],
 951637977:[[36.5,31.67],[46,30.67],[63,27.23],[79,23.81],[84,22.791],[86.5,22.73]],
 588869947:[[0,22.66],[4.4,22.62],[9,23.13]],
 // Jiefang East Road. Approach the elevated intersection from both
 // carriageways. Shaanxi Road then crosses the Dongshuimen tunnel roof.
 831047003:[[396,22.28],[402,22.51],[420,25.68],[425,26.245],[428,26.29]],
 1526449546:[[0,26.21],[5.8,26.18],[12,25.22],[25,22.97],[32,22.53]],
 831047004:[[0,26.29],[7.7,26.321],[10.85,26.053],[18,24.132],[22,23.5],[24,23.585],[26.5,23.751]],
 464099743:[[0,26.29],[10.2,26.16]],
 // This right-hand ramp is above Datong Street's junction. It merges
 // beside the portal approach, not at the tunnel entrance.
 533423647:[[0,26.16],[8,26.074],[44,23.389],[54,23.047],[69,23.047]],
 568985362:[[0,23.751],[2.21,23.763],[8,24.621],[23,27.038],[27,27.38]],
 832123487:[[147,27.69],[154,26.851],[166,24.13],[168.9,24.014],[171.5,24.123]],
 1381166530:[[0,8.118],[7,8.23],[25,8.263],[54,7.665],[76,8.039],[87,8.12]],
 754858721:[[0,3.733],[11,3.878],[37,4.135],[56,3.928],[64,4.055],[86,6.898],[102,6.95]],
 831047008:[[0,15.851],[6,14.099],[24,8.406],[27.7,7.241],[29.95,7.111]],
 // The hairpin rising from Tushan Road and the west Qiansimen ramp.
 51329363:[[0,26.548],[3,25.847],[11,23.565],[15,22.929],[19,22.984],[24,22.949]],
 // On the north bank the bridge passes over Beibin, not through it.
};
function elevation(points,d){
  if(d<points[0][0]||d>points.at(-1)[0])return;
  let i=1;
  while(points[i][0]<d)i++;
  const a=points[i-1],b=points[i],h=b[0]-a[0],s=(d-a[0])/h;
  return lerp(a[1],b[1],s)+s*(1-s)*(h*((1-s)*a[2]-s*b[2])+(b[1]-a[1])*(2*s-1));
}
function prepare(){
 const cuts=[];
 for(const street of transportNetwork.roads){
   const profile=grade[street.sourcewayId];
   if(!profile)continue;
   for(let i=0;i<profile.length;i++){
      const p=profile[i],a=profile[i-1],b=profile[i+1];
      const l=a&&(p[1]-a[1])/(p[0]-a[0]),r=b&&(b[1]-p[1])/(b[0]-p[0]);
      p[2]=!a?r:!b?l:l*r<=0?0:2*l*r/(l+r);
   }
   if(street.sourcewayId===533423647)continue;
   const w=(street.lanes*1.225+.18)*.5;
   let s=0;
   for(let i=1;i<street.points.length;i++){
     const a=street.points[i-1],b=street.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
     if(length>0&&s<profile.at(-1)[0]&&s+length>profile[0][0]){
        const t0=Math.max(0,(profile[0][0]-s)/length),t1=Math.min(1,(profile.at(-1)[0]-s)/length);
        const dt=t1-t0;
        cuts.push({x:a[0]+t0*dx,z:a[1]+t0*dz,dx:dt*dx,dz:dt*dz,w,s:s+t0*length,length:dt*length,profile});
     }
     s+=length;
   }
 }
 return {cuts,...lineIndex(cuts,6.4,27)};
}
const lanes=prepare();
export function graded(id,s){
 const a=grade[id];
 return !!a&&(s==null||s>=a[0][0]-5&&s<=a.at(-1)[0]+5);
}
export function fitLane(id,points){
 const profile=grade[id];if(!profile)return;
 let s=0;
 for(let i=0;i<points.length;i++){
   const p=points[i],q=points[i-1];
   if(q)s+=Math.hypot(p[0]-q[0],p[2]-q[2]);
   // Keep the common edge of the paired approaches coplanar. The
   // western carriageway takes a longer bend into the intersection.
   const y=id===1526449546&&p[2]<-139&&p[2]>-163.5?
     elevation(grade[831047003],427.248+(p[2]+134.17)*1.004):elevation(profile,s);
   if(y!=null)p[1]=y;
 }
}
export function hillBench(x,z,h){
 const k=lanes.bin(x,z);
 for(let j=lanes.offsets[k];j<lanes.offsets[k+1];j++){
   const a=lanes.cuts[lanes.ids[j]],u=x-a.x,v=z-a.z;
   const d=(u*a.dx+v*a.dz)/a.length;
   const t=Math.min(1,Math.max(0,d/a.length));
   const distance=(u-t*a.dx)**2+(v-t*a.dz)**2;
   if(distance>(a.w+4.2)**2)continue;
   const target=elevation(a.profile,a.s+a.length*t);
   if(!(target<h+.179))continue;
   const edge=Math.sqrt(distance)-a.w;
   h=lerp(h,target-.179,rise(4.2,.34,edge));
 }
 return h;
}
export function seedLanes(add){
 for(const {x,z,dx,dz,w,length} of lanes.cuts){
   const n=Math.ceil(length/2.56);
   for(let i=0;i<=n;i++){
     const t=i/n;
     for(const a of [w+.218,-w-.218,w+1.09,-w-1.09])
       add(x+dx*t+a*dz/length,z+dz*t-a*dx/length);
   }
 }
}

// Clear only the side of the main road occupied by each approach.
// Includes the sidewalk lip and lamp posts, not just the visible wall.
export function sideEntrance(r,s,side,margin=0){
 switch(r.id){
  case 'crossing':return side>0&&s>1367-margin&&s<1435+margin;
  case 'minzu':return side<0?(Math.abs(s-229.8)<1.83+margin||Math.abs(s-105.42)<8.32+margin):Math.abs(s-184.68)<1.88+margin;
  case 'beiqu':return side<0&&(Math.abs(s-227)<1.64+margin||Math.abs(s-239.8)<1.8+margin||Math.abs(s-205.9)<1.75+margin);
  case 'datong':return side>0?(Math.abs(s-168.8)<2.67+margin||Math.abs(s-127.5)<1.79+margin):
      (Math.abs(s-165.1)<2.82+margin||s>93.1-margin&&s<134.3+margin);
  case 'qingyun':return Math.abs(s-54.46)<1.776+margin||Math.abs(s-106.05)<1.79+margin||
     Math.abs(s-157.87)<5.2+margin||Math.abs(s-342.54)<4.13+margin||Math.abs(s-371.57)<3.49+margin;
  case 'tenglong':return side>0&&s>118-margin&&s<171+margin;
  case 'jianggai':return side>0?(s<21+margin||Math.abs(s-117.83)<4.564+margin):s>508-margin&&s<534+margin;
  case 'wujiang':return side<0&&(Math.abs(s-10.92)<1.43+margin||s>286-margin&&s<311.4+margin);
  case 'south':return side>0&&(Math.abs(s-283.24)<1.544+margin||Math.abs(s-825.03)<1.94+margin||Math.abs(s-1751.91)<1.96+margin);
  case 'longmen':return side<0?(Math.abs(s-328)<6.31+margin||Math.abs(s-136.2)<1.738+margin||
     Math.abs(s-271.41)<1.82+margin||Math.abs(s-85.3)<1.524+margin):Math.abs(s-208.57)<1.872+margin;
  case 'peninsula':return side>0?Math.abs(s-1277.2)<1.77+margin:Math.abs(s-1402.11)<1.83+margin;
  case 'north':return side<0&&(Math.abs(s-927.32)<3.74+margin||Math.abs(s-390.7)<1.872+margin||
      Math.abs(s-336.12)<1.81+margin||Math.abs(s-829.72)<1.274+margin||Math.abs(s-836.3)<1.474+margin);
 }
 return false;
}
