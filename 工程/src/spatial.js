// Immutable index for 2D line segments. Each cell owns one consecutive
// range of indices, preserving insertion order at intersections and lifts.
// The empty cell at zero is also used outside the district.
import {releaseScratch} from './scratch.js';
export function lineIndex(lines,margin,size=24){
  const cell=x=>Math.floor(x/size);
  const boxes=new Int32Array(4*lines.length);
  for(let i=0;i<lines.length;i++){
    const p=lines[i],r=margin??p.radius;
    const a=cell(p.x+Math.min(0,p.dx)-r),b=cell(p.x+Math.max(0,p.dx)+r);
    const c=cell(p.z+Math.min(0,p.dz)-r),d=cell(p.z+Math.max(0,p.dz)+r);
    boxes[4*i]=a;boxes[4*i+1]=b;boxes[4*i+2]=c;boxes[4*i+3]=d;
  }
  const built=cellIndex(boxes,lines.length,size);
  releaseScratch(boxes);
  return built;
}

// Already quantised cell bounds avoid retaining whole segment objects
// between paving construction and the first playable frame.
export function cellIndex(boxes,nlines,size) {
  let x0=0,x1=0,z0=0,z1=0;
  for(let k=0;k<nlines*4;k+=4){
    x0=Math.min(x0,boxes[k]);x1=Math.max(x1,boxes[k+1]);
    z0=Math.min(z0,boxes[k+2]);z1=Math.max(z1,boxes[k+3]);
  }
  const width=x1-x0+1,height=z1-z0+1;
  if(!(width*height<2e6))throw Error('Invalid city index bounds');
  const count=new Uint32Array(width*height+2);
  function each(visit){
    for(let i=0;i<nlines;i++){
      const k=i*4;
      for(let z=boxes[k+2];z<=boxes[k+3];z++){
        const start=1+(z-z0)*width-x0;
        for(let x=boxes[k];x<=boxes[k+1];x++)visit(start+x,i);
      }
    }
  }
  each(at=>count[at+1]++);
  let n=0;
  for(let i=0;i<count.length;i++)n=count[i]+=n;
  const ids=nlines<65536?new Uint16Array(n):new Uint32Array(n);
  // Keep the original order. A separate cursor dies with construction.
  const cursor=count.slice();
  each((at,i)=>{ids[cursor[at]++]=i;});
  const offsets=n<65536?new Uint16Array(count):count;
  releaseScratch(cursor);if(offsets!==count)releaseScratch(count);
  const bin=lookup(x0,z0,width,height,size);
  return {bin,offsets,ids};
}

// Keep the temporary bounds and counts out of the retained closure.
function lookup(x0,z0,width,height,size){
  return (x,z)=>{
    const a=Math.floor(x/size)-x0,b=Math.floor(z/size)-z0;
    return a<0||b<0||a>=width||b>=height?0:1+a+b*width;
  };
}
