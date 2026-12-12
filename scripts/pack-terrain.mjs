import {geo,terrainHeight} from '../src/geography.js';
import {terrainTiles,decodeTerrain} from '../src/terrain-tiles.js';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';

// Do the DEM, grade and quay work at build time. Delta-code before gzip so that
// repeated quadtree patterns stay inexpensive, without discarding any triangles.
export async function terrainPlugin(out,root){
  const {triangles,...survey}=geo;
  const packet=[],counts={};
  function write(value){
    let n=((value<<1)^(value>>31))>>>0;
    while(n>127){packet.push(128|(n&127));n>>>=7}
    packet.push(n);
  }
  const tiles=[];
  for(const [key,points] of Object.entries(triangles)){
    const batch=terrainTiles(points,terrainHeight);
    counts[key]=batch.length;
    tiles.push(...batch);
  }
  write(tiles.length);
  for(const {vertices,indices} of tiles){
    write(vertices.length/3);write(indices.length);
    for(let axis=0;axis<3;axis++){
      let prev=0;
      for(let i=axis;i<vertices.length;i+=3){
        const value=Math.round(vertices[i]*10000);write(value-prev);prev=value;
      }
    }
    let prev=0;for(const i of indices){write(i-prev);prev=i}
  }
  const bytes=Buffer.from(packet);
  const decoded=decodeTerrain(bytes);
  let count=0;
  for(const [i,tile] of decoded.entries()){
    const input=tiles[i];
    if(tile.indices.length!==input.indices.length||tile.indices.some((v,j)=>v!==input.indices[j])||
      tile.vertices.some((v,j)=>Math.abs(v-input.vertices[j])>.00013))throw Error('Terrain round trip error');
    count+=tile.indices.length/3;
  }
  if(count!==Object.values(triangles).reduce((s,v)=>s+v.length/6,0))throw Error('Lost survey triangles');
  const packed=gzipSync(bytes,{level:9});
  const name='dem-'+createHash('sha256').update(packed).digest('hex').slice(0,12)+'.bin';
  await writeFile(new URL(name,out),packed);
  console.log('Survey terrain:',tiles.length,'tiles,',count,'triangles,',packed.length,'bytes');
  return {name:'survey',setup(build){
    build.onLoad({filter:/[/\\]data[/\\]geography\.js$/},()=>({
      resolveDir:root,contents:`
      import {gunzipSync} from 'three/addons/libs/fflate.module.js';
      import {decodeTerrain} from './src/terrain-tiles.js';
      export const geography=${JSON.stringify(survey)};
      async function load(){
        const response=await fetch(new URL('../${name}',import.meta.url));
        if(!response.ok) throw Error('Terrain HTTP '+response.status);
        const all=decodeTerrain(gunzipSync(new Uint8Array(await response.arrayBuffer())));
        const table={};let i=0;
        for(const [name,count] of Object.entries(${JSON.stringify(counts)})){
          table[name]=all.slice(i,i+count);i+=count;
        }
        return table;
      }
      geography.tiles=await load();`
    }));
  }};
}
