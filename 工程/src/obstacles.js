import {releaseScratch} from './scratch.js';

// The plan and the lane camera consult the same index as walking and
// driving. Heights and irregular outlines stay in float32. Ordinary
// survey rings use integer hundredths only after an exact round trip.
const RAW=0,RECT=1,QUAD=2,POLY=3,COURT=4;
const tag=1<<28,mask=tag-1;
const bias=80000,span=1<<18,edge=1<<14;
const round=Math.fround;
function encodable(v,origin){
  const k=Math.round(v*100);
  return k>=origin&&k-origin<edge&&round(k/100)===round(v);
}
// One axis of a four-sided footprint. The bounds already specify its two
// extreme values. Store their indices in four bits, then the two remaining
// ordinates in fourteen bits each. Tied extreme values are allowed.
function extent(ring,axis,start,size){
  let lo=-1,hi=-1,word=0,shift=4;
  for(let i=0;i<4;i++){
     const d=Math.round(ring[i][axis]*100)-start;
     if(d===0&&lo<0)lo=i;
     else if(d===size&&hi<0)hi=i;
     else{word|=d<<shift;shift+=14;}
  }
  return word|lo|(hi<<2);
}
function ordinate(u,i,size){
  const lo=u&3,hi=(u>>>2)&3;
  if(i===lo)return 0;
  if(i===hi)return size;
  const k=i-(i>lo)-(i>hi);
  return (u>>>(4+k*14))&16383;
}
function rectangle(a){
 const b=a[0],c=a[1],d=a[2],e=a[3];
 return b[0]!==d[0]&&b[1]!==d[1]&&
   (b[0]===c[0]&&c[1]===d[1]&&d[0]===e[0]&&e[1]===b[1]||
    b[1]===c[1]&&c[0]===d[0]&&d[1]===e[1]&&e[0]===b[0]);
}
export function obstacles(){
 const cells=new Map(),all=[];
 const grid=n=>Math.floor(n/24),key=(i,j)=>i+4096*j;
 let offsets,ids,left,top,width,height;
 let data,words,pairs,used=0,starts=all,count=0;
 function storage(store){
   if(data)releaseScratch(data);
   data=new Float32Array(store);
   words=new Uint32Array(store);
   pairs=new Uint16Array(store);
 }
 storage(new ArrayBuffer(32768));
 function polygon(rings,base,roof){
   const start=used,outer=rings[0];
   // Allow for full float rings and an independent end per courtyard.
   let n=6;
   for(let i=0;i<rings.length;i++)n+=1+2*rings[i].length;
   if(used+n>data.length){
      const big=new Uint32Array(Math.max(used+n,2*data.length));
      big.set(words);storage(big.buffer);
   }
   let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
   for(let i=0;i<outer.length;i++){
      const p=outer[i],x=p[0],z=p[1];
      west=Math.min(west,x);east=Math.max(east,x);
      north=Math.min(north,z);south=Math.max(south,z);
   }
   const ox=Math.round(west*100),oz=Math.round(north*100);
   const w=Math.round(east*100)-ox,h=Math.round(south*100)-oz;
   let kind=rings.length>1?COURT:RAW;
   if(kind===RAW&&ox+bias>=0&&oz+bias>=0&&ox+bias<span&&oz+bias<span&&w>0&&h>0&&w<edge&&h<edge){
      kind=outer.length===4?QUAD:POLY;
      for(let j=0;j<outer.length;j++){
         if(!encodable(outer[j][0],ox)||!encodable(outer[j][1],oz)){kind=RAW;break;}
      }
   }
   if(kind===RAW&&outer.length===4&&rectangle(outer))kind=RECT;
   data[used++]=base;data[used++]=roof;
   if(kind===QUAD||kind===POLY){
      words[used++]=w*span+ox+bias;words[used++]=h*span+oz+bias;
      if(kind===QUAD){
         words[used++]=extent(outer,0,ox,w);
         words[used++]=extent(outer,1,oz,h);
      }else{
         for(let i=0;i<outer.length;i++){
            const p=outer[i];
            pairs[2*used]=Math.round(p[0]*100)-ox;
            pairs[2*used+1]=Math.round(p[1]*100)-oz;
            used++;
         }
      }
   }else{
      data[used++]=west;data[used++]=east;data[used++]=north;data[used++]=south;
      if(kind!==RECT)for(let j=0;j<rings.length;j++){
         const r=rings[j];
         if(kind===COURT){words[used]=used+1+2*r.length;used++;}
         for(let k=0;k<r.length;k++){
            data[used++]=r[k][0];data[used++]=r[k][1];
         }
      }
   }
   const index=count++;
   all.push(kind*tag+start);
   // Pad the bucket once so an ordinary body needs just one lookup.
   for(let i=grid(west-1);i<=grid(east+1);i++)for(let j=grid(north-1);j<=grid(south+1);j++){
      const cell=key(i,j);
      let list=cells.get(cell);
      if(!list)cells.set(cell,list=[]);
      list.push(index);
   }
   return index;
 }
 function endAt(index){return index+1===count?used:starts[index+1]&mask;}
 function inside(x,z,start,end,kind,ox,oz,w,h){
    const quad=kind===QUAD,packed=kind===POLY;
    const stride=quad||packed?1:2;
    let odd=false;
    for(let a=start,b=end-stride;a<end;b=a,a+=stride){
       const az=quad?round((oz+ordinate(words[start+1],a-start,h))/100):
         packed?round((oz+pairs[2*a+1])/100):data[a+1];
       const bz=quad?round((oz+ordinate(words[start+1],b-start,h))/100):
         packed?round((oz+pairs[2*b+1])/100):data[b+1];
       if((az>z)===(bz>z))continue;
       const ax=quad?round((ox+ordinate(words[start],a-start,w))/100):
         packed?round((ox+pairs[2*a])/100):data[a];
       const bx=quad?round((ox+ordinate(words[start],b-start,w))/100):
         packed?round((ox+pairs[2*b])/100):data[b];
       if(x<(bx-ax)*(z-az)/(bz-az)+ax)odd=!odd;
    }
    return odd;
 }
 function solid(i,index,x,z,kind,ox,oz,w,h){
   if(kind===RECT)return x>=data[i+2]&&x<data[i+3]&&z>=data[i+4]&&z<data[i+5];
   if(kind===QUAD)return inside(x,z,i+4,i+8,kind,ox,oz,w,h);
   const end=endAt(index);
   if(kind!==COURT)return inside(x,z,kind===RAW?i+6:i+4,end,kind,ox,oz,w,h);
   if(!inside(x,z,i+7,words[i+6],RAW))return false;
   for(let j=words[i+6];j<end;j=words[j])if(inside(x,z,j+1,words[j],RAW))return false;
   return true;
 }
 function intersects(x,y,z,r,ceiling=y){
    if(r<=1)return localHit(x,y,z,r,ceiling);
    // Large canopies reach beyond the padded cell. Look up the same five
    // probes in their own cells instead of scanning every wall in town.
    return localHit(x,y,z,0,ceiling)||localHit(x+r,y,z,0,ceiling)||localHit(x-r,y,z,0,ceiling)||
      localHit(x,y,z+r,0,ceiling)||localHit(x,y,z-r,0,ceiling);
 }
 function localHit(x,y,z,r,ceiling){
    let list,end,start=0;
    if(offsets){
      const a=grid(x)-left,b=grid(z)-top;
      if(a<0||b<0||a>=width||b>=height)return false;
      const bin=a+b*width;
      start=offsets[bin];end=offsets[bin+1];list=ids;
    }else{
      list=cells.get(key(grid(x),grid(z)));
      if(!list)return false;
      end=list.length;
    }
    for(let j=start;j<end;j++){
      const index=list[j],at=starts[index],kind=at>>>28,i=at&mask;
      if(ceiling<data[i]||y>data[i+1])continue;
      let ox=0,oz=0,w=0,h=0;
      if(kind===QUAD||kind===POLY){
        const a=words[i+2],b=words[i+3];
        ox=(a&262143)-bias;w=a>>>18;
        if(x+r<round(ox/100)||x-r>round((ox+w)/100))continue;
        oz=(b&262143)-bias;h=b>>>18;
        if(z+r<round(oz/100)||z-r>round((oz+h)/100))continue;
      }else if(x+r<data[i+2]||x-r>data[i+3]||z+r<data[i+4]||z-r>data[i+5])continue;
      if(solid(i,index,x,z,kind,ox,oz,w,h))return true;
      if(!r)continue;
      if(solid(i,index,x+r,z,kind,ox,oz,w,h)||
         solid(i,index,x-r,z,kind,ox,oz,w,h)||solid(i,index,x,z+r,kind,ox,oz,w,h)||
         solid(i,index,x,z-r,kind,ox,oz,w,h))return true;
    }
    return false;
 }
 // The map needs no stored copy of the render geometry. Emit the outer
 // boundary in its original order, preserving the existing subpixel grid.
 function trace(index,c){
   const at=starts[index],i=at&mask,kind=at>>>28;
   if(kind===RECT){
      c.rect(data[i+2],data[i+4],data[i+3]-data[i+2],data[i+5]-data[i+4]);return;
   }
   const quad=kind===QUAD,packed=kind===POLY;
   const a=words[i+2],b=words[i+3],ox=(a&262143)-bias,oz=(b&262143)-bias;
   const start=i+(quad||packed?4:kind===COURT?7:6);
   const end=quad?start+4:kind===COURT?words[i+6]:endAt(index);
   for(let j=start;j<end;j+=quad||packed?1:2){
      const x=quad?(ox+ordinate(words[start],j-start,a>>>18))/100:
        packed?(ox+pairs[2*j])/100:data[j];
      const z=quad?(oz+ordinate(words[start+1],j-start,b>>>18))/100:
        packed?(oz+pairs[2*j+1])/100:data[j+1];
      const u=Math.round(x*8)/8,v=Math.round(z*8)/8;
      if(j===start)c.moveTo(u,v);else c.lineTo(u,v);
   }
 }
 function compact(){
   if(offsets||!count)return;
   storage(data.buffer.slice(0,used*4));
   let right=-Infinity,bottom=-Infinity,size=0;
   left=top=Infinity;
   for(const [k,v] of cells){
      const j=Math.round(k/4096),i=k-4096*j;
      left=Math.min(left,i);top=Math.min(top,j);
      right=Math.max(right,i);bottom=Math.max(bottom,j);
      size+=v.length;
   }
   width=right-left+1;height=bottom-top+1;
   if(width*height>1e6)return;
   offsets=size<=65535?new Uint16Array(width*height+1):new Uint32Array(width*height+1);
   starts=Uint32Array.from(all);
   ids=count<=65536?new Uint16Array(size):new Uint32Array(size);
   let p=0;
   for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      offsets[j*width+i]=p;
      const list=cells.get(key(i+left,j+top));
      if(list){ids.set(list,p);p+=list.length;}
   }
   offsets[width*height]=p;
   cells.clear();all.length=0;
 }
 return {polygon,intersects,compact,trace};
}
