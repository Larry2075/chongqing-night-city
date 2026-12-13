import assert from 'node:assert/strict';
import * as T from 'three';
import {Walls} from '../src/facade-quads.js';
import {gridPosition} from '../src/grid-position.js';
import {obstacles} from '../src/obstacles.js';
import {staticStorage} from '../src/static-storage.js';
import {transportRoutes} from '../src/transport.js';
import {streetInstances} from '../src/street-instances.js';
import {strandCores} from '../src/bridge-details.js';

const close=(a,b,e=1e-8)=>assert(Math.abs(a-b)<=e,`${a} differs from ${b} by more than ${e}`);
const put=(m,x,y,z)=>{m.position.set(x,y,z);return m;};

// Independent cells must snap the same shoreline vertex to the same coordinate.
const point=[-34.579,21.147,59.624],seam=[];
for(const x of [-95,95]){
  const g=new T.BufferGeometry();
  const {center,scale}=gridPosition(g,[...point,x,-1,90],256);
  assert(g.attributes.position.array instanceof Int16Array);
  const p=new T.Vector3().fromBufferAttribute(g.attributes.position,0).multiplyScalar(scale);
  const q=p.add(new T.Vector3(...center)).toArray();
  q.forEach((v,i)=>close(v,point[i],.5/256));
  seam.push(q);
}
assert.deepEqual(seam[0],seam[1]);
{
  const g=new T.BufferGeometry();
  const {scale}=gridPosition(g,[-300,0,4,900,1,3],128);
  assert(g.attributes.position.array instanceof Float32Array);
  assert.equal(scale,1);
}

// Check that a sloping wall retains both eaves and both window counts.
let wall;
const sides=new Walls(new T.MeshBasicMaterial(),false,(...args)=>wall=put(...args));
const a=[-26.031,365.11],b=[17.91,339.111];
sides.quad(a,b,11.243,44.651,48.116,37,25.89,29.31,[142,8,30]);
sides.flush();
const {edge,heights,courses}=wall.geometry.attributes;
assert.equal(edge.data.array.byteLength,24);
const encoded=[...a,...b,11.243,44.651,48.116];
const origin=[wall.position.x,wall.position.z,wall.position.x,wall.position.z,...Array(3).fill(wall.position.y)];
encoded.forEach((v,i)=>close(edge.data.array[i]*wall.scale.x+origin[i],v,.5/128));
assert.equal(heights.getW(0),142);
close(courses.getX(0)/128,25.89,.5/128);close(courses.getY(0)/128,29.31,.5/128);
assert.equal(courses.getZ(0),37);assert.equal(courses.getW(0),30*16+8);

// Both sides of an obstacle can be in different buckets. Holes must remain
// open, even after the scratch storage has been compacted.
const collision=obstacles();
const rect=(x,z,w,h)=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h]];
collision.polygon([rect(-25.04,-30,28.22,60),rect(-18,-8,6,7),rect(-11,7,4,5)],2.25,53);
for(let i=0;i<600;i++)collision.polygon([rect(100+i,15,.5,.5)],1,2);
collision.compact();
assert(!collision.intersects(-15,4,-4,.2));
assert(!collision.intersects(-9,6,10,.55));
assert(collision.intersects(-12.12,4,-4,.18));
assert(collision.intersects(-24,53,-24,.2));
assert(!collision.intersects(-24,53.001,-24,.2));
assert(collision.intersects(3.23,20,4,.106));
assert(collision.intersects(4.51,20,4,1.5));
assert(collision.intersects(699.4,1.5,15.35,.03));

// Half-turn, negative coordinates, thin trim and a shared interleaved buffer.
const palette=Array.from({length:16},(_,i)=>new T.MeshPhongMaterial({color:i+1}));
const street=streetInstances(palette);
street.cube(.014,4.8,.32,palette[15],-21.913,17.18,-130.81,-Math.PI,.52);
let shop;
street.flush(put,m=>shop=m);
const d=shop.geometry.attributes.locationYaw.data;
assert.equal(d.array.byteLength,16);assert.equal(d.array[7]&15,15);
close(d.array[0]*64/65535+shop.position.x,-21.913,64/65535);
close((d.array[4]/65535)**2*256,.014,.00004);
const scene=new T.Scene();
const moving=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2);
moving.instanceMatrix.setUsage(T.DynamicDrawUsage);
// Each projected strand should keep both original anchors in one shared
// buffer. The visibility bounds must cover the bridge, not the unit quad.
const anchors=[-56,21.5,137,-4,56,142,-4,56,142,79,18,175];
let strands;
strandCores((...args)=>strands=put(...args),anchors,'#e83854',.075);
const sg=strands.geometry;
const {startPoint,endPoint}=sg.attributes;
assert.equal(sg.instanceCount,2);
assert.equal(startPoint.data,endPoint.data);
assert.equal(startPoint.data.array.byteLength,48);
assert.deepEqual([...startPoint.data.array],anchors);
for(let i=0;i<anchors.length;i+=3){
  assert(sg.boundingSphere.containsPoint(new T.Vector3().fromArray(anchors,i)));
}
for(const [w,h] of [[1440,810],[554,312],[720,405]]){
  strands.onBeforeRender({getCurrentViewport:v=>v.set(0,0,w,h)});
  assert.deepEqual(strands.material.uniforms.viewport.value.toArray(),[0,0,w,h]);
}
scene.add(shop,moving,strands);
const lamp=new T.DataTexture(new Uint8Array(2),1,1,T.RGFormat);
staticStorage(scene,lamp);
d.onUploadCallback();moving.instanceMatrix.onUploadCallback();lamp.onUpdate(lamp);
startPoint.data.onUploadCallback();
assert.equal(endPoint.data.array,null);
assert.equal(d.array,null);
assert.equal(lamp.image.data,null);
assert(moving.instanceMatrix.array instanceof Float32Array);
assert(shop.geometry.boundingSphere.radius>0);

// Replay every route on both representations, including segment boundaries.
const scratch={p:[0,0,0]};
for(const {path} of transportRoutes){
  const samples=[0,.037,.31,.61,.98,1].map(t=>t*path.length);
  const reference=samples.map(x=>path.sample(x));
  path.compact();
  samples.forEach((x,i)=>assert.deepEqual(path.sample(x,scratch),reference[i]));
}
console.log('Storage checks passed: tile seams, sloped walls, courtyard collisions, bridge strands, GPU release and '+transportRoutes.length+' routes.');
