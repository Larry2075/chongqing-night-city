import * as T from 'three';
import {northEdges,northTurn,walkway} from './ramp-layout.js';
import {eastApproach} from './danzishi.js';
import {day} from './sun.js';
import {riverwalks,archDeck,eastFork,eastJoint,eastPiers,approachLegs,bridgeZ} from './river-route.js';
import {cableClamp,staySleeves,strandCores} from './bridge-details.js';
import {stayPlan} from './twin-plan.js';
import {jinshamen} from './jinshamen.js';
import {approaches,longmenJoint,qianJoint} from './bridge-aprons.js';
import {spindles} from './spindle.js';
import {panels,trussDeck,trussSeats,qianWeb} from './twin-truss.js';
import {dongLandings,splitEnd} from './dong-merge.js';
import {dongStart} from './scenic-roads.js';
import {archRibs} from './arch-ribs.js';
import {archSupports} from './arch-support.js';
import {archPiers,archHalf as half,trussNodes,upperTie} from './arch-plan.js';

// A single cut-out web fills the physical gaps between posts. At a distance
// the subpixel balusters fade, leaving the cap rails to define the silhouette.
function balustrade(put){
 const vertices=[],uv=[],ix=[];
 function web(p,q,lo,hi){
   const n=vertices.length/3,l=Math.hypot(q[0]-p[0],q[2]-p[2]);
   for(const a of [p,q])for(const h of [lo,hi])vertices.push(a[0],a[1]+h,a[2]);
   uv.push(0,0,0,1,l,0,l,1);
   ix.push(n,n+1,n+2,n+1,n+2,n+3);
 }
 function flush(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
   const m=new T.ShaderMaterial({uniforms:{day},side:T.DoubleSide,
     vertexShader:`varying vec2 fence;
       void main(){fence=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`uniform float day; varying vec2 fence;
       void main(){
         vec2 uv=fence*vec2(13.5,1.);
         float w=fwidth(uv.x);
         float bar=abs(fract(uv.x)-.5);
         if(w>.96||bar>.093*(1.-smoothstep(.29,.96,w)))discard;
         vec3 steel=mix(vec3(.18,.244,.267),vec3(.62,.638,.644),smoothstep(.027,.29,bar));
         steel+=vec3(.21,.148,.086)*smoothstep(.46,1.,uv.y);
         gl_FragColor=vec4(steel*mix(.196,.96,day),1.);
       }`});
   const mesh=put(new T.Mesh(g,m),0,0,0);
   mesh.userData.noMerge=true;mesh.userData.noReflection=true;
 }
 return {web,flush};
}
function shop(kit){
 const {box,beam,mat,put}=kit;
 const red=mat('#bd3d2f',{name:'bridgeEnamel',metalness:.49,roughness:.37,emissive:'#f7341c',emissiveIntensity:.279});
 const vermilion=mat('#d24a33',{name:'bridgeEnamel',metalness:.45,roughness:.4,emissive:'#ec3a18',emissiveIntensity:.48});
 const dark=mat('#75221d',{name:'bridgeEnamel',metalness:.56,roughness:.36});
 const steel=mat('#5b6167',{roughness:.32,metalness:.78});
 const zinc=mat('#abb3b5',{roughness:.31,metalness:.66});
 const copper=mat('#a96e40',{roughness:.42,metalness:.57});
 const plate=mat('#3e444a'),grit=mat('#888780'),trim=mat('#d3cac0');
 const stone=mat('#606068'),tread=mat('#282e34'),seal=mat('#181d23');
 const reflector=mat('#ffbd48',{emissive:'#ff9a22',emissiveIntensity:.434});
 const filament=mat('#ffc07d',{emissive:'#ff9e4e',emissiveIntensity:1.63});
 const ruby=mat('#e55031',{emissive:'#ff3720',emissiveIntensity:1.57});
 const lamp=mat('#fff1df',{emissive:'#ffd79a',emissiveIntensity:2.89});
 const {web,flush}=balustrade(put);
 // Section axes stay upright even on the gentle gradient of the arch.
 function run(a,b,w,h,m,lap=.014){
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dz);
   const piece=box(Math.hypot(l,dy)+lap,h,w,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,Math.atan2(-dz,dx));
   if(dy)piece.rotateZ(Math.atan2(dy,l));
 }
 function fence(pt,a,b,side,edge,raise,light,posts=3){
   const at=(s,h,w=0)=>pt(s,side*(edge+w),h+raise);
   run(at(a,.049),at(b,.049),.123,.115,red);
   run(at(a,.171),at(b,.171),.037,.037,steel);
   run(at(a,.437),at(b,.437),.049,.045,zinc);
   run(at(a,.465),at(b,.465),.054,.022,copper);
   run(at(a,-.245,.086),at(b,-.245,.086),.096,.29,dark);
   run(at(a,-.119,.119),at(b,-.119,.119),.052,.059,filament);
   run(at(a,-.391,.119),at(b,-.391,.119),.052,.054,ruby);
   web(at(a,0),at(b,0),.101,.427);
   for(let j=0;j<posts;j++){
     const k=a+(b-a)*j/posts;
     beam(at(k,.084),at(k,.46),.039,zinc);
     beam(at(k,.091,-.087),at(k,.311),.026,steel);
   }
   if(!light)return;
   const p=a+(b-a)*.5;
   beam(at(p,.07),at(p,.35),.15,dark);
   beam(at(p,.24),at(p,3.15),.063,steel);
   beam(at(p,2.59),at(p,3.096,-.546),.041,zinc);
   beam(at(p,3.04),at(p,3.17,-1.15),.063,steel);
   beam(at(p,3.178,-.891),at(p,3.206,-1.31),.126,steel);
   beam(at(p,3.116,-.93),at(p,3.152,-1.31),.086,lamp);
   beam(at(p,.56),at(p,.654),.075,filament);
   // Foot collar, access lid and a narrow clamp behind the luminaire.
   const collar=(y,d,w,h,m,off=0)=>run(at(p-d,y,off),at(p+d,y,off),w,h,m);
   collar(.063,.097,.193,.036,plate);
   collar(.349,.084,.164,.022,steel);
   collar(.203,.057,.023,.16,plate,-.077);
   collar(.207,.047,.018,.137,dark,-.091);
   collar(3.062,.051,.101,.13,plate);
   collar(.541,.042,.081,.023,plate);
 }
 function kerb(pt,s,angle,side,arch,marker){
   const height=arch?.139:.09,offset=arch?4.389:2.6;
   const at=(x,o,y)=>pt(x,side*o,y);
   box(.014,arch?.207:.12,.138,stone,...at(s,offset+.066,arch?.116:.07),angle);
   if(!marker)return;
   // Recessed reflector in a galvanized housing. The backing is
   // embedded in the kerb so even the steep approach has no air gap.
   box(.188,.088,.034,plate,...at(s,offset-.009,height),angle);
   box(.128,.046,.019,reflector,...at(s,offset-.031,height+.004),angle);
 }
 function joint(pt,s,w){
   for(const d of [-.085,0,.085])run(pt(s+d,-w,.049),pt(s+d,w,.049),d?.05:.073,.008,d?steel:seal);
 }
 return {red,vermilion,dark,steel,zinc,copper,plate,grit,trim,stone,tread,seal,filament,ruby,lamp,reflector,run,fence,kerb,joint,flush};
}

// Sweep an outboard pedestrian gallery past the Jiangbei merges and
// return it over the dropped ramp. The plan comes from the surveyed road
// axes. The side brackets and the walk layout are a playable reconstruction.
function northGallery(kit,t,p,side,angle,y){
 const {fence,run,grit,steel,copper,trim,red,filament,stone,plate}=t;
 const {civil,beam,district}=kit;
 const outer=(s,o,h)=>p(s,o+side*northTurn(s),h);
 const at=(s,o,h)=>outer(s,side*o,h);
 const stops=northEdges;
 const path=stops.map(s=>walkway(s,side));
 district.path(path,1.094,true);
 for(let i=1;i<stops.length;i++){
   const a=stops[i-1],b=stops[i];
   run(at(a,0,-.032),at(b,0,-.032),1.111,.212,grit,.245);
   run(at(a,-.154,.079),at(b,-.154,.079),.104,.015,copper,.04);
   run(at(a,-.524,.113),at(b,-.524,.113),.072,.157,trim,.032);
   run(at(a,0,-.175),at(b,0,-.175),.876,.108,red,.12);
   run(at(a,0,-.255),at(b,0,-.255),.472,.162,steel,.098);
   run(at(a,0,-.35),at(b,0,-.35),.68,.051,red,.106);
   fence(outer,a,b,side,.523,.074,i%3===2,4);
   if(a>=220&&b<285){
     for(const h of [.268,.471])run(at(a,-.497,h),at(b,-.497,h),.036,.042,h>.3?copper:steel,.032);
     for(let j=0;j<4;j++){
       const s=a+j*(b-a)*.25;
       beam(at(s,-.497,.16),at(s,-.497,.464),.036,steel);
     }
   }
   if(a<232){
     // The taper plate is below both asphalt surfaces and sits across the
     // exterior flanges. It closes the narrow V where the deck divides.
     const o=(northTurn(a)+northTurn(b))*.5;
     const w=Math.max(.12,o-3.052);
     run(p(a,side*(2.63+w*.5),-.105),p(b,side*(2.63+w*.5),-.105),w+.55,.288,plate,.171);
     beam(p(a,side*3.238,-.354),at(a,.39,-.181),.123,red,.166);
     if(a>=208)beam(p(a,side*2.625,-4.5),at(a,.318,-.297),.121,red);
     if(a>202){
       const k=side*(2.67+.142*(a-202));
       run(p(a,k,.046),p(b,k+side*.191,.046),.032,.012,trim);
     }
   }
   if(a>=267)beam(p(a,side*3.135,-.381),at(a,0,-.192),.13,red);
   if(i%2===0)beam(at(a,-.521,.073),at(a,.521,.073),.021,stone);
   run(at(a,.525,-.039),at(b,.525,-.039),.048,.052,filament);
 }
 for(const s of [226,238,256,267]){
   const [x,,z]=at(s,0,0);
   civil.table(x,z,angle,y-.364,1.18,[0]);
 }
}
// The upper carriageway and metro trough are separate solids. Lateral
// cross-girders pick up both tracks. The braces land at the panel nodes.
export function cableBridges(kit){
 const {put,box,mat,beam}=kit, galleryKit=shop(kit),towers=[],studs=[];
 const {run,plate,trim,grit,copper,stone,filament,fence,flush,joint}=galleryKit;
 for(const east of [false,true]){
   const plan=stayPlan(east);
   const {ax,az,frame:p,deck:y}=plan,turn=Math.atan2(ax,az);
   const start=east?dongStart:10.47,end=east?563.4625:299.35;
   const edge=east?4.082:3.78;
   spindles(kit,galleryKit,plan,east?'东水门大桥':'千厮门大桥');
   const cables=[];towers.push(...plan.towers);
   for(const {anchors} of plan.towers)for(const {head,base} of anchors){
     cables.push(...head,...base);cableClamp({box,beam,mat},base,head,y+.035,studs);
   }
   strandCores(put,cables,'#d73c22',.131);
   const frames=panels(plan,start,end);
   trussDeck(kit,galleryKit,plan,east?frames:panels(plan,...qianWeb),edge);
   approaches(kit,galleryKit,plan,east,start);
   // Both river crossings have a single stay plane. Keep the central
   // anchorage continuous down to the steelwork below the road.
   if(east){
     dongLandings(kit,galleryKit,plan);
     run(p(start,0,-.179),p(splitEnd,0,-.179),5.727,.358,plate,.095);
   }
   run(p(east?splitEnd:start,0,-.179),p(end,0,-.179),edge*2+.11,.358,plate,.054);
   run(p(start,0,.073),p(end,0,.073),.325,.13,grit);
   run(p(start,0,.136),p(end,0,.136),.294,.035,trim);
   for(const f of [-1,1]){
     run(p(start,f*.165,.074),p(end,f*.165,.074),.021,.046,filament);
     const edges=east?[[splitEnd,longmenJoint]]:[[qianJoint(f),184],[222,end]];
     for(const [a,b] of edges){
       // Register only the pavement that exists on this side. Never
       // continue the walk across a diverging ramp or its open nose.
       const centre=f*((edge+2.73)*.5);
       kit.district.path([p(a,centre,.072),p(b,centre,.072)],edge-2.72,true);
       run(p(a,f*2.666,.066),p(b,f*2.666,.066),.132,.132,trim);
       run(p(a,f*((edge+2.73)*.5),.031),p(b,f*((edge+2.73)*.5),.031),edge-2.73,.082,grit);
       run(p(a,f*2.865,.076),p(b,f*2.865,.076),.129,.012,copper);
     }
     if(!east){
       northGallery(kit,galleryKit,p,f,turn,y);
       // The inner return is separated from the lowered fork.
       fence(p,222,267,f,edge,.062,false,28);
     }
   }
   for(const {s} of plan.towers)joint(p,s,2.604);
   for(let i=0;i<frames.length-1;i++){
     const s=frames[i],u=frames[i+1],step=u-s,h=(s+u)*.5;
     for(const f of [-1,1]){
       const at=(d,o,l)=>p(d,o*f,l);
       if(east&&u<=splitEnd)continue;
       // Keep the ramp approaches, lift landings and footpaths open.
       const gap=!east&&f<0&&Math.abs(h-288.06)<2.949;
       const l=Math.max(east?splitEnd:qianJoint(f),s),r=east?Math.min(u,longmenJoint):u;
       if(l+.012>=r)continue;
       if(!gap){
         if(east&&f>0&&r>555.306&&l<557.16){
           if(l<555.306)fence(p,l,555.306,f,edge,.062,false,3);
           if(r>557.16)fence(p,557.16,r,f,edge,.062,false,2);
         }else if(east)fence(p,l,r,f,edge,.062,i%3===1,4);
         else if(u<=184||s>=285.3)fence(p,l,r,f,edge,.062,i%3===1,4);
         else if(s<184)fence(p,s,184,f,edge,.062,false,3);
         else if(u>285.3)fence(p,285.3,u,f,edge,.062,false,3);
       }
       if(!east&&s>=182&&s<222)continue;
       for(let t=0;t<3;t++){
         const d=s+step*t/3;
         if(d<l||d>r)continue;
         run(at(d,2.74,.074),at(d,edge,.074),.018,.009,stone);
       }
       if(s>=l)galleryKit.kerb(p,s,turn-Math.PI*.5,f,false,i%2===0);
     }
   }
   trussSeats(kit,galleryKit,plan,east,end);
   if(!east)jinshamen(kit,plan);
 }
 staySleeves(kit,towers,studs);
 flush();
}

// At the west end the upper deck fans out over the tunnel. Continue
// the outside parapet along the ramp and give the tapered gore a solid
// underside. Crossheads attach to the adjacent upper chord.
function westSlip(kit,b){
 const {district,beam,box,panel}=kit;
 const {run,red,grit,stone,plate,trim,steel,seal,filament,lamp}=b;
 const z=x=>895.786+(-155.604-x)*.855/41.919;
 const plateY=x=>archDeck(x)+.064;
 const at=(x,u=0,h=0)=>[x,plateY(x)+h,z(x)+u];
 const start=-171.03,end=-197.523,N=18;
 const mark=(x,h=0)=>at(x,Math.max(.742,bridgeZ(x)+5.53-z(x)),h);
 for(let i=0;i<N;i++){
   const a=start+(end-start)*i/N,c=start+(end-start)*(i+1)/N;
   const width=Math.max(mark(a)[2]-bridgeZ(a),mark(c)[2]-bridgeZ(c))-4.34;
   const pad=(x,h)=>[x,plateY(x)+h,bridgeZ(x)+4.32+width*.5];
   run(pad(a,-.247),pad(c,-.247),width+.039,.451,stone,.091);
   run(mark(a,-.189),mark(c,-.189),.205,.38,red);
   run(mark(a,.053),mark(c,.053),.116,.155,trim);
   run(mark(a,.297),mark(c,.297),.076,.085,steel);
   run(mark(a,-.134),mark(c,-.134),.223,.036,filament);
   beam(mark(a,.096),mark(a,.296),.047,steel);
   if(i%3===1)beam(mark(a,.286),mark(a,.367),.095,lamp);
   if(i%4===3)beam(mark(a,-.204),[a,archDeck(a)-.741,bridgeZ(a)+5.326],.152,red);
   const p=mark(a),q=mark(c);
   district.polygon([[[a,p[2]-.074],[a,p[2]+.074],[c,q[2]+.074],[c,q[2]-.074]]],p[1]-.166,p[1]+.381);
   if(z(a)-bridgeZ(a)>5.399){
     const lo=[a,plateY(a)+.018,bridgeZ(a)+4.483];
     run(lo,at(a-.55,-.723,.018),.099,.014,trim);
   }
 }
 for(const x of [-161.79,-193.17]){
   const far=mark(x)[2]-bridgeZ(x),s=x> -186?5.424:far;
   const pt=(u,h,d=0)=>[x+d,plateY(x)+h,bridgeZ(x)+u];
   const l=x> -186?-.062:4.689,r=s-.035;
   for(const u of [l,r]){
     beam(pt(u,.017),pt(u,2.664),.097,steel);
     beam(pt(u,2.002),pt(u+(u===l?.585:-.585),2.653),.058,steel);
   }
   beam(pt(l,2.659),pt(r,2.659),.123,steel);
   const sign=(u,w,text,subtitle)=>{
     box(.092,.565,w+.072,seal,...pt(u,2.538));
     panel(text,...pt(u,2.538,.055),w,.531,{angle:Math.PI*.5,bg:'#125875',fg:'#eef2eb',subtitle});
   };
   if(x> -186){sign(1.147,2.069,'↑  五红路','Wuhong Rd.');sign(3.833,2.33,'江溉大道  ↗','Jianggai Ave.');}
   else sign(5.818,1.634,'江溉大道','Jianggai Ave.');
 }
}

export function archBridge(kit){
 const {put,box,beam,civil,panel,district}=kit;
 const galleryKit=shop(kit);
 westSlip(kit,galleryKit);
 eastApproach(kit,galleryKit);
 const {run,red,dark,vermilion,steel,zinc,copper,plate,trim,tread,grit,stone,seal,ruby,
   filament,lamp,fence,flush,joint}=galleryKit;
 const p=(x,o=0,h=0)=>[x,archDeck(x)+h,bridgeZ(x)+o];
 const angle=x=>Math.atan2(bridgeZ(x-.1)-bridgeZ(x+.1),.2);
 const nodes=trussNodes();
 archRibs(kit,galleryKit,nodes,p,angle);
 // The stepped two-level steel approaches are independently supported.
 // The metro ends at its actual portal. Only the roadway continues uphill.
 const sections=[-197.22,-181.3,-152.6,-111,...archPiers,286,302.8,323.1,327.032,330,351,364,eastFork,383,402,eastJoint];
 const jointRows=[nodes.slice(0,15),nodes.slice(14,57),nodes.slice(56)];
 for(let j=1;j<sections.length;j++){
   const a=sections[j-1],b=sections[j],tracks=a<327;
   const row=jointRows[archPiers.indexOf(a)];
   const n=row?row.length-1:Math.max(1,Math.round((b-a)/5.98));
   const step=(b-a)/n;
   run(p(a,0,-.322),p(b,0,-.322),11.75,.633,stone,.118);
   run(p(a,0,.105),p(b,0,.105),.287,.198,trim);
   run(p(a,0,.219),p(b,0,.219),.182,.046,steel);
   if(tracks)run(p(a,0,-5.094),p(b,0,-5.094),11.41,.432,plate,.067);
   if(j>1&&b-a>8)joint(p,a,4.356);
   for(const f of [-1,1]){
     const start=f>0?Math.max(-171.03,a):a;
     if(start<b&&(f>0||a<eastFork)){
       run(p(start,4.97*f,.026),p(b,4.97*f,.026),1.113,.086,grit);
       run(p(start,4.456*f,.117),p(b,4.456*f,.117),.133,.204,trim);
       run(p(start,4.438*f,.249),p(b,4.438*f,.249),.097,.067,zinc);
     }
     if(tracks){
       run(p(a,half*f,upperTie),p(b,half*f,upperTie),.739,1.086,red,.127);
       run(p(a,half*f,-5.041),p(b,half*f,-5.041),.874,.954,red,.127);
       run(p(a,(half+.462)*f,-5.306),p(b,(half+.462)*f,-5.306),.078,.122,ruby);
       run(p(a,(half+.353)*f,-.429),p(b,(half+.353)*f,-.429),.078,.085,filament);
       run(p(a,2.038*f,-5.485),p(b,2.038*f,-5.485),.322,.408,dark);
       run(p(a,4.404*f,-5.485),p(b,4.404*f,-5.485),.278,.448,dark);
       // The central rail corridor and the river edge are solid on
       // the lower storey, below the independent upper road surface.
       for(const [l,r] of [[2.307,2.432],[5.505,5.661]]){
         const edge=[[a,l],[a,r],[b,r],[b,l]].map(([x,z])=>[x,bridgeZ(x)+f*z]);
         district.polygon([edge],archDeck(a)-4.991,archDeck(b)-4.344);
       }
       run(p(a,2.37*f,-4.695),p(b,2.37*f,-4.695),.12,.435,grit);
       run(p(a,2.37*f,-4.481),p(b,2.37*f,-4.481),.13,.069,zinc);
       run(p(a,5.58*f,-4.69),p(b,5.58*f,-4.69),.152,.425,red);
       run(p(a,5.58*f,-4.452),p(b,5.58*f,-4.452),.144,.096,zinc);
     }else{
       run(p(a,f*2.569,-1.269),p(b,f*2.569,-1.269),3.441,1.413,stone,.091);
       run(p(a,f*2.569,-1.948),p(b,f*2.569,-1.948),3.623,.115,grit);
     }
   }
   for(let i=0;i<n;i++){
     const x=row?row[i].x:a+i*step,u=row?row[i+1].x:x+step;
     box(.021,.19,.301,stone,...p(x,0,.106),angle(x));
     if(i%2===0){
       box(.103,.089,.147,plate,...p(x,0,.274),angle(x));
       box(.12,.042,.112,galleryKit.reflector,...p(x,0,.276),angle(x));
     }
     if(tracks){
       run(p(x,-half,-5.419),p(x,half,-5.419),.385,.489,red);
       run(p(x,-half,-5.678),p(x,half,-5.678),.511,.096,dark);
       run(p(x,-half,-.748),p(x,half,-.748),.303,.456,red);
       run(p(x,-half,-.974),p(x,half,-.974),.36,.056,dark);
       for(const f of [-1,1]){
         const o=f*half;
         // Only the approach has a Warren web. On the river span the
         // hangers continue straight through the open space over the tie.
         beam(p(x,o,upperTie),p(x,o,-5.039),row&&row[i].a>=80?.174:.251,vermilion);
         if(!row){
           beam(p(x,o,i%2?upperTie:-5.039),p(u,o,i%2?-5.039:upperTie),.278,red);
           beam(p(x,o,i%2?-5.039:upperTie),p(u,o,i%2?upperTie:-5.039),.171,dark);
         }
         beam(p(x,o,-5.612),p(u,0,-5.612),.148,red);
         beam(p(x,o,-1.86),p(x,4.538*f,-.697),.218,dark);
         box(.862,.89,.211,vermilion,...p(x,f*6.845,-5.048),angle(x));
         box(.704,.597,.176,dark,...p(x,f*6.816,-.772),angle(x));
         box(.565,.068,.133,lamp,...p(x,4.841*f,-1.037),angle(x));
       }
       if(x>=-153&&x<330){
         // Triangular cantilevers pick up the riverside walkway at -7.4.
         run(p(x,-5.48,-.323),p(x,-7.953,-.323),.275,.298,red);
         beam(p(x,-6.442,-1.555),p(x,-7.734,-.339),.138,vermilion);
       }
     }
     for(const f of [-1,1]){
       if(f<0&&a>=eastFork)continue;
       if(f<0||x> -171.03){
         fence(p,x,u,f,5.53,.061,i%2===1,4);
         galleryKit.kerb(p,x,angle(x),f,true,i%2===1);
       }
       else if(u> -171.03)fence(p,-171.03,u,f,5.53,.061,false,3);
     }
   }
 }
 const paths=[riverwalks.archWestRamp,riverwalks.bridgewalk.slice(1,3),riverwalks.archEastRamp];
 for(const path of paths){
   district.path(path,.835,true);
   for(let j=1;j<path.length;j++){
     const a=path[j-1][0],b=path[j][0],n=Math.ceil((b-a)/4.36);
     run(p(a,-7.4,-.114),p(b,-7.4,-.114),1.031,.228,grit);
     run(p(a,-7.4,-.281),p(b,-7.4,-.281),.843,.169,dark);
     run(p(a,-7.681,.004),p(b,-7.681,.004),.101,.012,copper);
     for(let i=0;i<n;i++){
       const x=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n;
       const door=x<0?-124:247.2;
       if(u<door-1.524||x>door+1.524)fence(p,x,u,-1,7.867,0,false);
       else{
         if(x<door-1.524)fence(p,x,door-1.524,-1,7.867,0,false,2);
         if(u>door+1.524)fence(p,door+1.524,u,-1,7.867,0,false,2);
       }
       run(p(x,-6.968,.207),p(u,-6.968,.207),.047,.425,steel);
       run(p(x,-6.968,.439),p(u,-6.968,.439),.061,.043,copper);
       run(p(x,-7.89,.008),p(x,-6.928,.008),.028,.009,plate);
     }
   }
 }
 archSupports(kit,galleryKit);
 for(const x of [-181.3,-152.6,-111,302.8,323.1,...eastPiers]){
   const double=x<330;
   const y=archDeck(x)-(double?5.654:1.972);
   if(y<=civil.soil(x,bridgeZ(x))+.06)continue;
   // Two open frames straddle Weiguo Rd. Keep the flared heads and
   // footing collars outside both sides of the sharp lower hairpin.
   const legs=approachLegs(x);
   civil.table(x,bridgeZ(x),Math.PI/2,y,double?13.42:x===383?11.58:10.89,legs,true);
 }
 // The rail portal opens into the last abutment, between the
 // ramps descending to Qiantai Road. Seal the rear and support the
 // shared edge of the upper box girders above both traffic streams.
 const end=327.032;
 civil.column(end-.821,bridgeZ(end),Math.PI*.5,archDeck(end)-5.587,3.879,1.168,4.181,1.236);
 civil.section(end-.821,bridgeZ(end),Math.PI*.5,archDeck(end)-5.684,archDeck(end)-5.241,4.477,1.624,9.958,1.663,1);
 run(p(318.96,0,-3.571),p(end,0,-3.571),3.844,2.638,stone);
 run(p(318.96,0,-2.254),p(end,0,-2.254),4.284,.243,grit);
 run(p(318.96,0,-1.442),p(end,0,-1.442),3.752,1.815,stone);
 for(let j=0;j<8;j++){
   const x=319.379+j;
   for(const s of [-1,1]){
     box(.149,2.866,.251,grit,...p(x,1.994*s,-3.395));
     box(.895,1.036,.086,plate,...p(x,1.953*s,-3.449));
     for(let n=0;n<5;n++)box(.854,.084,.067,steel,...p(x,1.993*s,-3.864+n*.204));
     box(.187,.079,.084,filament,...p(x,2.131*s,-2.118));
   }
 }
 for(const [w,h,r,m] of [[3.891,2.654,.137,grit],[3.521,2.326,.149,stone],[3.154,1.593,.187,plate]])
   box(r,h,w,m,...p(end+r*.293,0,-3.56));
 for(let j=0;j<9;j++)box(.083,.07,3.113,steel,...p(end+.169,0,-4.218+.164*j));
 for(const s of [-1,1]){
   box(.298,2.56,.196,seal,...p(end+.165,2.168*s,-3.563));
   for(let j=0;j<7;j++)box(.313,.114,.211,copper,...p(end+.175,2.168*s,-4.594+.325*j)).rotateX(s*.456);
 }
 district.polygon([[[318.93,925.987],[end+.228,925.987],[end+.228,930.068],[318.93,930.068]]],
   archDeck(319)-5.05,archDeck(end)-.65);
 // A name plaque is fixed directly to the transverse member, plus the
 // ordinary wayfinding panel at pedestrian eye level.
 for(const {x,a,d,bottom} of nodes){
   if(a!==94)continue;
   const s=d<276?-1:1,h=bottom-.059;
   run(p(x,-3.991,h),p(x,3.991,h),.522,1.238,red);
   panel('朝天门长江大桥',...p(x+s*.281,0,h),7.781,1.162,{bg:'#a32820',fg:'#ffe7b7',angle:s*Math.PI*.5});
 }
 for(const dx of [-1.846,1.846])box(.055,1.344,.055,steel,...p(-106+dx,-7.976,.686));
 box(4.85,.925,.114,steel,...p(-106,-7.976,1.41),angle(-106));
 panel('朝天门长江大桥',...p(-106,-7.905,1.41),4.771,.863,
   {bg:'#294959',subtitle:'步行道 · 江北桥头',angle:angle(-106)});
 flush();
}
