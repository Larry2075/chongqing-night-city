import * as THREE from 'three';
import {coreHeight,CORE_SLOPE} from '../data/site-survey.js';
import {onBank,bankPoint,bankAngle,bankOffset} from './bank.js';
const alongBank=new THREE.Matrix4().makeRotationY(-bankAngle).setPosition(0,0,bankOffset);
export function calibratedDistrict(world,bank=false) {
  if(bank){
    const polygon=(rings,base,top)=>world.polygon(rings.map(r=>r.map(p=>onBank(...p))),coreHeight(base),coreHeight(top));
    return {...world,polygon,
      path:(points,width,above)=>world.path(points.map(([x,y,z])=>bankPoint([x,coreHeight(y),z])),width,above),
      block:(x,z,w,d,base,top)=>polygon([[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]],base,top)
    };
  }
  return {...world,
    path:(points,width,above)=>world.path(points.map(([x,y,z])=>[x,coreHeight(y),z]),width,above),
    block:(x,z,w,d,base,top)=>world.block(x,z,w,d,coreHeight(base),coreHeight(top)),
    polygon:(rings,base,top)=>world.polygon(rings,coreHeight(base),coreHeight(top)),
    terrain:(ring,y)=>world.terrain(ring,coreHeight(y))
  };
}
export function calibrateCoreObjects(objects,bank=false) {
  calibrate(objects);
  if(bank)for(const object of objects)if(!object.userData.worldElevation)object.applyMatrix4(alongBank);
}
function calibrate(objects) {
  const high=new THREE.Matrix4().makeScale(1,CORE_SLOPE,1);
  high.elements[13]=coreHeight(2.28)-2.28*CORE_SLOPE;
  const low=new THREE.Matrix4().makeScale(1,coreHeight(1),1);
  const bounds=new THREE.Box3();
  for(const object of objects) {
    if(object.userData.worldElevation)continue;
    if(object.isGroup) {
      object.position.y=coreHeight(object.position.y);
      object.scale.y*=CORE_SLOPE;
      continue;
    }
    if(!object.isMesh)continue;
    object.updateMatrixWorld(true);
    // Most pieces lie in just one affine height band. Keep the common
    // geometry and transform its matrix, including pitched and skewed beams.
    if(object.geometry.type==='BoxGeometry'){
      if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
      bounds.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld);
      if(bounds.max.y<=0)continue;
      if(bounds.min.y>=2.28 || (bounds.min.y>=0&&bounds.max.y<=2.28)){
        object.matrix.premultiply(bounds.min.y>=2.28?high:low);
        object.matrixAutoUpdate=false;object.matrixWorldNeedsUpdate=true;
        continue;
      }
    }
    const geometry=object.geometry.clone().applyMatrix4(object.matrixWorld);
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,coreHeight(p.getY(i)));
    p.needsUpdate=true;
    if(object.geometry.userData.strata){
      // Positions below the Jiabin terrace use the steeper riverbank scale.
      const normals=geometry.attributes.normal,n=new THREE.Vector3();
      for(let i=0;i<normals.count;i++){
        const y=p.getY(i);
        n.fromBufferAttribute(normals,i);
        n.y/=y<=0?1:y<coreHeight(2.28)?coreHeight(1):CORE_SLOPE;
        n.normalize();
        normals.setXYZ(i,n.x,n.y,n.z);
      }
    }else geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    object.geometry=geometry;object.position.set(0,0,0);object.quaternion.identity();object.scale.set(1,1,1);object.updateMatrix();
  }
}
