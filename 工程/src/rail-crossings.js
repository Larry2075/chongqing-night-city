// Keep the metro inside the two truss webs. The source rail traces and
// the road surveys are not perfectly registered at the ends of the bridges.
// Follow the deck datum and the measured road axis within each crossing.
import {archDeck,bridgeZ,eastBridgeZ,qiansimenX} from './river-route.js';
import {railDrop} from './twin-plan.js';
import {coreHeight} from '../data/site-survey.js';

export const railLevel=(key,x)=>key==='chaotianmen'?archDeck(x)-4.66:(key==='qiansimen'?coreHeight(27.25):23)-railDrop;
const limits={
 qiansimen:[14.16,294.01],
 dongshuimen:[268.07,563.112],
 chaotianmen:[-197.063,319.12]
};
function bridgePoint(key,d,u=0,v=0){
 const q=key==='qiansimen',arch=key==='chaotianmen',axis=arch?bridgeZ:q?qiansimenX:eastBridgeZ;
 const x=q?axis(d):d,z=q?d:axis(d);
 const tangent=(axis(d+.6)-axis(d-.6))/1.2,inv=1/Math.hypot(1,tangent);
 return [x-(q?1:tangent)*u*inv,railLevel(key,x)+v,z+(q?tangent:1)*u*inv];
}
export function crossingTrack(rail,index,pathSampler){
 const key=rail.bridgeId,backwards=key==='qiansimen'?!(index%2):index%2!==0;
 const [lo,hi]=limits[key],u=backwards?.854:-.854;
 // Explicit breakpoints at changes of tangent on the arch approach.
 const samples=key==='chaotianmen'?[lo,242.07,242.67,243.27,285.4,286,286.6,hi]:[lo,hi];
 const points=samples.map(d=>bridgePoint(key,d,u));
 if(backwards)points.reverse();
 const path=pathSampler(points);path.compact();
 return {bridgeId:key,path,visible:[[0,path.length]],index};
}
// Clearance includes the canopy, not only the trunk.
export function inRailway(x,z,low,high,r){
 if(z>=8-r&&z<=302+r&&x> -85-r&&x<67+r&&Math.abs(x-qiansimenX(z))<2.693+r*1.09)
   return high>railLevel('qiansimen')-.59&&low<coreHeight(27.25)+.08;
 if(x>=260-r&&x<577+r&&z< -115&&Math.abs(z-eastBridgeZ(x))<2.764+r*1.07)
   return high>railLevel('dongshuimen')-.59&&low<23.04;
 if(x> -207-r&&x<332+r&&z>852&&z<952&&Math.abs(z-bridgeZ(x))<3.72+r)
   return high>archDeck(x)-5.69&&low<archDeck(x)+.33;
 return false;
}

// The outermost bays are enclosed transfer galleries. They start far
// enough ahead of the soil that the full carriage fits behind the portal.
export function railPortals({box,beam,mat,district}){
 const stone=mat('#7f7a73'),concrete=mat('#bbbdb8'),dark=mat('#10151c'),
   finish=mat('#6d7478'),plate=mat('#28313a'),brass=mat('#b78556'),
   led=mat('#fff0cb',{emissive:'#ffd88c',emissiveIntensity:1.85}),
   red=mat('#aa3526',{emissive:'#dd2a18',emissiveIntensity:.57});
 for(const key of Object.keys(limits)){
   const arch=key==='chaotianmen';
   const [lo,hi]=limits[key];
   for(const side of [1,-1]){
     const reach=key==='chaotianmen'&&side<0?13.41:9.28;
     const d=side>0?lo:hi;
     const A=(u,h,t)=>bridgePoint(key,d+t*side,u,h);
     const [x,,z]=A(0,0,0),[a,,b]=A(0,0,1);
     const angle=Math.atan2(a-x,b-z),stretch=Math.hypot(a-x,b-z);
     const B=(u,h,t,w,H,len,m)=>box(w,H,len*stretch,m,...A(u,h,t),angle);
     const top=arch?2.328:1.902,H=top+.27;
     B(0,top+.095,reach*.5,3.94,.207,reach,finish);
     B(0,-.143,reach*.5,3.876,.171,reach,stone);
     const curtain=key==='qiansimen'&&side>0?4.84:3.56;
     B(0,top*.46,curtain,3.632,top*1.123,.45,dark);
     for(const s of [-1,1]){
       B(1.78*s,top*.46,reach*.5,.17,top*1.143,reach,stone);
       B(1.634*s,top*.45,reach*.5,.067,top*.945,reach-.267,dark);
       B(1.867*s,.052,reach*.5,.134,.306,reach,plate);
       B(1.665*s,.27,reach*.5,.092,.11,reach,brass);
       B(1.872*s,top-.312,reach*.5,.079,.114,reach,red);
       B(1.787*s,top*.44,reach,.398,top+.324,.244,concrete);
       B(1.934*s,top*.446,reach+.045,.107,top+.384,.287,finish);
       for(let j=0;j<=4;j++){
         const t=.206+(reach-.361)*j/4;
         B(1.928*s,top*.46,t,.133,top*1.159,.132,concrete);
         B(1.587*s,1.447,t,.089,.047,.368,led);
         if(j===4)continue;
         for(let k=0;k<4;k++)B(1.895*s,.641+k*.164,t+(reach-.361)*.125,.089,.067,(reach-.625)*.218,plate);
       }
       beam(A(1.639*s,top*.74,reach),A(1.236*s,top-.031,reach),.119,finish);
       B(1.656*s,.568,reach+.111,.078,.186,.135,red);
       B(1.656*s,.337,reach+.111,.078,.186,.135,led);
     }
     B(0,top+.088,reach,4.043,.288,.258,concrete);
     B(0,top+.082,reach+.14,4.016,.081,.062,red);
     B(0,top*.49,reach,.194,top+.171,.256,stone);
     B(0,top*.49,reach+.139,.11,top+.147,.062,concrete);
     const ring=[A(-1.925,0,0),A(-1.925,0,reach),A(1.925,0,reach),A(1.925,0,0)];
     district.polygon([ring.map(p=>[p[0],p[2]])],Math.min(...ring.map(p=>p[1]))-.21,Math.max(...ring.map(p=>p[1]))+H);
   }
 }
}
