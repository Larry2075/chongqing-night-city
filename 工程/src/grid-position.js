import * as T from 'three';

// Pack tile-relative coordinates on a single world-aligned lattice. Adjacent
// tiles round a shared point identically. Wide outliers keep float precision.
export function gridCoordinates(values,resolution){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<values.length;i++){
    const axis=i%3;
    lo[axis]=Math.min(lo[axis],values[i]);hi[axis]=Math.max(hi[axis],values[i]);
  }
  const center=lo.map((v,i)=>Math.round((v+hi[i])*.5));
  if(hi.some((v,i)=>Math.max(v-center[i],center[i]-lo[i])*resolution>32767)){
    return {array:values instanceof Float32Array?values:new Float32Array(values),center:[0,0,0],scale:1};
  }
  const array=new Int16Array(values.length);
  for(let i=0;i<values.length;i++)array[i]=Math.round((values[i]-center[i%3])*resolution);
  return {array,center,scale:1/resolution};
}
export function gridPosition(geometry,values,resolution){
  const {array,center,scale}=gridCoordinates(values,resolution);
  geometry.setAttribute('position',new T.BufferAttribute(array,3));
  return {center,scale};
}

// The tiled eaves and curved glass each have a private, repeating map.
// Preserve their original smooth normals, then quantise the positions.
// Multiplying the texture matrix by 1/2048 gives <0.032 texel of error
// at the actual 128-pixel tile size, with no extra shader or sampler.
export function tiledSurface(mesh,precision){
  const g=mesh.geometry,{position,uv,normal}=g.attributes;
  const {center,scale}=gridPosition(g,position.array,precision);
  mesh.position.set(...center);mesh.scale.setScalar(scale);
  const st=new Uint16Array(uv.array.length);
  for(let j=0;j<st.length;j++){
    const q=Math.round(uv.array[j]*2048);
    if(!(q>=0&&q<=65535))throw Error('Roof tile coordinate out of range');
    st[j]=q;
  }
  mesh.material.map.repeat.multiplyScalar(1/2048);
  g.setAttribute('uv',new T.BufferAttribute(st,2));
  if(normal.array instanceof Int8Array&&normal.normalized)return mesh;
  const n=Int8Array.from(normal.array,x=>Math.round(Math.max(-1,Math.min(x,1))*127));
  g.setAttribute('normal',new T.BufferAttribute(n,3,true));
  return mesh;
}
