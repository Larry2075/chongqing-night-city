import * as T from 'three';

// All navigation queries go through district, never through a raycast against
// these buffers. Three retains the counts and GPU handles after upload.
function releaseBuffer(){
  this.array=null;
}
function releaseImage(texture){
  const image=texture.image;
  if(texture.isCanvasTexture){
    const {width,height}=image;
    texture.image={width,height};
    image.width=image.height=0;
  }else if(texture.isDataTexture){
    image.data=null;
  }
  texture.onUpdate=null;
}

export function staticStorage(scene,lightMap){
  const attributes=new Set(),textures=new Set([lightMap]);
  function track(a){
    if(!a)return;
    if(a.isInterleavedBufferAttribute)a=a.data;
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
  for(const a of attributes)a.onUpload(releaseBuffer);
  for(const t of textures)if(t.isCanvasTexture||t.isDataTexture)t.onUpdate=releaseImage;
}
