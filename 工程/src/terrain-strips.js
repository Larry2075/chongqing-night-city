import {releaseScratch} from './scratch.js';
// Grow a strip along the next available opposite triangle edge. Each directed
// edge can be followed only once, so a sharp change of direction costs a
// restart, never a winding reversal. Do not change vertex coordinates.
export function terrainStrips(){
 let buffer=new Uint16Array(0),head,link,op,mask;
 // A single reusable arena for the whole district. All neighbours are
 // local to one tile. A larger future tile can keep the triangle list.
 function fit(m,n){
    const bytes=n+m*2+Math.ceil(m/6);
    if(buffer.length<bytes){
      releaseScratch(buffer);
      buffer=new Uint16Array((bytes+4095)&~4095);
    }
    head=buffer.subarray(0,n);link=buffer.subarray(n,n+m);
    op=buffer.subarray(n+m,n+2*m);
    mask=new Uint8Array(buffer.buffer,(n+2*m)*2,m/3);
    head.fill(0);op.fill(0);mask.fill(0);
 }
 function strips(index,n){
   const m=index.length,t=m/3;
   if(m>65535||n>=65535||t<3)return;
   fit(m,n);
   // After all opposite edges are known, the linked lists are dead.
   // Reuse their storage for the tentative triangle strip.
   const out=link;
   const next=i=>i%3===2?i-2:i+1;
   const back=i=>i%3===0?i+2:i-1;
   for(let i=0;i<m;i++){
     const a=index[i],b=index[next(i)];
     for(let j=head[b]-1;j>=0;j=link[j]-1){
       if(index[next(j)]===a){
         op[i]=j+1;op[j]=i+1;break;
       }
     }
     link[i]=head[a];head[a]=i+1;
   }
   function test(i,commit=false){
      let len=1;
      if(commit){out[k++]=index[i];out[k++]=index[next(i)];out[k++]=index[back(i)];}
      mask[i/3|0]=1;
      let side=next(i);
      while(1){
        const e=op[side]-1;
        if(e<0||mask[e/3|0])break;
        if(commit)out[k++]=index[back(e)];
        mask[e/3|0]=1;
        side=len%2===1?back(e):next(e);len++;
      }
      if(!commit){
         mask[i/3|0]=0;
         side=next(i);
         for(let count=1;count<len;count++){
           const e=op[side]-1;
           mask[e/3|0]=0;
           side=count%2===1?back(e):next(e);
         }
      }
      return len;
   }
   const cost=i=>op[i]&&!mask[(op[i]-1)/3|0]?1:0;
   let k=0,r=0;
   for(let free=1;free<=3;free++)for(let tr=0;tr<t;tr++){
      const i=tr*3;
      if(mask[tr]||free<3&&cost(i)+cost(i+1)+cost(i+2)>free)continue;
      const a=test(i),b=test(i+1),c=test(i+2);
      const j=b>a?(c>b?i+2:i+1):(c>a?i+2:i);
      if(k){out[k++]=65535;r++;}
      test(j,true);
      if(k>=m)return;
   }
   return {indices:out.slice(0,k),restarts:r};
  }
 return {strips,dispose:()=>releaseScratch(buffer)};
}
