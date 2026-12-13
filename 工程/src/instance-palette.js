import {threeFaces,skewFaces} from './box-faces.js';
import {releaseScratch} from './scratch.js';
import * as T from 'three';

// A sleeper or a repeated timber bracket has a distinct origin but often
// exactly the same basis as its neighbours. Index the original Float32
// columns, preserving Y scale and skewed axes. Local groups with a small
// enough envelope keep their centres on a millimetre-scale lattice.
const grid=800;
const columns=[0,1,2,4,5,6,8,9,10];
const header=`
  uniform highp sampler2D bases;
  attribute vec4 originAndFrame;
  #define USE_INSTANCING
  void main() {
    int key=int(originAndFrame.w);
    vec3 origin=originAndFrame.xyz;
    if(key<0){
       origin*=1./${grid}.;
       key=-1-key;
    }
    ivec2 at=ivec2((key%128)*3,key/128);
    mat4 instanceMatrix=mat4(texelFetch(bases,at,0),
      texelFetch(bases,at+ivec2(1,0),0),
      texelFetch(bases,at+ivec2(2,0),0),vec4(origin,1.));
`;
// The shader still uses the exact packed affine frame. Parent transforms
// (including the grade of Hongya's terraces) are applied before the test.
function adapted(material,palette,solid){
  const m=material.clone();
  m.customProgramCacheKey=()=>solid?'solid-static-frames':'repeated-static-frames';
  m.onBeforeCompile=shader=>{
    shader.uniforms.bases={value:palette};
    shader.vertexShader=shader.vertexShader.replace('void main() {',(solid?skewFaces:'')+header);
    if(solid)shader.vertexShader=shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        vec3 center=(modelMatrix*vec4(origin,1.)).xyz;
        float facing=frameSide(center,mat3(modelMatrix)*mat3(instanceMatrix));
        objectNormal*=facing;
      `).replace('#include <begin_vertex>',`vec3 transformed=boxCorner(facing);`);
  };
  return m;
}
function same(a,k,table,n){
  for(let i=0;i<9;i++)if(table[n+columns[i]]!==a[k+columns[i]])return false;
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
  let table=new Float32Array(12*128*Math.min(48,Math.ceil(total/128)));
  const lookup=new Map(),blocks=[];
  let size=0;
  for(const mesh of pending){
    const a=mesh.instanceMatrix.array,bits=new Uint32Array(a.buffer,a.byteOffset,a.length);
    // Negative frame numbers denote local signed-short coordinates.
    // Keep wide groups such as the track bed entirely in Float32.
    let tight=size+mesh.count<=32768;
    if(tight)for(let j=12;j<a.length;j+=16){
       if(Math.max(Math.abs(a[j]),Math.abs(a[j+1]),Math.abs(a[j+2]))*grid>32767){
          tight=false;break;
       }
    }
    const origins=tight?new Int16Array(4*mesh.count):new Float32Array(4*mesh.count);
    const before=size;
    for(let i=0;i<mesh.count;i++){
      const k=i*16;
      let key=0;
      for(let t=0;t<9;t++)key=Math.imul(key^bits[k+columns[t]],16777619);
      // A hash match is only a candidate. Check every axis before reuse.
      let id=lookup.get(key);
      while(id!==undefined&&!same(a,k,table,id*12)){
        key=(key+1)|0;id=lookup.get(key);
      }
      if(id===undefined){
        id=size++;lookup.set(key,id);
        if(12*size>table.length){
          const old=table;table=new Float32Array(old.length*2);table.set(old);releaseScratch(old);
        }
        for(let t=0;t<9;t++)table[id*12+columns[t]]=a[k+columns[t]];
      }
      const j=i*4;
      if(tight){
         origins[j]=Math.round(a[k+12]*grid);origins[j+1]=Math.round(a[k+13]*grid);
         origins[j+2]=Math.round(a[k+14]*grid);origins[j+3]=-id-1;
      }else{
         origins[j]=a[k+12];origins[j+1]=a[k+13];origins[j+2]=a[k+14];origins[j+3]=id;
      }
    }
    // Leave varied geometry on the ordinary path when a table is no cheaper.
    if(size-before<mesh.count*.92)blocks.push({mesh,origins});
    else{
      lookup.forEach((id,key)=>{if(id>=before)lookup.delete(key);});
      releaseScratch(origins);
      size=before;
    }
  }
  if(!blocks.length){releaseScratch(table);return;}
  const height=Math.ceil(size/128);
  const palette=new T.DataTexture(table.slice(0,height*128*12),384,height,T.RGBAFormat,T.FloatType);
  releaseScratch(table);
  palette.needsUpdate=true;
  palette.onUpdate=t=>{t.image.data=null;t.onUpdate=null;};
  const tables=[new Map(),new Map()],half=threeFaces();
  for(const {mesh,origins} of blocks){
    const m=mesh.material,g=new T.InstancedBufferGeometry();
    const cube=mesh.geometry;
    const solid=m.side===T.FrontSide&&cube.type==='BoxGeometry'&&cube.attributes.position.count===24&&cube.index?.count===36;
    const materials=tables[Number(solid)];
    if(!materials.has(m))materials.set(m,adapted(m,palette,solid));
    g.setIndex(solid?half.index:cube.index);
    for(const [name,a] of Object.entries(mesh.geometry.attributes))g.setAttribute(name,a);
    g.setAttribute('originAndFrame',new T.InstancedBufferAttribute(origins,4));
    g.instanceCount=mesh.count;
    if(!mesh.boundingSphere)mesh.computeBoundingSphere();
    g.boundingSphere=mesh.boundingSphere.clone();
    if(origins instanceof Int16Array)g.boundingSphere.radius+=1/grid;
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
    releaseScratch(mesh.instanceMatrix.array);mesh.instanceMatrix.array=null;
  }
  return palette;
}
