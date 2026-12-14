import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {seats} from './quay.js';
import {streetTrees} from './plantings.js';
import {routes} from './scenic-roads.js';

// Juxian Street, at Huichuanmen Road. The two curb openings and office
// footprints come from OSM ways 1156518214, 1156518217, 1156518223,
// 1133763613 and 1378918762. Tenants and landscape details are fictional.
const road=routes.qingyun;
const pt=(s,d,y)=>[d-301,y,s+406.22];
const west=-1,east=1;
const sites=[
  [west,35.76,52.176,6.016,5.024,26.45],
  [east,35.52,52.12,13.264,6.429,26.444],
  [west,56.976,67.71,6.136,5.057,27.307],
  [east,56.98,77.56,11.619,6.196,27.378],
  [west,83.07,103.53,7.95,6.133,28.144],
  [east,78.001,103.619,11.897,5.646,28.116]
];
const verge=1.941;
function approach(site,s,d){
 const [,a,b,,run,h]=site,m=Math.abs(d);
 if(m>=run)return h;
 const t=Math.max(0,Math.min(1,(m-verge)/(run-verge)));
 return (1-t)*(road.sample(Math.min(b,Math.max(a,s))).y+.077)+t*h;
}
export function lobbyCircuits(){
 return [[1,7.094,39.92,51.145],[3,5.571,57.64,76.612],[5,5.437,81.376,100.947]].map(([n,d,a,b])=>{
   const out=[];
   for(let s=a;s<=b;s+=1.163)out.push(pt(s,d,approach(sites[n],s,d)));
   return out;
 });
}
// Facade centres are expressed in the local street frame. Flush doors,
// window returns and lit soffits share the same stations.
const halls=[
 [0,44.066,5.181,14.29,'金融城 1 号','FINANCIAL CITY',1],
 [1,43.863,12.863,9.176,'两江商务中心','RIVERSIDE OFFICES',0],
 [1,37.84,8.505,3.764,'江畔咖啡','RIVER COFFEE',2],
 [3,62.006,11.285,5.072,'平伟国际商业中心','PINGWEI',0],
 [3,71.467,6.728,6.813,'木棉服饰','KAPOK   STUDIO',2],
 [4,94.267,7.502,13.618,'金融城 2 号','TOWER  2',1],
 [5,89.868,11.205,12.34,'城中书房','CITY BOOKS',0]
];
function local(index){
 const [site,s,d,w,label,sub,style]=halls[index],[sign,,,,,h]=sites[site];
 const at=(u,y,t)=>pt(s+u*sign,(d-t)*sign,h+y);
 return {s,d,w,sign,h,at,label,sub,style};
}
export function lobbyWindows(draw){
 for(let i=0;i<halls.length;i++){
   const {w,at,style}=local(i);
   const high=style===2?1.406:2.012;
   draw(at,w*.5-.076,.047,high,.086,0,751-73*i);
   if(i===2){
     for(const side of [-1,1])draw((u,y,t)=>at(w*.5*side+t*side,y,-2.253-u),
       2.107,.032,high,.012,0,221);
   }
   if(style===1)draw(at,w*.5-.076,2.461,3.174,.083,0,131-7*i);
 }
}
export function juxian({put,beam,box,mat,panel,district},shader){
 const basalt=mat('#303941'),bronze=mat('#96754e',{metalness:.44});
 const sand=mat('#bbad96'),steel=mat('#606664',{metalness:.61}),trim=mat('#acbabc');
 const stone=mat('#726e66'),wood=mat('#774932'),shade=mat('#294542');
 const amber=mat('#ffda90',{emissive:'#ffb953',emissiveIntensity:1.312});
 const frost=mat('#fff3d8',{emissive:'#ffe2a9',emissiveIntensity:1.243});
 const pos=[],st=[],idx=[];
 function panel4(a,b,c,d,wall=false){
   const k=pos.length/3;
   pos.push(...a,...b,...c,...d);
   const u=Math.round((a[0]+a[2])*32),v=Math.round((c[0]+c[2])*32);
   const y=Math.round((b[1]-a[1])*64),h=Math.round((d[1]-c[1])*64);
   if(wall)st.push(u,0,y,u,y,0,v,0,h,v,h,0);
   else st.push(u,0,-256,u,0,-256,v,0,-256,v,0,-256);
   idx.push(k,k+1,k+2,k+1,k+2,k+3);
 }
 const outline=(s,d,w,l)=>[[d-l-301,s-w+406.22],[d+l-301,s-w+406.22],[d+l-301,s+w+406.22],[d-l-301,s+w+406.22]];
 const cube=(s,d,h,w,t,l,m)=>box(l,t,w,m,...pt(s,d,h));
 const obstacle=(s,d,h,w,l,height)=>district.polygon([outline(s,d,w*.5,l*.5)],h-.62,h+height);
 function paving(site){
   const [side,start,end,depth,run,h]=site;
   const y=(x,z)=>approach(site,z-406.22,x+301);
   district.terrain(outline((start+end)*.5,side*(depth+verge)*.5,(end-start)*.5,(depth-verge)*.5),y,true);
   let prev;
   const count=Math.ceil((end-start)/.963);
   for(let i=0;i<=count;i++){
     const s=start+(end-start)*i/count,strip=[];
     for(const d of [verge,run,depth])strip.push(pt(s,d*side,approach(site,s,d)));
     if(i>0){
       for(let j=1;j<=2;j++)panel4(prev[j-1],prev[j],strip[j-1],strip[j]);
       const base=Math.min(prev[0][1],h)-2.816;
       panel4([prev[2][0],base,prev[2][2]],prev[2],pt(s,depth*side,base),strip[2],true);
       // The tiny reveal below the kerb hides pavement simplification.
       panel4([prev[0][0],base,prev[0][2]],prev[0],pt(s,verge*side,base),strip[0],true);
     }
     if(i===0||i===count){
       for(let j=1;j<=2;j++){
         const f=strip[j-1],b=strip[j];
         panel4([f[0],h-3.03,f[2]],f,[b[0],h-3.03,b[2]],b,true);
         if(j===1)continue;
         beam(f,b,.074,stone);
         for(const v of [.184,.375])beam([f[0],h+v,f[2]],[b[0],h+v,b[2]],.025,steel);
         const n=Math.ceil(Math.abs(b[0]-f[0])/.854);
         for(let k=0;k<=n;k++)cube(s,side*(run+(depth-run)*k/n),h+.178,.035,.397,.034,steel);
         obstacle(s,(depth+run)*side*.5,h,.057,depth-run,.486);
       }
     }
     prev=strip;
   }
 }
 for(const site of sites)paving(site);

 for(let i=0;i<halls.length;i++){
   const {s,d,w,h,at,sign,label,sub,style}=local(i);
   const bar=(u,v,t,len,height,depth,m)=>box(depth,height,len,m,...at(u,v,t));
   const short=style===2,top=short?1.406:2.012,awning=short?.673:1.286;
   const fluting=style===1?bronze:trim,glow=short?amber:frost;
   const yaw=-sign*Math.PI*.5;
   const reach=i===2?4.498:i===6?2.117:i===4?.681:.626;
   const roof=style===1?3.342:top+.594;
   bar(0,roof*.5-.088,-reach*.5,w,roof+.162,reach,short?shade:basalt);
   obstacle(s,sign*(d+reach*.5-.052),h,w,reach+.245,roof);
   const bays=Math.ceil(w/.831),r=w/bays;
   for(let j=0;j<=bays;j++){
     const u=r*(j-.5*bays),pillar=j===0||j===bays||j%5===0;
     bar(u,top*.5,.101,pillar?.134:.035,top+.072,pillar?.166:.048,pillar?stone:basalt);
     if(pillar&&!short){
       bar(u+.047,top*.5,.194,.014,top-.116,.029,glow);
       bar(u,top+.532,.101,.129,.993,.137,fluting);
     }
     if(style===1)bar(u,2.84,.144,.047,.82,.112,fluting);
   }
   bar(0,.052,.107,w,.123,.159,basalt);
   bar(0,top+.248,.094,w,.496,.167,short?shade:basalt);
   bar(0,top+.536,.126,w+.114,.094,.256,fluting);
   bar(0,top+.582,.238,w+.126,.024,.069,glow);
   bar(0,top-.048,.137,w,.064,.262,fluting);
   if(i===2){
     for(const end of [-1,1]){
       const a=end*(w*.5+.049);
       for(let j=0;j<=8;j++)bar(a,.712,-.152-.524*j,.058,1.412,.038,bronze);
       bar(a,.091,-2.25,.121,.162,4.516,shade);
       bar(a,1.487,-2.25,.111,.161,4.617,shade);
       bar(a+end*.132,1.377,-2.25,.323,.079,4.52,shade);
       bar(a+end*.276,1.374,-2.25,.044,.023,4.514,amber);
       panel(label,...at(a+end*.079,1.681,-2.25),2.349,.341,
          {angle:end<0?Math.PI:0,subtitle:sub,bg:'#173c36',fg:'#fff2d6'});
     }
   }
   if(style===1)bar(0,3.267,.115,w,.186,.179,basalt);
   const p=Math.min(w-.118,short?3.41:Math.max(label.length*.46,2.729));
   const bg=short?'#173c36':'#243243',fg=short?'#fff2d6':'#fff9dc';
   bar(0,top+.241,.247,p+.043,.432,.145,basalt);
   panel(label,...at(0,top+.239,.324),p,.417,{bg,fg,subtitle:sub,angle:yaw});
   // A cantilevered canopy with metal fins and warm inset downlights.
   const span=short?w+.183:Math.min(5.858,.77*w);
   bar(0,top-.067,awning*.5,span,.099,awning,short?shade:steel);
   bar(0,top-.087,awning,span+.022,.126,.053,fluting);
   bar(0,top-.109,awning+.033,span,.023,.023,glow);
   const n=Math.floor(span/.352);
   for(let j=0;j<n;j++){
     const u=(j+.5-.5*n)*span/n;
     bar(u,top-.134,.518*awning,.034,.054,.922*awning,j%3===1?glow:basalt);
   }
   for(const side of [-1,1]){
     const u=side*(span*.5-.25);
     if(!short){
       bar(u,top*.5-.141,awning-.208,.182,top-.028,.192,stone);
       bar(u+.076,top*.5,awning-.109,.029,top-.371,.032,glow);
       const [x,,z]=at(u,0,awning-.208);district.block(x,z,.202,.199,h-.39,h+top);
     }
     bar(side*.59,.61,.229,.064,1.261,.102,basalt);
     bar(side*.06,.565,.238,.019,.254,.059,bronze);
     bar(side*.306,.027,.296,.655,.047,.337,stone);
   }
   bar(0,1.245,.213,1.24,.089,.153,basalt);
   bar(0,.638,.217,.024,1.222,.041,fluting);
   bar(0,1.318,.27,1.243,.035,.061,glow);
 }
 const shrub=(p,rx,ry=rx,rz=rx)=>streetTrees.push({x:p[0],y:p[1],z:p[2],rx,ry,rz});
 // Shade trees, inset lights and benches keep the central path open.
 function planter(n,s,d,w,tree){
   const site=sites[n],side=site[0];
   d*=side;
   const y=Math.max(approach(site,s-w*.5,d),approach(site,s+w*.5,d));
   cube(s,d,y-.113,w,.624,.75,stone);
   cube(s,d,y+.221,w+.056,.084,.777,sand);
   cube(s,d-.36*side,y+.148,w-.102,.031,.051,amber);
   obstacle(s,d,y,w,.792,.62);
   for(let i=0;i<w-.11;i+=.296)shrub(pt(s-w*.5+.163+i,d,y+.326),.293,.14+.091*Math.sin(i*11),.244);
   if(!tree)return;
   cube(s,d,y+1.157,.096,1.857,.109,wood);
   for(const k of [-1,1]){
     beam(pt(s,d,y+1.079),pt(s+k*.38,d-.089,y+1.732),.048,wood);
     shrub(pt(s+k*.542,d-.064,y+1.929),.735,.565,.799);
   }
   shrub(pt(s,d+.195,y+2.371),.989,.784,1.046);
   for(const t of [-1,1])if(w>2.7){
      const a=s+(w*.5-.437)*t;
      for(let j=0;j<4;j++)cube(a,d+(j-.5)*.079*side,y+.333,.791,.056,.067,wood);
   }
 }
 for(const [n,s,d,w] of [[0,38.4,3.086,2.479],[0,49.42,3.127,2.408],
    [1,36.396,3.211,1.509],[1,41.01,4.744,2.771],[1,49.171,3.26,3.381],
    [2,59.164,3.456,2.71],[2,65.277,3.17,2.781],[3,59.435,3.189,2.851],[3,66.07,4.013,3.839],
    [3,73.871,3.263,3.341],[4,85.332,4.023,3.776],[4,91.343,3.373,3.066],[4,100.827,3.981,3.63],
    [5,81.441,3.635,4.461],[5,86.628,4.031,2.399],[5,95.441,3.124,3.804],[5,100.875,3.288,3.121]])planter(n,s,d,w,true);
 for(const s of [40.315,47.481])planter(1,s,8.919,1.45,false);
 for(const s of [59.28,64.965])planter(3,s,8.861,1.066,false);
 for(const s of [85.236,94.392])planter(5,s,7.692,2.85,false);
 // Street furniture on the level parts of the plaza.
 function bench(n,s,d,yaw){
   const h=sites[n][5],fx=Math.sin(yaw),fz=Math.cos(yaw);
   const at=(u,v,t)=>pt(s-u*fx+t*fz,d+u*fz+t*fx,h+v);
   const bar=(u,y,t,w,v,l,m)=>box(w,v,l,m,...at(u,y,t),yaw);
   for(const k of [-1,1]){
     bar(k*.373,.079,.002,.062,.193,.228,steel);
     bar(k*.373,.202,-.093,.047,.298,.053,steel);
   }
   for(let j=0;j<6;j++)bar(0,.163,.107-j*.043,1.052,.032,.039,wood);
   for(let j=0;j<3;j++)bar(0,.229+j*.053,-.113,1.048,.042,.042,wood);
   const [x,y,z]=at(0,0,0);
   const horizontal=Math.abs(fx)>.5;
   obstacle(s,d,h,horizontal?1.047:.252,horizontal?.252:1.047,.421);
   seats.push({x,y,z,yaw,street:true,place:'聚贤街'});
 }
 for(const s of [40.398,47.44])bench(1,s,8.147,-Math.PI*.5);
 for(const s of [59.218,65.12])bench(3,s,8.205,-Math.PI*.5);
 for(const s of [85.236,94.392])bench(5,s,7.168,-Math.PI*.5);
 const badge=(site,s,d,yaw,title,en,w)=>{
   const h=approach(sites[site],s,d);
   const p=(u,y,t)=>pt(s-u*Math.sin(yaw)+t*Math.cos(yaw),d+u*Math.cos(yaw)+t*Math.sin(yaw),y+h);
   box(w,.326,.066,shade,...p(0,1.119,0),yaw);
   box(w,.031,.127,trim,...p(0,1.295,0),yaw);
   for(const k of [-1,1]){
     box(.034,1.18,.034,steel,...p(.351*k*w,.465,0),yaw);
     panel(title,...p(0,1.12,k*.038),w-.055,.29,{bg:'#123735',fg:'#ffeccd',angle:yaw+(k<0?Math.PI:0),subtitle:en});
   }
 };
 badge(0,51.827,-3.32,Math.PI,'聚贤街','JUXIAN JIE',1.426);
 badge(1,51.827,3.446,Math.PI,'汇川门路','HUICHUANMEN LU',1.826);
 for(const site of sites){
   const [side,a,b]=site;
   for(let s=a+.53;s<b-.3;s+=1.083){
     if((s-a)%7>4.87)continue;
     const h=approach(site,s,2.243)+.01;
     cube(s,2.243*side,h+.118,.072,.296,.072,steel);
     cube(s,2.243*side,h+.235,.078,.035,.078,frost);
     cube(s,2.243*side,h+.028,.117,.055,.117,basalt);
   }
 }
 const g=new T.BufferGeometry(),{center,scale}=gridPosition(g,pos,256);
 g.setAttribute('cut',new T.Int16BufferAttribute(st,3));g.setIndex(idx);
 pos.length=st.length=idx.length=0;
 const mesh=put(new T.Mesh(g,shader),...center);mesh.scale.setScalar(scale);
 mesh.userData.noMerge=true;
}
