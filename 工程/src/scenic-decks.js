import {underpass,upperBank} from './qian-slip.js';
import {crossSections} from './road-index.js';
import {inGap} from './nanbin-bank.js';
import {sideEntrance} from './hill-lanes.js';
import {cuttings} from './cuttings.js';
import {plant} from './plantings.js';
import {verge,rail,kerb} from './sidewalks.js';
import {roadCode,streetPaint} from './asphalt.js';
import {sunlight,day,gold} from './sun.js';
import * as T from 'three';
import {routes,westJunction,qianStation,joining} from './scenic-roads.js';
import {fringe,huanghuayuan,roadBoards} from './road-details.js';
import {terrainHeight} from './geography.js';
import {gridPosition} from './grid-position.js';

// The strip is a continuous chain of shared cross-sections. Lane phase is
// metric distance, so reflectors and paint meet across a curve or tile seam.
const common=`
 varying vec3 p;
 varying vec3 s;
`;
const vertex=common+`
 attribute vec3 station;
 void main(){
   p=(modelMatrix*vec4(position,1.)).xyz;s=station/vec3(4096.,30.,4096.)+vec3(0.,932.,0.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const pavement=common+`
 ${roadCode}
 uniform vec2 tunnels,crossings;
 uniform vec3 turns[3];
 uniform float lanes;
 uniform float wing;
 float hash(vec2 v){
   vec3 t=fract(v.xyx*vec3(.1031,.1147,.0973));t+=dot(t,t.zyx+31.14);
   return fract((t.x+t.z)*t.y);
 }
 float paint(float f,float w){
   float a=clamp(fwidth(f),.001,.095);
   return 1.-smoothstep(w-a,w+a,abs(f));
 }
 void main(){
   float u=s.x,v=s.y,w=s.z;
   float fine=1.-smoothstep(.018,.27,length(fwidth(p)));
   float grain=hash(floor(p.xz*44.));
   float salt=hash(floor(vec2(u*6.,v*1.55)));
   float edge=w-abs(u);
   if(edge<-.003&&(wing>=0.||wing< -2.5)){
     float band=floor(edge*3.54);
     vec2 pavement=vec2(edge*3.54,v*2.91+mod(band,2.)*.5);
     vec2 ff=abs(fract(pavement)-.5);
     vec2 aa=clamp(fwidth(pavement),vec2(.002),vec2(.14));
     vec2 a=smoothstep(vec2(.474)-aa,vec2(.474)+aa,ff);
     float seam=max(a.x,a.y),g=hash(floor(pavement));
     float tactile=paint(edge+.569,.089);
     float strip=fract(edge*42.);
     float stud=paint(strip-.5,.246)*tactile;
     float border=paint(edge+.055,.054);
     float wear=.86+.22*g+.16*(grain-.54)*fine;
     vec3 tile=vec3(.225,.218,.201)*(.98+.072*hash(floor(p.xz*1.71)))+vec3(.025,.029,.036);
     tile=mix(tile,vec3(.371,.362,.321),border);
     tile=mix(tile,vec3(.397,.24,.054)*(.86+.25*stud),tactile);
     tile*=wear*(1.-.49*seam*fine);
     tile*=.74+.26*smoothstep(0.,.19,-edge);
     gl_FragColor=vec4(tile*mix(.174+.084*sin(v*.57),1.,day),1.);return;
   }
   float n=w<1.92?1.:w>3.74?3.:lanes;
   float bay=(w-.19)/n;
   float x=abs(u)/bay;
   float tire=abs(abs(fract(x)-.5)-.216);
   float polish=(1.-smoothstep(.012,.13,tire))*.31;
   float signal=abs(fract(v/11.+.5)-.5);
   float side=sign(u)*mix(-1.,1.,step(1.,mod(floor(v/11.+.5),2.)));
   float pool=exp(-signal*signal*24.)*(.54+.46*side);
   float lit=smoothstep(0.,4.,min(v-tunnels.x,tunnels.y-v));
   vec3 asphalt=vec3(.012,.016,.023)*(.84+fine*(grain*.66-.18));
   vec3 light=mix(vec3(.103,.056,.026),vec3(.065,.049,.031),lit);
   asphalt+=light*(.13+pool*(.48+.52*abs(u)/w));
   asphalt+=vec3(.027,.023,.015)*lit*(.42+.58*cos(1.57*v));
   asphalt*=1.-polish;
   float divider=paint(u-.071,.023)+paint(u+.071,.023);
   if(wing<0.)divider=0.;
   float shoulder=paint(edge-.21,.037);
   float stripes=paint(fract(x+.5)-.5,.0125)*step(.3,x)*step(x,n-.18);
   stripes*=1.-smoothstep(.152,.18,abs(fract(v/3.72)-.5));
   float paintFade=1.0-smoothstep(.65,2.28,length(fwidth(p)));
   float worn=(.79+.21*salt)*paintFade;
   // Sealant seams, drain grates and studded shoulder reflectors.
   float seam=.925+.12*hash(floor(vec2(v*.31,u*.97)));
   float wet=1.-smoothstep(.013,.062,abs(edge-.304));
   float drain=step(.025,edge)*(1.-smoothstep(.136,.17,edge))
     *(1.-smoothstep(.151,.215,abs(v-8.3*floor(v/8.3+.5))));
   asphalt*=seam*(1.-.21*wet);
   asphalt=mix(asphalt,vec3(.009,.010,.013)*(.31+.84*step(.39,fract(v*23.))),drain*fine);
   float daylight=day*(1.-lit);
   if(daylight>0.){
     float scrub=1.-smoothstep(.018,.162,tire);
     float rut=.57*scrub+.22*(1.-smoothstep(.06,.22,tire));
     vec3 dry=bitumen(p,u,v,edge,rut);
     float pad=1.-smoothstep(.042,.072,abs(edge-.34));
     dry*=1.-.094*pad;
     float slots=paint(fract(v*19.)-.5,.234);
     dry=mix(dry,vec3(.016,.019,.024)*(.21+slots*1.93),drain*fine);
     float joints=abs(mod(v+.52,51.4)-.72);
     if(wing==0.){
       float groove=paint(joints,.056);
       dry*=1.-.73*groove;
       dry+=vec3(.134,.128,.115)*paint(joints-.063,.009);
     }
     asphalt=mix(asphalt,dry,daylight);
     worn=mix(worn,paintFade*weathering(p.xz),daylight);
     stripes+=paint(fract(x+.5)-.5,.005)*step(.3,x)*step(x,n-.18)*
             paint(fract(v/7.44)-.5,.004)*.94;
   }
   if(wing<0.){
     // The inner-city circuit follows a single direction around the square.
     float mark=fract(v/22.)*22.-11.,shift=wing< -1.5?u:abs(u)-.5*bay;
     float arrow=paint(mark+.28,.63)*paint(shift,.043);
     arrow+=paint(mark-.86+abs(shift)*2.47,.11)*paint(shift,.25);
     stripes=paint(u,.023)*paint(fract(v/3.17)-.5,.17)+.7*min(1.,arrow);
     float crossing=min(min(abs(v-138.),abs(v-283.)),min(abs(v-495.),abs(v-526.)));
     stripes=mix(stripes,.67*paint(fract(u*2.)-.5,.201),paint(crossing,1.12));
     if(wing< -1.5){
       stripes=min(1.,arrow);divider=0.;
     }
     if(edge<0.){
       float paver=fract(floor((edge+.1)*3.)*.5+v*2.);
       float stone=.015*hash(floor(vec2(v*2.,edge*3.)));
       float joint=paint(paver-.5,.026)+paint(fract(edge*3.)-.5,.041);
       vec3 tile=vec3(.055,.058,.063)*(1.-.18*joint)+stone;
       tile+=vec3(.069,.051,.019)*paint(edge+.078,.06);
       tile=mix(tile+vec3(.092,.054,.031)*pool,
         vec3(.264,.252,.231)*(1.-.52*joint)*(.74+stone*18.)+vec3(.23,.16,.028)*paint(edge+.083,.055),daylight);
       gl_FragColor=vec4(tile,1.);return;
     }
   }
   // Leave the intersection box clear where lanes cross at grade.
   vec3 nearTurn=min(min(abs(v-turns[0]),abs(v-turns[1])),abs(v-turns[2]));
   float across=min(nearTurn.x,min(nearTurn.y,nearTurn.z));
   float openRoad=smoothstep(3.26,3.42,across);
   // Align all four waterfront crossings with the stair / quay entrances.
   // Ink shares the grain of the street. Leave gaps in lane separators.
   vec2 intervals=vec2(v)-crossings;
   float d=abs(intervals.x)<abs(intervals.y)?intervals.x:intervals.y;
   float halfSpan=wing==1.?1.16:.872;
   float mask=paint(d,halfSpan);
   float barLine=paint(d*sign(u)+halfSpan+.491,.076)*step(.133,abs(u));
   float chalk=mask*paint(fract(u*2.371+.5)-.5,.228)+barLine;
   float keep=smoothstep(halfSpan+.144,halfSpan+.267,abs(d));
   divider*=keep;
   stripes*=keep;
   worn*=openRoad;
   vec3 c=asphalt+mix(vec3(.32,.198,.046),vec3(.659,.419,.047),daylight)*divider*worn;
   c+=mix(vec3(.31,.301,.266),vec3(.648,.637,.59),daylight)*(stripes+shoulder)*worn;
   if(daylight>.0&&wing>=0.){
     float mark=mod(v*sign(u)+10.,74.)-37.,shift=(fract(x)-.5)*bay;
     float arrow=paint(mark+.37,.683)*paint(shift,.045);
     arrow=max(arrow,paint(mark-.876+abs(shift)*2.29,.164)*paint(shift,.271));
     c+=vec3(.538,.54,.49)*arrow*worn*step(.37,edge);
   }
   c+=openRoad*vec3(.21,.102,.031)*paint(edge-.063,.026)*paint(v-1.9*floor(v/1.9+.5),.051);
   c+=mix(vec3(.297,.294,.268),vec3(.618,.631,.618),daylight)*worn*chalk*step(.147,edge);
   if(wing==2.){
      float deck=smoothstep(355.,364.,v)*(1.-smoothstep(512.,520.,v));
      float hall=smoothstep(457.,461.,v)*(1.-smoothstep(512.,515.,v));
      float shade=(1.-smoothstep(1.6,2.88,abs(u+.617)))*deck;
      c*=1.-daylight*.54*max(hall,.73*shade);
      c+=vec3(.071,.084,.087)*hall*(.13+pow(abs(sin(v*.351)),9.))*(1.-.83*daylight);
   }
   gl_FragColor=vec4(c,1.);
 }`;
const tunnelWall=common+`
 void main(){
   float u=s.x,v=s.y,h=s.z;
   vec2 uv=vec2(v*.94,h*2.68);
   vec2 f=abs(fract(uv)-.5),aa=clamp(fwidth(uv)*.41,.001,.04);
   vec2 seam=smoothstep(vec2(.483,.477)-aa,vec2(.488,.488)+aa,f);
   float seams=max(seam.x,seam.y);
   float tile=fract(sin(dot(floor(uv),vec2(12.735,31.12)))*41821.36);
   float ring=abs(fract(v/2.75)-.5);
   float vault=smoothstep(1.69,2.38,h);
   float base=1.-smoothstep(.32,.42,h);
   float belt=1.-smoothstep(.095,.109,abs(h-1.10));
   vec3 c=mix(vec3(.28,.279,.247),vec3(.011,.124,.112),belt);
   c=mix(c,vec3(.047,.051,.055),max(base,vault));
   float wash=.53+.28*exp(-ring*ring*19.);
   // Glazed rectangular tiles, dark kick plate and ventilated crown.
   float fine=1.-smoothstep(.05,.45,length(fwidth(uv)));
   float soot=.5+.5*sin(.91*v+sin(v*4.116));
   c*=wash*(1.+.105*(tile-.5)-.31*seams*fine);
   c*=1.-(1.-smoothstep(.06,.73,h))*(.17+.36*soot);
   float lamp=exp(-abs(h-1.9)*2.7-ring*ring*16.);
   c+=vec3(.171,.191,.216)*lamp;
   float ventLine=abs(fract(v*11.27)-.5);
   c*=1.-.39*vault*fine*smoothstep(.34,.48,ventLine);
   float panel=1.-smoothstep(.006,.02,abs(fract(v*.066)-.5));
   c*=1.-.21*panel;
   float reflector=(1.-smoothstep(.019,.039,abs(h-.285)))*(1.-smoothstep(.03,.087,ring));
   c+=vec3(.08,1.02,.58)*reflector;
   c+=vec3(.042,.033,.021)*exp(-abs(h-1.88)*3.7);
   float vent=step(2.3,h)*smoothstep(.42,.493,ring);
   c*=1.-.46*vent;
   gl_FragColor=vec4(c,1.);
 }`;

export function buildAvenues(kit){
 const {put,mat,box,beam,panel}=kit;
 const steel=mat('#4e535b',{metalness:.66}),concrete=mat('#535259'),black=mat('#232832');
 const sodium=mat('#ffe4a8',{emissive:'#ffcd80',emissiveIntensity:2.41});
 const gold=mat('#bf8146',{emissive:'#ff9934',emissiveIntensity:.82});
 const glass=mat('#fff5d7',{emissive:'#ffe6be',emissiveIntensity:2.14});
 const jade=mat('#6ce2b5',{emissive:'#3cf2af',emissiveIntensity:1.47});
 const boreMaterial=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader:tunnelWall});
 function surface(positions,coords,columns,m,resolution,breaks){
   const g=new T.BufferGeometry();
   // Cross-section to 1/4096 unit, station to 1/30 (all routes
   // fit the shared [-160,2024] interval). Keep seams bit-identical.
   const packed=new Int16Array(coords.length);
   for(let j=0;j<coords.length;j++){
     const v=Math.round(j%3===1?(coords[j]-932)*30:coords[j]*4096);
     if(v>32767||v< -32768)throw Error('Invalid road coordinate '+coords[j]);
     packed[j]=v;
   }
   g.setAttribute('station',new T.BufferAttribute(packed,3));
   const {center,scale}=gridPosition(g,positions,resolution);
   crossSections(g,columns,breaks);
   const obj=put(new T.Mesh(g,m),...center);
   obj.scale.setScalar(scale);
   obj.userData.noMerge=true;obj.userData.noReflection=true;
   return obj;
 }
 // Sample each cross section once. Both kerbs and the asphalt use
 // the exact same tangent. Scratch rows are reused across every route.
 let positions=new Float64Array(0),coords=positions,length=0;
 const q0={};
 function reserve(n){
   if(length)throw Error('Unfinished street surface');
   if(n*3>positions.length){
     positions=new Float64Array(n*3);
     coords=new Float64Array(n*3);
   }
 }
 function vertexAt(s,x,h,w){
   positions[length]=q0.x+x*q0.fz;coords[length++]=x;
   positions[length]=q0.y+h;coords[length++]=s;
   positions[length]=q0.z-x*q0.fx;coords[length++]=w;
 }
 function finish(count,mat,precision,breaks){
   if(length>positions.length)throw Error('Street profile overrun');
   if(length)surface(positions.subarray(0,length),coords.subarray(0,length),count,mat,precision,breaks);
   length=0;
 }
 const stone=cuttings(kit);
 plant(kit);
 for(const r of Object.values(routes)){
   const w=r.width/2,bridge=r.id==='arch'||r.id==='crossing',south=r.id==='south';
   const turns=new Float32Array(9).fill(-9999);
   r.junctions.forEach(({at},k)=>turns[k]=at);
   const material=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader:pavement,
     uniforms:{...streetPaint,turns:{value:turns},
       crossings:{value:south?new T.Vector2(358.75,1581):r===routes.peninsula?new T.Vector2(654.51,702.06):new T.Vector2(-999,-999)},
       tunnels:{value:r===routes.qianUp?new T.Vector2(48,65):new T.Vector2(Number.isFinite(r.entry)?r.entry:-200,Number.isFinite(r.exit)?r.exit:-100)},
       lanes:{value:r.link&&r.id!=='jianggai'?1:south||r.id==='arch'?3:2},wing:{value:r===routes.jianggai?2:r===routes.cangWest?-3:r.oneWay?-2:r.loop?-1:south?1:0}}});
   const sample={};
   const at=(d,l=0,h=0)=>{
     const q=r.sample(d,l,sample);
     return [q.x,q.y+h,q.z];
   };
   const crossing=r.id==='crossing',north=r.id==='north';
   const build={steel,concrete,gold,material,surface,sodium};
   if(!r.loop)fringe(r,kit,build);
   roadBoards(r,kit,at);
   if(crossing)huanghuayuan(r,kit,build);
   if(r.loop){
     // Two low kerbs and paving, stitched to the road at every curve.
     const path=[],slices=Math.ceil(r.length/.79);
     reserve((slices+1)*8);
     for(let i=0;i<=slices;i++){
       const s=r.length*i/slices,w=r.widthAt(s)*.5;
       const curb=joining(r,s,2.82)?.011:.069;
       r.sample(s,0,q0);path.push([q0.x,q0.y+.029,q0.z]);
       vertexAt(s,-w-.92,-.42,w);vertexAt(s,-w-.92,curb,w);
       vertexAt(s,-w,curb,w);vertexAt(s,-w,.026,w);
       vertexAt(s,w,.026,w);vertexAt(s,w,curb,w);
       vertexAt(s,w+.92,curb,w);vertexAt(s,w+.92,-.42,w);
     }
     finish(8,material,128);
     kit.district?.path(path,4.37,true);
   }
   for(let base=0;!r.loop&&base<r.length;base+=184){
     const end=Math.min(r.length,base+184),n=Math.ceil((end-base)/1.42);
     reserve((n+1)*2);
     for(let i=0;i<=n;i++){
       const d=base+(end-base)*i/n;
       const side=r.widthAt(d)/2;
       r.sample(d,0,q0);
       vertexAt(d,-side,.026,side);vertexAt(d,side,.026,side);
     }
     finish(2,material,256);
   }
   if(r===routes.cangWest)upperBank(r,kit);
   if(r===routes.qianUp){underpass(r,kit,surface,boreMaterial);continue;}
   if(!r.loop&&r.id!=='arch'){
     // Low continuous paving. The outer edge closes against the sloping
     // terrain and the inner kerb descends at the two zebra crossings.
     const breaks=[];
     reserve(8*(Math.ceil(r.length/1.52)+3));
     for(const sign of [-1,1]){
       let live=false;
       for(let d=0;d<=r.length+1.52;d+=1.52){
         const s=Math.min(d,r.length),w=r.widthAt(s)*.5;
         const walk=verge(r,s,sign);
         // At a narrow driveway keep the footway, lowered to grade.
         // Cutting the entire paving ribbon can expose the side of the
         // embankment between the two independent sets of stations.
         const apron=!walk&&sideEntrance(r,s,sign)&&!sideEntrance(r,s-4.2,sign)&&!sideEntrance(r,s+4.2,sign)
           &&!joining(r,s,3.6);
         const span=walk||(apron?r.link?.813:r.id==='north'&&sign<0?1.06:1.228:0);
         if(!span){live=false;continue;}
         const top=apron?.024:kerb(r,s);
         r.sample(s,0,q0);
         if(!live&&length)breaks.push(length/12);
         vertexAt(s,(w+.001)*sign,.016,w);
         vertexAt(s,(w+.006)*sign,top,w);
         vertexAt(s,(w+span)*sign,top,w);
         vertexAt(s,(w+span)*sign,-.834,w);
         live=true;
       }
     }
     finish(4,material,32,breaks);
   }
   for(let d=0;!r.loop&&d<r.length;){
     const q=r.sample(d),u=Math.min(r.length,d+3.35),mid=(d+u)*.5;
     const onBridge=bridge&&(r.id==='arch'||d<414||(d>qianStation-21&&q.z>11)||q.x>299);
     const w=r.widthAt(mid)*.5;
     const custom=r.id==='peninsula'&&q.x>=-164&&q.x<=36&&q.z>-50;
     const crosswalk=south&&(Math.abs(mid-358.75)<5.9||Math.abs(mid-1581)<6.0);
     if(!onBridge&&!custom&&!q.tunnel){
       const a=at(d,0,-.104),b=at(u,0,-.104);
       beam(a,b,.226,concrete);
       const z0=Math.atan2(a[2]-b[2],b[0]-a[0]);
       const pitch=Math.atan2(b[1]-a[1],Math.hypot(b[0]-a[0],b[2]-a[2]));
       if(r!==routes.cangWest||mid<66.4)box(u-d+.1,.226,2*w+.38,black,...at(mid,0,-.109),z0).rotateZ(pitch);
       for(const side of [-1,1]){
         if(crossing&&Math.abs(mid-westJunction)<5.5&&side===-1)continue;
         if(north&&mid<4.5)continue;
         const path=verge(r,mid,side);
         if(south&&side===-1&&inGap(mid))continue;
         if(crosswalk||sideEntrance(r,mid,side,1.63)||joining(r,mid,6.28)||path&&!rail(r,mid,side))continue;
         const rim=side*(w+(path?path-.031:.063));
         beam(at(d,rim,.002),at(u,rim,.002),.18,concrete);
         beam(at(d,rim,.19),at(u,rim,.19),.069,steel);
         beam(at(d,rim,.306),at(u,rim,.306),.041,steel);
         for(const s of [d,mid])beam(at(s,rim,.035),at(s,rim,.311),.052,steel);
         if(side===-1)beam(at(d,rim-.051,-.105),at(u,rim-.051,-.105),.038,gold);
       }
       const g=terrainHeight(q.x,q.z);
       if(!(r===routes.cangWest&&d>34&&d<58)&&!(r===routes.qingyun&&d>207&&d<236)&&q.y-g>.57&&Math.floor(d/3.35+.01)%3===0){
         for(const o of [-w*.66,w*.66])beam(at(d,o,g-q.y-.45),at(d,o,-.15),.51,concrete);
       }
     }
     d=u;
   }
   for(let d=5.5,i=0;d<r.length-1;d+=11,i++){
     const q=r.sample(d),s=i%2?-1:1;
     if(r.id==='arch'||(crossing&&(d<414||d>qianStation-21||Math.abs(d-westJunction)<5.6)))continue;
     if(north&&d<6)continue;
     if(q.tunnel||(r.id==='peninsula'&&q.x>-164&&q.x<37&&q.z>-50))continue;
     if(south&&s===-1&&inGap(d,2.1))continue;
     if(south&&(Math.abs(d-358.75)<5||Math.abs(d-1581)<5))continue;
     if(joining(r,d,5.8)||sideEntrance(r,d,s,.55))continue;
     const sidewalk=verge(r,d,s);
     const side=s*(r.widthAt(d)*.5+(r.loop?.54:sidewalk?sidewalk-.156:.13));
     beam(at(d,side,.03),at(d,side,3.17),.071,steel);
     beam(at(d,side,2.77),at(d,side-s*.46,3.18),.055,steel);
     beam(at(d,side,3.18),at(d,side-s*.91,3.18),.066,steel);
     beam(at(d,side-s*.54,3.14),at(d,side-s*.94,3.14),.079,sodium);
   }
   if(!Number.isFinite(r.entry))continue;
   const cover=r.width/2+.39,span=r.exit-r.entry;
   const arch=[[-cover,-.04],[-cover,1.59],[-cover+.17,1.98],[-cover+.48,2.38],
     [-cover+.83,2.61],[0,2.79],[cover-.83,2.61],[cover-.48,2.38],[cover-.17,1.98],[cover,1.59],[cover,-.04]];
   const n=Math.ceil(span/1.68);
   reserve(arch.length*(n+1));
   for(let i=0;i<=n;i++){
     const d=r.entry+span*i/n;
     r.sample(d,0,q0);
     for(let j=0;j<arch.length;j++){
       const [x,h]=arch[j];
       vertexAt(d,x,h,h);
     }
   }
   finish(arch.length,boreMaterial,192);
   for(let d=r.entry;d<r.exit;d+=4){
     const u=Math.min(r.exit,d+4);
     beam(at(d,0,.121),at(u,0,.121),.207,concrete);
     beam(at(d,0,.235),at(u,0,.235),.041,gold);
     for(const dir of [-1,1]){
       beam(at(d,dir*(cover-.176),.2),at(u,dir*(cover-.176),.20),.35,concrete);
       const off=dir*cover*.53;
       beam(at(d,off,2.57),at(u,off,2.57),.13,black);
       beam(at(d,off,2.48),at(Math.min(u,d+1.69),off,2.48),.107,glass);
     }
   }
   for(let d=r.entry+14;d<r.exit-4;d+=30){
     for(const dir of [-1,1]){
       const k=dir*w*.50;
       beam(at(d,k-.31,2.17),at(d,k+.31,2.17),.43,black);
       for(const s of [-1,1])beam(at(d-.242*dir,k+s*.109,2.197),at(d-.242*dir,k,2.072),.047,jade);
     }
   }
   for(const [d,side] of [[r.entry,-1],[r.exit,1]]){
     const q=r.sample(d),yaw=q.heading+(side<0?Math.PI:0);
     for(let j=1;j<arch.length;j++){
       const [x,h]=arch[j-1],[u,k]=arch[j];
       beam(at(d,x,h),at(d,u,k),.205,concrete);
       beam(at(d+.132*side,x,h),at(d+.132*side,u,k),.066,gold);
     }
     for(const dir of [-1,1]){
       box(.65,3.42,.72,concrete,...at(d,dir*(cover+.22),1.56),yaw);
       box(.12,2.39,.13,gold,...at(d+.381*side,dir*(cover+.15),1.55),yaw);
     }
     box(cover*2+1.1,.68,.79,black,...at(d,0,3.048),yaw);
     panel(south?'南滨路':'千厮门隧道',...at(d+.42*side,0,3.06),3.38,.51,
       {angle:yaw,bg:'#10524e',subtitle:south?'NANBIN LU':'QIANSIMEN TUNNEL'});
   }
 }
 return stone;
}
