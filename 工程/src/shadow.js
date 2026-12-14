import * as T from 'three';
import {day,mode,sun} from './sun.js';

// Render all receiving streets and their occluders from the sun with their
// actual vertex programs. This includes quantised facades, wires, pylons and
// alpha-tested tree crowns. Snap to the texel grid to avoid crawling edges.
export function streetShadows(R,scene,mobile,river){
 let size=mobile?704:960,span=size*.072;
 const pitchUV=new T.Vector2(1/size,span/size);
 const target=new T.WebGLRenderTarget(size,size,{format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 // No fragment reads the shadow pass colour. Leave only the comparison surface.
 target.depthOnly=true;
 const map=target.depthTexture=new T.DepthTexture(size,size,T.UnsignedShortType);
 map.compareFunction=T.LessEqualCompare;
 map.magFilter=map.minFilter=T.LinearFilter;
 const lens=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,470);
 const right=new T.Vector3(),top=new T.Vector3(),delta=new T.Vector3(),centre=new T.Vector3(0,-1000,0),vp=new T.Matrix4();
 const exclude=new Set([...river]);
 const hidden=[];
 scene.traverse(o=>{
   const mat=o.material;
   if(!mat||o.isLight)return;
   if(o.isPoints||o.userData.noShadow||(mat.transparent&&!o.userData.reflectStrands)||!mat.depthWrite||o.instanceMatrix?.usage===T.DynamicDrawUsage||
    o.geometry?.attributes.position?.usage===T.DynamicDrawUsage||/居民|行人|车流|邮轮|索道车|客船|航船|小车|路人|导轨列车/.test(o.name))exclude.add(o);
 });
 let index=-1;
 function prepare(camera,tier){
   // At night keep a tiny compare surface bound, with no daylight pass.
   const px=!day.value?4:tier===1?(mobile?480:640):tier===2?(mobile?896:1152):(mobile?704:960);
   // At the three rooftop overlooks reuse the street map over the basin.
   // Keep the small footprint on the mountain roads, even at altitude.
   const {x,y,z}=camera.position;
   const high=y>74&&x> -274&&x<411&&z> -263&&z<370;
   const reach=!day.value?4:high?(y>400?1696:893):px*(tier===1?.066:.072);
   if(size!==px||span!==reach){
     size=px;span=reach;
     target.setSize(size,size);
     lens.far=high?span*1.78:470;
     lens.left=lens.bottom=-span*.5;lens.right=lens.top=span*.5;
     lens.updateProjectionMatrix();pitchUV.set(1/size,span/size);index=-1;
   }
   if(!day.value){if(index===-1){R.setRenderTarget(target);index=-2;}return;}
   if(high)delta.set(97,37,113);else delta.copy(camera.position);
   delta.sub(centre);
   if(index===mode.value&&delta.lengthSq()<span*span*.030)return;
   index=mode.value;
   const dir=sun.value;
   right.crossVectors(lens.up,dir).normalize();top.crossVectors(dir,right);
   if(high)centre.set(97,37,113);else centre.copy(camera.position);
   const pitch=span/size;
   for(const v of [top,right])centre.addScaledVector(v,pitch*Math.round(centre.dot(v)/pitch)-centre.dot(v));
   lens.position.copy(centre).addScaledVector(dir,high?span*.89:353);
   lens.lookAt(centre);lens.updateMatrixWorld();
   vp.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
   for(const o of exclude)if(o.visible){o.visible=false;hidden.push(o)}
   R.setRenderTarget(target);R.render(scene,lens);
   for(const o of hidden)o.visible=true;
   hidden.length=0;
 }
 return {exclude,prepare,uniforms:{shadeVP:{value:vp},shadeMap:{value:map},texWidth:{value:pitchUV}},
   invalidate(){index=-1;}};

}
export const shadowCode=`
uniform highp sampler2DShadow shadeMap;
uniform highp sampler2DShadow movingDepth;
uniform mat4 movingVP;
uniform vec2 movingPixel;
float crowdLight(vec3 p,vec3 n,float dist){
 if(movingPixel.x==0.||dist>14.)return 1.;
 vec3 q=(movingVP*vec4(p+n*.012,1.)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.49||q.z<0.||q.z>1.)return 1.;
 q.z-=.00042;
 vec2 d=movingPixel*vec2(.56,.251);
 vec2 e=movingPixel*vec2(.251,-.56);
 float occ=(texture(movingDepth,q+vec3(d,0.))+texture(movingDepth,q-vec3(d,0.))+
   texture(movingDepth,q+vec3(e,0.))+texture(movingDepth,q-vec3(e,0.)))*.25;
 return mix(occ,1.,.119+.881*smoothstep(.354,.49,edge));
}
uniform mat4 shadeVP;
uniform vec2 texWidth;
float daylightShadow(vec3 p,vec3 n,float dist,float fallback){
 if(dist>105.&&texWidth.y<.19)return fallback;
 vec3 t=(shadeVP*vec4(p+n*texWidth.y*1.24,1.)).xyz*.5+.5;
 float k=max(abs(t.x-.5),abs(t.y-.5));
 if(k>.498||t.z<.0||t.z>1.)return fallback;
 t.z-=.000054+.000077*(1.-max(0.,dot(n,sun)));
 vec2 d=vec2(.68,.33)*texWidth.x;
 float blocked=(texture(shadeMap,t+vec3(d,0.))+
  texture(shadeMap,t-vec3(d,0.))+
  texture(shadeMap,t+vec3(d.y,-d.x,0.))+
  texture(shadeMap,t+vec3(-d.y,d.x,0.)))*.25;
 return mix(blocked,fallback,smoothstep(.335,.494,k));
}`;

// Two non-overlapping uses of the same depth attachment. Once the main
// camera has drawn the rivers, only the mirror colour may still be read.
// Retain the colour and replace its depth with the current posed walkers.
// No additional texture storage, visibility traversal or geometry copy.
export function peopleShadows(R,mirror,crowd){
 const map=mirror.depthTexture=new T.DepthTexture(mirror.width,mirror.height,T.UnsignedIntType);
 map.compareFunction=T.LessEqualCompare;
 map.magFilter=map.minFilter=T.LinearFilter;
 const vp=new T.Matrix4(),pixel=new T.Vector2(0,0);
 const lens=new T.OrthographicCamera(-1,1,1,-1,.1,29);
 const centre=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
 function prepare(view,tier,subject){
   pixel.set(0,0);
   if(!day.value||!crowd.visible||tier===1||view.position.y>86)return;
   centre.set(subject.x,subject.y+.31,subject.z);
   if(centre.distanceToSquared(view.position)>94)return;
   view.getWorldDirection(right);
   centre.addScaledVector(right,1.367);
   const width=mirror.width,height=mirror.height,dir=sun.value;
   const pitch=8.364/Math.sqrt(width*height);
   right.crossVectors(lens.up,dir).normalize();
   up.crossVectors(dir,right);
   for(const axis of [right,up])centre.addScaledVector(axis,pitch*Math.round(centre.dot(axis)/pitch)-centre.dot(axis));
   lens.left=-(lens.right=width*pitch*.5);
   lens.bottom=-(lens.top=height*pitch*.5);
   lens.updateProjectionMatrix();
   lens.position.copy(centre).addScaledVector(dir,14);
   lens.lookAt(centre);lens.updateMatrixWorld();
   vp.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
   pixel.set(1/width,1/height);
   const clear=R.autoClear,write=crowd.material.colorWrite;
   R.setRenderTarget(mirror);
   R.autoClear=false;crowd.material.colorWrite=false;
   try{
     R.clear(false,true,false);
     R.render(crowd,lens);
   }finally{
     crowd.material.colorWrite=write;R.autoClear=clear;
   }
 }
 return {prepare,uniforms:{movingVP:{value:vp},movingPixel:{value:pixel},movingDepth:{value:map}}};
}
