import {BufferAttribute,DataTexture,RGIntegerFormat,ShortType} from 'three';
import {releaseScratch} from './scratch.js';

// Width, edge offset and retaining depth repeat along an avenue. A
// shared transverse profile leaves two words per vertex: profile number
// and distance along the road. Keep the same signed 1/4096 and 1/30 grid.
export function roadProfiles(){
 const profiles={value:null},words=new Int16Array(65536*2);
 const slots=new Uint32Array(131072);
 let count=0;
 function pack(coords){
    const pairs=new Int16Array(coords.length/3*2);
    for(let j=0,k=0;j<coords.length;j+=3){
       const x=Math.round(coords[j]*4096),y=Math.round((coords[j+1]-932)*30),z=Math.round(coords[j+2]*4096);
       if(!(Math.min(x,y,z)>=-32768&&Math.max(x,y,z)<32768))throw Error('Invalid road profile');
       let h=Math.imul(x+(z<<16),0x9e3779b1)>>>15;
       for(;;h=(h+1)&131071){
          const p=(slots[h]-1)*2;
          if(p<0){
             if(count===65536)throw Error('Road profile limit');
             words[count*2]=x;words[count*2+1]=z;slots[h]=++count;
             break;
          }
          if(words[p]===x&&words[p+1]===z)break;
       }
       pairs[k++]=slots[h]-32769;
       pairs[k++]=y;
    }
    return new BufferAttribute(pairs,2);
 }
 function finish(){
    const h=Math.max(1,Math.ceil(count/256));
    const t=new DataTexture(words.slice(0,512*h),256,h,RGIntegerFormat,ShortType);
    t.internalFormat='RG16I';t.needsUpdate=true;profiles.value=t;
    releaseScratch(words);releaseScratch(slots);
 }
 return {profiles,pack,finish};
}
