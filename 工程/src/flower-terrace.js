import * as T from 'three';
import {across as at,apron,bearing,rows,half,offset,top,edge,end,localFlower} from './flower-stair.js';
import {seats} from './quay.js';

// The stairs, their fascia, guide line and guard all use the same two
// transverse sections at every landing. The stonework penetrates the soil.
export function flowerTerrace({put,box,beam,mat,panel,district},shader){
 const metal=mat('#414744'),bronze=mat('#96714b',{metalness:.57});
 const cap=mat('#b7ab93'),wood=mat('#905737'),slat=mat('#bc844f');
 const glow=mat('#ffe9b7',{emissive:'#ffc077',emissiveIntensity:1.23});
 const black=mat('#283533'),sign=mat('#125047');
 const xyz=[],st=[],idx=[];
 function face(a,b,c,d,flat=true){
   const k=xyz.length/3;
   for(const [dist,u,y,v=0] of [a,b,c,d]){
     xyz.push(...at(dist,u,y));
     st.push(Math.round(32*dist),Math.round(64*v),flat?-256:Math.round(v*64));
   }
   idx.push(k,k+1,k+2,k+2,k+1,k+3);
 }
 const xz=([x,y,z])=>[x,z];
 function boundary(a,b,c,d,lo,hi){
   district.polygon([[a,b,c,d].map(xz)],lo,hi);
 }
 const block=(d,u,y,w,h,l,m)=>box(w,h,l,m,...at(d,u,y),bearing);
 function handrail(a,b,stone=true){
   const [d,u,h]=a,[s,v,y]=b;
   const length=Math.hypot(s-d,v-u),n=Math.ceil(length/.84);
   for(let j=0;j<n;j++){
     const f=j/n;
     const bar=d===edge&&s===edge?.367:.409;
     block(d+(s-d)*f,u+(v-u)*f,h+(y-h)*f+bar*.5,.032,bar,.032,metal);
   }
   const front=d===edge&&s===edge;
   for(const k of (front?[.122,.201,.28,.357]:[.131,.218,.303,.393]))
     beam(at(d,u,h+k),at(s,v,y+k),k>.35?front?.019:.037:.013,k>.35?wood:metal);
   if(stone)beam(at(d,u,h+.034),at(s,v,y+.034),.106,cap);
   beam(at(d,u,h+.081),at(s,v,y+.081),.016,glow);
   const a1=.048*(v-u)/length,b1=.048*(s-d)/length;
   boundary(at(d+a1,u-b1),at(s+a1,v-b1),at(s-a1,v+b1),at(d-a1,u+b1),Math.min(h,y)-1.91,Math.max(h,y)+.416);
 }
 const line=rows(),width=half*2;
 const projection=(d,u)=>xz(at(d,u,0));
 const rim=[];
 for(const side of [-1,1]){
   // The road's render strip ends exactly at zero. Its walkable
   // strip is 0.038 narrower, so overlap only the contact polygons.
   const pass=line.map(([d,u],i)=>projection(i?d:-.131,u+side*half));
   rim.push(...(side>0?pass.reverse():pass));
 }
 // Collision follows the mid-rise so neither ankle has to bridge a
 // full stair. The landing at each change of direction stays level.
 district.terrain(rim,stairContact(line),true);
 for(let i=1;i<line.length;i++){
   const [d,u,h]=line[i-1],[s,v,y,n]=line[i],step=(y-h)/n;
   const lerp=(f,side,y)=>[d+(s-d)*f,u+(v-u)*f+half*side,y];
   for(let j=0;j<n;j++){
     const b=h+j*step,a=b+step;
     const p=(k,l,w)=>lerp((j+k)/n,l,w);
     face(p(0,-1,a),p(0,1,a),p(1,-1,a),p(1,1,a));
     if(n>1){
       const corner=(k,l)=>at(...p(k,l,a));
       district.treads.face(corner(0,-1),corner(0,1),corner(1,1),corner(1,-1),a);
       face(p(0,-1,b),p(0,1,b),p(0,-1,a),p(0,1,a));
       // Only the first and last tread have a brass warning strip.
       if(j===0||j===n-1)block(d+(s-d)*j/n+.017,u+(v-u)*j/n,a+.001,width-.094,.006,.027,bronze);
     }
   }
   for(const k of [-1,1]){
     const w=u+half*k,l=v+half*k;
     face([d,w,h-1.887,1.96],[s,l,y-1.887,1.96],[d,w,h+.072],[s,l,y+.072],false);
     handrail([d,w,h],[s,l,y]);
   }
 }
 // Retain the entry all the way down to the riverside pavement apron.
 face([0,-half,apron-1.81,1.81],[0,half,apron-1.81,1.81],[0,-half,apron],[0,half,apron],false);
 const left=offset-3.218,right=offset+3.218;
 const terrace=[[edge,left],[end,left],[end,right],[edge,right]].map(([d,u])=>projection(d,u));
 district.terrain(terrace,top,true);
 face([edge,left,top],[edge,right,top],[end,left,top],[end,right,top]);
 function border(d,u,s,v){
   face([d,u,top-2.31,2.31],[s,v,top-2.31,2.31],[d,u,top],[s,v,top],false);
   handrail([d,u,top],[s,v,top]);
 }
 border(edge,offset-half,edge,left);border(edge,left,end,left);
 border(end,left,end,right);border(end,right,edge,right);
 border(edge,right,edge,offset+half);
 const geo=new T.BufferGeometry(),[cx,cy,cz]=at(34,0,18);
 const origin=[cx,cy,cz],out=new Int16Array(xyz.length);
 for(let i=0;i<xyz.length;i++)out[i]=Math.round((xyz[i]-origin[i%3])*512);
 geo.setAttribute('position',new T.BufferAttribute(out,3));
 geo.setAttribute('cut',new T.Int16BufferAttribute(st,3));geo.setIndex(idx);
 const mesh=put(new T.Mesh(geo,shader),cx,cy,cz);
 mesh.userData.noMerge=true;mesh.scale.setScalar(1/512);mesh.name='对山花坡 · 石阶与观景台';
 function plaque(d,u,h,label,sub,w,rail=false){
   block(d,u,h+.694,w+.046,.374,.07,sign);
   panel(label,...at(d-.039,u,h+.694),w,.331,{angle:bearing+Math.PI,bg:'#16483b',fg:'#ffeed5',subtitle:sub});
   block(d-.029,u,h+.897,w+.081,.035,.13,wood);
   block(d-.047,u,h+.866,w,.019,.034,glow);
   if(rail){
     block(d,u,h+.452,.074,.146,.074,metal);
     block(d,u,h+.389,.092,.059,.089,bronze);
   }else block(d+.055,u,h+.689,w*.833,.194,.109,black);
 }
 plaque(2.162,half,apron,'对山花坡','朝天门大桥北岸',1.039,true);
 plaque(end-.313,offset,top,'朝天门大桥','对山观景台',1.338);
 // The rear pergola sits entirely on the terrace. The view side stays
 // open, with a low rail that is below a seated visitor's eyes.
 for(const u of [left+.398,offset,right-.398]){
   for(const d of [edge+.981,end-.238]){
     if(u===offset&&d===edge+.981)continue;
     block(d,u,top+.756,.092,1.518,.092,wood);
     block(d,u,top+.132,.13,.258,.13,black);
     block(d,u,top+1.355,.112,.058,.112,bronze);
     district.block(...projection(d,u),.108,.108,top,top+1.53);
     for(const k of [-1,1])beam(at(d,u,top+1.122),at(d,u+.339*k,top+1.451),.062,wood);
   }
   block(edge+1.721,u,top+1.551,.101,.124,2.061,wood);
 }
 for(const d of [edge+.981,end-.238]){
   block(d,offset,top+1.486,6.389,.118,.126,black);
   block(d,offset,top+1.439,5.764,.019,.154,bronze);
   block(d,offset,top+1.437,5.61,.015,.036,glow);
 }
 for(let j=-18;j<=18;j++){
   const u=offset+j*.1732;
   block(edge+1.721,u,top+1.624,.072,.071,2.053+.082*Math.cos(.349*j),slat);
 }
 for(const k of [-1,1]){
   const u=offset+k*1.623,d=edge+1.661;
   for(const j of [-1,1]){
     const a=u+j*.574;
     block(d,a,top+.085,.057,.17,.191,metal);
     block(d+.088,a,top+.229,.044,.3,.044,black);
     block(d,a,top+.028,.094,.061,.232,metal);
   }
   for(let j=-1;j<2;j++){
     block(d+.063*j,u,top+.151,1.528,.025,.055,j?wood:slat);
     block(d+.079,u,top+.296+.054*j,1.528,.047,.022,j?wood:slat);
   }
   boundary(at(d-.089,u-.74),at(d+.115,u-.74),at(d+.115,u+.74),at(d-.089,u+.74),top,top+.413);
   const [x,y,z]=at(d,u,top);
   seats.push({x,y,z,yaw:bearing+Math.PI+.148,place:'对山花坡',flower:true});
 }
}

// Keep the compact height profile without retaining mesh staging arrays.
function stairContact(line){
 return (x,z)=>{
   const [d]=localFlower(x,z);
   for(let j=1;j<line.length;j++){
     const [s,,y,n]=line[j];
     if(d>s)continue;
     const [a,,h]=line[j-1];
     return n===1?h:Math.min(y,h+(y-h)*((d-a)/(s-a)+.5/n));
   }
   return top;
 };
}
