import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {skyline} from '../src/skyline.js';
import {apartmentZone,gardenHouse} from '../src/jiangbei-homes.js';
import {streetDetail} from '../src/balconies.js';
import {fitSurvey} from './setbacks.mjs';
import {contactMesh} from '../src/contact-mesh.js';
import {decodeTerrain} from '../src/terrain-tiles.js';
import {inflate} from '../src/relief-codec.js';
import {packet} from '../data/surface.js';

// Re-read the same two packed arrays the vertex shader uses. Verify the
// address above 65535 too. Some southern blocks are in the second page.
const soil=contactMesh();
for(const tile of decodeTerrain(inflate(packet),soil.keep)){}
const all=[];
const city=skyline((obj,x,y,z)=>{
  obj.position.set(x,y,z);all.push(obj);return obj;
},null,soil.height);
const {records}=fitSurvey();
for(const p of records.values())if(!p.detailed||apartmentZone(p.x,p.z)||gardenHouse(p.x,p.z))city.add(p);
city.finish();
const boxes=all.find(o=>o.geometry.attributes.address);
const {headers,plots}=boxes.material.uniforms,data=plots.value.image.data;
const faces=new Map();
const bound=new Map();
const step=8,radius=86+step/Math.SQRT2;
let homes=0,shop=0,checked=0;
const towers=new Set();
for(const obj of all){
  const g=obj.geometry,offset=g.attributes.firstCorner;
  if(!offset||g.attributes.ordinal)continue;
  for(let j=0;j<g.instanceCount;j++){
    const index=offset.getX(0)+j,k=4*index,t=data[k+2],w=data[k+3];
    const b=k+4*(t<0?t:1);
    const head=4*(headers.value+(t<0?data[b+2]:t));
    const kind=data[head+3]&15;
    if(kind!==8&&kind!==9)continue;
    const x=obj.position.x+data[k]/128,z=obj.position.z+data[k+1]/128;
    const dx=(data[b]-data[k])/128,dz=(data[b+1]-data[k+1])/128;
    const len=Math.hypot(dx,dz),levels=data[head+3]>>4;
    assert(levels>=2&&levels<=127);
    if(levels>10)towers.add(head);
    homes++;
    if(w<0){
      const bays=(w&32767)>>8,sill=data[head]/128;
      const jamb=Math.floor(bays*(((w&255)*73)&255)/256);
      assert(bays>=2);
      for(const v of [.5,.18,.82]){
        const f=(jamb+v)/bays;
        const ground=soil.height(x+dx*f-.09*dz/len,z+dz*f+.09*dx/len);
        assert(Math.abs(sill-ground)<.077,`Door above grade ${x}, ${z}`);
      }
      shop++;
    }
    if(len<300/128)continue;
    faces.set(index,{levels,center:obj.position});
    // Every possible camera position is at most half a cell diagonal
    // from a grid point. Count the inflated circle for an upper bound.
    const a=x+Math.floor(dx*64)/128,c=z+Math.floor(dz*64)/128;
    for(let i=Math.ceil((a-radius)/step);i<=(a+radius)/step;i++){
      const span=Math.sqrt(radius*radius-(i*step-a)**2);
      for(let q=Math.ceil((c-span)/step);q<=(c+span)/step;q++){
        const key=i+4096*q;bound.set(key,(bound.get(key)||0)+levels);
      }
    }
  }
}
const geo=boxes.geometry,refs=geo.attributes.address;
let peak=0;
for(const n of bound.values())peak=Math.max(peak,n);
assert(peak<=refs.count,`Window cache needs at most ${peak} slots, has ${refs.count}`);
const camera={position:new Vector3()};
const used=new Set();
for(let u=-720;u<=1170;u+=92)for(let v=-580;v<1550;v+=92){
 camera.position.set(u,15,v);streetDetail(camera);
 for(let j=0;j<geo.instanceCount;j++){
   const record=refs.getX(j)+((refs.getW(j)>>7)<<16);
   const h=faces.get(record);
   assert(h);
   assert.equal(refs.getY(j)-2048,h.center.x);
   assert.equal(refs.getZ(j)-2048,h.center.z);
   assert((refs.getW(j)&127)<h.levels);
   used.add(record);checked++;
 }
}
assert.equal(used.size,faces.size);
assert.equal(towers.size,22);
assert(homes>20000&&shop>3000&&shop<homes);
console.log('Residential elevations',{homes,shop,towers:towers.size,balconyFaces:used.size,checked,peak,slots:refs.count});
