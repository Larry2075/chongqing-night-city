import * as T from 'three';
import {west,east,south,north,lotY,lotRing,lotRows,spacing,theatreDrive} from './theatre-lot.js';

// Keep the single diagonal used in theatreDrive. Add vertical cheeks
// down to the cut so neither edge reveals the underside of the ramp.
export function theatreParking({district,beam,box,panel,put,solid,mat,light,cap,frame,steel}){
 const asphalt=mat('#505052'),lining=mat('#d5cdb6'),blue=mat('#284576'),gold=mat('#cf944a');
 const y=lotY;
 solid(lotRing,8.256,y-8.256,asphalt,frame);
 district.terrain(lotRing,y,true);
 district.polygon([lotRing],8.26,y-.106);
 const corners=[[west,south],[west,north],[east,north],[east,south]];
 const v=corners.flatMap(([a,b])=>[a,theatreDrive(a,b),b]);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v.concat(corners.flatMap(([a,b])=>[a,9.516,b])),3));
 g.setIndex([0,1,2,0,2,3,0,4,1,4,5,1,3,2,7,7,2,6]);
 g.computeVertexNormals();
 put(new T.Mesh(g,asphalt),0,0,0);
 district.terrain(corners,theatreDrive,true);
 for(const x of [west+.069,east-.069]){
    beam([x,y+.006,south],[x,theatreDrive(x,north)+.006,north],.047,lining);
    beam([x,y+.046,south],[x,theatreDrive(x,north)+.056,north],.09,cap);
 }
 for(const [a,z,n,dir] of lotRows){
   const end=z+dir*1.044;
   box(n*spacing,.012,.029,lining,a+(n-1)*spacing*.5,y+.006,end);
   for(let i=0;i<=n;i++){
     const x=a+(i-.5)*spacing;
     box(.022,.014,2.093,lining,x,y+.006,z);
     if(i===n)break;
     for(const k of [-1,1]){
       box(.24,.047,.046,frame,x+spacing*.5+k*.244,y+.026,z+.739*dir);
       box(.111,.012,.047,gold,x+spacing*.5+k*.244,y+.048,z+.74*dir);
     }
   }
 }
 for(let j=0;j<6;j++){
   const x=56.143+j*3.87;
   box(.803,.014,.052,lining,x,y+.006,268.648);
   for(const sign of [-1,1]){
     const pt=[x-.434,y+.01,268.648];
     beam(pt,[x-.19,y+.01,268.648+sign*.16],.031,lining);
   }
 }
 // Low boundary wall, clearance markers and lit identification post.
 for(let i=0;i<lotRing.length;i++){
    const [x,z]=lotRing[i],[u,t]=lotRing[(i+1)%lotRing.length];
    for(const [a,b,c,d] of i===0?[[x,z,west,z],[east,z,u,t]]:[[x,z,u,t]]){
      const L=Math.hypot(c-a,d-b),nx=.059*(d-b)/L,nz=-.059*(c-a)/L;
      beam([a,y+.036,b],[c,y+.036,d],.131,frame);
      beam([a,y+.116,b],[c,y+.116,d],.053,cap);
      district.polygon([[[a-nx,b-nz],[a+nx,b+nz],[c+nx,d+nz],[c-nx,d-nz]]],y-.189,y+.138);
      if(i===0||L<5.14)continue;
      for(let k=0;k<L;k+=1.354){
         const v=k/L;
         box(.044,.369,.045,steel,a+(c-a)*v,y+.207,b+(d-b)*v);
      }
      beam([a,y+.37,b],[c,y+.37,d],.04,steel);
    }
 }
 for(const x of [west-.31,east+.31]){
    box(.172,.83,.164,frame,x,y+.388,south);
    box(.149,.123,.18,light,x,y+.734,south);
    district.block(x,south,.192,.193,y-.152,y+1.46);
 }
 box(.794,.61,.132,blue,west-.31,y+1.09,south);
 panel('P  停车场',west-.31,y+1.089,south+.073,.779,.558,
   {bg:'#1c4772',fg:'#f0f4ed',subtitle:'PARKING'});
 for(const [x,z] of [[53.97,264.981],[70.48,263.545],[77.39,265.39],[84.6,271.5]]){
   box(.138,.27,.148,cap,x,y+.11,z);
   box(.041,1.847,.046,frame,x,y+.931,z);
   box(.578,.055,.191,frame,x,y+1.851,z);
   box(.493,.036,.156,light,x,y+1.819,z);
   district.block(x,z,.143,.146,y-.144,y+1.86);
 }
}
