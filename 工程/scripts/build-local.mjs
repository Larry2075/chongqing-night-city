// Standalone, no HTTP server, no external requests, no persistent browser cache.
import {retireBuilders} from './retire-builders.mjs';
import {compactBindingCache} from './binding-cache.mjs';
import {encode,decode} from './packet.mjs';
import {build} from 'esbuild';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdtemp,readFile,writeFile,readdir,rm,rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
import {terrainPlugin} from './pack-terrain.mjs';
import {surveysPlugin} from './pack-surveys.mjs';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const scratch=await mkdtemp(join(tmpdir(),'cqr-build-'));
const read=name=>readFile(resolve(root,name),'utf8');
// r170 would rescan and rebuild expanded shaders for each of 13 light
// and clipping constants. Generate a single pass from the exact r170 rules.
// Keep all values dynamic so lighting and the reflection camera can change.
function shaderConstants(source){
 const start=source.indexOf('function replaceLightNums( string, parameters )');
 const end=source.indexOf('// Resolve Includes',start);
 const rules=Array.from(source.slice(start,end).matchAll(/[.]replace\( \/(\w+)\/g, (.+) \)/g));
 if(start<0||end<0||rules.length!==13)throw Error('Check shader constants after upgrading Three.js');
 const names=rules.map(m=>m[1]).join('|');
 const cases=rules.map(([,name,expr])=>'case "'+name+'": return '+expr+';').join('\n');
 const single=source.slice(start,source.indexOf('return string',start))+
   'if(!string.includes("NUM_")&&!string.includes("UNION_CLIPPING"))return string;\n'+
   'return string.replace(/'+names+'/g,name=>{ switch(name){'+cases+'} });\n}\n';
 return (source.slice(0,start)+single+source.slice(end))
    .replace(/(?:vertex|fragment)Shader = replaceClippingPlaneNums\( .*? \);/g,'');
}
// Three r170 tests the BC7 constant in the unsigned RGTC branch. Correct
// the guard while bundling, without editing the installed dependency.
const textureGuard={name:'texture-storage-r170',setup(b){
 b.onLoad({filter:/(?:three[.]module|WebGLUtils)[.]js$/},async ({path})=>{
   const source=await readFile(path,'utf8');
   const line='if ( p === RGBA_BPTC_Format ) return extension.COMPRESSED_RED_RGTC1_EXT;';
   if(!source.includes(line))return;
   let contents=source.replace(line,line.replace('RGBA_BPTC_Format','RED_RGTC1_Format'));
   // r170 always allocates a colour image even for a depth-only pass.
   // Keep Three responsible for the framebuffer, depth attachment and cleanup.
   const colour='setupFrameBufferTexture( renderTargetProperties.__webglFramebuffer, renderTarget, texture, _gl.COLOR_ATTACHMENT0, glTextureType, 0 );';
   const draw='function drawBuffers( renderTarget, framebuffer ) {';
   if(path.endsWith('three.module.js')){
     contents=compactBindingCache(shaderConstants(contents));
     // The vehicle probe renders its six faces sequentially, with a
     // full depth clear before every draw. Keep six colour attachments
     // but only one depth surface, shared by their framebuffers.
     const check='if ( renderTargetProperties.__webglDepthbuffer[ i ] === undefined ) {';
     const dispose='if ( renderTargetProperties.__webglDepthbuffer ) _gl.deleteRenderbuffer( renderTargetProperties.__webglDepthbuffer[ i ] );';
     if(!contents.includes(check)||!contents.includes(dispose))throw Error('Check cube depth sharing after upgrading Three.js');
     contents=contents.replace(check,`if(renderTarget.sequentialFaces&&i)
         renderTargetProperties.__webglDepthbuffer[i]=renderTargetProperties.__webglDepthbuffer[0];
       ${check}`).replace(dispose,`if(!renderTarget.sequentialFaces||i===0){ ${dispose} }`);
     // r170 shares the copy loop between uniform types. Start matrix
     // and vec3 caches as double arrays so the first integer zero
     // cannot specialise them to boxed elements. NaNs force first upload.
     const u=contents.indexOf('class SingleUniform {');
     const v=contents.indexOf('class PureArrayUniform {',u);
     const uniform=contents.slice(u,v);
     if(u<0||v<u||!uniform.includes('this.cache = [];'))throw Error('Check uniform cache after upgrading Three.js');
     contents=contents.slice(0,u)+uniform.replace('this.cache = [];',`
       const width = activeInfo.type === 35676 ? 16 : activeInfo.type === 35675 ? 9 : activeInfo.type === 35665 ? 3 : 0;
       this.cache = width ? new Array(width).fill(NaN) : [];
     `)+contents.slice(v);
     if(!contents.includes(colour)||!contents.includes(draw))throw Error('Check WebGL target support after upgrading Three.js');
     // r170's renderer has no public strip mode for meshes. Use the
     // native WebGL 2 primitive with the existing material and VAO.
     const triangle='renderer.setMode( _gl.TRIANGLES );';
     const stats='case gl.TRIANGLES:';
     if(!contents.includes(triangle)||!contents.includes(stats))throw Error('Check strip support');
     contents=contents.replace(triangle,`if(geometry.streetStrip){
        renderer.setMode(_gl.TRIANGLE_STRIP);
        info.render.triangles-=3*geometry.restarts;
      }else {${triangle}}`)
      .replace(stats,'case gl.TRIANGLE_STRIP: render.triangles+=instanceCount*(count-2); break; '+stats);
     contents=contents.replace(colour,'if(!renderTarget.depthOnly) '+colour)
       .replace(draw,draw+`
       if(renderTarget && renderTarget.depthOnly){
         if(!currentDrawbuffers.has(framebuffer)){
           currentDrawbuffers.set(framebuffer,[gl.NONE]);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
         }
         return;
       }`);
   }
   return {contents};
 });
}};
const output=resolve(root,process.env.OUTPUT||'../重庆街头.html');
const sha=a=>createHash('sha256').update(a).digest('hex').slice(0,12);
try{
 const directory=new URL('file://'+scratch+'/');
 const result=await build({
   absWorkingDir:root,entryPoints:['src/play.js'],bundle:true,platform:'browser',target:['es2022','safari16.4'],
   format:'esm',splitting:false,minify:true,legalComments:'none',charset:'ascii',write:false,metafile:true,
   plugins:[textureGuard,await terrainPlugin(directory,root),await surveysPlugin(directory,root),retireBuilders()]
 });
 // esbuild leaves non-ASCII road names in regular expressions intact.
 // Spell BMP ideographs as escapes so a few names cannot force the whole
 // retained module source to use two bytes per code unit.
 const source=result.outputFiles[0].text.replace(/[\u3400-\u9fff]/g,c=>'\\u'+c.charCodeAt(0).toString(16));
 if(/[^\x00-\x7f]/.test(source))throw Error('Expected single-byte game source');
 // Keep strict semantics and top-level await in a single-use function.
 // A module-map entry can pin the entire initialiser after the world is
 // built. This entry point has no imports or exports after bundling.
 const program=Buffer.from("'use strict';document.currentScript.enterCity=async()=>{\n"+source+"\n};");

 if(/fetch\(|import\.meta\.url/.test(result.outputFiles[0].text))throw Error('Runtime network dependency');
 const js=gzipSync(program,{level:9});
 const entries=(await readdir(scratch)).filter(f=>f.endsWith('.bin')).sort();
 const payload=[['code',js],['sky',await readFile(resolve(root,'assets/sky.webp'))]];
 for(const n of entries)payload.push([n,await readFile(join(scratch,n))]);
 let total=0;
 const packets=payload.map(([id,bytes])=>{
   total+=bytes.length;
   const text=encode(bytes);
   if(text.includes('<')||!bytes.equals(decode(text,bytes.length)))throw Error('Invalid packet '+id);
   return '<script type="application/octet-stream" id="'+id+'" data-size="'+bytes.length+'">'+text+'</script>';
 }).join('\n');
 const css=(await build({entryPoints:[resolve(root,'stage.css')],bundle:false,minify:true,charset:'utf8',write:false})).outputFiles[0].text;
 const credits=(await Promise.all(['credits.txt','LICENSE.fflate','LICENSE.simcraft','LICENSE.three'].map(read))).join('\n\n');
 const html=(await read('stage.html')).replace('/*DECODE*/',()=>decode.toString()).replace('/*STYLE*/',()=>css).replace('<!--PACKETS-->',()=>packets)
   .replace('<!--COPY-->',()=>credits.replaceAll('&','&amp;').replaceAll('<','&lt;'));
 await writeFile(output+'.building',html);
 await rename(output+'.building',output);
 console.log('Standalone',Buffer.byteLength(html),'bytes • JS',program.length,'gzip',js.length,'• packed',total,'•',sha(html));
 if(process.env.ANALYSE)await writeFile(process.env.ANALYSE,JSON.stringify(result.metafile));
}finally{await rm(scratch,{recursive:true});}
