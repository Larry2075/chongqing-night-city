import {SectionStore} from './section-store.js';
import * as T from 'three';
import {distanceToTile} from './tile-view.js';
import {sun,day,gold} from './sun.js';
import {streetPaint} from './asphalt.js';

// One tapered, chamfered casting for piles, flared heads, padstones, pier
// tables and plinths. World-space mould lines continue across the lifts.
function mould(){
 const p=[],ix=[];
 for(const y of [0,1]){
   for(const [x,z] of [[-1,-.78],[-.78,-1],[.78,-1],[1,-.78],[1,.78],[.78,1],[-.78,1],[-1,.78]])
     p.push(x*.5,y,z*.5);
 }
 for(let i=0;i<8;i++){
   const j=(i+1)%8;
   ix.push(i,8+i,j,j,8+i,8+j);
   if(i>0&&i<7)ix.push(0,i,j,8,8+j,8+i);
 }
 // Same tapered section without the narrow bevel. Both levels are closed
 // at both ends, including in low-angle views under a bridge.
 const split=ix.length;
 for(const y of [0,1])for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])p.push(.5*x,y,.5*z);
 for(let i=16;i<20;i++){
   const j=i===19?16:i+1;
   ix.push(i,i+4,j,j,i+4,j+4);
 }
 ix.push(16,17,18,16,18,19,20,22,21,20,23,22);
 return {p:new T.Float32BufferAttribute(p,3),ix:new T.Uint16BufferAttribute(ix,1),split};
}
function finish(){
 return new T.ShaderMaterial({
   uniforms:{sun,day,gold,aggregateMap:streetPaint.aggregateMap},
   vertexShader:`
     attribute vec4 foot;
     attribute vec4 profile;
     attribute vec3 direction;
     varying vec3 world,local;
     varying vec4 data;
     void main(){
       vec2 shape=mix(profile.xy,profile.zw,position.y)/768.;
       vec2 uv=shape*position.xz;
       vec2 axis=direction.xy/32767.;
       vec2 pos=foot.xz/128.+mat2(axis,vec2(-axis.y,axis.x))*uv;
       float h=foot.w/512.;
       world=(modelMatrix*vec4(pos.x,foot.y/448.+56.+h*position.y,pos.y,1.)).xyz;
       local=vec3(uv.x,position.y*h,uv.y);
       data=vec4(shape,h,direction.z);
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
     }`,
   fragmentShader:`
     uniform sampler2D aggregateMap;
     uniform vec3 sun;uniform float day,gold;
     varying vec3 world,local;
     varying vec4 data;
     void main(){
       vec3 N=normalize(cross(dFdx(world),dFdy(world)));
       vec2 rel=abs(local.xz/data.xy);
       vec2 uv=abs(N.y)>.78?world.xz:vec2(rel.x>rel.y?local.z:local.x,world.y);
       vec2 scale=vec2(1.33,.82);
       vec2 d=abs(fract(uv/scale+.5)-.5)*scale;
       float fine=1.-smoothstep(.014,.081,length(fwidth(uv)));
       float seam=(1.-smoothstep(.002,.009,min(d.x,d.y)))*fine;
       float socket=(1.-smoothstep(.008,.021,length(abs(d-vec2(.216,.137)))))*fine;
       vec2 grit=texture2D(aggregateMap,uv*.32).rg-.5;
       float rain=texture2D(aggregateMap,uv*vec2(.182,.013)).r;
       float leak=smoothstep(.51,.72,rain)*exp(-abs(data.z-local.y)*.177);
       float base=1.-smoothstep(.08,.95,local.y);
       float tide=1.-smoothstep(.38,.62,world.y+grit.r*.14);
       float wet=max(tide,base*.25);
       float joints=1.-.29*seam-.54*socket;
       float chip=1.+.25*grit.r+.11*grit.g-.31*leak;
       vec3 stone=mix(vec3(.429,.404,.366),vec3(.208,.198,.148),wet)*chip*joints;
       float band=1.-smoothstep(.008,.047,abs(world.y-.87+grit.x*.069));
       stone*=1.-.22*band;
       float type=data.w;
       if(type>0.5&&type<1.5)stone*=vec3(.63,.69,.76);
       if(type>1.5&&type<2.5)stone=vec3(.052,.058,.066)*chip;
       if(type>2.5&&type<3.5)stone=vec3(.39,.21,.092)*chip;
       if(type>3.5&&type<4.5)stone=mix(vec3(.036),vec3(.865,.481,.074),step(.5,fract((uv.x-uv.y)*3.85)))*chip;
       float key=max(0.,dot(N,sun));
       float rim=pow(1.-max(0.,dot(N,normalize(cameraPosition-world))),3.);
       float chamfer=smoothstep(.366,.421,min(rel.x,rel.y));
       float nearTop=data.z-local.y;
       float ao=(1.-.23*base)*(1.-.38*exp(-3.*max(0.,nearTop))*step(.71,data.z));
       vec3 lit=stone*ao*(vec3(.586,.638,.689)+
         vec3(.457,.419,.358)*key+.13*N.y+.09*chamfer)+.028*rim;
       lit*=mix(vec3(1.),vec3(1.12,.96,.86),gold);
       vec3 night=lit*vec3(.136,.151,.187);
       float glint=max(0.,1.-abs(rel.x-rel.y)*4.);
       if(type>4.5)night+=vec3(.93,.421,.111)*(.063+.277*glint+.11*chamfer)
         *(.29+.71*exp(-local.y*.072))*(1.-wet)*ao*chip;
       gl_FragColor=vec4(mix(night,lit,day),1.);
     }`
 });
}
export function civilWorks({put,district}){
 const tiles=new Map();
 const soil=(x,z)=>district.soil.height(x,z)??-.72;
 function section(x,z,a,lo,hi,w,d,W=w,D=d,type=0){
   if(hi-lo<.003)return;
   const cx=384*Math.round(x/384),cz=384*Math.round(z/384),id=cx*1e4+cz;
   let tile=tiles.get(id);
   if(!tile)tiles.set(id,tile={cx,cz,parts:new SectionStore(11),bounds:new T.Box3()});
   const {parts,bounds}=tile;
   parts.put(Math.round((x-cx)*128));parts.put(Math.round((lo-56)*448));parts.put(Math.round((z-cz)*128));
   parts.put(Math.round((hi-lo)*512));
   parts.put(Math.round(w*768));parts.put(Math.round(d*768));parts.put(Math.round(W*768));parts.put(Math.round(D*768));
   parts.put(Math.round(Math.cos(a)*32767));parts.put(Math.round(-Math.sin(a)*32767));parts.put(type);
   const k=Math.hypot(Math.max(w,W),Math.max(d,D))*.5+.02;
   bounds.expandByPoint({x:x-cx-k,y:lo-.02,z:z-cz-k});
   bounds.expandByPoint({x:x-cx+k,y:hi+.02,z:z-cz+k});
 }
 // The lowest footprint sample, not the centre, fixes embedment on a bank.
 // A pad never floats at the low corner of a sloping terrain triangle.
 function column(x,z,a,top,w,d,head=w,headDepth=d,big=false,block=true){
   const c=Math.cos(a),s=Math.sin(a);
   let ground=soil(x,z),foot=ground;
   const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
     const u=x+(c*w*i+s*d*j)*.5,v=z+(c*d*j-s*w*i)*.5;
     foot=Math.min(foot,soil(u,v));return [u,v];
   });
   const bottom=Math.min(foot,top-.15)-(big?.78:.242),h=top-bottom;
   const rise=Math.min(h*.27,big?2.92:.83);
   section(x,z,a,bottom,top-rise+.025,w,d,w*.964,d*.971,big?5:0);
   section(x,z,a,top-rise,top,w*.964,d*.971,head,headDepth,big?5:0);
   const base=Math.min(top-h*.36,ground+(big?(ground<.2?1.839:.64):.183));
   if(base>bottom+.097){
     const r=big?1.42:1.32;
     section(x,z,a,bottom-.051,base,w*r,d*r,w*r,d*r,1);
     if(big){
       section(x,z,a,base-.047,base+.085,w*1.45,d*1.45,w*1.45,d*1.45,3);
       section(x,z,a,base+.081,base+.25,w*1.42,d*1.42,w*1.18,d*1.18);
     }
   }
   if(block&&top>ground+.16)district.polygon([ring],bottom,top);
   return bottom;
 }
 function bearing(x,z,a,y,w,d,h=.143){
   section(x,z,a,y-h-.031,y-.66*h,w*1.15,d*1.13,w*1.15,d*1.13,1);
   section(x,z,a,y-h*.76,y+.023,w*.83,d*.84,w*.83,d*.84,2);
   section(x,z,a,y-.22*h,y+.064,w,d,w,d,3);
 }
 // A continuous crosshead on the correct tangent, with separate elastomer
 // bearings. Two feet may be spread onto the shoulders of the road below.
 function table(x,z,a,y,width,legs=[0],big=false){
   const c=Math.cos(a),s=Math.sin(a),h=big?.687:.248,r=big?.265:.099;
   const cap=Math.max(width*.914,...legs.map(o=>2*Math.abs(o)+(big?1.35:.52)));
   const depth=big?1.876:.67;
   for(const off of legs){
     const u=x+c*off,v=z-s*off;
     const w=big?1.56:Math.min(.79,Math.max(.451,.36+width*.066));
     column(u,v,a,y-r-h+.076,w,big?1.56:.568,Math.min(cap*.99,w*(big?1.72:2.05)),depth*.921,big);
   }
   section(x,z,a,y-r-h,y-r,cap*.952,depth*.91,cap,depth);
   section(x,z,a,y-r-.087,y-r+.012,cap+.031,depth*1.03,cap+.031,depth*1.03,1);
   const count=big?4:width>=4?3:2;
   for(let i=0;i<count;i++){
     const off=width*.672*(i/(count-1)-.5);
     bearing(x+c*off,z-s*off,a,y,big?.876:.312,depth*.62,r);
   }
 }
 function flush(){
   const {p,ix,split}=mould(),m=finish();
   for(const {cx,cz,parts,bounds} of tiles.values()){
     const g=new T.InstancedBufferGeometry();
     g.setAttribute('position',p);g.setIndex(ix);
     const data=new T.InstancedInterleavedBuffer(parts.finish(),11);
     for(const [id,n,k] of [['foot',4,0],['profile',4,4],['direction',3,8]])
       g.setAttribute(id,new T.InterleavedBufferAttribute(data,n,k));
     const count=data.count;
     g.instanceCount=count;
     g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
     const obj=put(new T.Mesh(g,m),cx,0,cz);
     const world=bounds.translate(obj.position);
     g.setDrawRange(0,split);
     obj.onBeforeRender=(renderer,scene,cam)=>{
       const d=distanceToTile(renderer,cam,world);
       if(d===Infinity){g.instanceCount=0;return;}
       g.instanceCount=count;
       const size=renderer.getRenderTarget()?.height||renderer.domElement.height;
       const far=!cam.isOrthographicCamera&&d>size*Math.abs(cam.projectionMatrix.elements[5])*.115;
       g.setDrawRange(far?split:0,far?ix.count-split:split);
     };
     obj.name='桥梁 · 变截面墩身与支座';obj.userData.noMerge=true;
   }
   tiles.clear();
 }
 return {section,column,bearing,table,flush,soil};
}
