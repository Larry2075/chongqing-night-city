import * as relief from '../data/relief.js';
import {reliefGrid} from '../src/relief-codec.js';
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
  const grid=Buffer.from(relief.encoded,'base64');
  const local='grades-'+createHash('sha256').update(grid).digest('hex').slice(0,12)+'.bin';
  await writeFile(new URL(local,out),grid);
  return {name:'survey',setup(build){
    // Everything in the game has already passed through the native
    // decompressor. Node checks use the same height decoder on raw data.
    build.onLoad({filter:/[/\\]src[/\\]relief-codec\.js$/},()=>({
      resolveDir:root,contents:`
      export function inflate(bytes){
        if(!(bytes instanceof Uint8Array))throw Error('Missing landscape data');
        return bytes;
      }
      export ${reliefGrid.toString()}`
    }));
    build.onLoad({filter:/[/\\]data[/\\]relief\.js$/},()=>({
      resolveDir:root,contents:`
      export const width=${relief.width},height=${relief.height};
      export const encoded=await window.cqZip('${local}');`
    }));
    build.onLoad({filter:/[/\\]data[/\\]horizon\.js$/},()=>({
      resolveDir:root,contents:`
      export const encoded=null;
      export let packet=await window.cqZip('${outer}');
      export function discardHorizon(){packet=null;}`
    }));
    build.onLoad({filter:/[/\\]data[/\\]surface\.js$/},()=>({
      resolveDir:root,contents:`
      export let packet=await window.cqZip('${name}');
      export function discardTerrain(){ packet=null; }`
    }));
  }};
}
