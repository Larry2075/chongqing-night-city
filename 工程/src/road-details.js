import {mouth} from './ramp-layout.js';
import {huangPiers,beamAxis,girderDepth,huangGirders} from './haunch.js';
import {westJunction} from './scenic-roads.js';
import {terrainHeight} from './geography.js';
import {UNIT} from '../data/site-survey.js';

// Keep the drivable edge away from the visual end of the asphalt. Paired
// OSM continuation ways north/south of the survey are simplified here.
// The last few heights, portal cuts and lane tapers are modelled grades.
const continuations={
  // 551304474 / 672167679 and 49187616 / 59146737
  peninsula:[
    [[-656,139],[-668,142.6],[-718.9,155.37],[-748,162.6],[-765,165.3],[-791.8,166.1]],
    [[-29,-500.6],[-75,-515.8],[-93,-521],[-113,-526.3],[-145,-529.2]]
  ],
  // 533423649 / 1036294237, 736597550 / 464522023
  south:[[[397,-535],[365,-610],[347,-639]],[[244,1205],[250,1220],[265,1244],[276,1255]]],
  // 1375313541 / 1375313540
  north:[null,[[-71.8,1321],[-71.1,1327],[-71.5,1339],[-74,1349],[-79,1362],[-90,1385]]],
  // 39874501 / 818780574, 1192534698 / 296969869
  crossing:[ [ [-450.3,-37],[-452.6,-54],[-454.5,-79] ],[[577,-212],[613,-223],[643,-231]] ],
  // 137432989 / 137406458 and 137432994 / 137405981
  arch:[[[-197,890.6],[-250,885],[-311,881]],[[343,928],[378,927],[420,926.7]]]
};

// Short approach pavements on elevated sections where the next usable
// natural ground can be far below the carriageway. Walk on the same curve
// as the rendered strip. These are game connections, not an access survey.
const shoulders={
  crossing:[[414,458,1],[414,450,-1]],
  north:[[843,923.15,-1],[931.8,934,-1]],
  peninsula:[[1,54,-1]],
  south:[[3,59,-1]]
};
function pavements(r,{box,beam,district},{concrete,steel}){
 for(const [from,to,side] of shoulders[r.id]||[]){
   const path=[];
   const steps=Math.ceil((to-from)/2.75);
   let prev;
   for(let j=0;j<=steps;j++){
     const d=from+(to-from)*j/steps;
     const off=side*(r.widthAt(d)*.5+.68);
     const {x,y,z,fx,fz}=r.sample(d,off);
     const post=[x+side*.55*fz,y+.44,z-side*.55*fx];
     const last=path.at(-1);
     path.push([x,y+.065,z]);
     if(last){
       const [a,h,b]=last,run=Math.hypot(a-x,b-z),dy=y+.065-h;
       box(Math.hypot(run,dy)+.087,.18,1.17,concrete,(a+x)*.5,h+dy*.5-.09,(b+z)*.5,
          Math.atan2(b-z,x-a)).rotateZ(Math.atan2(dy,run));
       beam(prev,post,.049,steel);
     }
     beam([post[0],y+.06,post[2]],post,.04,steel);
     prev=post;
   }
   district?.path(path,1.02,true);
 }
}

export function fringe(r,kit,build){
 pavements(r,kit,build);
 const {box,beam,mat}=kit;
 const {steel,concrete,gold,material,surface,sodium}=build;
 for(const [last,pts] of (continuations[r.id]||[]).entries()){
   if(r.id==='crossing'||r.id==='arch')continue;
   if(!pts)continue;
   const sign=last?1:-1,s=last?r.length:0,q=r.sample(s),w=r.widthAt(s)*.5;
   const path=[[q.x,q.y,q.z]];
   let prev=path[0];
   for(const [x,z] of pts){
     const [a,h,b]=prev,L=Math.hypot(x-a,z-b),n=Math.ceil(L/6.8);
     const height=Math.max(h-L*.052,Math.min(h+L*.052,terrainHeight(x,z)+.19));
     for(let i=1;i<=n;i++){
       const t=i/n;
       path.push([a+(x-a)*t,h+(height-h)*t,b+(z-b)*t]);
     }
     prev=path.at(-1);
   }
   const v=[],tex=[];
   let distance=0;
   for(let i=0;i<path.length;i++){
     const [x,y,z]=path[i];
     const a=path[Math.max(i-1,0)],b=path[Math.min(i+1,path.length-1)];
     const dx=b[0]-a[0],dz=b[2]-a[2],l=sign*(Math.hypot(dx,dz)||1);
     let fx=dx/l,fz=dz/l;
     if(!i){fx=q.fx;fz=q.fz;}
     const u=(off,h)=>[x+fz*off,y+h,z-fx*off];
     if(i){
       const run=Math.hypot(x-a[0],z-a[2]);
       distance+=run;
       box(run+.22,.305,2*w+.38,concrete,(x+a[0])*.5,(y+a[1])*.5-.15,(z+a[2])*.5,
           Math.atan2(a[2]-z,x-a[0])).rotateZ(Math.atan2(y-a[1],run));
       if(!(i%2)){
         const side=i%4?-1:1;
         beam(u(side*(w+.035),0),u(side*(w+.035),3),.074,steel);
         beam(u(side*(w+.035),3),u(side*(w-.59),3),.068,sodium);
         const ground=Math.min(y-.3,terrainHeight(x,z));
         if(y-ground>1.35)beam([x,ground-.47,z],[x,y-.17,z],.51,concrete);
       }
     }
     for(const k of [-1,1]){
       const off=w*k;
       v.push(...u(off,.026));tex.push(off,s+sign*distance,w);
       if(i){
         const j=6*(i-1)+(k===1?3:0);
         const prev=h=>[v[j],v[j+1]+h-.026,v[j+2]];
         beam(u(off,.17),prev(.17),.204,steel);
         beam(u(off,.304),prev(.304),.042,gold);
       }
     }
   }
   surface(v,tex,2,material,256);
 }
}

// Huanghuayuan has a box girder with haunches over the piers, rather
// than the cable stays of Qiansimen and Dongshuimen. Main spans ~250 m.
// Support positions and longitudinal grades are inferred from the banks.
export function huanghuayuan(r,kit,build){
 const {box,beam,mat,district}=kit;
 const {steel,concrete,sodium}=build;
 const rim=mat('#ffce88',{emissive:'#ffbc68',emissiveIntensity:1.26});
 const up=mat('#5d5162',{emissive:'#f29c55',emissiveIntensity:.19});
 const width=31*UNIT,edge=width*.5;
 const at=(d,o,h=0)=>{
   const q=r.sample(d,o);return [q.x,q.y+h,q.z];
 };
 const footing=huangPiers;
 huangGirders(r,kit);
 const brass=mat('#8a7760',{metalness:.47});
 const lower=mat('#302f39'),paint=mat('#aba399',{metalness:.32});
 const walks=[[],[]];
 for(let d=0;d<414;d+=4.5){
   const u=Math.min(d+4.5,414),m=(u+d)*.5;
   const p=r.sample(d),q=r.sample(u),yaw=Math.atan2(p.z-q.z,q.x-p.x);
   const tilt=Math.atan2(q.y-p.y,Math.hypot(q.x-p.x,q.z-p.z));
   const strut=(o,h,g,t,m)=>box(u-d+.055,t,g,m,...at((d+u)*.5,o,h),yaw).rotateZ(tilt);
   strut(0,-.186,width,.395,concrete);
   strut(0,.132,.213,.24,steel);
   strut(0,.266,.15,.041,rim);
   for(const side of [1,-1]){
     const drop=side*(edge-.51);
     strut(drop,-.584,.121,.143,lower);
     strut(drop,-.619,.112,.077,brass);
     beam(at(m,drop,-.334),at(m,drop,-.729),.059,steel);
     beam(at(m,drop-side*.441,-.371),at(m,drop,-.716),.052,steel);
     beam(at(m,drop-side*.115,-.726),at(m,drop+side*.118,-.726),.055,brass);
     if(mouth(m,r.sample(m),side)){
       // Painted taper instead of a guard rail through the slip road.
       strut(side*(edge-.73),-.041,1.45,.103,concrete);
       continue;
     }
     strut(side*(edge-.73),.016,1.45,.118,concrete);
     strut(side*(edge-.055),-.125,.14,.73,steel);
     strut(side*edge,-.16,.18,.068,rim);
     strut(side*(edge-.06),.49,.077,.081,rim);
     strut(side*(edge-.06),.324,.058,.071,steel);
     strut(side*3.995,.152,.16,.159,steel);
     strut(side*(edge-.06),.199,.035,.034,steel);
     strut(side*(edge-.063),.513,.063,.026,paint);
     for(let k=0;k<5;k++){
       const s=d+k*.9;
       beam(at(s,side*(edge-.06),.166),at(s,side*(edge-.06),.508),.054,steel);
     }
     walks[side===1?0:1].push(at(d,side*4.613,.076));
     if(d%13.5===0){
       const x=side*4.09;
       beam(at(d,x,.158),at(d,x,3.95),.081,steel);
       beam(at(d,x,3.23),at(d,x-side*.57,4.04),.067,steel);
       beam(at(d,x,3.949),at(d,x-side*1.18,4.092),.071,steel);
       beam(at(d,x-side*.76,3.958),at(d,x-side*1.19,4.001),.113,sodium);
     }
   }
 }
 for(const p of walks)district?.path(p,1.18,true);
 // The bearing table and the underside use the very same station and height.
 for(const d of footing){
   const {heading}=r.sample(d);
   for(const s of [1,-1]){
     const mid=beamAxis*s,[x,y,z]=at(d,mid);
     const top=y-girderDepth(d);
     kit.civil.section(x,z,heading,top-.128,top+.47,3.338,3.62,3.227,3.88,1);
     for(const dir of [-1,1]){
       const side=mid+dir*1.66;
       beam(at(d-1.74,side,top-y+.136),at(d+1.74,side,top-y+.136),.083,rim);
     }
     for(const off of [-.935,.935]){
       const [u,,v]=at(d+off,mid);
       kit.civil.column(u,v,heading,top-.235,2.813,.704,3.051,.844,true);
       kit.civil.bearing(u,v,heading,top-.074,2.684,.745,.176);
       const low=Math.max(1.34,kit.civil.soil(u,v)+.41);
       if(top<=low)continue;
       for(const edge of [-1,1]){
         const a=at(d+off,mid+1.397*edge),b=at(d+off,mid+1.46*edge);
         a[1]=low;b[1]=top-.382;
         beam(a,b,.094,up);
       }
     }
   }
 }

}

export function roadBoards(r,kit,at){
 const {beam,mat,box,panel}=kit;
 const upright=mat('#484b52'),frame=mat('#3c554f'),led=mat('#e5fbff',{emissive:'#beecff',emissiveIntensity:1.54});
 function board(s,dir,text,sub,width,bg='#12604e'){
   const w=r.widthAt(s)*.5,yaw=r.sample(s).heading+(dir>0?Math.PI:0);
   const h=r.id==='jianggai'&&s===501?2.081:2.81,off=dir*(r.id==='crossing'&&s===1414?5.024:w+.13),center=dir*w*.52;
   beam(at(s,off,.05),at(s,off,h+.58),.109,upright);
   beam(at(s,off,h+.47),at(s,center-dir*width*.54,h+.47),.086,upright);
   beam(at(s,off,h-.3),at(s,center,h+.46),.071,upright);
   box(width+.091,.928,.095,frame,...at(s,center,h),yaw);
   const [x,y,z]=at(s,center,h);
   panel(text,x+Math.sin(yaw)*.067,y,z+Math.cos(yaw)*.067,width,.846,{bg,angle:yaw,subtitle:sub});
   for(const k of [-1,1]){
     const c=center+k*width*.31;
     beam(at(s,c,h+.47),at(s-.32*dir,c,h+.47),.06,upright);
     box(.41,.051,.093,led,...at(s-.316*dir,c,h+.445),yaw);
   }
 }
 if(r.id==='crossing'){
   board(1057,1,'东水门 ↑　沧白路 ↗','DONGSHUIMEN       CANGBAI RD',3.94,'#185a83');
   board(1414,-1,'↖ 千厮门　陕西路 ↑','QIANSIMEN        SHAANXI RD',3.85,'#185a83');
   board(374,1,'江北城   ↗','JIANGBEICHENG',3.11);
   board(502,-1,'黄花园大桥   ↑','HUANGHUAYUAN BRIDGE',3.53);
   board(westJunction-30,1,'← 北滨二路   千厮门 ↑','BEIBIN 2ND RD     QIANSIMEN',4.28);
   board(westJunction+43,-1,'↑ 黄花园   北滨二路 →','HUANGHUAYUAN     BEIBIN 2ND RD',3.97);
 }else if(r.id==='qingyun'){
   board(129,1,'庆云路  ↗','QINGYUN RD',2.85,'#185a83');
   board(207,1,'重庆国金中心  ↑','CHONGQING  IFS',3.07,'#674037');
   board(395,-1,'重庆国金中心  ↗','CHONGQING  IFS',3.07,'#674037');
 }else if(r.id==='jianggai'){
   board(66,1,'江溉大道  ↑','JIANGGAI AVE',3.34,'#185a83');
   board(416,1,'溉澜溪站  ↑','GAILANXI   ·   9',3.66,'#7d3b32');
   board(501,1,'← 凤澜路　北滨二路 ↗','FENGLAN RD        BEIBIN 2ND RD',3.64,'#185a83');
   board(632,1,'北滨二路  ↑','BEIBIN 2ND RD',3.37);
   board(562,-1,'溉澜溪站  ↖','GAILANXI   ·   9',3.53,'#7d3b32');
 }else if(r.id==='xinhua'){
   board(218,1,'长江索道  ↗','YANGTZE CABLEWAY',2.63,'#694231');
   board(287,-1,'长江索道  ↖','YANGTZE CABLEWAY',2.63,'#694231');
 }else if(r.id==='cangbai'){
   board(78,1,'解放碑　↗','JIEFANGBEI',2.37,'#185a83');
 }else if(r.id==='minzu'){
   board(86,1,'↖ 千厮门　朝天门 ↑','QIANSIMEN      CHAOTIANMEN',3.42,'#185a83');
   board(108,1,'↑ 洪崖洞　棉花街 ↗','HONGYADONG     MIANHUA ST',3.13,'#185a83');
   board(44,1,'↖ 朝天门　打铜街 ↑','CHAOTIANMEN      DATONG ST',3.18,'#185a83');
 }else if(r.id==='longmen'){
   board(17,-1,'东水门大桥 ↑','DONGSHUIMEN BRIDGE',2.75,'#185a83');
 }else if(r.id==='tenglong'){
   board(45,-1,'朝天门大桥 ↑','CHAOTIANMEN BRIDGE',2.89,'#185a83');
 }else if(r.loop){
   board(248,1,'解放碑   ↗','JIEFANGBEI',2.59,'#315476');
   board(461,1,'步行街  →','PEDESTRIAN STREET',2.73,'#694231');
   board(577,1,'中华路  ↱','ZHONGHUA RD',2.41,'#315476');
 }else if(r.id==='north'){
   board(38,-1,'← 千厮门   黄花园 →','QIANSIMEN     HUANGHUAYUAN',3.45);
 }else if(r.id==='peninsula'){
   board(767,1,'朝天门 ↑    长滨路 ↗','CHAOTIANMEN      TUNNEL',3.716,'#185a83');
   board(1487,-1,'嘉滨路 ↑    长滨路 ↗','TUNNEL      CHANGBIN RD',3.786,'#185a83');
   board(514,1,'洪崖洞   朝天门 ↑','HONGYADONG     CHAOTIANMEN',3.61,'#593729');
   board(1150,-1,'朝天门   洪崖洞 ↑','CHAOTIANMEN     HONGYADONG',3.63,'#593729');
 }else if(r.id==='south'){
   board(467,1,'南滨路    弹子石 ↑','NANBIN RD     DANZISHI',3.15);
 }
}
