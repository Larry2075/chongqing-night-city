import {rise,lerp} from './bank.js';

// Game access to three of the low terraces. These cuts are not public
// roads. Stations are on Beibin 2nd Road, offsets on the river side.
// Drop in metres is spread over 55–80 m, with a tangent at both ends.
export const cuts=[[448,24,2.83],[636,26,2.22],[765,28,2.46]];
export function opening(road,s,side,pad=0){
 return road.id==='north'&&side>0&&cuts.some(g=>Math.abs(g[0]-s)<5.9+pad);
}
// Open gravel shores. Blend the low-water line into the stonework at
// the upstream and downstream ends, before cutting all paths and stairs.
export function shoal(x,z){
 if(z>178&&z<255&&x> -385&&x<88)return rise(-385,-360,x)*rise(88,67,x);
 if(z>805&&z<1156&&x> -123&&x< -59)return rise(805,827,z)*rise(1156,1123,z);
 return 0;
}
export function bankGrade(x,z,h,d,road){
 // Use local station frames here so successive loops of the road cannot
 // pull the ground out from below the elevated pedestrian promenade.
 if(x< -68&&x> -170&&z>710&&z<1120){
   for(const [s,width,level] of cuts){
     if(Math.abs(z-s-302)>34)continue;
     const q=road.sample(s),dx=x-q.x,dz=z-q.z;
     const t=dx*q.fx+dz*q.fz,u=dx*q.fz-dz*q.fx;
     if(u<1.83||u>width+9||Math.abs(t)>17)continue;
     const w=rise(1.83,3.82,u)*rise(width+9,width-2,u)*rise(16,5.8,Math.abs(t));
     const cap=q.y+Math.tan(q.pitch)*t-.009;
     h=lerp(h,lerp(cap,level,rise(4,width,u)),w);
   }
 }
 // Sandbars run along, rather than across, the current. Keep shore
 // vertices, terraces above the park, and mapped stairs on their datum.
 if(h<5.6&&d>.7){
   const south=x> -299&&x<115&&z>177&&z<248;
   const east=x< -70&&x> -160&&z>662&&z<1140;
   if(south||east){
     const s=south?x:z,k=south?z:x;
     const ripple=.116*Math.sin(k*.74+.4*Math.sin(s*.53)+s*.134)
             +.139*Math.sin(k*.356+s*.284)+.118*Math.sin(s*.169-k*.117);
     h+=ripple*rise(.8,3,d)*rise(5.27,3.62,h)*rise(.33,1,h);
   }
 }
 if(d<2.22){
   const w=shoal(x,z);
   if(w>0){
     const s=z<255?x:z;
     const eddy=.011*Math.sin(s*1.79)+.013*Math.sin(.87*s+2.19*d);
     h=lerp(h,.052+eddy+.28*d,w*rise(2.22,0,d));
   }
 }
 return h;
}
export function seedBanks(add,road){
 for(const [s,width] of cuts){
   for(let u=-7;u<=7;u++){
     const p=road.sample(s+u,4.192);add(p.x,p.z);
   }
   for(const t of [-15,-10,-6,-2,2,6,10,15]){
     for(const d of [2.5,3.87,4.61,6.2,9.3,13.5,18.1,width-3,width+1]){
       const p=road.sample(s+t,d);add(p.x,p.z);
     }
   }
 }
 // Sample the rolled edges of the paired local carriageways and at
 // least one vertex between the two. Do not bake a second drivable deck.
 for(const [x,z,X,Z] of [[-149.46,234.45,-142.93,233.8],[-142.93,233.8,-129.89,233.55],
   [-129.89,233.55,-121.21,233.35],[-121.21,233.35,-109,234.6],[-109,234.6,-91,237.38]]){
   const n=Math.ceil((X-x)/2);
   for(let j=0;j<=n;j++)for(const dz of [-1.23,-.64,.66,1.68,2.96])
      add(lerp(x,X,j/n),lerp(z,Z,j/n)+dz);
 }
}
