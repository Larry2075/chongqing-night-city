import {pierClear} from './harbours.js';
import {dongClear} from './dong-plan.js';
import {civicDeck} from './plaza-plan.js';
import {elements} from './prop-batch.js';
import {grove} from './plantings.js';
import {buildCruisers} from './cruisers.js';
import * as THREE from 'three';
import { geo, inside, nearestWalk } from './geography.js';
import {roadAt} from './scenic-roads.js';
import { riverwalks } from './river-route.js';

export function buildNightDetails({box,put,mat,beam,panel,tex,TICK,NOINK,district}) {
  const measured={};
  const bankFoot=(x,z)=>{
    const y=district.soil.height(x,z,measured);
    if(!(y>1.12)||Math.hypot(measured.dx,measured.dz)>.829||district.blocked(x,y+.59,z,.44))return;
    return y;
  };
  const steel=mat('#172535'), trunk=mat('#34363e');
  const bronze=mat('#bd8f57',{emissive:'#f9a851',emissiveIntensity:1.2});
  const jade=mat('#5bbdad',{emissive:'#44c8ca',emissiveIntensity:1.15});
  const warm=mat('#fff0b1',{emissive:'#ffc778',emissiveIntensity:2.0});
  const lanterns=elements(put,new THREE.SphereGeometry(1,7,5),warm);
  const haloTexture=tex(64,64,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'#ffffffb0');g.addColorStop(.2,'#ffffff50');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  });
  const haloMat=new THREE.MeshBasicMaterial({map:haloTexture,color:'#ffc471',transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending});
  const halos=elements(put,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),haloMat);
  // Small-scale cues: continuous lit handrails, rhythm of trees, stone planters,
  // shaded benches, glowing globes and drainage joints on both waterfronts.
  for(const name of ['yuzhong','jiangbei','nanan']) {
    const points=riverwalks[name];
    const half=name==='yuzhong'?.86:1.12;
    for(let i=1;i<points.length;i++) {
      const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);
      const nx=-dz/L,nz=dx/L;
      if(name==='yuzhong'&&i>=15&&i<=17)continue;
      for(const side of [-1,1]) beam([ax+nx*half*side,ay+.035,az+nz*half*side],[bx+nx*half*side,by+.035,bz+nz*half*side],.025,side===1?bronze:jade);
      for(let d=7;d<L;d+=12) {
        const t=d/L,x=ax+dx*t,z=az+dz*t,y=ay+(by-ay)*t;
        const side=name==='nanan'?1:-1,px=x+nx*side*4.8,pz=z+nz*side*4.8;
        if(dongClear(px,pz,2.283)&&!(roadAt(px,pz)?.distance<6.1)&&!civicDeck(px,pz)&&Object.values(geo.lands).some(r=>inside(r,px,pz))) {
          const h=bankFoot(px,pz);
          if(h!=null&&pierClear(px,pz,2.28)){
            let base=h-.181;
            for(const s of [-1,1])for(const k of [-1,1])
              base=Math.min(base,(district.soil.height(px+.4*s,pz+.325*k)??h)-.063);
            box(.8,h+.23-base,.65,steel,px,(base+h+.23)*.5,pz);
            box(.18,3.324,.18,trunk,px,h+1.841,pz);
            grove(px,h+4.0,pz,2.28,1.97,2.17);
            beam([px-1.2,h+3.2,pz],[px+1.3,h+3.9,pz],.06,bronze);
            for(let k=0;k<4;k++) lanterns.add(px-.95+k*.65,h+3.5+k*.1,pz,.10,.10,.10);
          }
        }
        halos.add(x,y+.025,z,2.7,1,2.7);
        if((Math.floor(d/12)+i)%4===0) {
          box(.035,2.1,.035,steel,x+nx*half,y+1.05,z+nz*half);
          lanterns.add(x+nx*half,y+2.12,z+nz*half,.11,.09,.11);
        }
      }
    }
  }
  lanterns.finish();halos.finish();
  // Trees follow the measured land mask, leaving the water and paths clear.
  for(const name of ['jiangbei','nanan','peninsula']) {
    const coast=geo.lands[name];
    for(let i=0;i<coast.length;i+=2) {
      const [x,z]=coast[i];
      for(const offset of [8,16]) {
        const px=x+(name==='nanan'?offset:-offset),pz=z+(name==='peninsula'?-offset:0);
        if(!dongClear(px,pz,2.71)||!inside(coast,px,pz)||roadAt(px,pz)?.distance<6.1||nearestWalk(px,pz).distance<6|| (px>205&&px<365&&pz>45&&pz<258))continue;
        if(px>-175&&px<145&&pz<30)continue;
        const y=bankFoot(px,pz);
        if(y==null||civicDeck(px,pz))continue;
        grove(px,y+2.4,pz,2.7,2.06,2.5);
        box(.15,2.21,.15,trunk,px,y+.823,pz);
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
