import {verifyStructures} from './pack-structures.mjs';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {encode,decode} from './packet.mjs';
import {encodeChannel,bcTexture,enableChannels,channel} from '../src/texture-packing.js';

let seed=976;
const random=()=>((seed=seed*16807%2147483647)&255);
function inverse(bytes){
 const s=encode(bytes);
 assert(!/[\s<\u007f-\uffff]/.test(s));
 assert(bytes.equals(decode(s,bytes.length)));
}
for(let n=0;n<270;n++){
 inverse(Buffer.alloc(n,0));inverse(Buffer.alloc(n,255));
 inverse(Buffer.from(Array.from({length:n},random)));
}
for(const word of [0,1,93,456,457,458,8191,8192,8193,8648,8649,16383]){
 for(let n=0;n<13;n++)inverse(Buffer.from([word,word>>8,...Array.from({length:n},random)]));
}
function scalar(data,offset,i){
 const lo=data[offset+1],hi=data[offset];
 const p=offset+2+(i>=8?3:0);
 const v=((data[p]|data[p+1]<<8|data[p+2]<<16)>>>(i%8*3))&7;
 return v===0?hi:v===1?lo:hi+(lo-hi)*(v-1)/7;
}
for(const nc of [1,2])for(const flip of [true,false])for(const [w,h] of [[1,1],[8,3],[1,17],[19,1],[17,27],[12,8],[32,32],[288,16]]){
 const source=Uint8Array.from({length:w*h*nc},random);
 const levels=encodeChannel(source,w,h,true,nc,flip);
 assert.deepEqual(encodeChannel(source.slice(),w,h,true,nc,flip,true),levels);
 assert.equal(levels.length,1+Math.floor(Math.log2(Math.max(w,h))));
 for(let i=0;i<levels.length;i++){
    const {width,height,data}=levels[i];
    assert.equal(width,Math.max(1,w>>i));assert.equal(height,Math.max(1,h>>i));
    assert.equal(data.length,Math.ceil(width/4)*Math.ceil(height/4)*8*nc);
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<nc;k++){
    const b=((Math.floor(y/4)*Math.ceil(w/4)+Math.floor(x/4))*nc+k)*8;
    const data=levels[0].data,px=source[((flip?h-y-1:y)*w+x)*nc+k];
    const reconstructed=scalar(data,b,(y%4)*4+x%4);
    assert(Math.abs(px-reconstructed)<=(data[b]-data[b+1])/14+1e-5);
 }
}
for(const compressed of [true,false]){
 enableChannels(compressed);
 const src=channel(new Uint8Array(16*16*2),16,16,true,2);
 assert.equal(!!src.isCompressedTexture,compressed);
 src.onUpdate(src);
 if(compressed)assert(src.mipmaps.every(x=>!x.data));else assert(!src.image.data);
 const padded=channel(new Uint8Array(21*18),21,18,true);
 assert(!padded.isCompressedTexture);
}
const canvas={width:24,height:36,getContext:()=>({
 getImageData:()=>({data:Uint8Array.from({length:24*36*4},random)})
})};
const art=bcTexture(canvas);
assert(!canvas.width&&!canvas.height);
for(const {width,height,data} of art.mipmaps){
 assert.equal(data.length,Math.ceil(width/4)*Math.ceil(height/4)*16);
 for(let i=0;i<data.length;i+=16)assert.equal(data[i]&127,64,'BC7 mode 6');
}
art.onUpdate(art);assert(art.mipmaps.every(m=>!m.data));

const html=await readFile(new URL('../../重庆街头.html',import.meta.url),'utf8');
const parts=[...html.matchAll(/<script type="application\/octet-stream" id="([^"]+)" data-size="(\d+)">([^<]+)<\/script>/g)];
assert(parts.length>=4);
const ids=new Set();
for(const [,id,n,s] of parts){
 assert(!ids.has(id));ids.add(id);
 const packet=decode(s,+n);
 assert.equal(encode(packet),s);
 if(id==='code'){
   const text=gunzipSync(packet).toString();
   assert(!/[^\x00-\x7f]/.test(text));
   assert(text.startsWith("'use strict';document.currentScript.enterCity=async()=>{"));
   new Script(text,{filename:'offline-runtime.js'});
   assert(!text.includes('fetch(')&&!text.includes('import.meta.url'));
 }
 if(id.startsWith('civil-'))verifyStructures(gunzipSync(packet));
 if(id==='sky')assert.equal(Buffer.from(packet.slice(8,12)).toString(),'WEBP');
}
assert(ids.has('code')&&ids.has('sky')&&[...ids].some(id=>id.startsWith('civil-')));
assert(!/(?:<script|<link|<iframe|<img)\b[^>]*(?:href|src)\s*=\s*["'](?:https?:|\/)/i.test(html));
console.log('Offline HTML verified, '+ids.size+' embedded packets and '+Buffer.byteLength(html)+' bytes.');
