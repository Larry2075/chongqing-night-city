import {riverGates,passageWidth} from './chaotian-plan.js';

// The cut-and-cover box is carried over the Jialing promenade. Offsets
// move the footings either side of the path, leaving a continuous walkway.
export const galleryPiers=[
 [[6.81,0],[14.92,-.14]],
 [[11.85,0],[19.26,-.1]]
];

// Match the 16 facets of the lining. Return the arch soffit to the exact
// first row and close the spandrels back to the top and sides of the box.
function archivolt(f,points,chart,indices){
 function quad(type,...corners){
   const k=points.length/3;
   for(const [x,y,d,s=x] of corners){
     points.push(...f.at(x,y,d));
     chart.push(s*128,x*4096,y*4096,type);
   }
   indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 const arch=(j,w,h,d,t=j)=>{
   const a=Math.PI*j/16;
   return [-w*Math.cos(a),1.124+h*Math.sin(a),d,t];
 };
 const cut=j=>arch(j,passageWidth,1.078,.023);
 const inner=j=>arch(j,1.487,1.061,-.358);
 const outer=j=>arch(j,1.729,1.292,-.358);
 const rim=j=>arch(j,1.729,1.292,-.193);
 const top=j=>[rim(j)[0],2.452,-.193];
 for(let j=0;j<16;j++){
   const k=j+1;
   quad(5,cut(j),inner(j),inner(k),cut(k));
   quad(4,inner(j),outer(j),outer(k),inner(k));
   quad(5,outer(j),rim(j),rim(k),outer(k));
   quad(3,rim(j),top(j),top(k),rim(k));
 }
 for(const a of [-1,1]){
   const wall=passageWidth*a,b=1.487*a;
   quad(5,[wall,0,.023],[wall,1.124,.023],[b,1.124,-.358],[b,0,-.358]);
 }
}
export function riverPortals(kit,routes,points,chart,indices){
 const {panel,box,beam,mat,civil,district}=kit;
 const iron=mat('#24333b'),zinc=mat('#708183'),bronze=mat('#bc965c');
 const lamp=(c,i)=>mat(c,{emissive:c,emissiveIntensity:i});
 const stop=lamp('#ff281e',1.77),go=lamp('#29ffa2',1.63);
 const led=lamp('#ffe1aa',1.17),ice=lamp('#d7faf5',1.28);
 const teal='#114e4b',amber='#91511b',white='#f4fff9';
 function signal(at,yaw,u,h,d,open){
   const p=(x,y,z)=>at(u+x,h+y,d+z);
   box(.37,.213,.091,iron,...p(0,0,0),yaw);
   box(.391,.026,.163,zinc,...p(0,.104,-.032),yaw);
   for(const a of [-1,1]){
     if(open)beam(p(.078*a,.017,-.061),p(0,-.058,-.061),.023,go);
     else beam(p(.065,.063*a,-.061),p(-.065,-.063*a,-.061),.027,stop);
   }
   if(open)beam(p(0,.064,-.061),p(0,-.053,-.061),.022,go);
 }
 for(const f of riverGates()){
   archivolt(f,points,chart,indices);
   const yaw=Math.atan2(f.fx,f.fz),ok=f.dir===f.sign;
   const {at,y,index:i,north}=f;
   const slab=(x,h,d,w,b,l,m)=>box(w,b,l,m,...at(x,h,d),yaw);
   function cast(u,d,b,l,lo,hi,finish=0,W=b,L=l){
     const [x,,z]=at(u,0,d);
     civil.section(x,z,yaw,y+lo,y+hi,b,l,W,L,finish);
   }
   // The northern landing fits the existing box. The other end extends
   // deeper into the rock cut where the terrain rises above the crown.
   const end=north?.47:2.9;
   const lo=north?-.368:-.69;
   cast(0,-.026,3.891,.486,lo,-.036,1);
   slab(0,-.044,-.14,2.992,.064,.578,iron);
   slab(0,.001,-.087,2.863,.024,.075,zinc);
   cast(0,(end-.24)/2,3.968,end+.24,2.345,2.653,5);
   cast(0,-.119,4.011,.571,2.639,2.731,1,4.102,.633);
   if(!north)cast(0,1.66,3.937,2.56,2.277,2.435);
   slab(0,2.612,-.391,3.942,.039,.049,bronze);
   slab(0,2.59,-.415,3.863,.011,.02,led);
   for(const a of [-1,1]){
     const v=1.747*a;
     cast(v,(end-.218)/2,.511,end+.218,lo,1.147,1);
     cast(1.843*a,(end-.223)/2,.269,end+.223,1.098,2.458,5);
     cast(1.609*a,-.229,.243,.272,-.159,1.129,0);
     cast(1.854*a,-.246,.248,.331,lo,2.5,1);
     cast(1.622*a,-.367,.232,.052,.012,.784,4);
     cast(1.854*a,-.393,.183,.087,.064,2.417,3);
     slab(1.854*a,1.385,-.436,.141,1.867,.027,iron);
     for(const b of [-1,1])slab(1.854*a+b*.042,1.537,-.451,.019,1.435,.014,led);
     for(let k=0;k<5;k++)slab(1.854*a,.526+k*.053,-.461,.127,.018,.041,zinc);
     slab(1.622*a,.967,-.371,.111,.132,.043,iron);
     slab(1.622*a,.973,-.399,.077,.052,.019,ice);
     // Upper marker frame fastens directly into the arch.
     slab(.623*a,1.964,-.094,.033,.319,.031,iron);
     signal(at,yaw,.623*a,1.807,-.113,ok);
     const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([b,c])=>{
       const [x,,z]=at(v+.246*b,0,.169+.597*c);return [x,z];
     });
     district.polygon([corners],y+lo,y+2.418);
   }
   const label=ok?'朝天门隧道':'禁止驶入';
   const sub=ok?(i?'长滨路方向':'嘉滨路方向')+'   /   CHAOTIANMEN':'出 口    /    EXIT ONLY';
   slab(0,2.461,-.394,2.639,.378,.135,iron);
   panel(label,...at(0,2.466,-.472),2.561,.331,
     {bg:ok?(i?amber:teal):'#9e3221',fg:white,angle:yaw+Math.PI,subtitle:sub});
 }
 for(const r of routes){
   const {l,index:i,sign}=r;
   for(const [d,u] of galleryPiers[i]){
     const f=r.frame(l-d);
     civil.table(f.x,f.z,Math.atan2(f.fx,f.fz),f.y-.42,3.49,[u]);
   }
   for(const metres of [300,100]){
     const f=r.frame(sign>0?l-metres*.35:metres*.35);
     const at=(u,h,d)=>f.at(u*sign,h,d*sign);
     const yaw=Math.atan2(f.fx*sign,f.fz*sign);
     const slab=(u,h,d,b,t,v,m)=>box(b,t,v,m,...at(u,h,d),yaw);
     for(const a of [-1,1]){
       slab(a*.532,2.005,0,.035,.243,.04,zinc);
       slab(a*.936,1.865,.011,.028,.202,.03,iron);
       signal(at,yaw,a*.936,1.725,-.039,true);
     }
     slab(0,1.899,0,2.11,.056,.055,zinc);
     slab(0,1.739,-.015,1.43,.338,.096,iron);
     panel(r.to,...at(0,1.739,-.071),1.358,.304,
      {bg:i?amber:teal,fg:white,angle:yaw+Math.PI,subtitle:'出口   '+metres+' m'});
   }
   // Paired service niches, flush with the tiled walls.
   for(let s=17;s<l-7;s+=25.91){
     const f=r.frame(s),yaw=Math.atan2(f.fx,f.fz);
     for(const a of [-1,1]){
       const strip=(x,h,d,b,t,v,m)=>box(b,t,v,m,...f.at(a*x,h,d),yaw);
       strip(1.499,.625,0,.079,.818,.657,iron);
       strip(1.455,.612,0,.025,.739,.598,zinc);
       strip(1.441,.628,0,.013,.621,.461,bronze);
       strip(1.429,.659,0,.015,.374,.353,iron);
       strip(1.419,.832,0,.014,.038,.284,led);
       strip(1.444,1.036,0,.113,.036,.728,ice);
     }
   }
 }
}

// Keep a single tangent per join. Independent normals on adjacent spans
// leave short gaps on the outside of a curve and overlap inside it.
export function approachRails({beam,mat,box,district,panel,civil},road){
 const id=road.sourcewayId,north=id===176330524||id===672167677;
 const west=id===176330524,lower=id===754858721;
 const steel=mat('#58676f'),dark=mat('#30363b'),white=mat('#dad9cd');
 const edge=mat('#ac7441',{emissive:'#feae48',emissiveIntensity:.82});
 const led=mat('#fff1cf',{emissive:'#ffca7b',emissiveIntensity:2.1});
 const points=road.path.points,n=points.length;
 const stations=points.map(([x,y,z],j)=>{
   const a=points[Math.max(0,j-1)],b=points[Math.min(n-1,j+1)];
   const yaw=Math.atan2(b[0]-a[0],b[2]-a[2]),c=Math.cos(yaw),s=Math.sin(yaw);
   return {x,y,z,yaw,at:(u,h,d=0)=>[x+u*c+s*d,y+h,z-u*s+c*d]};
 });
 for(const a of [-1,1]){
   const outer=a===1;
   for(let k=1;k<n;k++){
     const p=stations[k-1],q=stations[k];
     if(lower){
       // Leave the cut beneath the upper approach open to traffic.
       if(outer?k<6||k>47:k<10||k>40||k>=28&&k<=31)continue;
     }else if(north){
       const x=Math.min(p.x,q.x);
       if(west?x<(outer?110.31:108.11):x<(outer?101.21:106.84))continue;
     }else if(id===407993744?k<13:k>11)continue;
     const span=(u,h,w,t,m)=>{
       const [x,y,z]=p.at(u*a,h),[b,v,d]=q.at(u*a,h);
       const run=Math.hypot(b-x,d-z);
       box(w,t,Math.hypot(run,v-y)+.037,m,(x+b)/2,(y+v)/2,(z+d)/2,
         Math.atan2(b-x,d-z)).rotateX(-Math.atan2(v-y,run));
     };
     span(1.297,.067,.122,.194,steel);
     span(1.296,.163,.116,.033,white);
     span(1.299,.291,.08,.049,steel);
     span(1.193,.011,.044,.014,white);
     span(1.349,-.107,.034,.036,edge);
     for(const f of [p,q]){
       box(.057,.188,.065,steel,...f.at(1.302*a,.21),f.yaw);
       box(.037,.056,.081,edge,...f.at(1.266*a,.209),f.yaw);
     }
     const pt=(v,u)=>{const [x,,z]=v.at(u*a,0);return [x,z];};
     district.polygon([[pt(p,1.261),pt(q,1.261),pt(q,1.367),pt(p,1.367)]],
       Math.min(p.y,q.y)-.121,Math.max(p.y,q.y)+.324);
     if(!outer||(lower?k%7!==5:!north||k%6!==(west?4:1)))continue;
     const at=p.at;
     beam(at(1.31,.057),at(1.31,2.528),.048,steel);
     beam(at(1.31,2.447),at(.635,2.591),.048,steel);
     beam(at(1.31,2.238),at(.82,2.54),.028,steel);
     box(.371,.093,.151,dark,...at(.588,2.576),p.yaw);
     box(.308,.043,.119,led,...at(.588,2.523),p.yaw);
   }
 }
 if(west){
   // A solid median nose faces the drivers leaving the avenue. The two
   // inner kerbs flare out from here as the viaduct splits in plan.
   const x=107.846,z=51.586,y=6.504,yaw=-1.304;
   civil.section(x,z,yaw,y-.294,y+.068,.452,1.234,.394,1.234,1);
   civil.section(x,z,yaw,y+.031,y+.416,.312,1.063,.291,.957,4);
   box(.196,.086,.066,edge,x-.509,y+.34,z+.145,yaw);
   district.polygon([[[107.26,51.578],[107.36,51.88],[108.416,51.571],[108.314,51.269]]],y-.26,y+.41);
 }
 if(lower){
   const {yaw,at}=stations[33];
   beam(at(1.29,.056),at(1.29,2.41),.056,steel);
   for(const h of [2.098,2.312])beam(at(1.29,h),at(-.702,h),.041,steel);
   beam(at(1.29,1.77),at(.901,2.106),.035,steel);
   box(1.829,.461,.076,dark,...at(.116,2.21,-.05),yaw);
   panel('前方合流',...at(.116,2.21,-.098),1.779,.427,
    {angle:yaw+Math.PI,fg:'#fff5cd',bg:'#815120',subtitle:'长江滨江路   /   朝天门'});
 }
 const gate=north?id===672167677:id===407993744;
 if(gate){
   const f=stations[n-(north?10:9)],{at,yaw}=f;
   beam(at(1.29,.056),at(1.29,2.389),.058,steel);
   for(const h of [2.063,2.281])beam(at(1.29,h),at(-.739,h),.05,steel);
   beam(at(1.29,1.51),at(.716,2.054),.041,steel);
   box(1.803,.489,.078,dark,...at(.06,2.175,-.057),yaw);
   panel(north?'长滨路  ↑':'嘉滨路  ↑',...at(.06,2.175,-.106),1.749,.45,
    {angle:yaw+Math.PI,fg:'#f6fff9',bg:'#16597a',subtitle:north?'湖广会馆   /   东水门':'洪崖洞   /   黄花园'});
 }
}
