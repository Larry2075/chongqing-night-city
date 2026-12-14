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
  // r170 computes both camera-space matrices immediately before drawing
  // each object. Nothing persists between draws, even across the shadow,
  // mirror and main passes. Only the payload arrays are shared. Local and
  // world transforms remain usable by the simulation outside the renderer.
  const view=new T.Matrix4().elements,normal=new T.Matrix3().elements;
  const fix=fixedTiles();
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
    o.modelViewMatrix.elements=view;o.normalMatrix.elements=normal;
    // The city is fixed in world space. Direct children stay at the root
    // for the entire game. Nested meshes still need the parent transform.
    if(o.parent===scene&&scene.isScene&&scene.parent===null&&o.matrixWorldAutoUpdate){
      if(o.matrixAutoUpdate)o.updateMatrix();
      o.matrixWorld=o.matrix;o.matrixWorldAutoUpdate=false;fix(o);
    }
    const g=o.geometry;
    if(g.boundingSphere===null)g.computeBoundingSphere();
    if(o.isInstancedMesh&&o.instanceMatrix.usage===T.StaticDrawUsage&&o.boundingSphere===null)
      o.computeBoundingSphere();
    // Culling and sorting use the sphere. With no CPU raycasts or vertex
    // reads left, the construction AABB cannot be recomputed or needed.
    g.boundingBox=null;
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

// Only the city takes this path. Vehicles, pedestrians, the shoulder
// stream and the player retain their own mutable transforms. Keep the
// exact matrix, including calibrated beam shear. A frozen identity pair
// replaces two linked Euler/quaternion callbacks on each fixed tile.
function fixedTiles(){
  const turn=Object.freeze(new T.Euler()),unit=Object.freeze(new T.Quaternion());
  const up=Object.freeze(new T.Vector3(0,1,0)),origin=Object.freeze(new T.Vector3());
  const scales=new Map(),identity=new T.Matrix4();
  Object.freeze(identity.elements);Object.freeze(identity);
  return function fix(o){
    if(!o.isMesh||o.children.length||o.instanceMatrix&&o.instanceMatrix.usage!==T.StaticDrawUsage)return;
    for(const a of Object.values(o.geometry.attributes))
      if((a.isInterleavedBufferAttribute?a.data:a).usage!==T.StaticDrawUsage)return;
    if(!o.quaternion.equals(unit)||!o.rotation.equals(turn))return;
    o.matrixAutoUpdate=false;
    Object.defineProperties(o,{quaternion:{value:unit},rotation:{value:turn}});
    if(o.up.equals(up))o.up=up;
    if(o.position.equals(origin))Object.defineProperty(o,'position',{value:origin});
    const {x,y,z}=o.scale;
    if(x===y&&x===z){
      if(!scales.has(x))scales.set(x,Object.freeze(new T.Vector3(x,y,z)));
      Object.defineProperty(o,'scale',{value:scales.get(x)});
    }
    if(o.matrix.equals(identity))o.matrix=o.matrixWorld=identity;
  };
}
