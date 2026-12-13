import {BufferAttribute} from 'three';
import {releaseScratch} from './scratch.js';

// Accumulate area-weighted triangle normals in one temporary float buffer.
// The renderer only needs signed bytes. Flat faces skip the accumulator,
// terrain also stores its vegetation weight in the remaining byte.
export function packedNormals(geometry,cover=null){
  const a=geometry.attributes.position,idx=geometry.index?.array,p=a.array;
  if(a.itemSize!==3||a.normalized||a.isInterleavedBufferAttribute)throw Error('Expected plain position triples');
  const sum=idx?new Float32Array(p.length):null;
  const n=idx?idx.length:a.count,step=cover?4:3,pixels=new Int8Array(a.count*step);
  function unit(i,x,y,z){
    const k=1/(Math.sqrt(x*x+y*y+z*z)||1),s=cover&&y<0?-127:127;
    pixels[i]=Math.round(s*Math.fround(x*k));
    pixels[i+1]=Math.round(s*Math.fround(y*k));
    pixels[i+2]=Math.round(s*Math.fround(z*k));
  }
  for(let j=0;j<n;j+=3){
    const a=(idx?idx[j]:j)*3,b=idx?idx[j+1]*3:a+3,c=idx?idx[j+2]*3:a+6;
    const cx=p[c]-p[b],cy=p[c+1]-p[b+1],cz=p[c+2]-p[b+2];
    const ax=p[a]-p[b],ay=p[a+1]-p[b+1],az=p[a+2]-p[b+2];
    const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax;
    if(idx){
      sum[a]+=x;sum[a+1]+=y;sum[a+2]+=z;
      sum[b]+=x;sum[b+1]+=y;sum[b+2]+=z;
      sum[c]+=x;sum[c+1]+=y;sum[c+2]+=z;
    }else{
      const o=j*step;
      unit(o,Math.fround(x),Math.fround(y),Math.fround(z));
      for(let k=0;k<3;k++)pixels[o+2*step+k]=pixels[o+step+k]=pixels[o+k];
    }
  }
  if(idx){
    for(let k=0,i=0;k<sum.length;k+=3,i+=step)unit(i,sum[k],sum[k+1],sum[k+2]);
    releaseScratch(sum);
  }
  if(cover)for(let i=0;i<a.count;i++)pixels[4*i+3]=cover[i]>>1;
  geometry.setAttribute(cover?'surface':'normal',new BufferAttribute(pixels,step,true));
  return geometry;
}
