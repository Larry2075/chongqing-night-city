import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {streetTrees} from './plantings.js';

// A retaining terrace follows each outside edge of the lower street. Soil
// alone cannot represent these near-vertical cuts. The staggered benches
// also keep trees, drain pipes and stonework in contact with the hillside.
export function terraces({put,beam,box,mat,district},shader){
 const curb=mat('#7c7668'),pipe=mat('#625849');
 const light=mat('#ebcc92',{emissive:'#ffad52',emissiveIntensity:.55});
 const xyz=[],data=[],indices=[];
 let seed=161;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function terrace(x,z,x1,z1,nx,nz,depth,peak,base=6.11){
    const dx=x1-x,dz=z1-z,L=Math.hypot(dx,dz),n=Math.ceil((peak-base)/4.47);
    const p=(t,y,d)=>[x+dx*t+nx*d,y,z+dz*t+nz*d];
    const vertex=(t,y,d,lo,hi,extra=0)=>{
      xyz.push(...p(t,y,d));data.push(Math.round((t*L+extra)*32),Math.round((y-lo)*64),Math.round((hi-y)*64));
    };
    function panel(u0,u1,lo,d0,hi,d1){
       const k=xyz.length/3;
       vertex(u0,lo,d0,lo,hi);vertex(u0,hi,d1,lo,hi);
       vertex(u1,lo,d0,lo,hi);vertex(u1,hi,d1,lo,hi);
       indices.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    for(let i=0;i<n;i++){
       const lo=base+i*(peak-base)/n,hi=base+(i+1)*(peak-base)/n,start=i*depth/n,d=start+.23;
       panel(0,1,lo-.46,start,hi,d);
       panel(0,1,hi,d,hi,d+depth/n-.19);
       beam(p(0,hi,d),p(1,hi,d),.192,curb);
       for(const t of [0,1]){
         const k=xyz.length/3;
         vertex(t,lo-.48,start,lo,hi);vertex(t,hi,d,lo,hi);
         vertex(t,lo-.48,depth,lo,hi,depth-start);vertex(t,hi,depth,lo,hi,depth-d);
         indices.push(k,k+1,k+2,k+1,k+3,k+2);
       }
       const m=Math.ceil(L/(rand()+2.16));
       for(let j=0;j<m;j++){
          const r=.969+rand()*1.13,t=(j+rand())/m;
          const [u,y,v]=p(t,hi+rand()*.542,d+depth/n*.42);
          if(district.blocked(u,y+.187,v,.27))continue;
          streetTrees.push({x:u,y,z:v,rx:r*1.21,ry:r*.887,rz:r*1.132});
          if(rand()<.47){
            box(.102,2.09,.094,pipe,u,y+.53,v);
            streetTrees.push({x:u,y:y+1.84,z:v,rx:r*1.217,ry:r*.918,rz:r*1.13});
          }
       }
       const count=Math.ceil(L/5.61);
       for(let j=0;j<count;j++){
         const t=(j+.36)/count;
         beam(p(t,lo,start-.061),p(t,hi-.13,d-.06),.085,pipe);
         beam(p(t-.41/L,hi-.101,d-.05),p(t+.41/L,hi-.101,d-.05),.057,light);
       }
    }
    const outline=[[x,z],[x1,z1],[x1+nx*depth,z1+nz*depth],[x+nx*depth,z+nz*depth]];
    district.polygon([outline],base-.56,peak);
 }
 terrace(-243,-44.2,-217.33,-44.2,0,-1,13.18,29.76,6.134);
 terrace(-166.12,-45.15,-151.2,-45.15,0,-1,10.03,26.56);
 terrace(-155.8,-44.81,-155.8,-29.7,1,0,9.92,24.874);
 terrace(-155.54,-29.71,-155.54,-22.05,1,0,6.83,10.113);
 terrace(-234.22,-37.26,-234.22,-26.36,-1,0,10.2,19.671);
 terrace(-234.22,-26.35,-234.22,-21.06,-1,0,5.7,10.267);
 const g=new T.BufferGeometry();
 const {center,scale}=gridPosition(g,xyz,128);
 g.setIndex(indices);g.setAttribute('cut',new T.Int16BufferAttribute(data,3));
 const mesh=put(new T.Mesh(g,shader),...center);mesh.scale.setScalar(scale);
 mesh.userData.noMerge=true;
}
