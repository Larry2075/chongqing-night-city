import * as siteTables from '../src/site-tables.js';
import {packStructures} from './pack-structures.mjs';
import {packBlocks,packNetwork} from './pack-blocks.mjs';
import {transportNetwork} from '../data/transport-network.js';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {deepStrictEqual} from 'node:assert';

// Do not turn each survey point into a JS literal. Engines otherwise keep
// boilerplate for tens of thousands of arrays after city construction.
export async function surveysPlugin(out,root){
  const buildings=packBlocks();
  const site={...siteTables};
  delete site.discardTables;
  // Keep all dimensions and names but leave the research bibliography in
  // the source tables. It isn't needed to render a facade.
  site.buildingSurvey=Object.fromEntries(Object.entries(site.buildingSurvey)
    .map(([k,{heightUnits,heightMeters,method,levels}])=>[k,{heightUnits,heightMeters,method,levels}]));
  const table=new Map();
  for(const [file,variable,rows] of [['city-buildings','cityBuildings',buildings],['transport-network','transportNetwork',packNetwork(transportNetwork)],['waterfront','survey',site],['civil','structures',packStructures()]]){
    const bytes=Buffer.isBuffer(rows)?rows:Buffer.from(JSON.stringify(rows));
    if(!Buffer.isBuffer(rows))deepStrictEqual(JSON.parse(bytes),JSON.parse(JSON.stringify(rows)));
    const packed=gzipSync(bytes,{level:9});
    const name=file+'-'+createHash('sha256').update(packed).digest('hex').slice(0,12)+'.bin';
    await writeFile(new URL(name,out),packed);
    console.log(file,packed.length,'bytes');
    table.set(file,{variable,name});
  }
  return {name:'districts',setup(build){
    build.onLoad({filter:/[/\\]src[/\\]structure-data\.js$/},()=>{
      const {name}=table.get('civil');
      return {resolveDir:root,contents:`
        import {openStructures} from './src/structure-codec.js';
        async function load(){
          const bytes=await window.cqZip('${name}');
          const city=openStructures(bytes);
          bytes.buffer.transfer?.(0);
          return city;
        }
        export let {decks,risers,fills,luminaires,seats,steps,depths}=await load();
        export function discardStructures(){decks=risers=fills=luminaires=seats=steps=depths=null;}`};
    });
    build.onLoad({filter:/[/\\]src[/\\]site-tables\.js$/},()=>{
      const vars=Object.keys(site),{name}=table.get('waterfront');
      return {resolveDir:root,contents:`
        async function load(){
          const bytes=await window.cqZip('${name}');
          const tables=JSON.parse(new TextDecoder().decode(bytes));
          bytes.buffer.transfer?.(0);
          return tables;
        }
        export let {${vars.join(',')}}=await load();
        export function discardTables(){${vars.join('=')}=null;}`};
    });
    build.onLoad({filter:/[/\\]data[/\\](city-buildings|transport-network)\.js$/},({path})=>{
      const key=path.split(/[/\\]/).pop().slice(0,-3),{variable,name}=table.get(key);
      return {resolveDir:root,contents:`
        import {openSurvey,openNetwork,survey} from './src/footprints.js';
        async function load(){
          const bytes=await window.cqZip('${name}');
          return ${key==='city-buildings'?'openSurvey(bytes,survey)':'openNetwork(bytes)'};
        }
        export const ${variable}=await load();`};
    });
  }};
}
