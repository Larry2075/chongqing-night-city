import {buildCruisers} from './cruisers.js';
import * as THREE from 'three';
import { geo, terrainHeight, inside, nearestWalk } from './geography.js';
import {roadAt} from './scenic-roads.js';
import { riverwalks } from './river-route.js';

export function buildNightDetails({box,put,mat,beam,panel,tex,TICK,NOINK}) {
  const steel=mat('#172535'), foliage=mat('#183b3b'), trunk=mat('#34363e');
  const bronze=mat('#bd8f57',{emissive:'#f9a851',emissiveIntensity:1.2});
  const jade=mat('#5bbdad',{emissive:'#44c8ca',emissiveIntensity:1.15});
  const warm=mat('#fff0b1',{emissive:'#ffc778',emissiveIntensity:2.0});
  const globe=new THREE.SphereGeometry(1,7,5), leaf=new THREE.IcosahedronGeometry(1,1);
  const haloTexture=tex(64,64,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'#ffffffb0');g.addColorStop(.2,'#ffffff50');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  });
  const haloMat=new THREE.MeshBasicMaterial({map:haloTexture,color:'#ffc471',transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending});
  const haloGeo=new THREE.PlaneGeometry(1,1);
  function pool(x,y,z,r=4,color=haloMat) {
    const o=put(new THREE.Mesh(haloGeo,color),x,y+.025,z,-Math.PI/2);o.scale.set(r*2,r*2,1);NOINK.push(o);
  }
  // Small-scale cues: continuous lit handrails, rhythm of trees, stone planters,
  // shaded benches, glowing globes and drainage joints on both waterfronts.
  for(const name of ['yuzhong','jiangbei','nanan','qiansimenLanding']) {
    const points=riverwalks[name];
    const half=name==='yuzhong'?.86:name==='qiansimenLanding'?.48:1.12;
    for(let i=1;i<points.length;i++) {
      const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);
      const nx=-dz/L,nz=dx/L;
      for(const side of [-1,1]) beam([ax+nx*half*side,ay+.035,az+nz*half*side],[bx+nx*half*side,by+.035,bz+nz*half*side],.025,side===1?bronze:jade);
      for(let d=7;d<L;d+=12) {
        const t=d/L,x=ax+dx*t,z=az+dz*t,y=ay+(by-ay)*t;
        const side=name==='nanan'?1:-1,px=x+nx*side*4.8,pz=z+nz*side*4.8;
        if(!(roadAt(px,pz)?.distance<6.1)&&!(name==='yuzhong'&&px>292&&px<332&&pz>179&&pz<201)&&Object.values(geo.lands).some(r=>inside(r,px,pz))) {
          const h=terrainHeight(px,pz);
          box(.8,.23,.65,steel,px,h+.115,pz);
          box(.18,3.2,.18,trunk,px,h+1.9,pz);
          put(new THREE.Mesh(leaf,foliage),px,h+4.0,pz).scale.set(2.0,2.5,1.8);
          beam([px-1.2,h+3.2,pz],[px+1.3,h+3.9,pz],.06,bronze);
          for(let k=0;k<4;k++) put(new THREE.Mesh(globe,warm),px-.95+k*.65,h+3.5+k*.1,pz).scale.set(.10,.10,.10);
        }
        pool(x,y,z,1.35);
        if((Math.floor(d/12)+i)%4===0) {
          box(.035,2.1,.035,steel,x+nx*half,y+1.05,z+nz*half);
          put(new THREE.Mesh(globe,warm),x+nx*half,y+2.12,z+nz*half).scale.set(.11,.09,.11);
        }
      }
    }
  }
  // Trees follow the measured land mask, leaving the water and paths clear.
  for(const name of ['jiangbei','nanan','peninsula']) {
    const coast=geo.lands[name];
    for(let i=0;i<coast.length;i+=2) {
      const [x,z]=coast[i];
      for(const offset of [8,16]) {
        const px=x+(name==='nanan'?offset:-offset),pz=z+(name==='peninsula'?-offset:0);
        if(!inside(coast,px,pz)||roadAt(px,pz)?.distance<6.1||nearestWalk(px,pz).distance<6|| (px>205&&px<365&&pz>45&&pz<220))continue;
        if(px>-175&&px<145&&pz<30)continue;
        const y=terrainHeight(px,pz);
        put(new THREE.Mesh(leaf,foliage),px,y+2.4,pz).scale.set(2.4,3,2.4);
        box(.15,1.5,.15,trunk,px,y+.75,pz);
      }
    }
  }
  // Follow the original low-water line inland. Small-scale bank stone,
  // coping and the drainage notches are illustrative, not surveyed objects.
  const shore=geo.lands.peninsula;
  const facing=mat('#525454',{roughness:.85}),edge=mat('#89837b');
  const light=mat('#ebb678',{emissive:'#ff943e',emissiveIntensity:.85});
  for(let i=1;i<shore.length;i++){
    const [ax,az]=shore[i-1],[bx,bz]=shore[i];
    if(ax< -61||bx>100||az<20||bz<20||az>70||bz>70||bx<=ax)continue;
    const length=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(az-bz,bx-ax);
    const pieces=Math.ceil(length/1.95),width=length/pieces;
    for(let k=0;k<pieces;k++){
      const t=(k+.5)/pieces,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
      box(width-.012,.34,.28,facing,x,1.08,z-.145,yaw);
      box(width-.012,.073,.39,edge,x,1.27,z-.158,yaw);
      if(k%5===1)box(.27,.056,.028,light,x,1.153,z+.011,yaw);
      if(k%4===0){
        box(.18,.41,.22,steel,x,1.47,z-.23,yaw);
        box(.29,.09,.27,facing,x,1.67,z-.23,yaw);
      }
    }
    for(let j=0;j<4;j++){
      const z=.32+j*.46,y=1.17+j*.15;
      const a=[ax,y,az-z],b=[bx,y,bz-z];
      box(length+.08,.28,.64,facing,(ax+bx)/2,y-.14,(az+bz)/2-z,yaw);
      beam(a,b,.043,edge);
    }
  }
  // River traffic shares a single indexed geometry and a 12-second motion loop.
  buildCruisers(put,TICK);
}
