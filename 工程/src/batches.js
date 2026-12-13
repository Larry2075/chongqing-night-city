import {gridPosition} from './grid-position.js';
import {channel} from './texture-packing.js';
import {packFrames} from './instance-palette.js';
import {lampHalos} from './lamplight.js';
import {streetLights} from './street-instances.js';
import {nursery} from './plantings.js';
import {addCanopies} from './canopy.js';
import * as T from 'three';

// Project the small pools of indirect light once. This is not a shadow map:
// texels store additive warm/cool illumination at the street and quay levels.
function floorLight(size){
  const scale=size/1024,pixels=new Uint8Array(size*size*2);
  function emit(x,y,z,c,strength,radius){
    if(y>50||strength<.09)return;
    const u=(x+155)*1.34*scale,v=(z+290)*1.34*scale;
    const r=Math.min(21,radius*1.34)*scale,w=1/(r*r);
    let i=Math.max(0,Math.floor(u-r)),last=Math.min(size-1,u+r);
    const s=Math.min(95,27*strength)/(1+y*.024);
    for(let j=Math.max(0,Math.floor(v-r));j<=Math.min(size-1,v+r);j++){
      const h=(j-v)**2;
      for(let k=i;k<=last;k++){
        const att=1-((k-u)**2+h)*w;
        if(att<=0)continue;
        const a=s*att*att,o=2*(j*size+k);
        pixels[o]=Math.min(255,pixels[o]+a*c.r+.38);
        pixels[o+1]=Math.min(255,pixels[o+1]+a*c.b+.38);

      }
    }
  }
  return {emit,finish:()=>channel(pixels,size,size,false,2)};
}
export function batchCity(scene,mobile=false,kit){
  const batches=new Map(),drop=new Set(),lowCost=new Set(),lights=floorLight(mobile?448:704);
  const bounds=new T.Box3(),point=new T.Vector3(),size=new T.Vector3();
  const unit=new T.BoxGeometry(1,1,1);
  const v0=new T.Vector3(),vx=new T.Vector3(),vy=new T.Vector3(),vz=new T.Vector3();
  const tmp=new T.Matrix4();
  const isPinned=o=>o.userData.noMerge||(o.parent&&o.parent!==scene&&isPinned(o.parent));
  const river=[],trees=nursery(),lamps=lampHalos();
  let waterline=[];
  const silk=new T.Color(1,.078,.008);
  function emitSolid(m){
    if(m.emissive&&m.emissiveIntensity>0&&m.emissive.getHex()){
      if(m.emissiveIntensity>1.05&&Math.max(size.x,size.y,size.z)<.61&&point.y>1.35)
        lamps.add(point,m.emissive,Math.min(1.4,m.emissiveIntensity*.68));
      lights.emit(point.x,point.y,point.z,m.emissive,m.emissiveIntensity,Math.min(10,3.6+Math.max(size.x,size.z)*.42));
    }
  }
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,m=o.material;
    if(o.userData.waterline)waterline=o.userData.waterline;
    if(g.attributes.locationYaw){streetLights(o,lights.emit);return;}
    if(m.name==='river'||(g.type==='BoxGeometry'&&g.parameters.width===5400)){
      river.push(o);return;
    }
    if(o.isInstancedMesh&&m.name==='silk'){
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,tmp);tmp.premultiply(o.matrixWorld);point.setFromMatrixPosition(tmp);
        lamps.add(point,silk,.92);lights.emit(point.x,point.y,point.z,silk,.42,2.6);
      }
    }
    if(o.isInstancedMesh && m.emissive && m.emissiveIntensity>.32 &&
      m.emissive.getHex() && o.instanceMatrix.usage===T.StaticDrawUsage){
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,tmp);tmp.premultiply(o.matrixWorld);point.setFromMatrixPosition(tmp);
        if(o.userData.worldLamp){
          if(!g.boundingBox)g.computeBoundingBox();
          bounds.copy(g.boundingBox).applyMatrix4(tmp);
          bounds.getCenter(point);bounds.getSize(size);
          emitSolid(m);
        }else lights.emit(point.x,point.y,point.z,m.emissive,m.emissiveIntensity*.34,2.63);
      }
    }
    if(o.isInstancedMesh||Array.isArray(m)||!g.attributes.position)return;
    if(!g.boundingBox)g.computeBoundingBox();
    bounds.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    bounds.getCenter(point);bounds.getSize(size);
    const hidden=o.userData.hideInIllustration||(bounds.min.z>165&&bounds.max.x<211);
    o.userData.hideInIllustration=hidden;
    if(g.type==='IcosahedronGeometry'&&size.y>1.32&&m.color?.g>m.color?.r*1.23&&point.y<92){
      trees.push({x:point.x,y:point.y,z:point.z,rx:size.x*.5,ry:size.y*.5,rz:size.z*.5});
      drop.add(o);return;
    }
    emitSolid(m);
    if(isPinned(o)||!g.attributes.normal||!g.attributes.uv||g.attributes.position.count>4000||m.isShaderMaterial)return;
    const box=g.type==='BoxGeometry'&&g.attributes.position.count===24&&g.index?.count===36;
    const sector=(Math.abs(point.x)<177&&point.z<150&&point.z>-205)?'core':(point.z>585?'upstream':point.x>202?'east':'west');
    const key=m.uuid+':'+Number(hidden)+':'+box+':'+sector;
    if(!batches.has(key))batches.set(key,{m,box,hidden,objects:[],count:0,ni:0,indexed:false});
    const b=batches.get(key);
    if(g.index)b.indexed=true;
    b.objects.push(o);b.count+=g.attributes.position.count;b.ni+=g.index?.count??g.attributes.position.count;
    drop.add(o);
  });
  // Removing ten thousand children individually is quadratic in Three.js.
  const detached=new Set();
  for(const o of drop)detached.add(o.parent);
  for(const parent of detached){
    parent.children=parent.children.filter(o=>!drop.has(o));
  }
  for(const {m,box,hidden,objects,count,ni,indexed} of batches.values()){
    let mesh;
    if(box){
      mesh=new T.InstancedMesh(unit,m,objects.length);
      // Some buildings have been transformed to absolute street elevations.
      // Recover the local axes from corners, including their calibrated heights.
      objects.forEach((obj,i)=>{
        const p=obj.geometry.attributes.position;
        v0.fromBufferAttribute(p,0);
        vx.fromBufferAttribute(p,5).sub(v0).negate();
        vy.fromBufferAttribute(p,2).sub(v0).negate();
        vz.fromBufferAttribute(p,1).sub(v0).negate();
        v0.addScaledVector(vx,-.5).addScaledVector(vy,-.5).addScaledVector(vz,-.5);
        tmp.makeBasis(vx,vy,vz).setPosition(v0).premultiply(obj.matrixWorld);
        mesh.setMatrixAt(i,tmp);
      });
      mesh.computeBoundingSphere();
    } else {
      // Preserve indexing and avoid the temporary non-indexed copy.
      const g=new T.BufferGeometry(),pos=new Float32Array(count*3),normal=new Int8Array(count*3),uv=m.map||m.emissiveMap?new Float32Array(count*2):null;
      const ix=!indexed?null:count>65534?new Uint32Array(ni):new Uint16Array(ni);
      let start=0,cursor=0;
      const nm=new T.Matrix3();
      for(const o of objects){
        const geo=o.geometry,a=geo.attributes;
        nm.getNormalMatrix(o.matrixWorld);
        for(let j=0;j<a.position.count;j++){
          v0.fromBufferAttribute(a.position,j).applyMatrix4(o.matrixWorld).toArray(pos,(start+j)*3);
          vx.fromBufferAttribute(a.normal,j).applyNormalMatrix(nm).multiplyScalar(127).toArray(normal,(start+j)*3);
          if(uv){uv[2*(start+j)]=a.uv.getX(j);uv[2*(start+j)+1]=a.uv.getY(j);}
        }
        if(geo.index){for(const index of geo.index.array)ix[cursor++]=start+index;}
        else if(ix)for(let j=0;j<a.position.count;j++)ix[cursor++]=start+j;
        start+=a.position.count;
      }
      const {center,scale}=gridPosition(g,pos,512);
      g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
      if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2));
      if(ix)g.setIndex(new T.BufferAttribute(ix,1));
      mesh=new T.Mesh(g,m);mesh.position.set(...center);mesh.scale.setScalar(scale);g.computeBoundingSphere();
    }
    mesh.userData.hideInIllustration=hidden;scene.add(mesh);
    const sphere=box?mesh.boundingSphere:mesh.geometry.boundingSphere;
    if(sphere.radius*mesh.scale.x<8||m.transparent)lowCost.add(mesh);
  }
  kit?.flush(scene,lights,lamps);
  lamps.finish(scene);
  addCanopies(scene,trees);
  const lightMap=lights.finish();
  // The river samples the reflected city and must never draw into its own map.
  for(const o of river)lowCost.add(o);
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const mat=o.material;
    if((mat?.transparent&&!o.userData.reflectStrands)||o.userData.noReflection||o.userData.groundTile||
       (o.isInstancedMesh&&o.instanceMatrix.usage===T.StaticDrawUsage&&
        (mat.userData.noReflection||mat.map&&!mat.isMeshBasicMaterial&&!mat.emissiveMap)))
      lowCost.add(o);
  });
  packFrames(scene,lowCost);
  stablePrograms(scene);
  return {lightMap,reflectionExclusions:[...lowCost],river,waterline};
}

// Instance colours and ordinary instances compile different attribute
// layouts. Keep the renderer on the matching program instead of requesting
// the other layout every time a reflected object changes draw order.
function stablePrograms(scene){
 const variants=new Map();
 scene.traverse(o=>{
   const m=o.material;
   if(!m||!(m.isMeshPhongMaterial||m.isMeshBasicMaterial)||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return;
   const key=o.isInstancedMesh?o.instanceColor?2:1:0;
   let slots=variants.get(m);
   if(!slots){
     slots=[];slots[key]=m;variants.set(m,slots);
   }else o.material=slots[key]??=m.clone();
 });
}
