import * as T from 'three';
import {routes,westJunction,qianStation} from './scenic-roads.js';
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
   p=(modelMatrix*vec4(position,1.)).xyz;s=station;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const pavement=common+`
 uniform vec2 tunnels;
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
   float n=w<1.92?1.:w>3.74?3.:lanes;
   float bay=(w-.19)/n;
   float x=abs(u)/bay;
   float tire=abs(abs(fract(x)-.5)-.206);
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
   if(wing<0.){
     // The inner-city circuit follows a single direction around the square.
     float mark=fract(v/22.)*22.-11.,shift=abs(u)-.5*bay;
     float arrow=paint(mark+.28,.63)*paint(shift,.043);
     arrow+=paint(mark-.86+abs(shift)*2.47,.11)*paint(shift,.25);
     stripes=paint(u,.023)*paint(fract(v/3.17)-.5,.17)+.7*min(1.,arrow);
     float crossing=min(min(abs(v-138.),abs(v-283.)),min(abs(v-495.),abs(v-526.)));
     stripes=mix(stripes,.67*paint(fract(u*2.)-.5,.201),paint(crossing,1.12));
     if(edge<0.){
       float paver=fract(floor((edge+.1)*3.)*.5+v*2.);
       float stone=.015*hash(floor(vec2(v*2.,edge*3.)));
       float joint=paint(paver-.5,.026)+paint(fract(edge*3.)-.5,.041);
       vec3 tile=vec3(.055,.058,.063)*(1.-.18*joint)+stone;
       tile+=vec3(.069,.051,.019)*paint(edge+.078,.06);
       gl_FragColor=vec4(tile+vec3(.092,.054,.031)*pool,1.);return;
     }
   }
   vec3 c=asphalt+vec3(.32,.198,.046)*divider*worn;
   c+=vec3(.31,.301,.266)*(stripes+shoulder)*worn;
   c+=vec3(.21,.102,.031)*paint(edge-.063,.026)*paint(v-1.9*floor(v/1.9+.5),.051);
   // Keep the two at-grade pedestrian crossings legible from either side.
   if(wing>0.){
     float along=min(abs(v-358.75),abs(v-1581.));
     c+=vec3(.215,.215,.201)*paint(along,1.16)*paint(fract(u*2.)-.5,.201)*worn;
   }
   gl_FragColor=vec4(c,1.);
 }`;
const tunnelWall=common+`
 void main(){
   float u=s.x,v=s.y,h=s.z;
   vec2 uv=vec2(v*.94,h*2.68);
   vec2 f=abs(fract(uv)-.5);
   float seams=max(smoothstep(.467,.49,f.x),smoothstep(.456,.484,f.y));
   float ring=abs(fract(v/2.75)-.5);
   float vault=smoothstep(1.69,2.38,h);
   float base=1.-smoothstep(.32,.42,h);
   float belt=1.-smoothstep(.095,.109,abs(h-1.10));
   vec3 c=mix(vec3(.28,.279,.247),vec3(.011,.124,.112),belt);
   c=mix(c,vec3(.047,.051,.055),max(base,vault));
   float wash=.53+.28*exp(-ring*ring*19.);
   c*=wash*(1.-.19*seams);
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
 function surface(positions,coords,indices,m,resolution){
   const g=new T.BufferGeometry();
   g.setIndex(indices);
   g.setAttribute('station',new T.Float32BufferAttribute(coords,3));
   const {center,scale}=gridPosition(g,positions,resolution);
   const obj=put(new T.Mesh(g,m),...center);
   obj.scale.setScalar(scale);
   obj.userData.noMerge=true;obj.userData.noReflection=true;
   return obj;
 }
 for(const r of Object.values(routes)){
   const w=r.width/2,bridge=r.id==='arch'||r.id==='crossing',south=r.id==='south';
   const material=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader:pavement,
     uniforms:{tunnels:{value:new T.Vector2(Number.isFinite(r.entry)?r.entry:-200,Number.isFinite(r.exit)?r.exit:-100)},
       lanes:{value:south||r.id==='arch'?3:2},wing:{value:r.loop?-1:south?1:0}}});
   const at=(d,l=0,h=0)=>{
     const q=r.sample(d,l);
     return [q.x,q.y+h,q.z];
   };
   const transverse=(d,l,h)=>at(d,l,h);
   const crossing=r.id==='crossing',north=r.id==='north';
   const build={steel,concrete,gold,material,surface,sodium};
   if(!r.loop)fringe(r,kit,build);
   roadBoards(r,kit,at);
   if(crossing)huanghuayuan(r,kit,build);
   if(r.loop){
     // Two low kerbs and paving, stitched to the road at every curve.
     const path=[],slices=Math.ceil(r.length/.79);
     const v=[],st=[],index=[];
     for(let i=0;i<=slices;i++){
       const s=r.length*i/slices,w=r.widthAt(s)*.5;
       path.push(at(s,0,.029));
       let j=0;
       for(const [o,h] of [[-w-.92,-.42],[-w-.92,.069],[-w,.069],[-w,.026],[w,.026],[w,.069],[w+.92,.069],[w+.92,-.42]]){
         const k=v.length/3;
         v.push(...at(s,o,h));st.push(o,s,w);
         if(i&&j)index.push(k-9,k-8,k-1,k-1,k-8,k);
         j++;
       }
     }
     surface(v,st,index,material,128);
     kit.district?.path(path,4.37,true);
   }
   for(let base=0;!r.loop&&base<r.length;base+=184){
     const v=[],st=[],index=[],end=Math.min(r.length,base+184),n=Math.ceil((end-base)/1.42);
     for(let i=0;i<=n;i++){
       const d=base+(end-base)*i/n;
       const side=r.widthAt(d)/2;
       for(const off of [-side,side]){
         v.push(...transverse(d,off,.026));st.push(off,d,side);
       }
       const k=i*2;
       if(i)index.push(k-2,k-1,k,k-1,k+1,k);
     }
     surface(v,st,index,material,256);
   }
   for(let d=0;!r.loop&&d<r.length;){
     const q=r.sample(d),u=Math.min(r.length,d+3.35),mid=(d+u)*.5;
     const onBridge=bridge&&(r.id==='arch'||d<414||(d>qianStation-21&&q.z>11)||q.x>299);
     const w=r.widthAt(mid)*.5;
     const custom=r.id==='peninsula'&&q.x>=-164&&q.x<=36&&q.z>-50;
     const crosswalk=south&&(Math.abs(mid-358.75)<5.9||Math.abs(mid-1581)<6.0);
     if(!onBridge&&!custom&&!q.tunnel&&!crosswalk){
       const a=at(d,0,-.104),b=at(u,0,-.104);
       beam(a,b,.226,concrete);
       const z0=Math.atan2(a[2]-b[2],b[0]-a[0]);
       const pitch=Math.atan2(b[1]-a[1],Math.hypot(b[0]-a[0],b[2]-a[2]));
       box(u-d+.1,.226,2*w+.38,black,...at(mid,0,-.109),z0).rotateZ(pitch);
       for(const side of [-1,1]){
         if(crossing&&Math.abs(mid-westJunction)<5.5&&side===-1)continue;
         if(north&&mid<4.5)continue;
         const rim=side*(w+.063);
         beam(at(d,rim,.002),at(u,rim,.002),.18,concrete);
         beam(at(d,rim,.19),at(u,rim,.19),.069,steel);
         beam(at(d,rim,.306),at(u,rim,.306),.041,steel);
         for(const s of [d,mid])beam(at(s,rim,.035),at(s,rim,.311),.052,steel);
         if(side===-1)beam(at(d,rim-.051,-.105),at(u,rim-.051,-.105),.038,gold);
       }
       const g=terrainHeight(q.x,q.z);
       if(q.y-g>.57&&Math.floor(d/3.35+.01)%3===0){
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
     if(south&&(Math.abs(d-358.75)<5||Math.abs(d-1581)<5))continue;
     const side=s*(r.widthAt(d)*.5+(r.loop?.54:.13));
     beam(at(d,side,.03),at(d,side,3.17),.071,steel);
     beam(at(d,side,2.77),at(d,side-s*.46,3.18),.055,steel);
     beam(at(d,side,3.18),at(d,side-s*.91,3.18),.066,steel);
     beam(at(d,side-s*.54,3.14),at(d,side-s*.94,3.14),.079,sodium);
   }
   if(!Number.isFinite(r.entry))continue;
   const cover=r.width/2+.39,span=r.exit-r.entry;
   const v=[],st=[],index=[];
   const arch=[[-cover,-.04],[-cover,1.59],[-cover+.17,1.98],[-cover+.48,2.38],
     [-cover+.83,2.61],[0,2.79],[cover-.83,2.61],[cover-.48,2.38],[cover-.17,1.98],[cover,1.59],[cover,-.04]];
   const n=Math.ceil(span/1.68);
   for(let i=0;i<=n;i++){
     const d=r.entry+span*i/n;
     for(let j=0;j<arch.length;j++){
       const [x,h]=arch[j],k=v.length/3,f=k-arch.length;
       v.push(...at(d,x,h));st.push(x,d,h);
       if(i&&j)index.push(k,k-1,f,f,f-1,k-1);
     }
   }
   surface(v,st,index,boreMaterial,192);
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
}
