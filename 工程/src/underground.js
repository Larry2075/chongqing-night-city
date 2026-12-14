// One indexed sweep. The same b–A diagonal is used for all wheel and
// foot queries. Shared cross sections at the junctions keep the junction
// floor and both bearing lines of the roof at matching elevations.
import * as T from 'three';
import {ringMesh} from './ring-mesh.js';
import {ringSurface} from './ring-surface.js';
import {fitUnderground} from './ring-contact.js';
import {dressPortals} from './ring-portals.js';

export function underground(kit){
 const mesh=ringMesh(),{ways,xyz,chart,indices}=mesh;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(xyz,3));
 g.setAttribute('chart',new T.BufferAttribute(chart,4));
 g.setIndex(new T.BufferAttribute(indices,1));
 const shell=kit.put(new T.Mesh(g,ringSurface()),-104,16,-242);
 shell.scale.set(1/128,1/1024,1/128);
 shell.userData.boreWall=true;
 shell.userData.noMerge=shell.userData.noReflection=shell.userData.noShadow=true;
 shell.name='解放碑 · 地下环道';
 fitUnderground(mesh);
 dressPortals(kit,ways);
}
