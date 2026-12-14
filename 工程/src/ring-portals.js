import {gateFrames} from './ring-plan.js';
import {qianForks} from './ring-forks.js';
import {routes} from './scenic-roads.js';

export function dressPortals({box,beam,mat,panel,district,civil},ways){
 const black=mat('#19242c'),steel=mat('#535f64');
 const zinc=mat('#889493'),brass=mat('#a67946');
 const lamp=(hex,intensity=1.63)=>mat(hex,{emissive:hex,emissiveIntensity:intensity});
 const green=lamp('#30ee9a'),red=lamp('#ff3629'),warm=lamp('#ffe2af',1.07);
 const ice=lamp('#caecff',.843);
 const white='#f6fff9',blue='#1c5177',jade='#0c5146';
 function signal(f,u,h,d,flow){
   const at=(x,y,z)=>f.at(u+x,h+y,d+z);
   box(.358,.195,.086,black,...at(0,0,0),f.heading);
   box(.382,.022,.124,steel,...at(0,.101,-.014),f.heading);
   for(const s of [-1,1]){
     if(flow){
       beam(at(.076*s,.021,-.056),at(0,-.052,-.056),.019,green);
     }else beam(at(.061,.054*s,-.056),at(-.061,-.054*s,-.056),.023,red);
   }
   if(flow)beam(at(0,.058,-.056),at(0,-.047,-.056),.022,green);
 }
 function block(f,u,d,w,l,lo,hi){
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
     const [x,,z]=f.at(u+a*w/2,0,d+b*l/2);return [x,z];
   });
   district.polygon([corners],f.y+lo,f.y+hi);
 }
 function portal(f){
   const {at,w,key,dir}=f;
   const entrance=dir===1,twin=key.startsWith('hong');
   const bias=twin?dir*.088:0;
   const len=2*w+(twin?.52:.716);
   const slab=(u,v,d,b,h,l,m)=>box(b,h,l,m,...at(u,v,d),f.heading);
   function cast(u,d,b,l,lo,hi,finish=0,W=b,L=l){
     const [x,y,z]=at(u,lo,d);
     civil.section(x,z,f.heading,y,f.y+hi,b,l,W,L,finish);
   }
   // Raised rock cut, head beam and sloping returns. Outer pilasters
   // widen into the ground. The Hongya pair shares a narrow centre pier.
   const accent=twin?brass:zinc;
   for(const s of [-1,1]){
     const inner=twin&&s!==dir;
     const b=inner?.164:.337,mid=(w+b*.5-.007)*s;
     slab(mid,.808,.711,b,1.876,1.782,steel);
     cast(mid,.722,b,1.951,-.57,1.823,twin?5:0);
     cast(mid,-.161,b+.008,.337,-.572,1.821,1);
     block(f,mid,.382,b-.014,1.289,-.498,1.694);
     const u=s*(w+(inner?.076:.129));
     cast(u,-.327,inner?.124:.212,.068,.035,1.162,4);
     slab(u,1.267,-.349,inner?.105:.176,.057,.02,black);
     slab(u,1.267,-.362,inner?.075:.132,.025,.012,warm);
     slab(mid,1.53,-.322,b*.62,.361,.02,accent);
     for(let i=0;i<5;i++)slab(mid,1.39+i*.069,-.342,b*.52,.032,.032,black);
     if(inner)continue;
     // A flared coping over a recessed base and banded abutment.
     for(let j=0;j<3;j++){
       const v=s*(w+.429+.193*j);
       cast(v,.273,.234,1.068,-.63,1.84-j*.469,1,.193,.97);
       cast(v,.264,.215,1.026,1.80-j*.469,1.861-j*.469);
       block(f,v,.24,.206,1.01,-.51,1.83-j*.469);
     }
     slab(mid+s*.137,.778,-.351,.032,1.704,.046,accent);
     slab(mid+s*.137,1.062,-.379,.016,1.095,.019,warm);
   }
   slab(bias,1.772,.711,len-.131,.285,1.879,steel);
   cast(bias,.636,len,1.961,1.688,2.174,1);
   cast(bias,-.153,len,.441,1.637,2.161,twin?5:0);
   cast(bias,-.124,len+.035,.621,2.152,2.227,1,len+.066,.633);
   slab(bias,2.113,-.398,len-.057,.043,.084,accent);
   slab(bias,1.669,-.368,len-.084,.055,.089,black);
   slab(bias,1.643,-.409,len-.278,.016,.018,warm);
   const title=entrance?'解放碑地下环道':f.name.slice(0,-3)+'出口';
   const subtitle=entrance?f.name.slice(0,-3)+'入口   ·   JIEFANGBEI':key==='tai'?'TAIPINGMEN':'HONGYAMEN';
   const size=len-(twin?.292:.359);
   slab(bias,1.89,-.386,size+.068,.392,.073,black);
   panel(title,...at(bias,1.89,-.427),size,.343,{angle:f.heading+Math.PI,bg:entrance?jade:'#7f3526',fg:white,subtitle});
   slab(0,1.575,-.137,2*w,.114,.451,black);
   slab(0,1.578,-.371,1.902*w,.042,.032,zinc);
   for(const side of [-1,1]){
     slab(side*w*.72,1.508,-.127,.233,.023,.188,ice);
   }
   signal(f,0,1.512,-.378,entrance);
   // Seal the mismatch between the street tangent and the tunnel sill.
   slab(0,-.053,.016,2*w+.052,.086,.864,black);
   slab(0,-.007,0,w*2-.019,.021,.085,zinc);
 }
 for(const f of gateFrames(ways))portal(f);

 // The two additional ramps open in the east wall of a curved tunnel.
 const trunk=routes.crossing;
 for(const {a,b,key} of qianForks){
   const entrance=key==='qian';
   for(const [s,dir] of [[a,1],[b,-1]]){
     const f=trunk.sample(s);
     const at=(u,h,d=0)=>[f.x+f.fz*u+f.fx*d,f.y+h,f.z-f.fx*u+f.fz*d];
     box(.381,1.834,.135,steel,...at(2.954,.849,-dir*.038),f.heading);
     box(.061,1.185,.174,black,...at(2.758,.642,-dir*.048),f.heading);
     for(let j=0;j<7;j++)box(.069,.066,.178,j===6?ice:warm,...at(2.749,.182+j*.151,-dir*.048),f.heading);
   }
   const span=b-a,N=10;
   for(let j=0;j<N;j++){
     const s=a+span*(j+.5)/N,f=trunk.sample(s,2.968),l=span/N+.119;
     box(.376,.176,l,steel,f.x,f.y+1.683,f.z,f.heading);
     const {x,z}=trunk.sample(s,2.776);
     box(.031,.048,l-.039,entrance?green:warm,x,f.y+1.693,z,f.heading);
   }
   const s=a-2.381,f=trunk.sample(s,1.791);
   for(const sign of [-1,1]){
     const {x,y,z}=trunk.sample(s,1.791+sign*.49);
     box(.041,.642,.04,steel,x,y+2.246,z,f.heading);
   }
   box(1.582,.388,.113,black,f.x,f.y+1.957,f.z,f.heading);
   const {x,y,z}=trunk.sample(s-.067,1.791);
   panel(entrance?'地下环道 ↗':'右侧汇入',x,y+1.957,z,1.518,.346,
      {angle:f.heading+Math.PI,fg:white,bg:entrance?jade:'#8b4c19',subtitle:entrance?'千厮门入口':'东水门出口'});
 }

 // Overhead destination boards and suspended lane signals are high
 // enough to see from the driver's seat as well as from the chase camera.
 function sign(r,s,side,title,sub,tint){
   const f=r.frame(s),w=r.width;
   const width=Math.min(w*1.74,1.483),u=side*w*.416;
   const plate=(x,h,d,b,t,l,m)=>box(b,t,l,m,...f.at(x,h,d),f.heading);
   plate(0,1.572,0,w*2+.042,.061,.09,steel);
   for(const v of [-1,1])plate(u+width*v*.324,1.513,0,.019,.235,.039,zinc);
   plate(u,1.367,0,width+.053,.34,.065,black);
   panel(title,...f.at(u,1.367,-.041),width,.304,{angle:f.heading+Math.PI,bg:tint,fg:white,subtitle:sub});
   if(side){
     signal(f,-u,1.472,0,true);
     plate(-u,1.581,0,.06,.143,.057,black);
   }
 }
 for(const p of ways.ring.ports)if(p.forward){
   const text={hongOut:['洪崖门 ↗','嘉滨路'],tai:['太平门 ↗','西四街'],dong:['东水门 ↗','东水门大桥'],bypass:['↖ 石灰市','地下道']}[p.key];
   sign(ways.ring,p.a-6.9,p.side,...text,p.key==='bypass'?blue:jade);
 }
 for(const key of ['hongIn','chu','lin','qian']){
   const r=ways[key];
   sign(r,r.l-(key==='qian'?17.2:15.71),0,'地下环道 ↖','解放碑',blue);
 }
 for(const [key,text] of [['hongOut','洪崖门'],['tai','太平门'],['dong','东水门']]){
   const r=ways[key];
   sign(r,r.l-(key==='dong'?24:9.41),0,text+'出口','EXIT',jade);
 }
 for(let s=19;s<ways.ring.l;s+=28.84){
   if(ways.ring.ports.some(p=>s>p.a-13&&s<p.b+3))continue;
   const f=ways.ring.frame(s);
   box(3.071,.062,.118,steel,...f.at(0,1.586),f.heading);
   for(const side of [-1,1])signal(f,.697*side,1.493,0,true);
 }
}
