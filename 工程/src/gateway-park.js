import * as T from 'three';
import {grove} from './plantings.js';
import {point,rect,bearing,grade,roof} from './gateway-plan.js';
import {packedNormals} from './surface-normals.js';
import {gridPosition} from './grid-position.js';

// Roof gardens, glazed linear atria and the forecourt are laid out in
// the frame of the stair. The lower mall and traffic remain independent.
export function gardenWalk({box,mat,beam,panel,district,put},approach){
 const dark=mat('#3a4446'),brass=mat('#b8935f',{metalness:.68});
 const cap=mat('#c3b9a4'),base=mat('#635954'),bark=mat('#513f32');
 const seat=mat('#965a38'),grass=mat('#4d653a');
 const lamp=mat('#ffd492',{emissive:'#ffbd63',emissiveIntensity:1.24});
 const pearl=mat('#e6d7b4',{emissive:'#fbdaa1',emissiveIntensity:.57});
 const bx=(u,h,t,w,H,d,m)=>box(w,H,d,m,...point(u,h,t),bearing);
 const block=(u,t,w,d,h,top)=>district.polygon([rect(u-w*.5,t-d*.5,u+w*.5,t+d*.5)],h,h+top);
 let seed=2391;
 const next=()=>((seed=seed*16807%2147483647)/2147483647);
 function tree(u,t,y,size){
   const p=(x,h,z)=>point(u+x*size,y+h*size,t+z*size);
   beam(p(0,-.11,0),p(.045,1.28,-.049),size*.122,bark);
   for(let k=0;k<3;k++){
     const angle=k*2.094+u*.31,a=Math.cos(angle)*.42,b=Math.sin(angle)*.42;
     beam(p(.027,.682+k*.141,-.018),p(a,1.426,b),.054*size,bark);
     const r=size*(.593+.217*next());
     grove(...p(a,1.596+.19*next(),b),r,r*.896,r*.962);
   }
   grove(...p(0,2.03,0),size*.814,size*.727,size*.869);
 }
 function bed(u,t,w,d,h=roof,large=1,rest=false){
   const left=u-w*.5,front=t-d*.5;
   bx(u,h+.085,t,w,.211,d,base);
   bx(u,h+.205,t,w+.076,.06,d+.061,cap);
   bx(u,h+.238,t,w-.185,.078,d-.169,grass);
   const n=Math.max(1,Math.ceil(Math.max(w,d)/3.5));
   if(large){
     for(let j=0;j<n;j++){
       const b=(j+.5)/n-.5;
       tree(u+(w>d?b*w:0),t+(w>d?0:b*d),h+.234,large*(.82+.32*next()));
     }
   }
   for(let k=0;k<Math.max(w,d)*2.24;k++){
     const x=left+.234+(w-.468)*next(),z=front+.226+(d-.452)*next();
     const r=.202+.198*next();
     grove(...point(x,h+.238+.22*r,z),r,r*(.69+.24*next()),r);
   }
   if(rest){
     const w1=Math.min(3.29,w-.18);
     for(let k=0;k<4;k++)bx(u,h+.147,front-.051-k*.054,w1,.029,.049,seat);
     for(const j of [-1,1])bx(u+w1*.36*j,h+.068,front-.118,.078,.136,.224,dark);
     bx(u,h+.104,front-.163,w1-.197,.021,.081,lamp);
   }
   block(u,t-(rest?.1:0),w,d+(rest?.2:0),h,.473);
 }
 function lantern(u,t,h=roof){
   bx(u,h+.062,t,.214,.124,.214,dark);
   bx(u,h+.42,t,.089,.681,.089,brass);
   bx(u,h+.83,t,.161,.31,.161,lamp);
   for(const k of [-1,1])bx(u+.087*k,h+.83,t,.024,.33,.089,brass);
   bx(u,h+1.016,t,.23,.052,.227,dark);
   block(u,t,.135,.135,h,1.051);
 }
 // Each skylight is one shallow, faceted arch. The same nodes position
 // the glazing, its longitudinal purlins and transverse ribs.
 const glass=mat('#407589',{metalness:.69,roughness:.22,emissive:'#498290',emissiveIntensity:.41,side:T.DoubleSide});
 const verts=[],indices=[];
 function skylight(u,t,width,depth){
    const n=Math.max(4,Math.ceil(width/1.26)),a=u-width*.5;
    const arc=(j,k)=>point(a+width*j/n,roof+.26+depth*.134*(1-(k/3)**2),t+depth*k/6);
    bx(u,roof+.132,t,width+.13,.277,depth+.152,dark);
    for(let j=0;j<=n;j++){
      const start=verts.length/3;
      for(let k=-3;k<=3;k++){
        const p=arc(j,k),i=start+k+3;
        verts.push(...p);
        if(k!==3)beam(p,arc(j,k+1),j%3===0?.068:.034,j%3===0?pearl:cap);
        if(j===0)beam(p,arc(n,k),Math.abs(k)===3?.095:.034,k===0?pearl:brass);
        if(k!==3&&j!==0)indices.push(i-7,i,i+1,i-7,i+1,i-6);
      }
    }
    for(const x of [a,a+width]){
      const offset=verts.length/3;
      verts.push(...point(x,roof+.255,t));
      for(let k=-3;k<=3;k++){
        verts.push(...arc(x===a?0:n,k));
        if(k>-3)indices.push(offset,offset+k+3,offset+k+4);
      }
    }
    for(const side of [-1,1])bx(u,roof+.193,t+side*(depth*.5+.087),width,.043,.035,lamp);
    block(u,t,width+.14,depth+.151,roof,1.13);
 }
 function pergola(u,t,n){
   const w=1.77*n;
   for(let i=0;i<=n;i++){
     const x=u-w/2+i*1.77;
     for(const k of [-1,1]){
       const z=t+k*1.051;
       bx(x,roof+.887,z,.108,1.811,.108,dark);
       bx(x,roof+.089,z,.17,.178,.17,brass);
       beam(point(x,roof+1.096,z),point(x,roof+1.77,z-k*.61),.064,brass);
       block(x,z,.118,.118,roof,1.867);
     }
     bx(x,roof+1.787,t,.113,.114,2.803,brass);
     bx(x,roof+1.727,t,.041,.034,1.131,lamp);
   }
   for(const k of [-1,1])bx(u,roof+1.744,t+k*1.051,w+.31,.098,.108,dark);
   for(let i=0;i<=7*n;i++)bx(u-w/2+1.77*i/7,roof+1.87,t,.092,.092,2.818,seat);
 }
 function way(u,t,h,label,en,turn=0){
   bx(u,h+.86,t,2.352,.478,.077,dark);
   for(let k of [-1,1]){
     bx(u+k*.929,h+.62,t,.076,1.24,.082,brass);
     bx(u+k*.929,h+.162,t,.12,.328,.16,dark);
   }
   bx(u,h+1.128,t,2.41,.061,.106,brass);
   bx(u,h+1.081,t-.053,2.341,.017,.026,lamp);
   panel(label,...point(u,h+.857,t+(turn?.044:-.044)),2.29,.391,{angle:bearing+turn,bg:'#24383f',fg:'#ffe8c1',subtitle:en});
   panel(turn?'大梯道  ↑':label,...point(u,h+.857,t+(turn?-.044:.044)),2.29,.391,
      {angle:bearing+Math.PI-turn,bg:'#24383f',fg:'#ffe8c1',subtitle:turn?'GATEWAY  PARK':en});
   block(u,t,2.05,.138,h,1.18);
 }
 // Public promenade. The stair axis stays clear for its full length.
 for(let side of [-1,1]){
   const u=side*2.48;
   bx(2.047*side,roof+.005,41.82,.113,.012,33.025,brass);
   bx(1.943*side,roof+.004,41.82,.043,.01,33.025,dark);
   for(const t of [28.51,34.68,41.18,47.17,55.936])lantern(u,t);
   for(const t of [31.52,37.89,44.24])bed(2.576*side,t,.714,4.32,roof,.734);
   bed(8.64*side,46.21,8.63,1.635,roof,.969,true);
   bed(19.71*side,46.21,7.36,1.635,roof,.878,true);
   bed(7.66*side,56.21,8.66,1.729,roof,1.084,true);
   bed(19*side,56.16,8.7,1.642,roof,1.15,true);
   bed(34.3*side,56.64,13.86,2.188,roof,1.37,true);
   pergola(11.356*side,48.5,9);
   skylight(13.3*side,52.637,19.63,3.467);
   skylight(34*side,52.637,15.36,3.467);
   for(const t of [28.483,35.3,42.52]){
     bed(24*side,t,4.6,4.077,roof,1.237,true);
   }
   bed(side*14.601,21.533,9.761,1.748,roof,1.058,true);
   bed(side*6.595,22.571,3.806,1.548,roof,.81);
   bed(side*28.36,14.35,4.551,5.56,roof,1.116,true);
   bed(side*28.36,22.53,4.51,5.32,roof,1.248,true);
   bed(side*47.96,53.918,7.815,3.586,roof,1.334,true);
   for(let j=0;j<3;j++)bed(side*(39.742+j*3.21),66.64,1.961,9.614,roof,.923);
   way(5.718*side,24.837,roof,'屋顶花园','GATEWAY  PARK');
   lantern(side*5.253,20.716);lantern(side*23.432,20.716);
   // Square and shaded seating on the river-facing side of the road.
   bed(side*9.046,-2.693,7.47,1.98,grade,1.236,true);
   bed(side*10.92,-7.495,3.848,4.11,grade,1.155,true);
   bed(side*10.949,-13.661,3.89,4.312,grade,1.019,true);
   bed(side*10.93,-19.832,3.89,4.109,grade,1.127,true);
   for(const t of [-6.319,-11.738,-15.272,-21.371])lantern(side*8.033,t,grade);
   for(const u of [2.97,3.212]){
      bx(side*u,grade+.006,-13.175,u===2.97?.09:.033,.01,21.398,u===2.97?brass:dark);
   }
 }
 bed(-56.13,58.934,13.146,2.672,roof,1.255,true);
 bed(52.016,58.934,13.066,2.672,roof,1.248,true);
 bed(-21.63,78.9,14.54,5.932,roof,1.494,true);
 bed(-21.63,91.424,14.54,4.431,roof,1.233,true);
 bed(-21.07,-15.4,4.532,5.87,grade,1.173,true);
 bed(15.951,-18.31,3.914,4.413,grade,1.26,true);
 way(-6.141,-5.94,grade,'大梯道  ↑','GATEWAY  PARK');
 way(6.141,-5.94,grade,'朝天门广场  ↑','CHAOTIANMEN  SQUARE',Math.PI);
 way(4.828,57.948,roof,'渝中半岛','YUZHONG  PENINSULA');
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);packedNormals(g);
 const {center,scale}=gridPosition(g,verts,416);
 put(new T.Mesh(g,glass),...center).scale.setScalar(scale);
 // Brass paving inlay. Short chords touch the stone rather than hovering.
 for(let r of [1.316,1.473,2.102]){
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
      const v=(angle,r)=>point(r*Math.cos(angle),grade+.003,-15.05+r*Math.sin(angle));
      beam(v(a,r),v(b,r),.021,brass);
      if(r===2.102)beam(v(a,1.499),v(a,i%4===0?2.099:1.832),.028,i%4===0?brass:dark);
    }
 }
 // Guard the two sides of the deck that crosses the road.
 for(const [a,b] of [[approach[4],approach[5]],[approach[6],approach[0]]]){
   const [x,z]=a,dx=b[0]-x,dz=b[1]-z,len=Math.hypot(dx,dz),n=Math.ceil(len/.83);
   const pos=(v,h)=>[x+dx*v,grade+h,z+dz*v];
   for(let k=0;k<n;k++)box(.032,.437,.032,brass,...pos(k/n,.216));
   for(const [h,w,m] of [[0,.109,cap],[.425,.046,dark],[.225,.026,brass],[-.09,.051,lamp]])beam(pos(0,h),pos(1,h),w,m);
   const du=.051*dz/len,dz0=.051*dx/len;
   district.polygon([[[x+du,z-dz0],[x-du,z+dz0],[b[0]-du,b[1]+dz0],[b[0]+du,b[1]-dz0]]],grade-.21,grade+.447);
 }
}
