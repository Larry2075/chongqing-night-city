import assert from 'node:assert/strict';
import './check-crystal.mjs';
import * as T from 'three';
import {obstacles} from '../src/obstacles.js';
import {crossSections} from '../src/road-index.js';
import {simpleCap,skyline} from '../src/skyline.js';
import {packedNormals} from '../src/surface-normals.js';
import {tiledSurface} from '../src/grid-position.js';
import {packFrames} from '../src/instance-palette.js';
import {threeFaces} from '../src/box-faces.js';
import {distanceToTile} from '../src/tile-view.js';

const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<=t,a+' differs from '+b);
const round=Math.fround;

// Retain Earcut's exact diagonal and winding for both input orientations.
for(const poly of [[[0,0],[0,2],[2,0]],[[0,0],[0,2],[2,3],[3,1]]]){
 for(const ring of [poly,poly.slice().reverse()]){
   const ref=T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]).flat();
   assert.deepEqual(simpleCap(ring),ref);
 }
}
for(const ring of [[],[[1,2],[3,4],[5,6]],[[1,1],[1,2],[4,3],[1,1]],
  [[1,1],[2,1],[1.2,1.2],[1,2]],[[0,0],[1,0],[2,1],[1,2],[0,1]]]){
 assert.equal(simpleCap(ring),null);
}

// Check the texture actually used by both drawing passes. The last edge of
// each inner/outer ring must meet its own first corner. A roof across the
// hole would violate the known projected area even with the right outline.
{
 const tiles=[],put=(o,x,y,z)=>{o.position.set(x,y,z);tiles.push(o);return o;};
 const city=skyline(put);
 const ring=[[0,0],[0,13],[15,13],[15,0]];
 const court=[[2,5],[9,5],[9,9],[2,9]];
 const corner=[[18,1],[18,6],[21,5],[20,3],[21,1]];
 for(const [x,z,d] of [[-495.25,56.75,-3],[391.625,191.5,9]]){
   const shifted=r=>r.map(([a,b])=>[x+a,z+b]);
   for(const rings of [[ring,court],[corner]]){
     city.add({x,z,base:11.44+d,bottom:8.812+d,top:22.113+d,heightMeters:30,
       seed:235,type:2,floors:10,rings:rings.map(shifted)});
   }
   city.flush();
 }
 city.finish();
 assert.equal(tiles.length,4);
 for(let t=0;t<tiles.length;t+=2){
   const wall=tiles[t],roof=tiles[t+1],a=wall.geometry,b=roof.geometry;
   const {plots,headers}=wall.material.uniforms;
   assert.equal(plots.value,roof.material.uniforms.plots.value);
   const base=a.attributes.firstCorner.getX(0);
   assert.equal(base,b.attributes.firstCorner.getX(0));
   assert.equal(base,t===0?0:13);assert.equal(a.instanceCount,13);assert.equal(b.instanceCount,1);
   assert.equal(headers.value,26);
   assert.deepEqual(wall.position,roof.position);assert.deepEqual(wall.scale,roof.scale);
   const [x,z,d]=t===0?[-495.25,56.75,-3]:[391.625,191.5,9];
   const data=plots.value.image.data,v=[];
   let face=0;
   for(const r of [ring,court,corner]){
     for(let i=0;i<r.length;i++,face++){
       const row=4*(base+face),tag=data[row+2];
       const next=row+4*(tag<0?tag:1);
       const head=(headers.value+(tag<0?data[next+2]:tag))*4;
       assert.equal(tag<0,i+1===r.length);
       assert.equal(b.attributes.ordinal.getX(face),face);
       for(const [k,j] of [[row,i],[next,(i+1)%r.length]]){
         close(wall.position.x+wall.scale.x*data[k],x+r[j][0]);
         close(wall.position.z+wall.scale.z*data[k+1],z+r[j][1]);
       }
       close((data[head]-data[head+2])/128,8.812+d,.5/128);
       close(data[head]/128,11.44+d,.5/128);close(data[head+1]/128,22.113+d,.5/128);
       assert.equal(data[head+3]>>4,10);
       const p=new T.Vector3(data[row],data[head+1],data[row+1]);
       assert(a.boundingSphere.containsPoint(p)&&b.boundingSphere.containsPoint(p));v.push(p);
     }
   }
   let area=0;
   for(let i=0;i<b.index.count;i+=3){
     const [u,q,r]=[0,1,2].map(j=>v[b.index.getX(i+j)]);
     area+=Math.abs((q.x-u.x)*(r.z-u.z)-(q.z-u.z)*(r.x-u.x))*.5/(128*128);
   }
   const projected=Math.abs(corner.reduce((sum,p,i)=>{
     const q=corner[(i+1)%corner.length];return sum+p[0]*q[1]-p[1]*q[0];},0))*.5;
   close(area,15*13-7*4+projected);
 }
}
function sheet(n){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(3*n),3));
 return g;
}
for(const cols of [2,3,5]){
 for(const breaks of [[],[3],[2,5]]){
   const g=sheet(8*cols);
   crossSections(g,cols,breaks);
   assert(g.streetStrip);
   const indices=g.index?.array||Array.from({length:8*cols},(_,i)=>i);
   let last=[],n=0,restarts=0;
   for(const j of indices){
      if(j===65535){assert(last.length>=4);last=[];restarts++;continue;}
      assert(j<8*cols);
      if(last.length>=2){
         const a=last.at(-2),b=last.at(-1),s=Math.min(a,b,j);
         const f=[a,b,j].map(x=>Math.floor(x/cols));
         assert.equal(Math.max(...f)-Math.min(...f),1);
         assert(!breaks.includes(Math.max(...f))&&Math.max(a,b,j)-s<=cols);
         n++;
      }
      last.push(j);
   }
   assert.equal(restarts,g.restarts);
   assert.equal(n,2*(cols-1)*(7-breaks.length));
 }
}
// Every edge of a closed footway must be incident to exactly two faces.
// In particular no triangle is permitted to run across an opening.
for(const gaps of [[],[3],[2,5]]){
 const g=sheet(8*4),edges=new Map();
 crossSections(g,4,gaps,true);
 let a,b,faces=0,cuts=0;
 for(const c of g.index.array){
   if(c===65535){a=b=null;cuts++;continue;}
   if(a!=null){
     assert(new Set([a,b,c]).size===3);
     for(const [v,w] of [[a,b],[b,c],[c,a]]){
       const lo=Math.min(v,w),hi=Math.max(v,w);
       assert(!gaps.some(row=>lo<row*4&&hi>=row*4));
       const key=lo*32+hi;
       edges.set(key,(edges.get(key)||0)+1);
     }
     faces++;
   }
   a=b;b=c;
 }
 assert.equal(cuts,g.restarts);
 assert.equal(faces,8*(7-gaps.length)+4*(gaps.length+1));
 assert([...edges.values()].every(n=>n===2));
}
assert.throws(()=>crossSections(sheet(7),2));
assert.throws(()=>crossSections(sheet(8),2,[4]));
assert.throws(()=>crossSections(sheet(65538),3));
{
 const g=new T.PlaneGeometry(5.136,4.497,4,2);
 const pos=g.attributes.position.array.slice(),uv=g.attributes.uv.array.slice();
 for(let j=0;j<pos.length/3;j++)pos[j*3+2]=Math.sin(j*.42);
 g.attributes.position.array.set(pos);
 g.computeVertexNormals();
 const ref=g.attributes.normal.array.slice();
 packedNormals(g);
 const m=tiledSurface(new T.Mesh(g,new T.MeshBasicMaterial({map:new T.Texture()})),1024);
 for(let i=0;i<ref.length;i++){
    close(g.attributes.normal.array[i]/127,ref[i],.51/127);
    close(g.attributes.position.array[i]*m.scale.x+m.position.getComponent(i%3),pos[i],.5/1024);
 }
 for(let i=0;i<uv.length;i++)close(g.attributes.uv.array[i]*m.material.map.repeat.x,uv[i],.5/2048);
 const flip=new T.BufferGeometry();
 flip.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,0,1],3));
 packedNormals(flip,new Uint8Array([254,128,0]));
 assert.deepEqual([...flip.attributes.surface.array],[0,127,0,127,0,127,0,64,0,127,0,0]);
}
{
 // For each positive face, the half-turn must match Three's original
 // negative-side vertices (including their texture coordinates).
 const a=threeFaces(),b=new T.BoxGeometry();
 assert.equal(a.index.count,18);
 for(let i=0;i<3;i++)for(let j=0;j<6;j++){
    const k=a.index.getX(i*6+j),n=b.index.getX(i*12+6+j);
    const v=new T.Vector3().fromBufferAttribute(a.attributes.position,k);
    if(i===1){v.y*=-1;v.z*=-1;}else{v.x*=-1;v.z*=-1;}
    const u=new T.Vector3().fromBufferAttribute(b.attributes.position,n);
    assert(v.equals(u));
    assert(new T.Vector2().fromBufferAttribute(a.attributes.uv,k).equals(new T.Vector2().fromBufferAttribute(b.attributes.uv,n)));
 }
 const scene=new T.Scene(),group=new T.Group();scene.add(group);
 const mesh=new T.InstancedMesh(b,new T.MeshPhongMaterial(),512);group.add(mesh);
 const p=new T.Matrix4();
 for(let i=0;i<mesh.count;i++)mesh.setMatrixAt(i,p.makeRotationY(.222*i%1<.5?.12:.35).setPosition(-28+i*.07,7+i*.01,18-i*.058));
 const prev=mesh.instanceMatrix.array.slice();packFrames(scene,new Set());
 const row=group.children[0].geometry.attributes.originAndFrame.array;
 assert(row instanceof Int16Array);
 for(let i=0;i<mesh.count;i++){
   for(let j=0;j<3;j++)close(row[i*4+j]/800,prev[i*16+12+j],.5/800+1e-6);
   assert(row[i*4+3]<0);
 }
 const lens=new T.PerspectiveCamera(60,1,.1,50);
 group.position.set(60,0,0);group.add(lens);group.updateMatrixWorld(true);
 const r={info:{render:{frame:1}}};
 const q=new T.Box3(new T.Vector3(59,-1,-6),new T.Vector3(61,1,-4));
 assert.equal(distanceToTile(r,lens,q),4);
 group.position.x=0;group.updateMatrixWorld(true);r.info.render.frame++;
 assert.equal(distanceToTile(r,lens,q),Infinity);
}

// Independent double-precision ray crossings over the original float32
// positions. Exercise tied extrema, both windings, cell boundaries,
// wide outliers, courtyards, non-integral dimensions and the sign bit.
function contains(r,x,z){
 let odd=false;
 for(let j=0,k=r.length-1;j<r.length;k=j++){
    const [a,b]=r[j],[c,d]=r[k];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd;
 }
 return odd;
}
const square=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
let tests=0;
for(const ring of [
 [[-32.72,.39],[-32.72,2.34],[-29.42,4.23],[-30.51,1.22]],
 [[-51,923.07],[13,908.18],[39,960.43],[-41.04,971.4]],
 [[0,0],[152,13],[19,132],[2,160]],square(1.0345,1.1234,4.232,2.421),
 [[-28,793.21],[51,850],[3.44,881.46],[1.78,880.08],[-43.93,861]],
 [[2100.215,-1538.134],[2139,-1521],[2104,-1522]],
 [[0,0],[41,0],[33,13],[33,13]],
 square(-300.85,22.21,410.613,9.24)
]){
 for(let start=0;start<ring.length;start++)for(const reverse of [false,true]){
    const poly=[...ring.slice(start),...ring.slice(0,start)];
    if(reverse)poly.reverse();
    const rings=[poly];
    const ref=poly.map(v=>v.map(round)),w=obstacles(),idx=w.polygon(rings,2.125,14);
    for(const packed of [false,true]){
       if(packed)w.compact();
       const out=[],emit=(x,y)=>out.push([x,y]);
       w.trace(idx,{moveTo:emit,lineTo:emit,rect(){}});
       if(out.length){
          assert.equal(poly.length,out.length);
          poly.forEach(([x,y],j)=>{close(out[j][0],x,.063);close(out[j][1],y,.063);});
       }
       for(let j=0;j<poly.length;j++){
          const a=ref[j],b=ref[(j+1)%ref.length];
          for(let k=0;k<8;k++){
             const x=a[0]+(b[0]-a[0])*k/8,z=a[1]+(b[1]-a[1])*k/8;
             for(const r of [0,.109,.463,1.2]){
               const expected=contains(ref,x,z)||contains(ref,x+r,z)||contains(ref,x-r,z)||contains(ref,x,z+r)||contains(ref,x,z-r);
               assert.equal(w.intersects(x,2.125,z,r),expected);
               assert.equal(w.intersects(x,14.001,z,r),false);tests+=2;
             }
          }
       }
    }
 }
}
console.log('Geometry checks passed, including '+tests+' polygon probes.');
