import {streetTrees} from './plantings.js';
import {kuixingLevel as h,kuixingLane as lane,garageGrade} from './linjiang.js';
import {parkingBays,skyBridges,southEdge,northEdge,towers,kLift} from './kuixing-route.js';
import {kuixingSkin} from './kuixing-skin.js';
import {waterfrontRecords} from './waterfront-model.js';

export function buildKuixing({mat,box,put,district,beam,panel}){
 const skin=kuixingSkin(put);
 const red=mat('#ae3722'),jade=mat('#216762'),teal=mat('#254544'),pine=mat('#2c4534');
 const stone=mat('#cec4ab'),iron=mat('#343a44'),brick=mat('#994531'),dark=mat('#251f22');
 const silver=mat('#868c90',{specular:'#505050',shininess:66}),brass=mat('#b3854c'),tan=mat('#91765c');
 const lamp=mat('#fcd790',{emissive:'#ffad47',emissiveIntensity:1.33});
 const glow=mat('#ffc55f',{emissive:'#ffaf54',emissiveIntensity:.68});
 const lantern=mat('#db341e',{emissive:'#ff3114',emissiveIntensity:.74});
 const line=mat('#b3d5d4',{emissive:'#a6ebff',emissiveIntensity:.86});
 const concrete=mat('#82796d'),wood=mat('#513327');
 const plan=id=>waterfrontRecords.get(String(id)).rings[0];
 skin.paving(plan(1504446988),h);skin.paving(plan(809713490),h);
 // Gate to Linjiangmen, the one small wedge sloping into the upper kerb.
 const approach=[[-197.03,-85.06],[-190,-90.8],[-188.25,-100.76],[-175.05,-99.61],[-173.2,-91],[-166,-84.7]];
 skin.paving(approach,h-.002);district.terrain(approach,h);
 district.path([[-182.13,h+.026,-101.7],[-182.12,h,-99.4],[-182.12,h,-82]],6.52,true);
 skin.patch(0,1,1,(a,b)=>{
    const x=-188.1+12.31*a,z=-99.95+(x+182)*.086-1.47*b;
    return [x,h+(.065-.063*a)*b-.001,z,x+183,z+67];
 });
 function wall(x,z,w,d,y0,y1,m){
   box(w,y1-y0,d,m,x,(y1+y0)*.5,z);
   district.block(x,z,w,d,y0,y1);
 }
 function trim(a,b,H,width,thick=.052,c=stone){
   const dx=b[0]-a[0],dz=b[1]-a[1];
   box(Math.hypot(dx,dz)+.009,thick,width,c,(a[0]+b[0])*.5,H,(a[1]+b[1])*.5,Math.atan2(-dz,dx));
 }
 function fence(x,z,x1,z1,base=h){
   const a=[x,z],b=[x1,z1];
   const n=Math.max(1,Math.round(Math.hypot(x1-x,z1-z)/.912));
   const span=Math.hypot(x1-x,z1-z),ux=(z1-z)*.042/span,uz=(x-x1)*.042/span;
   district.polygon([[[x+ux,z+uz],[x1+ux,z1+uz],[x1-ux,z1-uz],[x-ux,z-uz]]],base-.136,base+.426);
   trim(a,b,base-.076,.16,.22,concrete);
   trim(a,b,base+.065,.11,.105);
   trim(a,b,base+.342,.073,.05);
   trim(a,b,base+.224,.05,.163);
   trim(a,b,base-.124,.181,.026,glow);
   for(let i=0;i<=n;i++){
     const u=x+(x1-x)*i/n,v=z+(z1-z)*i/n;
     box(.096,.409,.096,stone,u,base+.204,v);
     box(.117,.057,.117,stone,u,base+.412,v);
     if(i%4===0)box(.074,.053,.074,lamp,u,base+.458,v);
   }
 }
 for(const [x,x1] of [[-196.924,towers[0]-.739],[towers[0]+.739,towers[1]-.739],[towers[1]+.739,-167.946]]){
   fence(x,southEdge(x)-.074,x1,southEdge(x1)-.074);
   const s=Math.max(x,-195.25),t=Math.min(x1,-172.435);
   if(s< -184.1)fence(s,northEdge(s)+.054,Math.min(t,-184.02),northEdge(Math.min(t,-184.02))+.054);
   if(t> -182.1)fence(Math.max(s,-182.14),northEdge(Math.max(s,-182.14))+.054,t,northEdge(t)+.054);
 }
 for(const [x,z,x1,z1] of [
   [-196.92,-46.19,-196.61,-66.64],[-196.61,-66.64,-199.21,-66.75],[-199.21,-66.75,-199.15,-70.92],
   [-199.15,-74.03,-199.11,-77.09],[-167.93,-45.82,-167.61,-66.72],[-167.61,-66.72,-165.61,-66.66],
   [-165.61,-66.66,-165.43,-76.34],[-165.43,-76.34,-164.16,-76.33],[-164.16,-76.33,-164.02,-84.69],
   [-172.53,-37.76,-172.53,-36.1],[-195.12,-38.19,-195.12,-36.13]
 ])fence(x,z,x1,z1);
 // Each chord supplies the walking grade, the visible paving, the
 // perforated guard and the cables. There is no flat invisible walkway.
 for(const span of skyBridges){
   district.path(span,1.423,true);
   const x=span[0][0],start=span[0][2],depth=span.at(-1)[2]-start;
   const count=span.length-1;
   const p=(t,d=0,lift=0)=>{
     const [,y,z]=span[Math.round(t*count)];
     return [x+d,y+lift,z];
   };
   skin.patch(1,count,1,(t,s)=>[...p(t,(2*s-1)*.741),t*depth,(2*s-1)*.741]);
   for(const sign of [-1,1]){
     const d=sign*.721;
     const crown=t=>.377-.038*Math.cos(t*Math.PI*4);
     skin.patch(2,count,1,(t,s)=>[...p(t,d,.039+s*(crown(t)-.124)),t*depth,s*.31]);
     district.block(x+d,start+depth/2,.063,depth,h-.058,h+.637);
     for(let i=0;i<=count;i++){
       const t=i/count,u=(i-1)/count;
       const cable=t=>.422+.694*Math.pow(Math.abs(2*t-1),2);
       beam(p(t,d,-.162),p(t,d,crown(t)),.036,silver);
       if(!i||i===count){
         beam(p(t,d,-.181),p(t,d,cable(t)+.073),.079,iron);
         box(.085,.069,.085,lamp,...p(t,d,cable(t)+.061));
       }else beam(p(t,d,crown(t)),p(t,d,cable(t)),.012,silver);
       if(!i)continue;
       const connect=(ha,hb,width,material,off=0)=>beam(p(t,d+off,ha),p(u,d+off,hb),width,material);
       connect(-.119,-.119,.121,iron);
       connect(.042,.042,.041,silver);
       connect(crown(t),crown(u),.042,silver);
       connect(crown(t)-.037,crown(u)-.037,.016,lamp);
       connect(cable(t),cable(u),.029,silver);
       connect(-.091,-.091,.031,line,sign*.062);
     }
   }
   for(let i=1;i<=count;i++){
     const a=span[i-1],b=span[i],pitch=Math.atan2(b[1]-a[1],b[2]-a[2]);
     box(1.472,.115,Math.hypot(b[1]-a[1],b[2]-a[2])+.013,iron,x,(a[1]+b[1])*.5-.072,(a[2]+b[2])*.5).rotateX(-pitch);
     box(1.556,.089,.073,silver,x,b[1]-.159,b[2]);
   }
 }


 // A timber pavilion and the long street gateway. Each roof is a set
 // of ruled, swept surfaces. The same corner positions feed the ridge
 // tiles, the gilded tips and the painted brackets below the eaves.
 function roof(x,z,y,rx,rz,rise,n){
   const r=angle=>[rx*Math.cos(angle),rz*Math.sin(angle)];
   for(let k=0;k<n;k++){
     const a=r((k-.5)*Math.PI*2/n),b=r((k+.5)*Math.PI*2/n);
     const len=Math.hypot(a[0]-b[0],a[1]-b[1]);
     const slope=Math.hypot((a[0]+b[0])*.5,(a[1]+b[1])*.5,rise);
     const end=n===4?.19:.361;
     function e(u,t,d=0){
       const lift=end*Math.pow(Math.abs(u*2-1),3.65)*(1-t)**2;
       const ear=1+lift*.136,scale=(1-t)*ear;
       const q=(a[0]+(b[0]-a[0])*u);
       return [x+q*(scale+(n===4?.546*t:0)),y+rise*t*(.36+.64*t)+lift+d,z+(a[1]+(b[1]-a[1])*u)*scale];
     }
     skin.patch(3,10,5,(u,t)=>[...e(u,t),u*len,t*slope]);
     const links=(a,b,r,m)=>beam(a,b,r,m);
     for(let i=1;i<=10;i++){
       const l=(i-1)*.1,u=i*.1;
       links(e(l,0,.013),e(u,0,.013),.104,tan);
       links(e(l,0,-.068),e(u,0,-.068),.092,teal);
       links(e(l,0,-.008),e(u,0,-.008),.033,lamp);
       if(i%2)links(e(l,.012,-.113),e(l,.37,-.439),.082,red);
     }
     for(let i=1;i<=5;i++){
       const a=(i-1)/5,b=i/5;
       links(e(0,a,.053),e(0,b,.053),.13,red);
       links(e(0,a,.118),e(0,b,.118),.051,glow);
     }
     const f=e(0,0,.079),q=[f[0]+a[0]*.072,f[1]+.113,f[2]+a[1]*.072];
     links(f,q,.089,tan);
     links(q,[q[0]+a[0]*.017,q[1]+.161,q[2]+a[1]*.017],.067,brass);
   }
   if(n===4){
     box(rx*.97,.127,.178,red,x,y+rise+.068,z);
     box(rx*.99,.053,.161,glow,x,y+rise+.151,z);
   }else{
     box(.39,.261,.39,brass,x,y+rise+.092,z);
     box(.208,.181,.208,lamp,x,y+rise+.273,z);
     box(.097,.57,.097,brass,x,y+rise+.571,z);
   }
 }
 function silk(x,y,z){
   box(.014,.205,.014,iron,x,y-.10,z);
   for(const a of [0,Math.PI/4])box(.206,.238,.207,lantern,x,y-.263,z,a);
   for(const s of [-1,1]){
     box(.147,.051,.147,brass,x,y-.26+s*.132,z);
     box(.207,.024,.21,glow,x,y-.26+s*.093,z,Math.PI*.25);
   }
   box(.028,.164,.028,red,x,y-.49,z);
 }
 function pillar(x,z,y,height,passable){
   for(const yaw of [0,.7854])box(.151,height,.151,red,x,y+height*.5,z,yaw);
   for(const [dy,w,t,m] of [[.088,.291,.179,concrete],[.189,.226,.082,stone],[.269,.189,.025,brass],
       [height-.44,.186,.044,glow],[height-.31,.225,.114,jade],[height-.166,.355,.133,red],[height-.067,.415,.101,jade]])
     box(w,t,w,m,x,y+dy,z);
   if(!passable)district.block(x,z,.327,.327,y-.12,y+height);
 }
 const px=-183.184,pz=-54.55;
 function pavilion(y,r,n,level){
   const up=level?1.268:1.911;
   const xy=(i,b=1)=>[px+b*r*Math.cos((i-.5)*Math.PI*.25),pz+b*r*Math.sin((i-.5)*Math.PI*.25)];
   for(let i=0;i<8;i++){
     const a=xy(i),b=xy(i+1);
     pillar(a[0],a[1],y,up,level>0);
     for(const [dy,w,d,c] of [[.12,.256,.198,jade],[.258,.174,.049,glow],[.303,.195,.047,wood],[.03,.293,.116,red]])
       trim(a,b,y+up-dy,w,d,c);
     if(level){
       trim(a,b,y+.442,.161,.821,red);
       trim(a,b,y+.448,.191,.61,dark);
       trim(a,b,y+.357,.205,.337,lamp);
       for(let j=0;j<8;j++)box(.038,.704,.046,wood,a[0]+(b[0]-a[0])*j/8,y+.426,a[1]+(b[1]-a[1])*j/8);
     }else{
       const [tx,tz]=xy(i,1.19);
       silk(tx,y+up-.036,tz);
       for(const delta of [-.245,.245]){
         const [ux,uz]=xy(i+delta,1.239);
         beam([a[0],y+up-.406,a[1]],[ux,y+up-.073,uz],.073,jade);
       }
     }
     if(!level&&(i===2||i===6)){
       const dz=i===2?1:-1;
       panel('魁 星 楼',px,y+up-.343,pz+dz*(r*.924+.168),1.861,.512,
          {bg:'#1b3c3c',fg:'#ffdd9b',angle:i===2?0:Math.PI});
     }
   }
   box(r*1.852,.111,r*1.852,wood,px,y+up-.04,pz);
   box(r*1.42,.043,r*1.42,jade,px,y+up-.106,pz,.7854);
   box(.369,.059,.369,glow,px,y+up-.163,pz);
   roof(px,pz,y+up+.116,n,n,level?1.452:1.278,8);
 }
 pavilion(h,2.788,4.146,0);pavilion(h+2.639,1.684,2.963,1);

 const gate=-182.1;
 for(const d of [-3.989,-1.84,1.84,3.989]){
    for(const z of [-89.47,-88.307])pillar(gate+d,z,h,1.778,false);
    box(.298,.205,1.865,jade,gate+d,h+1.651,-88.91);
    silk(gate+d*.91,h+1.617,-89.921);
 }
 for(const z of [-89.48,-88.31]){
    box(8.83,.235,.226,teal,gate,h+1.576,z);
    box(8.99,.063,.257,glow,gate,h+1.479,z);
    for(const d of [-2.87,2.87])box(2.26,.18,.163,red,gate+d,h+1.357,z);
    const s=z< -89?-1:1;
    panel('魁星楼广场',gate,h+1.416,z+s*.152,2.841,.524,{bg:'#1f3934',angle:s<0?Math.PI:0});
 }
 roof(gate,-88.9,h+1.822,6.74,1.967,.629,4);

 function shrub(x,y,z,r){
   streetTrees.push({x,y,z,rx:r,ry:r*.744,rz:r*.914});
 }
 function garden(x,z,tall,w,d){
   wall(x,z,w,d,h-.094,h+.219,concrete);
   box(w+.048,.084,d+.048,stone,x,h+.229,z);
   box(w-.14,.04,d-.144,dark,x,h+.271,z);
   box(.132,tall,.129,wood,x,h+tall*.5,z);
   for(let i=0;i<5;i++){
     const a=i*2.514+z,dx=Math.cos(a)*tall*.311,dz=Math.sin(a)*tall*.277;
     const ty=h+tall*(.847+i*.069);
     beam([x,h+.58*tall,z],[x+dx,ty,z+dz],.072,wood);
     shrub(x+dx,ty,z+dz,tall*(.47+Math.cos(a)*.106));
   }
   for(let j=0;j<6;j++)shrub(x+w*.31*(j%2?1:-1),h+.416,z+d*.32*(Math.floor(j*.5)-1),.289+d*.074);
   for(const s of [-1,1])box(.081,.039,d*.874,lamp,x+s*w*.5,h+.145,z);
 }
 for(const [x,z] of [[-194.71,-52.18],[-170.55,-52.13],[-193.77,-62.6],[-170.42,-62.6],
                    [-195.82,-70.03],[-168.49,-70.22],[-194.99,-79.617],[-168.398,-79.3],
                    [-188.51,-83.13],[-176.16,-83.13],[-186.553,-94.85],[-177.74,-94.1]])
    garden(x,z,2.1+.48*Math.cos(x*1.137),1.347,2.78);
 for(const x of [-191.33,-172.94])for(let i=0;i<3;i++){
   const z=-81.27+i*6.394;
   wall(x,z,.122,.122,h-.12,h+1.329,iron);
   box(.274,.121,.274,brass,x,h+.093,z);
   box(.244,.304,.244,lamp,x,h+1.453,z);
   box(.331,.077,.331,iron,x,h+1.647,z);
 }

 // Tile the lower court up to the two kerbs. The road itself, side
 // lamps and moving traffic are rendered from the OSM one-way lane.
 const floor=lane+.121;
 // Junction flares at the two driveway mouths. The secondary sampler
 // begins inside the main road but a turning front wheel cuts the corner.
 for(const x of [-231.047,-159.727]){
   district.path([[x-1.07,5.998,-18.153],[x+1.07,5.998,-18.153]],1.81,true);
 }
 const apron=[[-198,-46.49],[-198,-38.1],[-166,-37.41],[-166,-45.91]];
 skin.paving(apron,lane+.031,-1);
 function walk(x,z,x1,z1,w,y){
    const dx=x1-x,dz=z1-z,l=Math.hypot(dx,dz),a=dz/l*w*.5,b=-dx/l*w*.5;
    const ring=[[x+a,z+b],[x1+a,z1+b],[x1-a,z1-b],[x-a,z-b]];
    skin.paving(ring,y,-1);
    trim([x+a,z+b],[x1+a,z1+b],y-.094,.107,.184,concrete);
    trim([x-a,z-b],[x1-a,z1-b],y-.094,.107,.184,concrete);
    district.path([[x,y,z],[x1,y,z1]],w,true);
 }
 walk(-197.07,-45.214,-167.681,-44.708,1.65,floor);
 walk(-199.59,-38.706,-166.98,-38.033,1.021,kLift.low);
 for(const {x,z,yaw} of parkingBays)for(const sign of [-1,1]){
   box(.2,.012,.026,stone,x+sign*.886,lane+.047,z+.348,yaw);
   box(.2,.012,.026,stone,x+sign*.886,lane+.047,z-.348,yaw);
   box(.022,.012,.687,stone,x+sign*.978,lane+.047,z,yaw);
 }
 const lettering=['江岸茶社','小面 · 抄手','渝中便利店','老火锅','临江印务','山城酸辣粉','江畔旅舍','山城豆花'];
 for(let j=0;j<8;j++){
   const x=-195.02+j*3.635,z=southEdge(x);
   const bg=['#24323a','#a33f28','#215154','#8f3021'][j%4];
   box(3.65,1.249,.092,iron,x,floor+.555,z+.071,-.015);
   for(let i=0;i<6;i++){
     const s=x-1.487+i*.594,d=southEdge(s);
     box(.537,.802,.043,i%3===1?teal:dark,s,floor+.448,d+.154);
     if(i===1||i===4){
        for(let n=0;n<3;n++)box(.46,.041,.034,n===0?glow:tan,s,floor+.209+n*.176,d+.182);
     }else if(i===2||i===3)box(.031,.225,.032,brass,s+(i===2?.213:-.213),floor+.444,d+.184);
     else box(.417,.156,.034,i===5?red:wood,s,floor+.491,d+.187);
   }
   panel(lettering[j],x,floor+1.06,z+.218,3.285,.369,{bg,fg:j%2?'#ffe4ad':'#f6eed7',angle:-.015});
   box(3.629,.142,.624,j%2?red:jade,x,floor+1.36,z+.243,-.015).rotateX(.141);
   box(3.082,.028,.045,lamp,x,floor+1.255,z+.381,-.015);
   const u=x-1.709;
   box(.098,1.276,.241,concrete,u,floor+.64,southEdge(u)+.146);
   silk(u+.176,floor+1.193,southEdge(u)+.416);
   // Service risers, service access balconies and the cooling plant.
   for(const v of [u-.034,u+.065])box(.068,20.39,.079,silver,v,17.91,southEdge(v)+.101);
   for(let k=3;k<22;k+=4){
     const dy=lane+.067+k*(h-lane-.08)/22;
     box(3.659,.102,.349,iron,x,dy,z+.126,-.015);
     box(3.661,.043,.066,silver,x,dy+.266,z+.276,-.015);
     for(let s=-1;s<=1;s++)box(.042,.222,.03,iron,x+1.74*s,dy+.147,z+.266+s*.026);
     box(.414,.233,.206,stone,x-1.445,dy+.138,z+.16);
     box(.156,.129,.026,iron,x-1.373,dy+.141,z+.267);
   }
 }
 for(let i=0;i<11;i++){
   const x=-199.18+i*3.075,z=northEdge(x);
   box(.187,23.413,.112,stone,x,17.81,z-.033);
   for(let k=0;k<3;k++){
     const y=lane+4.38+k*6.35;
     box(3.063,.125,.273,tan,x+1.532,y,z-.046,-.022);
     box(2.91,.027,.053,glow,x+1.51,y-.066,z-.119,-.022);
   }
 }
 for(const x of [-199.33,-195.93,-192.64,-189.53,-178.11,-174.96,-171.83,-168.64]){
   const z=northEdge(x);
   box(3.23,1.501,.108,concrete,x,lane+.72,z-.05,-.022);
   box(2.879,.809,.07,iron,x,lane+.517,z-.152,-.022);
   for(let k=0;k<9;k++)box(2.872,.036,.041,silver,x,lane+.158+.09*k,z-.191,-.022);
   box(3.265,.153,.419,brick,x,lane+1.491,z-.071,-.022);
   box(2.448,.034,.056,line,x,lane+1.392,z-.242,-.022);
 }
 // The raised western drive (831047035) crosses the slope down to the
 // parking entrance (831047036); it must not place a pier in that drive.
 box(9.942,.418,2.731,concrete,-204.17,h-.234,-72.558);
 for(const z of [-73.887,-71.229]){
    box(9.942,.151,.16,stone,-204.17,h+.079,z);
    box(9.961,.076,.092,iron,-204.17,h+.362,z);
    for(let i=1;i<14;i++)box(.066,.322,.063,iron,-199.14-i*.711,h+.176,z);
    box(9.971,.058,.043,glow,-204.17,h-.297,z+.091);
 }
 for(const x of [-203.53,-199.94]){
    wall(x,-67.25,.262,26.5,7.1,h-.185,concrete);
    box(.244,18.871,.176,teal,x,17.26,-53.94);
    for(let j=0;j<4;j++){
       const z=-56.04-j*5.488;
       box(.062,.163,4.14,glow,x+(x< -201?1:-1)*.145,garageGrade(z)+.351,z).rotateX(.076);
    }
 }
 box(3.77,16.97,26.4,concrete,-201.733,20.94,-67.266);
 box(3.84,.372,25.876,iron,-201.733,12.39,-67.188);
 for(let j=0;j<5;j++)box(1.62,.11,.12,line,-201.733,12.193,-54.67-j*5.39);
 box(3.5,4.78,.224,iron,-201.72,10.56,-80.041);
 panel('P　魁星楼停车场',-201.731,12.776,-54.024,3.622,.481,{bg:'#1c4a56',fg:'#e6f5fa'});
 // Stepped lower support for the approach driveway.
 for(const x of [-205.23,-198.403]){
   wall(x,-50.46,2.871,13.11,6.097,12.99,concrete);
   const k=x< -201.5?-1:1;
   for(let i=0;i<4;i++){
     box(2.912,.131,13.24,stone,x,6.71+i*1.761,-50.45);
     box(.121,.062,12.628,glow,x-k*1.468,6.636+i*1.761,-50.38);
   }
   for(let i=0;i<5;i++)shrub(x-k*.45,13.12,-44.72-i*2.9,1.524);
   box(1.983,1.524,.13,iron,x,7.13,-43.855);
   for(let j=0;j<5;j++)box(1.68,.113,.084,silver,x,6.62+j*.26,-43.748);
 }
 // Lighting and the inset front to the upper gallery of the towers.
 for(const x of [-193.12,-189.87,-186.62,-179.93,-176.68,-173.82]){
   const z=-35.264+(x+183.1)*.019;
   box(3.211,1.41,.287,iron,x,h+.701,z,-.017);
   for(let j=0;j<5;j++){
     const tx=x-1.172+j*.577;
     box(.51,.823,.034,j===2?teal:dark,tx,h+.51,z-.192+(tx-x)*.02);
     if(j===2)box(.04,.24,.064,brass,tx-.17,h+.426,z-.217);
     box(.53,.129,.087,glow,tx,h+1.066,z-.162+(tx-x)*.02);
   }
   box(3.262,.117,.92,tan,x,h+1.387,z-.284,-.017);
   box(3.144,.032,.038,lamp,x,h+1.318,z-.713,-.017);
   wall(x-1.534,z-.127,.115,.194,h,h+1.363,brick);
 }
 const {x:lx,z:lz,low}=kLift;
 for(const s of [-1,1]){
   const x=lx+s*.68;
   for(const z of [lz-.558,lz+.565]){
     box(.078,h-low+1.39,.076,iron,x,(h+low+1.39)/2,z);
     box(.022,h-low+1.36,.032,line,x,(h+low+1.36)/2,z-.043);
     district.block(x,z,.072,.072,low-.1,h+1.37);
   }
   for(let i=0;i<22;i++){
     const y=low+(h-low)*i/22;
     beam([x,y,lz-.555],[x,y,lz+.551],.056,silver);
   }
 }
 for(const [y,label] of [[low,'观景梯　↑　魁星楼'],[h,'观景梯　↓　嘉滨路']]){
   box(1.947,.131,2.171,iron,lx,y-.066,lz+.222);
   box(1.589,.13,1.384,teal,lx,y+1.273,lz);
   box(1.478,.033,.053,lamp,lx,y+1.189,lz-.596);
   panel(label,lx,y+1.086,lz-.659,1.267,.242,{bg:'#225458',fg:'#fff4cd',angle:Math.PI});
   district.path([[lx,y,lz-.136],[lx,y,lz+1.729]],1.834,true);
   for(const s of [-1,1])box(.031,.139,.049,lamp,lx+s*.679,y+.397,lz-.631);
 }
 district.transfer(kLift);
 skin.finish();
}
