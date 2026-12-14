import {apronRing,theatreBase} from '../src/theatre-plan.js';
import {riverwalks} from '../src/river-route.js';
import {inside} from '../src/geography.js';
import {rise,lerp} from '../src/bank.js';
import {levels} from '../data/site-survey.js';

const bank=riverwalks.jiangbei.slice(0,7).map(([x,,z])=>[x,z]);
function nearest(x,z,p,wrap=false){
 let d=Infinity,side=0;
 for(let i=wrap?0:1;i<p.length;i++){
   const [a,b]=p[i-1]??p[p.length-1],v=p[i][0]-a,w=p[i][1]-b;
   const u=x-a,t=z-b,k=Math.min(1,Math.max(0,(u*v+t*w)/(v*v+w*w)));
   const r=(u-v*k)**2+(t-w*k)**2;
   if(r<d){d=r;side=Math.sign(v*t-w*u);}
 }
 return Math.sqrt(d)*side;
}
export function seedTheatre(add){
 // A pair of dense rings along the only edges which actually meet the
 // river reserve. Keep the older approach independent of the high bank.
 for(let i=7;i<=13;i++){
   const [x,z]=apronRing[i],[a,b]=apronRing[i+1];
   const L=Math.hypot(a-x,b-z),n=Math.ceil(L/1.337);
   for(let j=0;j<=n;j++)for(const d of [-2.63,-.59,.16,1.23,2.36,4.57,7.69,11.81,15.93]){
     add(x+(a-x)*j/n+(b-z)*d/L,z+(b-z)*j/n-(a-x)*d/L);
   }
 }
 for(let x=97.65;x<156;x+=1.663)for(let z=253.66;z<286.4;z+=1.793){
    const w=nearest(x,z,bank);
    if(w>1.65)add(x,z);
 }
 // Stay below both outer corners of the river walk through each turn.
 for(let i=1;i<bank.length;i++){
   const [x,z]=bank[i-1],[a,b]=bank[i],n=Math.ceil(Math.hypot(a-x,b-z)/1.149);
   for(let k=0;k<n;k++){
     const t=k/n,f=1.648/Math.hypot(a-x,b-z);
     add(x+(a-x)*t-(b-z)*f,z+(b-z)*t+(a-x)*f);
   }
 }
 for(let x=47;x<=86;x+=1.39)for(const z of [261.65,263.03,264.62,267.3,271.68,272.79,274.28])add(x,z);
}
export function shapeTheatre(points){
 const low=levels.bankRoad-.041;
 for(const p of points){
   const {x,z}=p;
   if(x<34||x>175||z<250||z>385||p.y<.21)continue;
   if(x>98&&z<384){
     const d=nearest(x,z,bank);
     if(d>.34){
       const outside=-nearest(x,z,apronRing,true);
       // A low shoulder rises with the wall. Shape only the landward
       // side of the waterfront walk, preserving its outer flood wall.
       const shoulder=rise(1.62,20.51,d);
       const plateau=rise(26.36,1.62,Math.max(0,outside));
       const u=rise(98,109,x)*rise(384,347,z)*rise(.34,1.628,d);
       const ridge=1.12+.437*Math.sin(x*.374+z*.218)+.324*Math.sin(x*.097-z*.516);
       const steps=rise(129,145,x)+rise(281,297,z);
       const crest=3.332+.802*Math.min(1,steps)+ridge*.577;
       const bed=low+shoulder*(plateau*crest+(1-plateau)*ridge);
       const high=outside<0?Math.min(theatreBase-.166,Math.max(bed,p.y)):Math.max(bed,p.y);
       const y=lerp(p.y,high,u);
       p.y=Math.round(y*128)/128;
       if(outside>0)p.c=Math.max(p.c,Math.round((11.1+1.42*ridge)*u*rise(.59,2.39,d)));
     }
   }
   if(x>=44&&x<87.6&&z>=258.6&&z<=275.5){
      const w=rise(44,48.41,x)*rise(87.6,84.83,x)*rise(258.6,263,z)*rise(275.5,272.69,z);
      p.y=Math.round(128*lerp(p.y,10.793,w))/128;
   }
   // The stone terrace is a walkable surface in its own right.
   if(p.y>theatreBase-.145&&inside(apronRing,x,z))
     p.y=Math.floor(128*(theatreBase-.145))/128;
 }
}

export function fitRiverPath(points){
 const cutoff=Math.floor((levels.bankRoad-.037)*128)/128;
 for(const p of points){
   const {x,z}=p;
   if(x<97||x>175||z<250||z>383)continue;
   if(Math.abs(nearest(x,z,bank))<1.723)p.y=Math.min(p.y,cutoff);
 }
}
