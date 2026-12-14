import {releaseScratch} from './scratch.js';
import {channel} from './texture-packing.js';
import * as T from 'three';

// Keep the original letter rasterization scale. Rasterize one plaque at
// a time and keep just the ink bounds. Borders are analytic in the shader.
export function signAtlas({count,plain},draw,mobile,plainMask=false){
  const canvas=document.createElement('canvas');
  const w=canvas.width=mobile?224:plainMask?208:296,h=canvas.height=w/4;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.scale(w/512,h/128);
  const patches=[],pad=4,slabs=[];
  // All ink dies at the same point. Own a few transferable pages rather
  // than one tiny backing store for every sign, overlapping the mip chain.
  let page,offset=0;
  for(let slot=0;slot<count;slot++){
    c.fillStyle='#000';c.fillRect(0,0,512,128);
    c.save();draw(c,slot);c.restore();
    const {data}=c.getImageData(0,0,w,h);
    let l=w,b=h,r=0,t=0;
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
      if(!data[i])continue;
      l=Math.min(l,x);r=Math.max(r,x+1);b=Math.min(b,y);t=Math.max(t,y+1);
    }
    if(l>=r){l=b=0;r=t=1;}
    const n=(r-l)*(t-b);
    if(!page||offset+n>page.length){
      page=new Uint8Array(Math.max(128*1024,n));
      slabs.push(page);offset=0;
    }
    const ink=page.subarray(offset,offset+n);
    offset+=n;
    for(let y=b,j=0;y<t;y++)for(let x=l;x<r;x++)ink[j++]=data[4*(y*w+x)];
    releaseScratch(data);
    patches.push({slot,l,b,w:r-l,h:t-b,ink});
  }
  canvas.width=canvas.height=0;
  // Place tall bilingual signs together. Try shelf widths and keep the
  // smallest rectangle within the minimum WebGL 2 texture size.
  patches.sort((a,b)=>b.h-a.h||b.w-a.w);
  function layout(width,write){
    let x=0,y=0,line=0;
    for(const p of patches){
      if(x+p.w+2*pad>width){y+=line;line=x=0;}
      if(write){p.u=x+pad;p.v=y+pad;}
      x+=p.w+2*pad;line=Math.max(line,p.h+2*pad);
    }
    return y+line;
  }
  let width=1024,best=Infinity;
  for(let trial=512;trial<=2048;trial+=32){
    const h=layout(trial,false);
    if(h<=2048&&h*trial<best){best=h*trial;width=trial;}
  }
  const height=(layout(width,true)+3)&~3;
  const pixels=new Uint8Array(width*height),rects=new Float32Array(4*count);
  for(const p of patches){
    for(let j=0;j<p.h;j++)pixels.set(p.ink.subarray(j*p.w,j*p.w+p.w),(p.v+j)*width+p.u);
    // Integers fit exactly in a highp float. Each entry describes the
    // local ink box and its translation to the tightly packed texture.
    rects.set([p.u-p.l,p.v-p.b,p.l+1024*p.w,p.b+1024*p.h],p.slot*4);
  }
  patches.length=0;
  for(const slab of slabs)releaseScratch(slab);
  const map=channel(pixels,width,height);
  // A long sign list can exceed the fragment uniform budget on mobile.
  // One exact texel per label leaves the uniform count constant.
  const boxes=new T.DataTexture(rects,count,1,T.RGBAFormat,T.FloatType);
  boxes.needsUpdate=true;
  boxes.onUpdate=t=>{t.image.data=null;t.onUpdate=null;};
  map.userData.panels={boxes,count,w,h,plain};
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=mobile?2:4;
  map.needsUpdate=true;
  return map;
}
