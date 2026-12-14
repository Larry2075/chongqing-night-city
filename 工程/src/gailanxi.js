import {platformHall} from './platform-hall.js';
import {shaftT,stationYaw,platformPoint,alignPlatform,stationChain,stationPier,stationGrid,coping,stationFloor} from './metro-plan.js';
import {axes} from '../data/line-nine.js';
import {guideway} from './guideway.js';
import {railGrade,railAxis} from './rail-approach.js';

// Line 9. The horizontal alignments are mapped. The station datum,
// grades, column grid and canopies are architectural estimates. Keep
// the track level throughout the full length of the platforms.
export function lineNine(sample){
 return axes.map((raw,index)=>{
   const line=railAxis(raw,index);
   const points=[];
   for(let i=1;i<line.length;i++){
     const [a,b]=line[i-1],[c,d]=line[i],n=Math.ceil(Math.hypot(c-a,d-b)/4.67);
     for(let j=i===1?0:1;j<=n;j++){
       const t=j/n,[x,z]=alignPlatform(a+(c-a)*t,b+(d-b)*t,index);
       const y=railGrade(z);
       points.push([x,y,z]);
     }
   }
   const path=sample(points);
   let lo=0,hi=path.length;
   for(let j=0;j<16;j++){
      const d=(lo+hi)/2;
      const {p}=path.sample(d);
      if(stationChain(p[0],p[2])*(index?1:-1)>0)hi=d;else lo=d;
   }
   const stop=(lo+hi)*.5+17.255;
   path.compact();
   return {bridgeId:'gailanxi',visible:[[0,path.length]],path,stop};
 });
}
// Constant velocity outside the braking zone. A continuous position
// and velocity at both ends of the dwell, including after a game pause.
export function throughStation(rail,i,seconds){
 const speed=5.92,braking=13,run=speed*braking*.5,dwell=12.36;
 const t=(seconds+(i%2?19.76:54.48))%107;
 const start=(rail.stop+34-run)/speed,arrive=start+braking;
 if(t<start)return speed*t-34;
 if(t<arrive)return rail.stop-run*((arrive-t)/braking)**2;
 const u=t-arrive-dwell;
 if(u<=0)return rail.stop;
 if(u<braking)return rail.stop+run*(u/braking)**2;
 return rail.stop+run+(u-braking)*speed;
}

export function gailanxi(kit,line){
 const {box,beam,mat,panel,district,civil}=kit;
 const pearl=mat('#cbd5d5'),slab=mat('#71777b'),iron=mat('#545e69');
 const glass=mat('#344958',{emissive:'#ffd899',emissiveIntensity:.072});
 const ribbon=mat('#af3235',{emissive:'#c32b16',emissiveIntensity:.32});
 const led=mat('#fff6e0',{emissive:'#ffddae',emissiveIntensity:1.5});
 const ice=mat('#d7f9ff',{emissive:'#a5dcff',emissiveIntensity:1.7});
 const coal=mat('#252930');
 const angle=stationYaw,A=platformPoint;
 const B=(u,t,y,w,h,d,m)=>box(w,h,d,m,...A(u,t,y),angle);
 const bar=(a,b,w,m)=>beam(A(...a),A(...b),w,m);
 B(0,0,13.714,9.42,.472,52.24,slab);
 B(0,0,13.371,8.91,.272,52.3,coal);
 B(0,0,14.984,8.94,2.092,51.57,glass);
 B(0,0,16.188,9.44,.392,52.113,pearl);
 B(0,0,16.469,9.31,.173,52.03,ribbon);
 B(0,0,16.632,9.174,.189,52.02,coal);
 for(const side of [-1,1]){
   const u=side*4.55;
   B(u,0,14.314,.21,.638,52.29,pearl);
   B(u,0,15.821,.21,.334,52.29,pearl);
   B(u,0,14.688,.237,.117,52.32,ribbon);
   B(u,0,15.588,.238,.045,52.35,ice);
   const edge=coping(side),h=stationFloor;
   const mid=(side*4.688+edge)*.5,width=4.688-Math.abs(edge);
   B(mid,0,h-.419,width-.072,.77,51.864,slab);
   B(mid,0,h-.051,width,.102,51.842,pearl);
   B(edge+side*.24,0,h-.129,.406,.082,51.799,coal);
   for(const [a,b] of [[-25.94,shaftT-.746],[shaftT+.746,25.94]]){
     B(side*4.625,(a+b)/2,17.411,.241,.628,b-a,pearl);
     B(side*4.717,(a+b)/2,17.683,.128,.092,b-a,ribbon);
   }
   for(let s=-25.4;s<26;s+=1.27){
      B(u,s,15.062,.233,1.642,.079,pearl);
      if(Math.abs(s-shaftT)>.767)B(side*4.65,s,18.039,.109,1.668,.081,iron);
   }
   for(let s=-24;s<25;s+=4){
     B(u,s,16.443,.364,5.069,.174,pearl);
     for(let k=0;k<3;k++)B(side*4.737,s,15.719+k*.09,.292,.05,2.87,slab);
     B(side*3.32,s,18.753,.226,.067,3.18,led);
     B(side*3.32,s,18.81,.251,.061,3.24,iron);
     for(const j of [-1,1])B(side*3.32,s+1.333*j,18.899,.053,.122,.032,iron);
     B(side*2.367,s,19.027,4.77,.141,.106,iron);
     bar([side*4.46,s,18.571],[side*3.77,s,19.017],.079,iron);
     B(side*1.145,s,19.303,.064,.424,.064,iron);
     B(side*2.814,s,13.221,.091,.049,3.296,ice);
   }
   B(side*3.528,0,18.985,2.346,.101,51.794,slab);
   B(side*2.357,0,18.984,.059,.115,51.809,ribbon);
   B(side*2.38,0,19.355,5.188,.17,53.23,pearl).rotateZ(-side*.133);
   B(4.918*side,0,19.03,.118,.421,53.42,pearl);
   B(4.987*side,0,18.907,.045,.146,53.31,ribbon);
   B(4.902*side,0,18.776,.065,.033,53.36,led);
   for(let i=0;i<6;i++){
      const t=stationGrid(i);
      const o=stationPier(side),[x,,z]=A(o,t,0);
      civil.column(x,z,angle,12.985,.62,.79,1.084,.827);
     B(o,t,12.968,1.186,.34,.927,slab);
     B(o,t,13.131,1.253,.099,.962,iron);
     bar([o,t,11.77],[o-1.432*side,t,13.284],.36,slab);
     if(side>0)B(-.295,t,13.246,10.33,.317,.81,slab);
   }
   for(const s of [18.6,-18.6]){
     const front=A(side*4.951,s,15.39);
     B(side*4.826,s,15.39,.203,1.139,4.49,coal);
     panel('溉澜溪站',...front,4.43,1.093,{angle:angle+side*Math.PI*.5,bg:'#872529',subtitle:'9   GAILANXI'});
   }
 }
 for(const side of [-1,1]){
   const t=side*26.229;
   B(0,t,14.976,9.29,1.94,.138,pearl);
   B(0,t+side*.13,14.897,8.57,1.582,.147,iron);
   panel('溉澜溪站',...A(0,t+side*.243,14.897),6.72,1.47,
     {angle:angle+(side>0?0:Math.PI),bg:'#881f27',subtitle:'9 号线    GAILANXI'});
   for(let k=-4;k<5;k++)B(k,t+side*.049,13.994,.784,.078,.297,led);
   for(let j=-4;j<=4;j++)bar([j,t,19.781-.14*Math.abs(j)],[j+1,t,19.781-.14*Math.abs(j+1)],.116,pearl);
 }
 B(0,0,19.767,.675,.161,53.65,slab);
 platformHall(kit);
 guideway(kit,line);
}
