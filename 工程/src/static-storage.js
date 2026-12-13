import {releaseScratch} from './scratch.js';
import * as T from 'three';

// All navigation queries go through district, never through a raycast against
// these buffers. Three retains the counts and GPU handles after upload.
function releaseOwned(){
  // The WebGL upload has copied the bytes. A private staging array can
  // return its storage immediately, even before the next major GC.
  releaseScratch(this.array);this.array=null;
}
function releaseBuffer(){
  this.array=null;
}
// The callback is retained by the attribute. Keeping it at module scope
// releases the construction contexts for the cabin, the driver and the car.
export function uploadOnce(geometry){
  for(const a of Object.values(geometry.attributes))a.onUpload(releaseBuffer);
  geometry.index?.onUpload(releaseBuffer);
}
function releaseImage(texture){
  const image=texture.image;
  if(texture.isCanvasTexture){
    const {width,height}=image;
    texture.image={width,height};
    image.width=image.height=0;
  }else if(texture.isDataTexture){
    if(image.data)releaseScratch(image.data);
    image.data=null;
  }
  texture.onUpdate=null;
}

export function staticStorage(scene,lightMap){
  const attributes=new Set(),textures=new Set([lightMap]);
  const owners=new WeakSet(),shared=new WeakSet();
  function track(a){
    if(!a)return;
    if(a.isInterleavedBufferAttribute)a=a.data;
    if(attributes.has(a)||!a.array)return;
    const b=a.array.buffer;
    if(owners.has(b)||a.usage!==T.StaticDrawUsage)shared.add(b);
    owners.add(b);
    if(a.usage===T.StaticDrawUsage)attributes.add(a);
  }
  scene.traverse(o=>{
    if(!o.geometry)return;
    const g=o.geometry;
    if(g.boundingSphere===null)g.computeBoundingSphere();
    if(o.isInstancedMesh&&o.instanceMatrix.usage===T.StaticDrawUsage&&o.boundingSphere===null)
      o.computeBoundingSphere();
    for(const a of Object.values(g.attributes))track(a);
    track(g.index);track(o.instanceMatrix);track(o.instanceColor);
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(m.map)textures.add(m.map);
      if(m.emissiveMap)textures.add(m.emissiveMap);
      for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture)textures.add(u.value);
    }
  });
  for(const a of attributes)a.onUpload(shared.has(a.array.buffer)?releaseBuffer:releaseOwned);
  for(const t of textures)if(t.isCanvasTexture||t.isDataTexture)t.onUpdate=releaseImage;
}
