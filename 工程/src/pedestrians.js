import {packedNormals} from './surface-normals.js';
import * as T from 'three';

// A single articulated mesh for each distance class. Height is in metres.
// Long sleeves, a separate shoe last and a sloped hairline keep silhouettes
// consistent at a distance. Small accessories only appear on the near mesh.
export function figures(){
 const points=[],paint=[],indices=[],distant=[];
 // Reindex the *same* posed vertices, UV seams and normals. A pedestrian
 // across the road keeps coat, shoes, hair and every rain-umbrella rib.
 let accessory=false;
 function patch(n,m,kind,part,at){
   const offset=points.length/3;
   for(let y=0;y<m;y++)for(let x=0;x<=n;x++){
     const [u,v,w,t=1]=at(x*Math.PI*2/n,y,x);
     points.push(u,v,w);paint.push(part,kind,Math.min(127,Math.round(t*116)));
     if(x&&y){
       const j=offset+(n+1)*y+x;
       indices.push(j-n-2,j-n-1,j,j-n-2,j,j-1);
     }
   }
   if(accessory)return;
   const sides=n===32?16:Math.max(4,Math.ceil(n*.51));
   // Preserve knees, elbows, the brim and hems at their exact levels.
   for(let y=0;y<m-1;){
     const next=kind===4||m<3||kind===1&&part!==0&&y===4?y+1:Math.min(m-1,y+2);
     const a=offset+(n+1)*y,b=offset+(n+1)*next;
     for(let i=0;i<sides;i++){
       const j=Math.round(i*n/sides),k=Math.round((i+1)*n/sides);
       distant.push(a+j,a+k,b+k,a+j,b+k,b+j);
     }
     y=next;
   }
 }
 function ring(n,kind,part,x,rows){
   patch(n,rows.length,kind,part,(a,i)=>{
     const [y,w,d,z=0,dx=0,shade=1]=rows[i];
     return [w*Math.sin(a)+x+dx,y,d*Math.cos(a)+z,shade];
   });
 }
 for(const s of [-1,1]){
   ring(8,0,s,.096*s,[
     [.099,.064,.078],[.153,.068,.072],[.175,.062,.069],
     [.283,.071,.082,-.016],[.476,.074,.079],[.56,.088,.096],
     [.768,.101,.116],[.887,.104,.122],[.929,.086,.109]]);
   ring(8,5,s,.096*s,[[.005,.061,.141,.056],[.031,.066,.147,.054],[.045,.066,.145,.053]]);
   ring(8,12,s,.096*s,[[.045,.067,.145,.053],[.078,.065,.146,.051],[.097,.059,.099,.015],
     [.14,.063,.073,-.008],[.146,.048,.067,-.007]]);
 }
 // A shaped high collar, dropped hems and loose folds at the waist.
 ring(14,1,0,0,[[.788,.177,.105,0,0,.52],[.794,.209,.146],[.82,.21,.147],
    [.86,.203,.14,-.003],[.903,.213,.143],[.951,.202,.143,.004],[1.036,.179,.133,.001],
    [1.183,.187,.13,.013],[1.274,.212,.135,.011],[1.324,.232,.119,.007],[1.376,.189,.102],
    [1.405,.099,.086],[1.407,.048,.05,0,0,.56]]);
 ring(10,2,0,0,[[1.354,.127,.109],[1.389,.139,.124],[1.426,.106,.111],[1.428,.069,.078]]);
 ring(8,3,0,0,[[1.376,.078,.061],[1.494,.058,.062,.016]]);
 // Elbows in the rest pose. The umbrella arm is free in clear weather.
 for(const s of [-1,1]){
   const k=s<0?2:5;
   ring(9,1,k,s*.211,[
     [.832,.044,.054,.049,.026*s,.55],[.845,.056,.064,.048,.026*s],[.907,.058,.065,.039,.025*s],
     [.978,.069,.075,.002,.037*s],[1.046,.071,.08,-.034,.04*s],[1.091,.075,.078,-.031,.039*s],
     [1.231,.077,.084,-.002,.019*s],[1.313,.08,.091,.003,.004*s],
     [1.36,.063,.062,.004,-.012*s],[1.382,.027,.028,.004,-.029*s]]);
   ring(7,3,k,s*.231,[[.718,.017,.024,.068],[.752,.033,.044,.059],
     [.782,.037,.048,.065],[.826,.03,.039,.058],[.855,.031,.034,.048]]);
 }
 // Jaw, cheekbones and brow line follow the meridian of the face.
 ring(16,8,0,0,[
   [1.438,.031,.038,.069,0,.49],[1.451,.05,.059,.057,0,.8],
   [1.477,.072,.078,.043],[1.51,.08,.09,.033],[1.545,.091,.094,.031],
   [1.56,.09,.089,.029],[1.582,.09,.095,.029],[1.62,.092,.094,.023],
   [1.66,.082,.083,.012],[1.678,.042,.059,.009]]);
 patch(18,6,7,0,(a,j)=>{
   const v=j/5;
   const y0=1.462+.159*Math.pow(Math.max(.0,Math.cos(a)+.035),1.06)+.034*Math.sin(a*2.1);
   const h=y0+(1.705-y0)*v+.005*Math.cos(5*a)*Math.sin(Math.PI*v);
   const w=Math.sqrt(Math.max(.001,1.-((h-1.58)/.126)**2));
   const width=Math.max(.076,(.109+.007*Math.sin(3.*a+v))*w);
   const r=j===5?.002:width;
   return [r*Math.sin(a),h,.011+r*1.189*Math.cos(a),.84+.122*Math.sin(a*5+v)];
 });
 ring(9,7,7,0,[[1.183,.055,.044,-.157],[1.245,.093,.063,-.142],[1.449,.113,.086,-.074],
    [1.573,.112,.077,-.054],[1.651,.087,.078,-.049],[1.695,.034,.032,-.006]]);
 ring(9,2,8,0,[[.659,.246,.179],[.776,.221,.166],[.889,.201,.142]]);
 ring(9,6,6,0,[[.899,.086,.05,-.139],[.933,.167,.086,-.163],[1.223,.165,.082,-.159],
    [1.284,.154,.079,-.154],[1.356,.101,.034,-.148],[1.358,.063,.016,-.123]]);
 ring(6,10,4,.179,[[.986,.017,.017,.241],[1.15,.013,.013,.239],[2.11,.009,.009,.056]]);
 const shape=[[1.834,.612],[1.945,.498],[2.032,.292],[2.087,.015],[2.119,0]];
 patch(32,5,4,3,(a,j,i)=>{
   const [y,r]=shape[j],seam=i%4===0;
   const w=r*(seam?1:.962);
   return [.142+w*Math.sin(a),y+(seam?-.022:0)+Math.cos(a)*r*.114,.061+w*Math.cos(a),seam?.62:1];
 });
 accessory=true;
 // Tiny accessories appear only on the near mesh.
 ring(9,3,0,0,[[1.503,.011,.007,.124],[1.516,.019,.017,.132],
    [1.524,.012,.019,.129],[1.576,.006,.007,.118]]);
 for(const s of [-1,1]){
   ring(8,3,0,s*.089,[[1.495,.006,.009],[1.513,.012,.019,.012],[1.552,.016,.019,.011],[1.565,.008,.015]]);
   ring(7,3,s<0?2:5,s*.211,[[.75,.013,.016,.112],[.789,.017,.017,.104],[.821,.008,.01,.078]]);
   ring(7,11,6,s*.107,[[.953,.018,.018,.126],[1.197,.023,.012,.127],[1.329,.028,.013,.118],
     [1.371,.031,.035,.064],[1.392,.03,.043,-.007],[1.354,.028,.048,-.074],[1.263,.024,.045,-.126]]);
   ring(6,5,s,.096*s,[[.088,.041,.018,.105],[.097,.046,.011,.098],[.103,.04,.014,.089]]);
 }
 ring(12,6,9,0,[[1.588,.107,.127,.008],[1.607,.112,.134,.008],[1.677,.098,.114],
    [1.702,.069,.073],[1.71,.008,.009]]);
 ring(11,11,9,0,[[1.586,.099,.086,.106],[1.596,.108,.105,.096],[1.606,.089,.076,.099]]);
 ring(10,7,10,0,[[1.539,.019,.014,-.083],[1.565,.054,.054,-.112],[1.612,.058,.064,-.107],[1.659,.026,.033,-.099]]);
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('fabric',new T.Int8BufferAttribute(paint,3));
 g.setIndex(indices);packedNormals(g);
 g.setAttribute('position',new T.BufferAttribute(Int16Array.from(points,v=>Math.round(v*8192)),3));
 const near=new T.InstancedBufferGeometry();
 for(const [name,a] of Object.entries(g.attributes))near.setAttribute(name,a);
 near.setIndex(g.index);
 g.setIndex(distant);
 return {g,near};
}
