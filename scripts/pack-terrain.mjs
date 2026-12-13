import {encoded as horizon} from '../data/horizon.js';
import {revision,packet,triangles} from '../data/surface.js';
import {terrainRevision} from './refine-terrain.mjs';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';

// Keep the raw development page self-contained and ship only the binary
// stream in production. Never combine an old mesh with new collision grades.
export async function terrainPlugin(out,root){
  if(await terrainRevision()!==revision)throw Error('Relief changed. Run npm run mesh before building.');
  const packed=Buffer.from(packet,'base64');
  const name='dem-'+createHash('sha256').update(packed).digest('hex').slice(0,12)+'.bin';
  await writeFile(new URL(name,out),packed);
  console.log('Survey terrain:',triangles,'triangles,',packed.length,'bytes');
  const skyline=Buffer.from(horizon,'base64');
  const outer='horizon-'+createHash('sha256').update(skyline).digest('hex').slice(0,12)+'.bin';
  await writeFile(new URL(outer,out),skyline);
  return {name:'survey',setup(build){
    build.onLoad({filter:/[/\\]data[/\\]horizon\.js$/},()=>({
      resolveDir:root,contents:`
      import {gunzipSync} from 'three/addons/libs/fflate.module.js';
      async function load(){
        const response=await fetch(new URL('../${outer}',import.meta.url));
        if(!response.ok)throw Error('City perimeter HTTP '+response.status);
        return gunzipSync(new Uint8Array(await response.arrayBuffer()));
      }
      export const encoded=null;
      export let packet=await load();
      export function discardHorizon(){packet=null;}`
    }));
    build.onLoad({filter:/[/\\]data[/\\]surface\.js$/},()=>({
      resolveDir:root,contents:`
      import {gunzipSync} from 'three/addons/libs/fflate.module.js';
      const response=await fetch(new URL('../${name}',import.meta.url));
      if(!response.ok)throw Error('Terrain HTTP '+response.status);
      export let packet=gunzipSync(new Uint8Array(await response.arrayBuffer()));
      export function discardTerrain(){ packet=null; }`
    }));
  }};
}
