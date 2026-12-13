import {axes} from '../data/line-nine.js';
import {terrainHeight} from './geography.js';
import {rise} from './bank.js';

// Line 9. The horizontal alignments are mapped. The station datum,
// grades, column grid and canopies are architectural estimates. Keep
// the track level throughout the full length of the platforms.
export function lineNine(sample){
 return axes.map((line,index)=>{
   const points=[];
   for(let i=1;i<line.length;i++){
     const [a,b]=line[i-1],[c,d]=line[i],n=Math.ceil(Math.hypot(c-a,d-b)/4.67);
     for(let j=i===1?0:1;j<=n;j++){
       const t=j/n,x=a+(c-a)*t,z=b+(d-b)*t;
       const y=16.927+1.889*rise(1225,1143,z)+.94*rise(1295,1370,z);
       points.push([x,y,z]);
     }
   }
   const path=sample(points);
   let lo=0,hi=path.length;
   for(let j=0;j<16;j++){
      const d=(lo+hi)/2;
      if((path.sample(d).p[2]-1254.52)*(index?1:-1)>0)hi=d;else lo=d;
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

export function gailanxi({box,beam,mat,panel,district},line,r){
 const pearl=mat('#cbd5d5'),slab=mat('#71777b'),iron=mat('#545e69');
 const glass=mat('#344958',{emissive:'#ffd899',emissiveIntensity:.072});
 const ribbon=mat('#af3235',{emissive:'#c32b16',emissiveIntensity:.32});
 const led=mat('#fff6e0',{emissive:'#ffddae',emissiveIntensity:1.5});
 const ice=mat('#d7f9ff',{emissive:'#a5dcff',emissiveIntensity:1.7});
 const coal=mat('#252930');
 const angle=.52123,fx=Math.sin(angle),fz=Math.cos(angle);
 const A=(u,t,h)=>[-253.75+u*fz+t*fx,h,1254.52-u*fx+t*fz];
 const B=(u,t,y,w,h,d,m)=>box(w,h,d,m,...A(u,t,y),angle);
 const bar=(a,b,w,m)=>beam(A(...a),A(...b),w,m);
 B(0,0,13.714,9.42,.472,52.24,slab);
 B(0,0,13.371,8.91,.272,52.3,coal);
 B(0,0,14.984,8.94,2.092,51.57,glass);
 B(0,0,16.188,9.44,.392,52.113,pearl);
 B(0,0,16.469,9.31,.173,52.03,ribbon);
 for(const side of [-1,1]){
   const u=side*4.55;
   B(u,0,14.314,.21,.638,52.29,pearl);
   B(u,0,15.821,.21,.334,52.29,pearl);
   B(u,0,14.688,.237,.117,52.32,ribbon);
   B(u,0,15.588,.238,.045,52.35,ice);
   B(side*3.284,0,16.829,3.21,.598,50.75,slab);
   B(side*2.131,0,17.159,.131,.076,47.75,led);
   B(side*4.625,0,17.38,.241,.55,51.486,pearl);
   B(side*4.717,0,17.683,.128,.092,51.49,ribbon);
   for(let s=-25.4;s<26;s+=1.27){
      B(u,s,15.062,.233,1.642,.079,pearl);
      B(side*4.65,s,18.039,.109,1.668,.081,iron);
   }
   for(let s=-24;s<25;s+=4){
     B(u,s,16.443,.364,5.069,.174,pearl);
     for(let k=0;k<3;k++)B(side*4.737,s,15.719+k*.09,.292,.05,2.87,slab);
     B(side*3.32,s,18.702,.226,.059,3.18,led);
     B(side*2.814,s,13.221,.091,.049,3.296,ice);
   }
   B(side*2.38,0,19.355,5.188,.17,53.23,pearl).rotateZ(-side*.133);
   B(4.918*side,0,19.03,.118,.421,53.42,pearl);
   B(4.987*side,0,18.907,.045,.146,53.31,ribbon);
   B(4.902*side,0,18.776,.065,.033,53.36,led);
   for(let i=0;i<6;i++){
      const t=-22.9+i*9.08;
      const [x,,z]=A(side*4.156,t,0);
      const h=Math.min(11.09,terrainHeight(x,z)-.384);
      B(side*4.156,t,(h+13.55)*.5,.69,13.586-h,.813,slab);
      B(side*4.156,t,12.942,.955,.729,1.073,pearl);
      bar([side*4.15,t,11.68],[side*2.718,t,13.372],.41,slab);
      district.block(x,z,.625,.739,h,13.5);
      if(side>0)B(0,t,13.247,8.97,.412,.687,slab);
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
 const ring=[];
 for(const [x,z]of [[-4.734,-26],[4.734,-26],[4.734,26],[-4.734,26]]){
   const p=A(x,z,0);ring.push([p[0],p[2]]);
 }
 district.polygon([ring],12.98,19.782);

 // Short covered approach on the Wulidian side, open viaduct
 // on the north side. The two tracks share the same piers.
 const path=line[1].path,span=path.length;
 const center=d=>{
   const {p:[x,y,z],yaw}=path.sample(d),nx=-Math.sin(yaw),nz=-Math.cos(yaw);
   return (u=0,v=0)=>[x+nx*(u-.91),y+v,z+nz*(u-.91)];
 };
 for(let j=0,d=0;d<span;j++,d+=4.835){
   const a=center(d),b=center(Math.min(span,d+4.835));
   const z=a()[2],covered=z<1230||z>1388;
   if(z>=1231&&z<1275)continue;
   const [x,y]=a();
   for(const i of [-1,1]){
     beam(a(1.412*i,-.317),b(1.412*i,-.317),.52,slab);
     beam(a(1.716*i,-.099),b(1.716*i,-.099),.118,pearl);
     beam(a(1.755*i,.129),b(1.755*i,.129),.049,iron);
     beam(a(1.745*i,-.041),a(1.745*i,.152),.074,iron);
     if(!covered)continue;
     for(let j=0;j<4;j++)beam(a(1.85*i,j*.553+.26),b(1.85*i,j*.553+.26),.572,j===2?glass:pearl);
     beam(a(1.855*i,-.123),a(1.855*i,2.191),.241,iron);
     beam(a(1.83*i,.112),b(1.83*i,.112),.599,ribbon);
   }
   if(covered){
     const [u,h,v]=b(),len=Math.hypot(u-x,h-y,v-z);
     box(4.324,.212,len+.1,pearl,(x+u)*.5,(h+y)*.5+2.257,(z+v)*.5,Math.atan2(u-x,v-z)).rotateX(-Math.asin((h-y)/len));
   }
   if(j%3||z>1274&&z<1297||z>1366)continue;
   if(z<1231){
     let s=r.nearest(x,z);
     // The two Hanlan roadways wind under the approach, with a
     // service road between. Keep the viaduct columns off all three.
     if(j===0)s=367.15;
     if(j===3)s=379.08;
     if(j===6)s=389.12;
     if(j===9)s=410.56;
     const pt=(offset,h)=>{
       const p=r.sample(s,offset);return [p.x,h,p.z];
     };
     beam(pt(-4.12,y-.813),pt(4.12,y-.813),.692,slab);
     for(const side of [-1,1]){
       const o=4.034*side,[x1,,z1]=pt(o,0);
       const h=terrainHeight(x1,z1)-.53;
       if(h>=y-1.96)continue;
       beam(pt(o,h),pt(o,y-.842),.623,slab);
       beam(pt(o,y-2.499),pt(2.5*side,y-.852),.395,slab);
       district.block(x1,z1,.69,.69,h,y-.72);
     }
   }else{
     const g=terrainHeight(x,z)-.35;
     if(g>=y-1.63)continue;
     beam(a(0,g-y),a(0,-.52),.672,slab);
     beam(a(-1.513,-.598),a(1.513,-.598),.461,slab);
     district.block(x,z,.707,.707,g,y);
   }
 }
}
