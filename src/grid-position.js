import * as T from 'three';

// Pack tile-relative coordinates on a single world-aligned lattice. Adjacent
// tiles round a shared point identically. Wide outliers keep float precision.
export function gridPosition(geometry,values,resolution){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<values.length;i++){
    const axis=i%3;
    lo[axis]=Math.min(lo[axis],values[i]);hi[axis]=Math.max(hi[axis],values[i]);
  }
  const center=lo.map((v,i)=>Math.round((v+hi[i])*.5));
  if(hi.some((v,i)=>Math.max(v-center[i],center[i]-lo[i])*resolution>32767)){
    geometry.setAttribute('position',new T.Float32BufferAttribute(values,3));
    return {center:[0,0,0],scale:1};
  }
  const array=new Int16Array(values.length);
  for(let i=0;i<values.length;i++)array[i]=Math.round((values[i]-center[i%3])*resolution);
  geometry.setAttribute('position',new T.BufferAttribute(array,3));
  return {center,scale:1/resolution};
}
