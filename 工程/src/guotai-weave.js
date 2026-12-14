// Modular approximation of the interlocking east-west and north-south
// members. Rows are fitted to horizontal sections of the surveyed outline.
// Stored per member: two ends, an offset and a signed row number.
export const curtain=31.01,crown=41.86,rows=32,gauge=(crown-curtain)/rows;
export const gaugeWidth=.326,aperture=5.712,rear=-6.118;
export const lowRoof=36.234,stage=24.01;
function bounds(poly,d,i){
 let a=poly.at(-1),lo=Infinity,hi=-Infinity;
 for(const b of poly){
    if((a[i]<d)!==(b[i]<d)){
       const x=a[1-i]+(d-a[i])*(b[1-i]-a[1-i])/(b[i]-a[i]);
       lo=Math.min(lo,x);hi=Math.max(hi,x);
    }
    a=b;
 }
 return [lo,hi];
}
export function courses(poly){
 const out=[];
 let seed=27811;
 const next=()=>(seed=seed*48271%2147483647)/2147483647;
 const add=(l,r,w,i,red)=>{
    if(r-l<1.22)return;
    out.push(Math.round(l*512),Math.round(r*512),Math.round(w*512),(i+1)*(red?1:-1));
 };
 for(let j=0;j<rows;j++){
    const red=(j&1)===0;
    const top=j/31,reach=.72+.28*Math.sin(top*2.352);
    const width=(red?15.518:17.212)*reach;
    const opening=curtain+j*gauge<lowRoof&&curtain+(j+1)*gauge>32.733;
    const count=red?39:40;
    for(let i=0;i<count;i++){
       const w=(red?-1.011:.041)+width*(2*(i+.264+next()*.472)/count-1);
       const [a,b]=bounds(poly,w,red?1:0);
       if(!(b>a))continue;
       const short=(i%4===0?1.491:.129)+(1.-reach)*7.1;
       const trim=()=>short+2.42*next()**2;
       const extent=Math.min(34.297,b-a+(red?1.12:.44)-trim()-trim());
       const center=(a+b)*.5+(next()-.5)*Math.min(6.321,Math.abs(b-a-extent)+1.76);
       let l=center-.5*extent,r=center+.5*extent;
       // West wing above the plaza. Keep clear of the stair handrails
       // and the entrance all the way to the underside of the lintel.
       if(red){
          if(j<=5)l=Math.max(l,-17.28);
          else if(Math.abs(w+1.65)<8.864)l-=Math.min(2.531,Math.max(0,34.295-extent));
          if(j>=6&&j<=10)l=Math.max(l,-21.484);
          if(opening&&Math.abs(w)<aperture+gaugeWidth*.5)l=Math.max(l,rear);
          r=Math.min(r,22.081);
       }else if(opening&&w<rear+gaugeWidth*.5){
          add(l,-aperture,w,j,false);add(aperture,r,w,j,false);continue;
       }
       add(l,r,w,j,red);
    }
 }
 return new Int16Array(out);
}

// Where the east forecourt meets the measured TIN. The lower step
// follows two different grades on either side of the triangulation seam.
export const east=10.128,landing=12.408,lower=22.864,footWidth=3.06,rungs=22;
const ends=[19.5,18.52,17.672,17.35,17.038,16.717,16.382];
export function lip(v){
 const k=Math.max(0,Math.min(6,(v+footWidth)*3/footWidth)),i=Math.min(5,Math.floor(k));
 return ends[i]+(k-i)*(ends[i+1]-ends[i]);
}
export function gateHeight(u,v){
 if(u<=landing)return stage;
 const at=(u-landing)*rungs/(lip(v)-landing);
 return stage-(stage-lower)*Math.min(rungs,1+Math.floor(at))/rungs;
}

export function theatreFootprint(r,xy){
 return [r[2],r[3],r[4],xy(-7.459,-14.414),xy(2.314,-14.414),xy(7.48,-9.196),
   xy(east,-6.495),xy(east,6.842),xy(5.476,11.248),xy(-5.814,11.248),xy(-8.117,9.603)];
}
