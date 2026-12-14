import * as T from 'three';
import {passage,passageWidth} from './chaotian-plan.js';
import {riverPortals} from './chaotian-gates.js';
import {lining} from './chaotian-lining.js';
import {gridPosition} from './grid-position.js';
import {addStreet} from './ground.js';

const wall=passageWidth;
function crown(){
 const p=[[-1.36,0],[-1.36,.134],[-1.406,.216],[-wall,.216],[-wall,1.124]];
 for(let j=1;j<16;j++){
   const a=Math.PI*j/16;
   p.push([-wall*Math.cos(a),1.124+1.078*Math.sin(a)]);
 }
 return [...p,[wall,1.124],[wall,.216],[1.406,.216],[1.36,.134],[1.36,0]];
}
function outer(d){
 // The last spans cross an opening in the hill. Close both the
 // underside over the footway and the shoulders supporting the wall.
 return [[-d,-.284],[-d,2.082],[-d-.067,2.13],[-d-.067,2.366],
   [d+.067,2.366],[d+.067,2.13],[d,2.082],[d,-.284],
   [d*.863,-.426],[-d*.863,-.426],[-d,-.284]];
}
function guard({polygon},a,b){
 for(const side of [-1,1]){
   const xy=(p,u)=>[p.x+p.fz*u*side,p.z-p.fx*u*side];
   polygon([[xy(a,1.341),xy(a,1.628),xy(b,1.628),xy(b,1.341)]],Math.min(a.y,b.y)-.055,Math.max(a.y,b.y)+2.207);
 }
}
export function throughHill(kit){
 const {district,put}=kit;
 const points=[],chart=[],indices=[];
 const routes=[passage(0),passage(1)];
 for(const route of routes){
   const {rows,l,sign}=route;
   const street={passage:route.index,name:'朝天门隧道 · '+route.to};
   let prev;
   // Record the actual lower deck before the district packs its spatial
   // index. Upper streets at the same plan coordinates retain their heights.
   for(let j=0;j<rows.length;j++){
     const f=rows[j],point=[f.x,f.y,f.z];
     if(prev){
       guard(district,rows[j-1],f);
       addStreet(street,prev,point,2.754);
     }
     prev=point;
   }
   const ribbon=(section,style,first=0)=>{
     let start=-1;
     const count=section.length;
     for(const f of rows){
       if(f.s<first)continue;
       const k=points.length/3;
       for(const [u,h] of section){
         points.push(...f.at(u,h));chart.push(f.s*128,u*4096,h*4096,sign*style);
       }
       if(start>=0)for(let j=1;j<count;j++){
         const a=start+j-1,b=k+j-1;
         indices.push(a,a+1,b,b,a+1,b+1);
       }
       start=k;
     }
   };
   ribbon([[-1.361,0],[1.361,0]],1);
   ribbon(crown(),2);
   ribbon(outer(1.963),3,l-32);
 }
 riverPortals(kit,routes,points,chart,indices);
 const g=new T.BufferGeometry();
 const {center,scale}=gridPosition(g,points,408);
 g.setAttribute('course',new T.Int16BufferAttribute(Int16Array.from(chart,Math.round),4));
 g.setIndex(indices);
 const mesh=put(new T.Mesh(g,lining(routes)),...center);
 mesh.scale.setScalar(scale);mesh.name='朝天门隧道 · 两江通道';
 mesh.userData.noMerge=mesh.userData.noReflection=mesh.userData.boreWall=true;
}
