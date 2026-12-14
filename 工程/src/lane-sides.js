import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {graded} from './hill-lanes.js';
import {roadAt} from './scenic-roads.js';
import {terrainHeight} from './geography.js';
import {streetTrees} from './plantings.js';

// Connect both sides of the little mountain streets to the surrounding
// masonry. Cast against the local grade, not a single flat foundation.
// The tunnel and the overpass have their own roofs and railings.
export function laneSides({put,mat,beam,district},shader){
 const bins=new Map();
 const coping=mat('#8a887e'),iron=mat('#414955'),catEye=mat('#dca664',{emissive:'#ffc585',emissiveIntensity:.8});
 function point(b,x,y,z,u,lo,hi){
   b.xyz.push(x,y,z);
   b.data.push(Math.round(u*32),Math.round((y-lo)*64),Math.round((hi-y)*64));
 }
 function edge(b,p,q,lo,hi){
   const a=b.xyz.length/3;
   for(const v of [p,q]){
     const [x,y,z,u]=v;
     point(b,x,y+v[lo],z,u,y+v[lo],y+v[hi]);
     point(b,x,y+v[hi],z,u,y+v[lo],y+v[hi]);
   }
   b.index.push(a,a+1,a+2,a+1,a+3,a+2);
 }
 function road(r,points,width){
   const id=r.sourcewayId;
   if(!graded(id)||id===497715801||id===533423647||id===464099743||id===754858721||id===1381166530)return;
   const zone=Math.floor(points[0][0]/370)*200+Math.floor(points[0][2]/370);
   let b=bins.get(zone);
   if(!b)bins.set(zone,b={xyz:[],data:[],index:[]});
   for(const side of [-1,1]){
     let last,s=0;
     for(let i=0;i<points.length;i++){
       const a=points[Math.max(0,i-1)],c=points[Math.min(i+1,points.length-1)];
       const [x,y,z]=points[i],dx=c[0]-a[0],dz=c[2]-a[2],length=Math.hypot(dx,dz);
       if(i)s+=Math.hypot(x-a[0],z-a[2]);
       if(length<.001||!graded(id,s)||id===51329363&&z> -459||
          id===831047003&&s<369||id===1526449546&&s>49||
          id===568985362&&s>47||id===832123487&&s<121||
          id===458576575&&s<233||id===1104926492&&s>65){last=null;continue;}
       const nx=side*dz/length,nz=-side*dx/length;
       const w=width*.5-.011,U=x+nx*w,V=z+nz*w;
       // A retaining wall must end before the marked foot crossings or
       // it becomes a kerb across the intersecting lanes of Qiantai Road.
       if(U>234.1&&U<245.1&&V>905.31&&V<914.21){last=null;continue;}
       const near=roadAt(U,V);
       const deck=near&&near.distance<near.r.widthAt(near.at)*.5+.52;
       const onTop=deck&&y-near.height>2.51;
       if(deck&&!onTop&&near.height-y<.94){last=null;continue;}
       const ground=terrainHeight(U,V),bank=terrainHeight(U+nx*1.75,V+nz*1.75);
       const high=bank-y,low=Math.min(-.281,ground-y-.37);
       const median=side<0&&(id===1537557921||id===1537557922||id===736597538||id===810851430||id===831047003||id===1526449546);
       const fence=!median&&low<-.95&&high<-.5&&!onTop;
       const exposed=high>.414&&!onTop&&!district.blocked(U+nx*.14,y+.33,V+nz*.14,.13);
       // Deck faces only reach the underside where a lower route crosses.
       const height=exposed?Math.min(4.782,high*.96):-.021;
       const underside=onTop?-.375:low;
       const v=[U,y,V,s,underside,height,exposed,fence];
       if(last){
         edge(b,last,v,4,5);
         const top=(p,h)=>[p[0],p[1]+h,p[2]];
         const entrance=i<2||i>points.length-2||id===831047004&&s<3.4;
         if(last[6]&&exposed&&Math.abs(height-last[5])<2.25){
           // A narrow cap and trailing vines break up the steeper scarps.
           beam(top(last,last[5]),top(v,height),.087,coping);
           if(i%3===2&&high>.85){
             const x=U+nx*.14,z=V+nz*.14;
             streetTrees.push({x,y:y+height+.19,z,rx:.698,ry:.368,rz:.681});
             beam(top(v,height+.053),top(v,-.09),.066,iron);
           }
         }else if(last[7]&&fence&&!entrance){
           beam(top(last,.092),top(v,.092),.13,coping);
           beam(top(last,.301),top(v,.301),.052,iron);
           beam(top(v,.127),top(v,.322),.051,iron);
           if(i%3===0)beam(top(v,.287),top(v,.348),.071,catEye);
         }
       }
       last=v;
     }
   }
 }
 function finish(){
   for(const b of bins.values()){
     if(!b.index.length)continue;
     const geo=new T.BufferGeometry();
     const {center,scale}=gridPosition(geo,b.xyz,96);
     geo.setIndex(b.index);geo.setAttribute('cut',new T.Int16BufferAttribute(b.data,3));
     const mesh=put(new T.Mesh(geo,shader),...center);
     mesh.userData.noMerge=mesh.userData.noReflection=true;mesh.scale.setScalar(scale);
   }
   bins.clear();
 }
 return {road,finish};
}
