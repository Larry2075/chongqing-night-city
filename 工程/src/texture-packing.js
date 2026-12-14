import {releaseScratch} from './scratch.js';
import * as T from 'three';

// A one-subset BC7 encoder for the small, procedurally painted sRGB maps.
// Pick the projection axis locally so a window frame and its highlight do
// not get averaged together. Mode 6 keeps four-bit interpolation per texel.
// Layout reference: https://learn.microsoft.com/en-us/windows/win32/direct3d11/bc7-format-mode-reference
function compress(src,w,h){
 const pixels=new Uint8Array(64);
 const data=new Uint8Array(Math.ceil(w/4)*Math.ceil(h/4)*16);
 let j=0;
 for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
   let lo=1e8,hi=-1,l=0,u=0;
   for(let v=0,i=0;v<4;v++){
     const row=(h-1-Math.min(y+v,h-1))*w;
     for(let k=0;k<4;k++,i+=4){
       const o=(row+Math.min(x+k,w-1))*4;
       const r=pixels[i]=src[o],g=pixels[i+1]=src[o+1],b=pixels[i+2]=src[o+2],a=pixels[i+3]=src[o+3];
       const value=3*r+5*g+2*b+5*a;
       if(value<lo){lo=value;l=i;}
       if(value>hi){hi=value;u=i;}
     }
   }
   let a=pixels[l],b=pixels[l+1],c=pixels[l+2],d=pixels[l+3];
   let r=pixels[u],g=pixels[u+1],f=pixels[u+2],h1=pixels[u+3];
   const red=r-a,green=g-b,blue=f-c,alpha=h1-d;
   const scale=15/(red*red+green*green+blue*blue+alpha*alpha||1);
   let flip=0;
   for(let i=0;i<64;i+=4){
     const value=((pixels[i]-a)*red+(pixels[i+1]-b)*green+(pixels[i+2]-c)*blue+(pixels[i+3]-d)*alpha)*scale;
     if(i===0&&value>=7.5)flip=15;
     const code=flip^Math.min(15,Math.max(0,Math.round(value)));
     const pos=j+8+(i>>3);
     if(i&4)data[pos]|=code<<4;
     else data[pos]=i?code:((flip?d:h1)&1)|(code<<1);
   }
   if(flip){
     const aa=a,bb=b,cc=c,dd=d;
     a=r;b=g;c=f;d=h1;r=aa;g=bb;f=cc;h1=dd;
   }
   data[j]=64|(a<<6);
   data[j+1]=(a>>2)|(r>>1)<<6;
   data[j+2]=(r>>3)|(b>>1)<<5;
   data[j+3]=(b>>4)|(g>>1)<<4;
   data[j+4]=(g>>5)|(c>>1)<<3;
   data[j+5]=(c>>6)|(f>>1)<<2;
   data[j+6]=(f>>7)|(d&254);
   data[j+7]=(h1>>1)|((d&1)<<7);
   j+=16;
 }
 return data;
}
function shrink(src,w,h){
 const sw=Math.max(1,w>>1),sh=Math.max(1,h>>1);
 const dst=new Uint8Array(sw*sh*4);
 let j=0;
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
   const a=(y*w+x)*8,b=a+(w>1?4:0),c=a+(h>1?w*4:0),d=c+(w>1?4:0);
   for(let k=0;k<4;k++){
     const u=src[a+k],v=src[b+k],s=src[c+k],t=src[d+k];
     dst[j++]=k<3?Math.sqrt((u*u+v*v+s*s+t*t)*.25)+.5:(u+v+s+t+2)>>2;
   }
 }
 return dst;
}
export function bcTexture(canvas){
 let {width:w,height:h}=canvas;
 let rgba=canvas.getContext('2d').getImageData(0,0,w,h).data;
 const levels=[];
 for(;;){
   levels.push({width:w,height:h,data:compress(rgba,w,h)});
   if(w===1&&h===1)break;
   const next=shrink(rgba,w,h);
   releaseScratch(rgba);
   rgba=next;
   w=Math.max(1,w>>1);h=Math.max(1,h>>1);
 }
 const map=new T.CompressedTexture(levels,canvas.width,canvas.height,T.RGBA_BPTC_Format);
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
 canvas.width=canvas.height=0;
 map.onUpdate=()=>{for(const level of map.mipmaps){releaseScratch(level.data);level.data=null;}map.onUpdate=null;};
 return map;
}

// BC4 / RGTC1. One eight-byte block covers a 4x4 patch of scalar values.
// Endpoint interpolation keeps the fine greys along antialiased glyphs.
// https://registry.khronos.org/webgl/extensions/EXT_texture_compression_rgtc/
let enabled=false;
export function enableChannels(value){enabled=value;}
// RGTC2 interleaves one independent eight-byte block per channel.
// Keeping both scalar fields together also preserves a single sampler.
export function encodeChannel(src,w,h,mips=true,nc=1,flip=false,owned=false){
 const levels=[],pixels=new Uint8Array(16);
 for(;;){
   const data=new Uint8Array(Math.ceil(w/4)*Math.ceil(h/4)*8*nc);
   let k=0;
   for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4)for(let ch=0;ch<nc;ch++){
     let hi=0,lo=255;
     for(let j=0,z=0;j<4;j++){
       const row=Math.min(y+j,h-1),n=(flip?h-row-1:row)*w;
       for(let i=0;i<4;i++){
         const m=pixels[z++]=src[(n+Math.min(x+i,w-1))*nc+ch];
         if(m>hi)hi=m;
         if(m<lo)lo=m;
       }
     }
     data[k]=hi;data[k+1]=lo;
     if(hi!==lo){
       const f=7/(hi-lo);
       for(let j=0;j<2;j++){
         let bits=0;
         for(let i=0;i<8;i++){
           const level=Math.round((hi-pixels[j*8+i])*f);
           bits|=(level===0?0:level===7?1:level+1)<<(i*3);
         }
         const p=k+2+j*3;
         data[p]=bits;data[p+1]=bits>>8;data[p+2]=bits>>16;
       }
     }
     k+=8;
   }
   levels.push({width:w,height:h,data});
   if(!mips||w===1&&h===1)break;
   const a=Math.max(1,w>>1),b=Math.max(1,h>>1);
   // Each output lies at or behind its first input. Once the base
   // level has been encoded a private input can store every smaller level.
   const small=owned?src:new Uint8Array(a*b*nc),step=w===1?0:nc,line=h===1?0:w*nc;
   for(let j=0,k=0;j<b;j++)for(let i=0;i<a;i++)for(let ch=0;ch<nc;ch++){
     const u=2*(j*w+i)*nc+ch;
     small[k++]=(src[u]+src[u+step]+src[u+line]+src[u+step+line]+2)>>2;
   }
   if(!owned&&levels.length>1)releaseScratch(src);
   src=small;w=a;h=b;
 }
 return levels;
}
export function channel(src,w,h,mips=true,nc=1,flip=false){
 let t;
 if(enabled&&!(w%4||h%4)){
   t=new T.CompressedTexture(encodeChannel(src,w,h,mips,nc,flip,true),w,h,nc===1?T.RED_RGTC1_Format:T.RED_GREEN_RGTC2_Format);
   releaseScratch(src);
   t.onUpdate=()=>{for(const level of t.mipmaps){releaseScratch(level.data);level.data=null;}t.onUpdate=null;};
 }else{
   t=new T.DataTexture(src,w,h,nc===1?T.RedFormat:T.RGFormat);t.flipY=flip;
   t.generateMipmaps=mips;
   t.onUpdate=()=>{t.image.data=null;t.onUpdate=null;};
 }
 t.minFilter=mips?T.LinearMipmapLinearFilter:T.LinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
}
