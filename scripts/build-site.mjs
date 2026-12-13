import {surveysPlugin} from './pack-surveys.mjs';
import {terrainPlugin} from './pack-terrain.mjs';
import {sections} from '../data/sections.js';
import {revision} from '../data/surface.js';
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

if(sections.revision!==revision)throw Error('Terrain profiles need rebuilding with npm run mesh');
const root=fileURLToPath(new URL('../',import.meta.url));
const out=new URL('../dist/',import.meta.url);
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
const result=await build({
  absWorkingDir:root,plugins:[await terrainPlugin(out,root),await surveysPlugin(out,root)],
  entryPoints:{app:'src/app.js',style:'style.css',terrain:'terrain.css',guide:'src/terrain-guide.js'},
  outdir:'dist/assets',entryNames:'[name]-[hash]',chunkNames:'chunk-[hash]',
  bundle:true,splitting:true,format:'esm',platform:'browser',target:['es2022','safari16.4'],
  minify:true,charset:'utf8',metafile:true,legalComments:'linked',logLevel:'info'
});
const outputFor=entry=>Object.entries(result.metafile.outputs).find(([,value])=>value.entryPoint===entry)[0].replace(/^dist\//,'./');
let html=await readFile(new URL('../index.html',import.meta.url),'utf8');
html=html.replace(/\s*<script type="importmap">[\s\S]*?<\/script>/,'')
  .replace('./src/app.js',outputFor('src/app.js')).replace('./style.css',outputFor('style.css'));
await writeFile(new URL('index.html',out),html);
const guide=(await readFile(new URL('../terrain.html',import.meta.url),'utf8'))
  .replace('./src/terrain-guide.js',outputFor('src/terrain-guide.js')).replace('./terrain.css',outputFor('terrain.css'));
await writeFile(new URL('terrain.html',out),guide);
await writeFile(new URL('.nojekyll',out),'');
for(const file of ['data/coverage-1213.webp','data/s2-20260721-d607bfbb.webp','data/s2-20261128-5eb3fab5.webp','data/peninsula-6eee7a7c.webp',
 'data/building-coverage.svg','data/map-audit.svg','docs/relief.md','docs/shore-audit.json','docs/geography-audit.json','docs/waterfront-detail-audit.json','docs/waterfront-references.md','docs/landmark-references.md','docs/hongya-chaotian-reference.md','LICENSE.simcraft','LICENSE.fflate','THIRD_PARTY_NOTICES.md']){
  const target=new URL(file,out);
  await mkdir(new URL('.',target),{recursive:true});
  await cp(new URL('../'+file,import.meta.url),target);
}
await cp(new URL('../node_modules/three/LICENSE',import.meta.url),new URL('LICENSE.three',out));
console.log('Static city ready in dist/; no local server or external CDN required.');
