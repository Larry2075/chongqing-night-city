// All printable, non-space ASCII except '<', valid inside an HTML raw-text
// element without escaping. There are 93² = 8192 + 457 possible pairs.
// The first 457 low words also carry bit 13. Decode in-place-sized chunks.
const symbol=v=>v+33+(v>=27);
export function encode(bytes){
 const buf=Buffer.allocUnsafe(Math.ceil(bytes.length*16/13)+2);
 let bits=0,n=0,k=0;
 for(const b of bytes){
   bits|=b<<n;n+=8;
   if(n<14)continue;
   const count=(bits&8191)<457?14:13;
   const v=bits&((1<<count)-1);
   buf[k++]=symbol(v%93);buf[k++]=symbol(Math.floor(v/93));
   bits>>>=count;n-=count;
 }
 if(n){
   buf[k++]=symbol(bits%93);
   if(n>6)buf[k++]=symbol(Math.floor(bits/93));
 }
 return buf.toString('ascii',0,k);
}
// Serialized once by the builder; no large intermediate atob string on load.
export function decode(text,length){
 const dst=new Uint8Array(length);
 let bits=0,n=0,k=0;
 for(let i=0;i<text.length;i+=2){
   const a=text.charCodeAt(i),b=text.charCodeAt(i+1)||33;
   const v=a-33-(a>60)+93*(b-33-(b>60));
   bits|=v<<n;
   n+=i+1===text.length?6:(v&8191)<457?14:13;
   dst[k++]=bits;bits>>>=8;n-=8;
   if(n>=8){dst[k++]=bits;bits>>>=8;n-=8;}
 }
 if(k<length||k>length+1)throw Error('本地资源不完整');
 return dst;
}
