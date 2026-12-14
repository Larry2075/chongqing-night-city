import {guotaiArt} from './guotai-art.js';
import {guotaiPlaza} from './guotai-plaza.js';
import {buildWfc} from './wfc.js';
import {coreFooting,footing} from './plinth.js';
import {buildingSurvey,buildings, streets,waterfrontHeightOverrides} from './site-tables.js';
import {lineIndex} from './spatial.js';
import {treadSurfaces} from './foot-contact.js';
import {obstacles} from './obstacles.js';

import { coreGround } from './geography.js';
import * as THREE from 'three';
import {skyline} from './skyline.js';
import { alleyBuildings } from './frontages.js';

export const districtBounds = { west:-653, east:1104, inland:-524, bank:1454 };

export function createDistrict() {
  const {polygon,intersects,trace,compact:packWalls}=obstacles();
  const paths=[],treads=treadSurfaces();
  let walks,tracks,stumps;
  function forest(check){stumps=check;}
  const land = [];
  const transfers=[];

  function contains(ring, x, z) {
    let inside = false;
    for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
      const a=ring[i],b=ring[j],ax=a[0],az=a[1],bx=b[0],bz=b[1];
      if ((az>z) !== (bz>z) && x < (bx-ax)*(z-az)/(bz-az)+ax) inside = !inside;
    }
    return inside;
  }
  function block(x,z,w,d,base,top) {
    polygon([[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]],base,top);
  }
  function path(points, width, aboveGround = false) {
    if(tracks)throw Error('District paths were already compacted');
    const radius=width/2;
    walks=null;
    for(let i=1;i<points.length;i++){
      const [x,y,z]=points[i-1],[bx,by,bz]=points[i];
      const dx=bx-x,dz=bz-z;
      if(dx||dz)paths.push({x,y,z,dx,dz,by,radius,aboveGround});
    }
  }
  function compact(){
    packWalls();treads.compact();
    if(tracks)return;
    walks??=lineIndex(paths,null,18);
    tracks=new Float32Array(paths.length*7);
    let k=0;
    for(const p of paths){
      tracks[k++]=p.x;tracks[k++]=p.y;tracks[k++]=p.z;
      tracks[k++]=p.dx;tracks[k++]=p.dz;tracks[k++]=p.by;
      tracks[k++]=p.aboveGround?-p.radius:p.radius;
    }
    paths.length=0;
  }
  function terrain(ring,height,fill=false,suspended=false){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(const p of ring){
      x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);
      z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);
    }
    const record={ring,height,x0,x1,z0,z1,fill,suspended};
    if(fill)land.unshift(record);else land.push(record);
  }
  // Chase-camera sweeps query the same few decks many times per frame.
  // Reuse the candidate space. Public floors() still returns an owned list.
  const heights=[],distances=[],ramps=[],probe=[];
  function collect(x,z,levels,lens,raised=false){
    walks??=lineIndex(paths,null,18);
    const k=walks.bin(x,z);
    let n=0,total=0;
    for(let j=walks.offsets[k];j<walks.offsets[k+1];j++){
      const id=walks.ids[j],i=7*id;
      let u,y,v,dx,dz,by,radius;
      if(tracks){
        u=tracks[i];y=tracks[i+1];v=tracks[i+2];
        dx=tracks[i+3];dz=tracks[i+4];by=tracks[i+5];radius=tracks[i+6];
      }else{
        const p=paths[id];
        u=p.x;y=p.y;v=p.z;dx=p.dx;dz=p.dz;by=p.by;radius=p.aboveGround?-p.radius:p.radius;
      }
      const a=x-u,b=z-v;
      const t=THREE.MathUtils.clamp((a*dx+b*dz)/(dx*dx+dz*dz),0,1);
      const distance=(a-dx*t)**2+(b-dz*t)**2;
      if(distance>radius*radius)continue;
      heights[n]=THREE.MathUtils.lerp(y,by,t);distances[n]=distance;ramps[n++]=+(radius<0);
    }
    // Test all paths before rejecting a sample. At intersections the
    // nearest path wins, while stacked decks stay independently walkable.
    for(let elevated=raised?1:0;elevated<=1;elevated++){
      sample:for(let i=0;i<n;i++){
        if(ramps[i]!==elevated)continue;
        const y=heights[i],d=distances[i];
        for(let j=0;j<n;j++){
          if(distances[j]+1e-7>=d)continue;
          const dy=Math.abs(heights[j]-y);
          if(dy<.65&&dy>.025)continue sample;
        }
        levels[total++]=y;
      }
    }
    if(raised)return total;
    // Paved forecourts replace bare soil under their footprint. Bridges
    // and independently walkable layers still participate at every height.
    let covered=false;
    ground:for(let i=0;i<land.length;i++){
      const a=land[i];
      if(x<a.x0||x>a.x1||z<a.z0||z>a.z1||!contains(a.ring,x,z))continue;
      const dynamic=typeof a.height==='function';
      if(covered&&dynamic&&!a.fill)continue;
      covered||=a.fill;
      const y=dynamic?a.height(x,z):a.height;
      if(y==null)continue;
      if(dynamic&&!a.suspended&&lens!==undefined&&lens<y+.18)return -1;
      for(let j=0;j<total;j++)if(levels[j]>=y-.08&&levels[j]<=y+.32)continue ground;
      for(let j=0;j<n;j++)if(ramps[j]&&heights[j]>y+.035&&heights[j]<y+2.6)continue ground;
      levels[total++]=y;
    }
    return total;
  }
  function floors(x,z,levels=[]){
    levels.length=collect(x,z,levels);
    return levels;
  }
  // A cantilevered walkway may end in the banked shoulder of a
  // secondary street. Prefer the walk while it still supports the foot.
  function raisedPath(x,z,from,step){
    const n=collect(x,z,probe,undefined,true);
    let h;
    for(let i=0;i<n;i++){
      const d=Math.abs(probe[i]-from);
      if(d<=step){h=probe[i];step=d;}
    }
    return h;
  }
  function blocked(x,y,z,r=.33, flying=false) {
    if(flying){
      if(y<.38)return true;
      const n=collect(x,z,probe,y);
      if(n<0)return true;
      for(let i=0;i<n;i++)if(y<probe[i]+.16&&y>=probe[i]-1.3)return true;
    }
    return intersects(x,y,z,r)||!!(stumps&&stumps(x,y,z,r));
  }
  // A short vertical ray tests real overlapping floors. This shares the
  // polygon index with walking, including deep courtyards and cut-outs.
  const sheltered=(x,y,z)=>intersects(x,y+.87,z,.016,y+21);
  return {compact,treads,forest,polygon,trace,block,path,floors,raisedPath,blocked,sheltered,transfers,transfer:t=>transfers.push(t),terrain};
}

export function buildDistrict({ mat, box, put, tex, beam, panel, district, frontages }) {
  const fabric=skyline(put,mat);
  const slab=mat('#494652'),lining=mat('#494652',{side:THREE.DoubleSide});
  const pavement=mat('#51505a');
  const steel=mat('#2b3041');
  const gold=mat('#ffc688',{emissive:'#ff9f50',emissiveIntensity:.85});
  const shopColors=['#6e473b','#433a5a','#346166','#9a613d'];
  function outline(path, ring) {
    ring.forEach(([x,z],index)=>index ? path.lineTo(x,-z) : path.moveTo(x,-z));
    path.closePath();
    return path;
  }
  function surface(rings,y,material) {
    const shape=outline(new THREE.Shape(),rings[0]);
    shape.holes=rings.slice(1).map(ring=>outline(new THREE.Path(),ring));
    put(new THREE.Mesh(new THREE.ShapeGeometry(shape),material),0,y,0,-Math.PI/2);
  }
  function wall(a,b,base,height,material,cells,floors) {
    const [x,z]=a, [bx,bz]=b;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([x,base,z,bx,base,bz,bx,base+height,bz,x,base+height,z],3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,cells,0,cells,floors,0,floors],2));
    g.setIndex([0,1,2,0,2,3]); g.computeVertexNormals();
    material.side=THREE.DoubleSide;
    put(new THREE.Mesh(g,material),0,0,0);
  }
  function oldStreetRoof(rings,y,id) {
    const ring=rings[0];
    const xs=ring.map(([x])=>x), zs=ring.map(([,z])=>z);
    const x=(Math.min(...xs)+Math.max(...xs))/2, z=(Math.min(...zs)+Math.max(...zs))/2;
    const w=Math.max(...xs)-Math.min(...xs), d=Math.max(...zs)-Math.min(...zs);
    for(const [index,point] of ring.entries()){
      const next=ring[(index+1)%ring.length];
      beam([point[0],y+.51,point[1]],[next[0],y+.51,next[1]],.17,slab);
    }
    if(w<3||d<3) return;
    const cover=mat('#42434d');
    const tile=mat('#5b5359');
    const shedW=w*.39, shedD=d*.42;
    const forward=id%2===0 ? 1 : -1;
    box(shedW,.89,shedD,slab,x,y+.445,z);
    for(const side of [-1,1]){
      const sideRoof=box(shedW+.45,.095,shedD*.60,cover,x,y+1.06,z+side*shedD*.27);
      sideRoof.rotateX(side*.24);
      for(let at=-shedW/2;at<=shedW/2;at+=.28) {
        const rib=box(.047,.053,shedD*.59,tile,x+at,y+1.115,z+side*shedD*.27);
        rib.rotateX(side*.24);
      }
    }
    box(shedW+.47,.13,.14,tile,x,y+1.30,z);
    box(.52,1.49,.57,pavement,x+w*.19*forward,y+.72,z-d*.12);
    box(.63,.09,.68,slab,x+w*.19*forward,y+1.48,z-d*.12);
  }
  for(const [id,rings,oldHeight,kind,name] of buildings) {
    const ring=rings[0];
    const center=ring.reduce(([x,z],[px,pz])=>[x+px/ring.length,z+pz/ring.length],[0,0]);
    const [cx,cz]=center;
    const base=coreGround(cx,cz);
    const surveyed=buildingSurvey[id];
    const revised=waterfrontHeightOverrides[id];
    const height=revised?.heightMeters ? revised.heightMeters*.35 : surveyed?.heightUnits ?? oldHeight;
    const foundation=footing(cx,cz,coreFooting(id,Math.min(base,...ring.map(([x,z])=>coreGround(x,z)))-.22));
    if(id===412612156){guotaiArt({put,box,mat,beam,panel,district},rings,foundation);continue;}
    if(id===809713447){guotaiPlaza({put,box,mat,beam,panel,district},rings,foundation);continue;}
    if(id===1314075403){buildWfc({mat,box,put,beam,panel,district},rings,foundation);continue;}
    district.polygon(rings,foundation,base+height+1.3);
    const tall=height>=27, floors=Math.max(2,(revised ? Math.round(height/1.155) : Number(surveyed?.levels))||Math.round(height/(tall?1.25:1.1)));
    const detail=alleyBuildings[id];
    const clockwise=ring.reduce((sum,[x,z],i)=>{
      const [nx,nz]=ring[(i+1)%ring.length];
      return sum+x*nz-z*nx;
    },0)<0;
    if (detail) surface(rings,base+height,lining);
    else fabric.add({rings:clockwise?rings:rings.map(r=>r.slice().reverse()),
                     core:true,base,bottom:foundation,top:base+height,heightMeters:height/.35,
                     x:cx,z:cz,seed:id,kind,name,floors,detailed:cz>-105});
    ring.forEach((p,index)=>{
      const q=ring[(index+1)%ring.length], dist=Math.hypot(p[0]-q[0],p[1]-q[1]);
      if (dist<.06) return;
      if (detail && foundation < base) wall(p,q,foundation,base-foundation,lining,1,1);
      if(detail){
        const material=frontages.materials[index===2&&id===809713527?'brick':detail.wall];
        wall(p,q,base,height,material,Math.max(1,dist/2.25),height/2.6);
        frontages.detailWall(frontages.face(p,q,base,clockwise?-1:1),floors,height,detail,index);
        beam([p[0],base+height+.13,p[1]],[q[0],base+height+.13,q[1]],.32,slab);
        return;
      }
      const dx=q[0]-p[0],dz=q[1]-p[1], yaw=Math.atan2(dx,dz)-Math.PI/2;
      if (!tall && dist>4 && cz<-16 && (index+id)%3===0) {
        const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
        const material=mat(shopColors[(id+index)%4]);
        box(Math.min(dist*.64,8),.13,1.05,material,x,base+2.2,z,yaw);
        box(Math.min(dist*.53,6),.32,.26,gold,x,base+2.31,z,yaw);
      }
    });
    if(detail)rings.slice(1).forEach(hole=>hole.forEach((p,i)=>{
      wall(p,hole[(i+1)%hole.length],base,height,lining,3,floors);
    }));
    if(detail) oldStreetRoof(rings,base+height,id);
    if(name && height<32) {
      const front=Math.max(...ring.map(p=>p[1]));
      panel(name,cx,base+height+1,front+.25,Math.min(8,name.length*1.5),1.05,{bg:'#45425a'});
    }
  }

  fabric.finish();

  // The vehicle streets, including the eastern arm of Bayi, share
  // their physical bed with the road renderer. This pedestrian end
  // of Daijia Lane is the only separate walk in the local survey.
  const [,width,points]=streets.find(([name,,q])=>name==='戴家巷'&&q[0][0]>-70);
  const path=[];
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i],n=Math.ceil(Math.hypot(c-a,d-b)/1.25);
    for(let j=i===1?0:1;j<=n;j++){
      const x=a+(c-a)*j/n,z=b+(d-b)*j/n,y=coreGround(x,z)+.042;
      path.push([x,y,z]);
      if(!j)continue;
      const [u,h,v]=path.at(-2),length=Math.hypot(x-u,z-v);
      const bed=box(Math.hypot(length,y-h)+.057,.118,width,pavement,(x+u)/2,(y+h)/2-.059,
        (z+v)/2,Math.atan2(v-z,x-u));
      bed.rotateZ(Math.atan2(y-h,length));
    }
  }
  district.path(path,width);
  for(const [label,roman,x,z] of [['戴家巷','DAIJIA XIANG',-72,-42],['沧白路','CANGBAI LU',-25,-40],
    ['临江路','LINJIANG LU',-74,-62],['棉花街','MIANHUA JIE',91,-25]]) {
    box(.10,2.8,.10,steel,x,coreGround(x,z)+1.38,z);
    panel(label,x,coreGround(x,z)+2.62,z+.06,2.9,.65,{bg:'#254754',fg:'#dce9e2',subtitle:roman});
  }
}
