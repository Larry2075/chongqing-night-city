// Only the regression runner pays for a full-size reference texture.
// Replay the last two materials from exactly the same scene data, avoiding
// differences in traffic, water, shadows and background animation.
export function displayCheck(){
 const {Target,R,render,cam,g,mission,paint,setTime,scene}=cq;
 const gl=R.getContext(),draw=R.render,quality=g.save.quality,sky=cq.mode.value;
 const results=[];
 let screen,lens,quad,final,filter,tiles;
 function collect(stage,camera){
   const obj=stage.children[0],mat=obj?.material;
   if(mat?.uniforms?.firstPixel){
     if(R.getRenderTarget())final=mat;
     else{filter=mat;screen=stage;quad=obj;lens=camera;tiles++;}
   }
   draw.call(R,stage,camera);
 }
 function pixels(){
   const {width:w,height:h}=R.domElement,a=new Uint8Array(w*h*4);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
   return a;
 }
 function check(tier,ratio,mode){
   g.save.quality=tier;setTime(mode);paint(.016,{});
   const view=cam.clone();view.aspect=ratio;view.updateProjectionMatrix();
   tiles=0;final=filter=null;R.render=collect;
   try{render(view,g.time);}finally{R.render=draw;}
   if(tiles<2||!final||!filter||R.getRenderTarget())throw Error('Incomplete screen resolve');
   const {width:w,height:h}=R.domElement,a=pixels();
   const u=filter.uniforms,tmp=u.image.value,dx=u.frameSize.value.clone();
   const begin=final.uniforms.firstPixel.value.clone();
   const reference=new Target(w,h+16,{depthBuffer:false});
   try{
     final.uniforms.firstPixel.value.set(0,-8);
     quad.material=final;R.setRenderTarget(reference);R.render(screen,lens);
     u.image.value=reference.texture;u.frameSize.value.set(w,h);u.firstPixel.value.set(0,-8);
     quad.material=filter;R.setRenderTarget(null);R.render(screen,lens);
     const b=pixels();
     let differences=0,contrast=0;
     for(let i=0;i<a.length;i+=4){
       if(Math.abs(a[i]-b[i])>1||Math.abs(a[i+1]-b[i+1])>1||Math.abs(a[i+2]-b[i+2])>1)differences++;
       if(Math.abs(a[i]-a[0])+Math.abs(a[i+1]-a[1])+Math.abs(a[i+2]-a[2])>25)contrast++;
     }
     if(differences||contrast<w*h*.07||gl.getError()!==gl.NO_ERROR)
       throw Error('Display '+[w,h,differences,contrast]);
     results.push(w+'×'+h);
   }finally{
     R.setRenderTarget(null);quad.material=filter;u.image.value=tmp;
     u.frameSize.value.copy(dx);u.firstPixel.value.copy(begin);final.uniforms.firstPixel.value.copy(begin);
     reference.dispose();
   }
 }
 const banks=new Set();
 function meadow(){
   const data=[];
   scene.traverseVisible(o=>{
     const a=o.geometry?.attributes;
     if(!a?.variation||!a.anchor||!o.geometry.isInstancedBufferGeometry)return;
     const count=o.geometry.instanceCount;
     const stream=a.anchor.data,b=stream.array;
     if(count>stream.count||!stream.count||stream.stride!==8)throw Error('Grass capacity');
     // The fixed bank plantings release their CPU buffer on upload.
     // Check the resident count on those draws. Only the sliding meadow
     // rewrites and reorders its data when the player changes district.
     if(stream.usage===WebGLRenderingContext.STATIC_DRAW){
       if(count!==0&&count!==stream.count)throw Error('Partial river tile');
       if(b==null)banks.add(o.name);
       return;
     }
     if(!b||8*count>b.length)throw Error('Missing dynamic meadow');
     let hash=101;
     for(let i=0;i<count;i++){
       if(!b[8*i+3])throw Error('Empty vegetation slot');
       for(let k=0;k<8;k++)hash=Math.imul(hash^b[8*i+k],16777619);
     }
     data.push(count,hash);
   });
   return data.join();
 }
 try{
   g.paused=false;mission.warp('hongya');
   check(0,16/9,0);check(1,467/821,2);check(2,1321/778,1);check(2,1,3);check(2,16/9,0);
   g.save.quality=0;setTime(0);
   const samples=new Map();
   for(const id of ['ridge','beach','bank','ridge','bank','beach']){
     mission.warp(id);paint(0,{});
     const state=meadow();
     if(!state||samples.has(id)&&state!==samples.get(id))throw Error('Grass re-entry '+id);
     samples.set(id,state);
   }
   if(banks.size!==2)throw Error('River buffers still live '+Array.from(banks));
   return {screens:results,meadows:samples.size,bankLayers:banks.size};
 }finally{
   g.save.quality=quality;setTime(sky);mission.warp('hongya');paint(0,{});
 }
}
