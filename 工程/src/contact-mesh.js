// Terrain contact is evaluated on the snapped, bench-cut triangles sent to
// WebGL. Keep the entropy-coded streams for the playable area only. Rebuild
// a small spatial index when crossing a boundary, never for the whole city.
import {decodeTerrain} from './terrain-tiles.js';
import {cellIndex} from './spatial.js';
import {releaseScratch} from './scratch.js';

function unpack(tile){
 const data=decodeTerrain(tile.stream,null,tile.seek).next().value;
 const {positions:p,indices:t,scale}=data,n=t.length/3;
 const boxes=new Int16Array(4*n),span=8/scale;
 for(let i=0,j=0;i<t.length;i+=3,j+=4){
   const a=t[i]*3,b=t[i+1]*3,c=t[i+2]*3;
   for(let k=0;k<4;k+=2){
     const u=p[a+k],v=p[b+k],w=p[c+k];
     boxes[j+k]=Math.floor(Math.min(u,v,w)/span);
     boxes[j+k+1]=Math.floor(Math.max(u,v,w)/span);
   }
 }
 const grid=cellIndex(boxes,n,span);
 releaseScratch(boxes);
 data.grid=grid;
 return data;
}

function intersect(data,x,z,out){
 const {positions:p,indices:t,center,scale,grid,cover}=data;
 const u=(x-center[0])/scale,v=(z-center[2])/scale;
 const bin=grid.bin(u,v);
 for(let j=grid.offsets[bin];j<grid.offsets[bin+1];j++){
   const i=grid.ids[j]*3,a=t[i]*3,b=t[i+1]*3,c=t[i+2]*3;
   const ax=p[a],az=p[a+2],du=u-ax,dv=v-az;
   const bx=p[b]-ax,bz=p[b+2]-az,cx=p[c]-ax,cz=p[c+2]-az;
   const det=bx*cz-bz*cx;
   if(!det)continue;
   const r=(du*cz-dv*cx)/det;
   if(r< -1e-8||r>1.00000001)continue;
   const s=(dv*bx-du*bz)/det;
   if(s< -1e-8||r+s>1.00000001)continue;
   const h=p[a+1],by=p[b+1]-h,cy=p[c+1]-h;
   if(out){
     out.dx=(by*cz-cy*bz)/det;out.dz=(bx*cy-cx*by)/det;
     out.cover=((cover[t[i]]>>4)*(1-r-s)+(cover[t[i+1]]>>4)*r+(cover[t[i+2]]>>4)*s)/15;
   }
   return center[1]+scale*(h+r*by+s*cy);
 }
}
export function contactMesh(assembling=false){
 const tiles=[],live=[];
 // Road bedding and planting jump between banks. Unpack each visited
 // tile once during that pass, then keep only the four most recent hits.
 let capacity=assembling?Infinity:4;
 function evict(){
   const victim=live.shift(),d=victim.data;victim.data=null;
   releaseScratch(d.positions);releaseScratch(d.indices);releaseScratch(d.cover);
   releaseScratch(d.grid.ids);releaseScratch(d.grid.offsets);
 }
 function finish(){
   capacity=4;
   while(live.length>capacity)evict();
 }
 function keep({positions:p,center,scale},bytes,first,end){
   let x0=32767,x1=-32768,z0=32767,z1=-32768;
   for(let i=0;i<p.length;i+=3){
     x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);
     z0=Math.min(z0,p[i+2]);z1=Math.max(z1,p[i+2]);
   }
   x0=x0*scale+center[0];x1=x1*scale+center[0];
   z0=z0*scale+center[2];z1=z1*scale+center[2];
   if(x1< -653||x0>1104||z1< -524||z0>1454)return;
   let k=0;
   const seek=first.map((a,i)=>{const start=k;k+=end[i]-a;return start;});
   const stream=new Uint8Array(k);
   first.forEach((a,i)=>stream.set(bytes.subarray(a,end[i]),seek[i]));
   tiles.push({x0,x1,z0,z1,stream,seek,data:null});
 }
 function height(x,z,out){
   // Most calls (four wheels, foot planting, camera) land in the same
   // tile. The neighbouring tile may own faces that cross a tile edge.
   for(let i=0;i<tiles.length;i++){
     const q=tiles[i];
     if(x<q.x0||z<q.z0||x>q.x1||z>q.z1)continue;
     if(!q.data){
       if(live.length>=capacity)evict();
       q.data=unpack(q);live.push(q);
     }
     const y=intersect(q.data,x,z,out);
     if(y===undefined)continue;
     if(i){
       tiles[i]=tiles[0];tiles[0]=q;
     }
     if(live[live.length-1]!==q){
       live.splice(live.indexOf(q),1);live.push(q);
     }
     return y;
   }
 }
 return {keep,height,finish};
}
