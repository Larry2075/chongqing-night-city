import {cityBuildings} from '../data/city-buildings.js';
import {transportNetwork} from '../data/transport-network.js';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {deepStrictEqual} from 'node:assert';
import {restoreRings} from '../src/footprints.js';

// Do not turn each survey point into a JS literal. Engines otherwise keep
// boilerplate for tens of thousands of arrays after city construction.
export async function surveysPlugin(out,root){
  const buildings=cityBuildings.map(([id,rings,...fields])=>[
    id,rings.map(r=>{
      let x=0,z=0;
      return r.flatMap(([a,b])=>{
        const u=Math.round(a*100),v=Math.round(b*100);
        const step=[u-x,v-z];x=u;z=v;return step;
      });
    }),...fields
  ]);
  const table=new Map();
  for(const [file,variable,rows] of [['city-buildings','cityBuildings',buildings],['transport-network','transportNetwork',transportNetwork]]){
    const bytes=Buffer.from(JSON.stringify(rows));
    const verify=JSON.parse(bytes);
    if(file==='city-buildings')restoreRings(verify);
    // JSON has no signed zero. Canonicalise the reference for that case.
    deepStrictEqual(verify,JSON.parse(JSON.stringify(file==='city-buildings'?cityBuildings:transportNetwork)));
    const packed=gzipSync(bytes,{level:9});
    const name=file+'-'+createHash('sha256').update(packed).digest('hex').slice(0,12)+'.bin';
    await writeFile(new URL(name,out),packed);
    console.log(file,packed.length,'bytes');
    table.set(file,{variable,name});
  }
  return {name:'districts',setup(build){
    build.onLoad({filter:/[/\\]data[/\\](city-buildings|transport-network)\.js$/},({path})=>{
      const key=path.split(/[/\\]/).pop().slice(0,-3),{variable,name}=table.get(key);
      return {resolveDir:root,contents:`
        import {gunzipSync} from 'three/addons/libs/fflate.module.js';
        import {restoreRings} from './src/footprints.js';
        async function load(){
          const response=await fetch(new URL('../${name}',import.meta.url));
          if(!response.ok)throw Error('Survey HTTP '+response.status);
          const bytes=gunzipSync(new Uint8Array(await response.arrayBuffer()));
          return JSON.parse(new TextDecoder().decode(bytes));
        }
        export const ${variable}=await load();
        ${key==='city-buildings'?'restoreRings(cityBuildings);':''}`};
    });
  }};
}
