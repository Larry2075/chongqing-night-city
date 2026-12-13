import * as T from 'three';

// A sleeper or a repeated timber bracket has a distinct origin but often
// exactly the same basis as its neighbours. Index the original Float32
// columns, with no rounding of the translations, Y scale or skewed axes.
const columns=[0,1,2,4,5,6,8,9,10];
const header=`
  uniform highp sampler2D bases;
  attribute vec4 originAndFrame;
  #define USE_INSTANCING
  void main() {
    int key=int(originAndFrame.w);
    ivec2 at=ivec2((key%128)*3,key/128);
    mat4 instanceMatrix=mat4(texelFetch(bases,at,0),
      texelFetch(bases,at+ivec2(1,0),0),
      texelFetch(bases,at+ivec2(2,0),0),vec4(originAndFrame.xyz,1.));
`;
function adapted(material,palette){
  const m=material.clone();
  m.customProgramCacheKey=()=>'repeated-static-frames';
  m.onBeforeCompile=shader=>{
    shader.uniforms.bases={value:palette};
    shader.vertexShader=shader.vertexShader.replace('void main() {',header);
  };
  return m;
}
function same(a,k,table,n){
  for(const c of columns)if(table[n+c]!==a[k+c])return false;
  return true;
}
export function packFrames(scene,excluded){
  const pending=[];
  let total=0;
  scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh||mesh.count<256||mesh.instanceColor||mesh.instanceMatrix.usage!==T.StaticDrawUsage)return;
    const m=mesh.material;
    if(!m.isMeshPhongMaterial||m.transparent||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return;
    total+=mesh.count;pending.push(mesh);
  });
  if(!pending.length)return;
  const table=new Float32Array(12*128*Math.ceil(total/128));
  const lookup=new Map(),blocks=[];
  let size=0;
  for(const mesh of pending){
    const a=mesh.instanceMatrix.array,bits=new Uint32Array(a.buffer,a.byteOffset,a.length);
    const origins=new Float32Array(4*mesh.count);
    const before=size;
    for(let i=0;i<mesh.count;i++){
      const k=i*16;
      let key=0;
      for(const c of columns)key=Math.imul(key^bits[k+c],16777619);
      // A hash match is only a candidate. Check every axis before reuse.
      let id=lookup.get(key);
      while(id!==undefined&&!same(a,k,table,id*12)){
        key=(key+1)|0;id=lookup.get(key);
      }
      if(id===undefined){
        id=size++;lookup.set(key,id);
        for(const c of columns)table[id*12+c]=a[k+c];
      }
      const j=i*4;
      origins[j]=a[k+12];origins[j+1]=a[k+13];origins[j+2]=a[k+14];origins[j+3]=id;
    }
    // Leave varied geometry on the ordinary path when a table is no cheaper.
    if(size-before<mesh.count*.92)blocks.push({mesh,origins});
    else{
      for(const [key,id] of lookup)if(id>=before)lookup.delete(key);
      size=before;
    }
  }
  if(!blocks.length)return;
  const height=Math.ceil(size/128);
  const palette=new T.DataTexture(table.slice(0,height*128*12),384,height,T.RGBAFormat,T.FloatType);
  palette.needsUpdate=true;
  palette.onUpdate=t=>{t.image.data=null;t.onUpdate=null;};
  const materials=new Map();
  for(const {mesh,origins} of blocks){
    const m=mesh.material,g=new T.InstancedBufferGeometry();
    if(!materials.has(m))materials.set(m,adapted(m,palette));
    g.setIndex(mesh.geometry.index);
    for(const [name,a] of Object.entries(mesh.geometry.attributes))g.setAttribute(name,a);
    g.setAttribute('originAndFrame',new T.InstancedBufferAttribute(origins,4));
    g.instanceCount=mesh.count;
    if(!mesh.boundingSphere)mesh.computeBoundingSphere();
    g.boundingSphere=mesh.boundingSphere.clone();
    const next=new T.Mesh(g,materials.get(m));
    next.position.copy(mesh.position);next.quaternion.copy(mesh.quaternion);next.scale.copy(mesh.scale);
    next.visible=mesh.visible;next.frustumCulled=mesh.frustumCulled;
    next.name=mesh.name;next.userData=mesh.userData;next.renderOrder=mesh.renderOrder;
    if(excluded.delete(mesh))excluded.add(next);
    const parent=mesh.parent;
    parent.children[parent.children.indexOf(mesh)]=next;
    next.parent=parent;mesh.parent=null;
    // The builder may still have a handle to the original mesh. No render
    // or collision path needs the old CPU matrix after this replacement.
    mesh.instanceMatrix.array=null;
  }
  return palette;
}
