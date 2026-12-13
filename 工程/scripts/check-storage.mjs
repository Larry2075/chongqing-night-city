import assert from 'node:assert/strict';
import * as T from 'three';
import {packFrames} from '../src/instance-palette.js';
import {fixtures} from '../src/fixtures.js';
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
sides.quad(a,b,15.11,45.51,45.51,51,27,27,[33,4,27],11.29);
sides.flush();
const flat=wall.geometry.attributes;
assert.equal(flat.edge.data.array.byteLength,18);
assert.equal(flat.courses.itemSize,1);
assert.equal(flat.courses.getX(0),51*256+33);
assert.equal(flat.heights.getW(0),27*16+4);
const base=flat.heights.getX(0),skirt=flat.heights.getZ(0);
assert(skirt>0);close(wall.position.y+(base-skirt)/128,11.29,.5/128);
assert(flat.position.count===4);
// An oversized window run or a pitched eave requests full records only
// in the affected tile. Other tiles can still take the short format.
sides.quad(a,b,12,21,21,128,9,9,[123,11,9]);sides.flush();
assert.equal(wall.geometry.attributes.courses.getZ(0),128);
sides.quad(a,b,12,21,21,127,9,9,[255,11,9]);sides.flush();
assert.equal(wall.geometry.attributes.courses.getX(0),32767);
assert.equal(wall.geometry.attributes.heights.getZ(0),0);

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
const d=shop.geometry.attributes.locationYaw;
const parts=shop.material.uniforms.details.value.image.data;
assert.equal(d.array.byteLength,8);assert.equal(parts[2]>>12,15);
assert.equal(parts[3],32768);
const tilt=(parts[0]>>15)|((parts[1]>>15)<<1);
close(shop.material.uniforms.tiltAngles.value.getComponent(tilt)*Math.PI*2/4096,.52,.001);
close(d.array[0]*64/65535+shop.position.x,-21.913,64/65535);
close(((parts[0]&32767)/65535)**2*256,.014,.00004);
// Keep the exact matrices when sharing timber and sleeper orientations.
// Lighting exclusions and the parent transform must follow the replacement.
{
  const root=new T.Scene(),group=new T.Group(),material=new T.MeshPhongMaterial();
  const source=new T.InstancedMesh(new T.BoxGeometry(),material,320);
  const varied=new T.InstancedMesh(new T.BoxGeometry(),material,280);
  const dynamic=new T.InstancedMesh(new T.BoxGeometry(),material,260);
  dynamic.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(group);group.add(source,varied,dynamic);
  const m=new T.Matrix4();
  for(let i=0;i<source.count;i++){
    source.setMatrixAt(i,m.makeRotationY(i%12*.21).setPosition(i,32-i*.01,i*-1.06));
    if(i<varied.count)varied.setMatrixAt(i,m.makeRotationX(i*.014));
  }
  const original=source.instanceMatrix.array.slice(),excluded=new Set([source]);
  const table=packFrames(root,excluded);
  const [packed]=group.children;
  assert(excluded.has(packed)&&!excluded.has(source));
  assert.equal(source.instanceMatrix.array,null);
  assert(varied.instanceMatrix.array&&dynamic.instanceMatrix.array);
  assert.equal(packed.geometry.instanceCount,320);
  const rows=table.image.data,anchors=packed.geometry.attributes.originAndFrame.array;
  for(let i=0;i<source.count;i++){
    const id=anchors[i*4+3];assert(id>=0&&id<12);
    for(let j=0;j<12;j++)close(rows[id*12+j],original[i*16+j],0);
    for(let j=0;j<3;j++)close(anchors[i*4+j],original[i*16+12+j],0);
  }
  const shader={uniforms:{},vertexShader:T.ShaderLib.phong.vertexShader};
  packed.material.onBeforeCompile(shader);
  assert(shader.vertexShader.includes('originAndFrame'));
  assert.equal(shader.uniforms.bases.value,table);
  table.onUpdate(table);assert.equal(table.image.data,null);
}
{
  const root=new T.Scene(),kit=fixtures(()=>{throw Error('unpacked beam');});
  const m=new T.MeshPhongMaterial();
  const markers=[[50.137,7.02,35.771],[-54.407,16.62,-26.054]];
  for(const p of markers)kit.box(1,2,3,m,...p);
  kit.flush(root,{emit(){}},{add(){}});
  const [mesh]=root.children,anchor=mesh.geometry.attributes.anchor;
  assert(anchor.array instanceof Int16Array);mesh.updateMatrixWorld();
  for(let i=0;i<markers.length;i++){
    const actual=new T.Vector3().fromBufferAttribute(anchor,i).applyMatrix4(mesh.matrixWorld);
    actual.toArray().forEach((x,axis)=>close(x,markers[i][axis],.5/512));
    assert(mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld).containsPoint(actual));
  }
}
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
  samples.forEach((x,i)=>{
    const p=path.sample(x,scratch),q=reference[i];
    // Positions are float32 after upload. Allow < 1 mm and compare angles
    // on the circle so that +π and -π represent the same axis.
    for(let j=0;j<3;j++)close(p.p[j],q.p[j],.0003);
    for(const key of ['yaw','pitch']){
      const d=p[key]-q[key];
      close(Math.atan2(Math.sin(d),Math.cos(d)),0,.002);
    }
  });
}
console.log('Storage checks passed: tile seams, sloped walls, courtyard collisions, bridge strands, GPU release and '+transportRoutes.length+' routes.');

// Cell coordinates may be negative and the query can straddle a tile edge.
const {lineIndex}=await import('../src/spatial.js');
const segments=Array.from({length:253},(_,i)=>({
  x:i%21*11-200,z:Math.floor(i/21)*15-173,dx:23*Math.cos(i),dz:-18*Math.sin(i),radius:2+(i%8)
}));
const cells=lineIndex(segments,null,12);
assert.equal(cells.offsets[0],0);
assert.equal(cells.offsets[1],0);
for(let x=-321;x<=172;x+=6.5)for(let z=-282;z<=185;z+=13.5){
  const cell=cells.bin(x,z),hits=cells.ids.subarray(cells.offsets[cell],cells.offsets[cell+1]);
  const indices=[];
  const bin=n=>Math.floor(n/12);
  segments.forEach((p,i)=>{
    if(bin(x)>=bin(Math.min(p.x,p.x+p.dx)-p.radius)&&bin(x)<=bin(Math.max(p.x,p.x+p.dx)+p.radius)&&
       bin(z)>=bin(Math.min(p.z,p.z+p.dz)-p.radius)&&bin(z)<=bin(Math.max(p.z,p.z+p.dz)+p.radius))indices.push(i);
  });
  assert.deepEqual([...hits],indices);
}
