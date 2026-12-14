import * as T from 'three';
import {roadAt} from './scenic-roads.js';
import {mapStreets,skirt,shoulder} from './ground.js';
import {streetPaint} from './asphalt.js';

// The verge is the triangle strip between the *actual* TIN and the edge
// of a minor road. Only near-camera strips need to exist. The distances
// below are shared with the wheel sampler, including its cutoff at cliffs.
export function verges(scene,district){
 const n=1364,stream=new T.InterleavedBuffer(new Int16Array(n*6*4),4);
 stream.setUsage(T.DynamicDrawUsage);
 const model=new T.BufferGeometry(),index=new Uint16Array(n*12);
 for(let i=0;i<n;i++){
   const k=i*6;
   index.set([k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5],i*12);
 }
 model.setIndex(new T.BufferAttribute(index,1));
 model.setAttribute('position',new T.InterleavedBufferAttribute(stream,3,0));
 model.setAttribute('across',new T.InterleavedBufferAttribute(stream,1,3));
 const m=new T.ShaderMaterial({uniforms:streetPaint,side:T.DoubleSide,
   vertexShader:`attribute float across;varying vec4 edge;
   void main(){
     vec4 p=modelMatrix*vec4(position/256.,1.);
     edge=vec4(p.xyz,across/256.);
     gl_Position=projectionMatrix*viewMatrix*p;
   }`,
   fragmentShader:`uniform sampler2D aggregateMap;uniform float day;varying vec4 edge;
   void main(){
     vec2 gravel=texture2D(aggregateMap,edge.xz*.46).rg-.5;
     vec3 color=mix(vec3(.073,.069,.056),vec3(.186,.167,.123),smoothstep(.009,.74,edge.w));
     color*=.98+.54*gravel.x+.43*gravel.y;
     color*=.69+.31*smoothstep(.016,.038,abs(edge.w-.122));
     gl_FragColor=vec4(color*mix(.217,1.,day),1.);
   }`});
 const deck=new T.Mesh(model,m);
 deck.name='支路 · 路肩';deck.userData.noShadow=true;deck.userData.noReflection=true;
 deck.frustumCulled=false;scene.add(deck);
 let lastX=1e4,lastZ=-1e4,lastY=0,k=0;
 const heights=new Float32Array(6),packed=stream.array;
 const dist=[-.064,.232,skirt+.016];
 function close(x,z,y,X,Z,Y,w){
   if(k>=n)return;
   const dx=X-x,dz=Z-z,dy=Y-y,l=Math.hypot(dx,dz);
   if(l<.086||Math.abs(dy)>l*.428||Math.min(Math.abs(y-lastY),Math.abs(Y-lastY))>11.2)return;
   for(const sign of [1,-1]){
     const nx=-dz/l*sign,nz=dx/l*sign,parts=Math.ceil(l/1.82);
     for(let j=0;j<parts&&k<n;j++){
       let show=false,usable=true;
       for(let v=0;v<2&&usable;v++){
         const t=(j+v)/parts,a=x+t*dx,b=z+t*dz,h=y+t*dy;
         // The gravel shoulder ends under a paved forecourt. It must
         // not cut all the way across the yellow centre marking.
         const lane=roadAt(a+w*nx,b+w*nz,h);
         if(lane&&lane.distance<lane.r.widthAt(lane.at)*.5+.42&&Math.abs(lane.height-h)<.268){
           usable=false;break;
         }
         heights[3*v]=h-.009;
         for(let q=1;q<3;q++){
           const r=w+dist[q],g=district.soil.height(a+r*nx,b+r*nz);
           const u=shoulder(h,g,dist[q]);
           if(u==null){usable=false;break;}
           if(h>g+.054)show=true;
           heights[3*v+q]=u-(q===2?.016:.004);
         }
       }
       if(!usable||!show)continue;
       let pos=24*k++;
       for(let v=0;v<2;v++)for(let q=0;q<3;q++){
         const t=(j+v)/parts,r=w+dist[q];
         packed[pos++]=Math.round((x+t*dx+r*nx-lastX)*256);
         packed[pos++]=Math.round((heights[v*3+q]-lastY)*256);
         packed[pos++]=Math.round((z+t*dz+r*nz-lastZ)*256);
         packed[pos++]=Math.round(dist[q]*256);
       }
     }
   }
 }
 function update(camera){
   const {x,y,z}=camera.position;
   if(Math.abs(lastX-x)<4&&Math.abs(lastZ-z)<4&&Math.abs(lastY-y)<3)return;
   lastX=Math.round(x);lastZ=Math.round(z);lastY=Math.round(y);k=0;
   mapStreets(close,x,z,33);
   deck.position.set(lastX,lastY,lastZ);deck.visible=!!k;
   model.setDrawRange(0,k*12);
   stream.clearUpdateRanges();stream.addUpdateRange(0,k*24);stream.needsUpdate=true;
 }
 return {deck,update};
}
