import {gunzipSync} from 'three/addons/libs/fflate.module.js';

export function inflate(encoded) {
  const str=atob(encoded),bytes=new Uint8Array(str.length);
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
  return gunzipSync(bytes);
}

// Four bits of vegetation and quarter-metre delta heights, one 16-bit
// value per cell. Decode the elevations in place, in row order.
export function reliefGrid({encoded,width,height}) {
  const packet=inflate(encoded);
  if(packet.byteLength!==width*height*2)throw Error('Invalid relief grid');
  const data=new Uint16Array(packet.buffer,packet.byteOffset,width*height);
  for(let row=0;row<data.length;row+=width){
    let y=0;
    for(let i=row;i<row+width;i++){
      const d=data[i]>>>4;
      y+=(d>>>1)^-(d&1);
      data[i]=y*16+(data[i]&15);
    }
  }
  return data;
}
