import {onParkWay} from './park-grid.js';
import {dongClear} from './dong-plan.js';
import {bedClear} from './flower-stair.js';
import * as T from 'three';
import {flowerPlot} from './ramp-beds.js';
import {day,sun,gold} from './sun.js';
import {civicDeck} from './plaza-plan.js';
import {gardenAccess} from './theatre-approach.js';
import {windTime} from './plantings.js';
import {carPosition,foot} from './vehicle-state.js';
import {roadAt} from './scenic-roads.js';
import {secondary} from './ground.js';
import {nearestWalk} from './geography.js';

// All instances are tied to integer cells in the world. Moving to the next
// cell recycles the row furthest behind the player. No allocation per blade.
function grass(large){
 const xyz=[],hue=[],ix=[];
 function edge(a,x,z,w,y,h,k){
   const n=xyz.length/3;
   xyz.push(x-Math.sin(a)*w,y,z+Math.cos(a)*w,x+Math.sin(a)*w,y,z-Math.cos(a)*w);
   hue.push(h,k,h,k);
   if(y>0)ix.push(n-2,n-1,n,n,n-1,n+1);
 }
 const blades=large?11:15;
 for(let i=0;i<blades;i++){
   const a=i*2.39996,h=.688+.306*Math.sin(1.416*i),k=1-i/blades;
   const c=Math.cos(a),s=Math.sin(a),r=(1-k)*.482;
   const dx=r*c,dz=r*s,lean=.204+r*1.087;
   const w=(large?.038:.031)*(.79+.327*k);
   edge(a,dx,dz,w,-.14,.01,k);
   edge(a,dx+c*lean*.264,dz+s*lean*.264,w*.786,h*.642+.062,.63,k);
   const n=xyz.length/3;
   xyz.push(dx+c*lean,h*(1.-r*.37),dz+s*lean);
   hue.push(1,k);ix.push(n-2,n-1,n);
 }
 // The same tuft can produce fine reeds or a flowering spike. Both
 // are actual folded surfaces, including when viewed from above.
 for(let i=0;i<2;i++){
   const a=i*2.245,h=i?1.33:1.59,x=i?.074:-.14,z=i?.09:-.127;
   edge(a,x,z,.009,-.035,0,2);
   edge(a,x-.077,z,.009,h-.369,.75,2);
   edge(a,x-.136,z+.03,.042,h-.19,.867,3);
   edge(a,x-.192,z+.056,.006,h,1,3);
 }
 const stalks=ix.length;
 // Small sulphur cosmos. Fold each petal upwards around an inclined
 // disc. The nearby tuft borrows two stems and follows their wind bend.
 if(!large)for(let i=0;i<2;i++){
   const h=i?1.33:1.59,x=(i?.074:-.14)-.192,z=(i?.09:-.127)+.056;
   const flower=xyz.length/3;
   xyz.push(x,h-.021,z);hue.push(1,4);
   const point=(a,r,up,t)=>{
     const u=r*Math.cos(a),v=r*Math.sin(a);
     xyz.push(x+u,h+.32*u+(i?-.42:.38)*v+up,z+v);
     hue.push(1,t);
   };
   for(let j=0;j<8;j++){
     const a=j*.785398;
     const n=xyz.length/3;
     point(a-.393,.057,.0,4.1);point(a+.393,.057,.0,4.1);
     point(a-.26,.142,.027,5);point(a+.253,.141,.036,5);
     point(a+.037,.164,.019,5.5);
     ix.push(flower,n,n+1,n,n+2,n+1,n+1,n+2,n+3,n+3,n+2,n+4);
   }
 }
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('hue',new T.Float32BufferAttribute(hue,2));g.setIndex(ix);g.userData.stalks=stalks;return g;
}
function program(stone,large){
 return new T.ShaderMaterial({
   defines:{STONE:+stone,LARGE:+large},side:T.DoubleSide,
   uniforms:{sun,day,gold,windTime,vehicle:{value:carPosition},walker:{value:foot}},
   vertexShader:`
     attribute vec4 anchor,variation;
     #if STONE == 0
       attribute vec2 hue;
     #endif
     varying vec3 color;
     uniform vec3 sun;
     uniform float day,gold,windTime;uniform vec4 vehicle,walker;
     void main(){
       vec3 p=anchor.xyz/vec3(28.,256.,28.);
       float height=anchor.w/8192.;
       float range=distance(cameraPosition,p);
       #if LARGE == 1
         float fade=1.-smoothstep(15.,23.,range);
       #else
         float fade=1.-smoothstep(5.38,7.91,range);
       #endif
       if(fade*height<.001){
         gl_Position=vec4(2.,2.,3.,1.);color=vec3(0.);return;
       }
       float blend=abs(variation.z)/16384.,t=variation.w/32767.;
       vec2 grade=variation.xy/16384.;
       float a=t*52.139;
       mat2 spin=mat2(cos(a),-sin(a),sin(a),cos(a));
       vec3 v=position;
       #if STONE == 1
         v.xz=spin*(v.xz*vec2(1.+.58*t,.76));
         v.y*=.47+.34*t;
         v*=height*fade;
         v.y+=dot(v.xz,grade)-.21*height;
         vec3 normalStone=normalize(normal);
         normalStone.xz=spin*normalStone.xz;
         color=mix(vec3(.082,.078,.071),vec3(.401,.338,.266),blend);
         color*=.576+.5*max(0.,dot(sun,normalStone))+.206*normalStone.y;
         color*=mix(.76,1.,smoothstep(1.,2.5,p.y));
       #else
         float heads=step(1.64,hue.y);
         float bright=smoothstep(2.063,2.949,hue.y);
         float leaf=hue.x,lean=leaf*leaf;
         vec2 x=spin*v.xz;
         bool blossom=variation.z<0.;
         if(hue.y>3.5&&!blossom){
           gl_Position=vec4(2.,2.,3.,1.);color=vec3(0.);return;
         }
         v.y*=mix(1.,max(step(.74,t),float(blossom)),heads);
         v*=height*fade;
         float width=LARGE==1?max(.151,height*1.14):min(.235,height*1.26);
         v.xz=x*width*fade;
         v.y+=dot(v.xz,grade)*(1.-leaf*.731);
         float breeze=sin(p.x*.851+windTime*1.591+p.z*.659)+.31*sin(a+windTime*3.8);
         v.xz+=vec2(.23,.084)*breeze*height*lean;
         vec3 dv=p-vehicle.xyz,dp=p-walker.xyz;
         float track=1.-smoothstep(.22,.912,length(dv));
         float stepOn=1.-smoothstep(.063,.491,length(dp));
         v.xz+=lean*(.32*track*dv.xz+.24*stepOn*dp.xz);
         v.y*=1.-max(.82*track,.57*stepOn);
         vec3 root=mix(vec3(.024,.039,.013),vec3(.068,.046,.022),blend);
         vec3 tip=mix(vec3(.154,.291,.047),vec3(.45,.319,.115),blend);
         float facing=max(0.,dot(normalize(vec3(x.x,.46,x.y)),sun));
         float translucent=max(0.,dot(normalize(p-cameraPosition),sun));
         color=mix(root,tip,leaf)*(.73+.34*t+.34*facing+.13*hue.y);
         color+=vec3(.061,.054,.013)*leaf*translucent;
         color=mix(color,vec3(.684,.562,.31)*(1.+.43*facing),bright);
         if(blossom&&hue.y>2.9){
           vec3 base=vec3(.402,.123,.005),petal=mix(vec3(.957,.28,.009),vec3(1.18,.724,.054),t);
           color=hue.y<3.2?tip:mix(base,petal,smoothstep(4.,4.69,hue.y))*(.89+.38*facing);
         }
       #endif
       color*=mix(vec3(.131,.156,.222),vec3(1.),day);
       gl_Position=projectionMatrix*viewMatrix*vec4(p+v,1.);
     }`,
   fragmentShader:`varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}`
 });
}
export function meadow(scene,district,mobile){
 const group=new T.Group(),data=new Int16Array(128*8);
 function batch(large,rocks,amount){
   const grid=large?8:6,pitch=large?8:4;
   const rows=grid*grid,quota=mobile?Math.ceil(amount*.58):amount;
   const packed=new Int16Array(8*quota*rows),ends=new Uint16Array(rows+1);
   const attrib=new T.InstancedInterleavedBuffer(packed,8);
   attrib.setUsage(T.DynamicDrawUsage);
   const empty=0x7fffffff,cells=new Int32Array(rows).fill(empty);
   const g=rocks?new T.InstancedBufferGeometry():grass(large);
   if(rocks){
     const ico=new T.IcosahedronGeometry(1,0);
     g.setAttribute('position',ico.attributes.position);g.setAttribute('normal',ico.attributes.normal);
   }
   g.setAttribute('anchor',new T.InterleavedBufferAttribute(attrib,4,0));
   g.setAttribute('variation',new T.InterleavedBufferAttribute(attrib,4,4));
   g.instanceCount=0;
   const mesh=new T.Mesh(g,program(rocks,large));
   mesh.frustumCulled=false;mesh.userData.noShadow=true;mesh.userData.noReflection=true;
   mesh.name=rocks?'河滩 · 卵石':'重庆 · 草丛与芦花';group.add(mesh);
   let seenX,seenZ;
   const soil={};
   function update(cx,cz){
     const bx=Math.round(cx/pitch),bz=Math.round(cz/pitch);
     if(seenX===bx&&seenZ===bz)return;
     seenX=bx;seenZ=bz;
     for(let i=0;i<grid;i++)for(let j=0;j<grid;j++){
       const u=bx+i-grid/2,v=bz+j-grid/2;
       const slot=((u%grid+grid)%grid)+grid*((v%grid+grid)%grid);
       // Even at the closest point in the camera cell these corners are
       // beyond the shader fade radius. Include the coordinate snap.
       const dx=Math.max(0,Math.abs(i+.5-grid/2)-1)*pitch;
       const dz=Math.max(0,Math.abs(j+.5-grid/2)-1)*pitch;
       const k=dx*dx+dz*dz>(large?23.04:7.95)**2?empty:u+4096*v;
       if(cells[slot]===k)continue;
       cells[slot]=k;
       let state=Math.imul(k^149167,0x45d9f3b);
       const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
       let n=0;
       const requests=k===empty?0:quota;
       for(let a=0;a<requests;a++){
         const x=Math.round((u+rand())*pitch*28)/28,z=Math.round((v+rand())*pitch*28)/28;
         const y=district.soil.height(x,z,soil);
         if(!(y>.224)||Math.abs(soil.dx)+Math.abs(soil.dz)>1.157)continue;
         if(x> -99.6&&x< -94.1&&z>411&&z<423)continue;
         if(!dongClear(x,z,.248)||!bedClear(x,z,.246))continue;
         if(z>250&&z<279&&x>87&&x<104&&gardenAccess(x,z))continue;
         const shoal=x>292&&x<354&&z>211&&z<247&&y<2.33;
         if(shoal&&civicDeck(x,z)&&z<225.74)continue;
         const bar=shoal||(x> -279&&x<137&&z>174&&z<258||x> -200&&x< -65&&z>667&&z<1157)&&y<8.727;
         const hill=x>705&&y>29;
         const patch=.44*Math.sin(x*.572+z*.331)+.31*Math.cos(-x*.346+z*.571)+.24*Math.sin(x*1.78+z*.576);
         const bloom=!rocks&&flowerPlot(x,z)===2;
         if(!bar&&!hill&&!bloom&&soil.cover<.446)continue;
         if(rocks){
           if(!bar&&(!hill||rand()>.127)||bar&&y>2.14+patch+.52*rand()&&rand()>.11)continue;
         }else{
           if(bar&&y<1.55+rand()*.56+.544*patch)continue;
           if(!bloom&&(patch<-.06-rand()*.8||rand()>(bar?.71:hill?.78:.42)+patch*.48))continue;
           if(bloom&&district.blocked(x,y+.24,z,.158))continue;
         }
         const near=roadAt(x,z);
         if(near&&near.height>=y-.29&&near.height<y+1.3&&near.distance<near.r.widthAt(near.at)*.5+1.31)continue;
         const lane=secondary(x,z,y,.666);
         if(lane&&Math.abs(lane.height-y)<1.53)continue;
         const walk=nearestWalk(x,z,true);
         if(walk&&walk.distance<1.39&&Math.abs(walk.height-y)<1.77)continue;
         if((bar||x> -103&&x< -9&&z>297&&z<380)&&onParkWay(x,z,.148))continue;
         const reed=bar&&!rocks&&large&&y<3.34&&patch>.052&&!(x< -27&&x> -283&&z>181&&z<239);
         let h=bloom?.118+.079*rand():rocks?.021+.092*rand()**3:reed?.22+.253*rand():
           (large?.106:.049)+(large?.118:.079)*rand()*(.669+patch*.371);
         h*=1.-.346*Math.min(.86,Math.hypot(soil.dx,soil.dz));
         const tone=rocks?rand():reed?.56+.37*rand():Math.min(.941,.093+.387*rand()+.32*Math.abs(patch));
         data[n++]=Math.round(x*28);data[n++]=Math.round(y*256);data[n++]=Math.round(z*28);
         data[n++]=Math.round(h*8192);
         data[n++]=Math.round(soil.dx*16384);data[n++]=Math.round(soil.dz*16384);
         data[n++]=bloom&&!large&&rand()<.71?-tone*16384:tone*16384;data[n++]=rand()*32767;
       }
       // Keep a dense draw list in deterministic slot order. A hillside
       // can reject most seeds, so fixed-size draws waste many vertices.
       const start=ends[slot],end=ends[slot+1],delta=start+n-end;
       if(delta){
         packed.copyWithin(start+n,end,ends[rows]);
         for(let j=slot+1;j<=rows;j++)ends[j]+=delta;
       }
       packed.set(data.subarray(0,n),start);
     }
     g.instanceCount=ends[rows]/8;
     attrib.clearUpdateRanges();
     if(ends[rows]){
       attrib.addUpdateRange(0,ends[rows]);
       attrib.needsUpdate=true;
     }
   }
   return {mesh,update};
 }
 const close=batch(false,false,128),large=batch(true,false,66),stones=batch(false,true,51);
 scene.add(group);
 const soil={};
 function update(camera,tier){
   const p=camera.position,h=district.soil.height(p.x,p.z,soil);
   const bank=p.y<21&&(p.x>275&&p.x<365&&p.z>189&&p.z<264||(p.x> -303&&p.x<150&&p.z>151&&p.z<281)||(p.x< -43&&p.x> -214&&p.z>634&&p.z<1189));
   group.visible=p.x> -648&&p.x<1094&&p.z> -520&&p.z<1421&&
     (bank||h!=null&&p.y-h<18&&(p.x>684||soil.cover>.315||p.z>846&&p.z<991&&(p.x> -331&&p.x< -124||p.x>290&&p.x<413)));
   if(!group.visible)return;
   const full=tier!==1;
   large.update(p.x,p.z);
   close.mesh.visible=full&&p.y-(h??0)<9.2;
   stones.mesh.visible=close.mesh.visible&&(bank||p.x>705);
   if(close.mesh.visible){
     const g=close.mesh.geometry;
     const plots=p.z>846&&p.z<991&&(p.x> -331&&p.x< -124||p.x>290&&p.x<413);
     g.setDrawRange(0,plots?g.index.count:g.userData.stalks);
     close.update(p.x,p.z);
   }
   if(stones.mesh.visible)stones.update(p.x,p.z);
 }
 return {group,update};
}
