import * as T from 'three';
import {sunlight} from './sun.js';
import {soffit} from './raffles-plan.js';
import {glazing} from './glazing.js';
import {gridPosition} from './grid-position.js';
import {radiusY as ry,radiusZ as rz,half,cap,at,center,angle,liftU,liftV,skyDeck,bridgeBay} from './crystal-plan.js';

const N=32,B=64,A=2*Math.PI/N,STEP=2*half/B;
function ring(u,a,r=1){return at(u,Math.max(soffit,center+r*ry*Math.sin(a)),r*rz*Math.cos(a));}
function skin(opaque=false){
 // The pleating is modelled at the primary structural bays. Small mullions
 // are band-limited in the shader to keep the silhouette clean across the river.
 const glass=new T.ShaderMaterial({transparent:!opaque,depthWrite:opaque,side:T.DoubleSide,uniforms:{...sunlight},
 defines:opaque?{OPAQUE_CASSETTES:1}:{},
 vertexShader:`
 varying vec2 st;
 varying float outsideView;
 varying vec3 sight,face,p;
 void main(){
   vec4 w=modelMatrix*vec4(position,1.);
   mat2 rot=mat2(${Math.cos(angle)},${Math.sin(angle)},${-Math.sin(angle)},${Math.cos(angle)});
   // Use one distance for the whole vault. A radius measured per pane
   // would put the glass behind one end in a different level of detail.
   vec2 eye=rot*(cameraPosition.xz-vec2(299.,122.));
   float distanceToSpine=length(vec3(max(0.,abs(eye.x)-${half}),eye.y,cameraPosition.y-${center}));
   outsideView=smoothstep(17.,137.,distanceToSpine);
   w.xyz+=normal*(.095*outsideView);
   p.xz=rot*(w.xz-vec2(299.,122.));
   p.y=w.y-${center};
   st=uv;sight=cameraPosition-w.xyz;face=normal;
   gl_Position=projectionMatrix*viewMatrix*w;
 }`,fragmentShader:`
 ${glazing}
 varying vec2 st; varying float outsideView; varying vec3 sight,face,p;
 float stripe(float q,float r,float aa){
   float d=abs(fract(q+.5)-.5);
   return clamp((min(d+aa,r)-max(d-aa,-r))/max(.0001,2.*aa),0.,1.);
 }
 void main(){
   if(p.y<${skyDeck-center}&&abs(p.x-(${liftU}))<.762&&abs(p.z-(${liftV}))<.719)discard;
   if(abs(abs(p.x)-${bridgeBay})<1.065&&p.z>4.27&&p.y> -2.812&&p.y< -1.114)discard;
   vec3 n=normalize(face),v=normalize(sight);
   bool outside=dot(n,v)>.0;
   if(!outside)n=-n;
   vec2 tile=floor(st);
   vec2 fw=max(vec2(.0001),.5*fwidth(st));
   float pane=towerHash(dot(tile,vec2(47.,1.)));
   float near=1.-smoothstep(.32,.71,max(fw.x,fw.y));
   float thin=max(stripe(st.x,.017,fw.x),stripe(st.y,.021,fw.y));
   float hatch=stripe(st.x*.5,.011,fw.x*.5);
   float s=sign(mod(tile.y,2.)-.5);
   float cut=stripe(st.x+s*st.y,.017,fw.x+fw.y);
   float rim=clamp((thin+cut*.54+hatch*.62)*near,0.,1.);
   float corrugation=abs(fract(st.x*.25)-.5);
   float end=1.-smoothstep(47.51,50.74,abs(p.x));
   float alloy=smoothstep(1.43,1.63,p.y-.85*corrugation)*end;
   alloy*=mix(.243,1.,step(.24,fract(tile.x*.125)));
   alloy=max(alloy,1.-smoothstep(-2.67,-2.56,p.y));
   float glint=pow(1.-clamp(dot(n,v),.0,1.),3.);
   vec3 silver=mix(vec3(.059,.109,.133),vec3(.566,.676,.689),day);
   float k=.861+.28*pane;
   silver*=k*mix(.77,1.13,smoothstep(-.15,.34,dot(n,sun)));
   vec3 tint=mix(vec3(.013,.046,.073),vec3(.057,.147,.184),glint);
   vec3 r=reflect(-v,n);
   if(day>.5)tint=glazing(v,n,77.31,pane,.47,fw.x)*vec3(.645,.941,.929);
   else tint+=vec3(.096,.053,.016)*pow(.5+.5*sin(13.*r.x+27.*r.z),18.);
   float shiny=pow(max(.0,dot(sun,r)),122.);
   float tintAlpha=outside?.338+.38*glint:.077+.157*glint;
   float coverage=clamp(alloy*.815+rim*.933,0.,1.);
   vec3 steel=mix(silver,vec3(.93,.78,.583),hatch*.41*(1.-day));
   vec3 c=mix(tint,steel,coverage);
   c+=day*(.72+.59*coverage)*shiny;
   // Sky reconstruction replaces transparent fragments at infinite depth.
   // Seen from the river, let the rear sheet provide a continuous backdrop.
   // Fade the front into a filtered surface as the girders become subpixel.
   // Leave both sightlines through the promenade completely open inside.
   if(outsideView>.0){
     float mainRib=stripe(st.x*.0625,.016,fw.x*.0625);
     float bay=stripe(st.x*.25,.02,fw.x*.25);
     float belt=stripe(st.y*.125,.022,fw.y*.125);
     float girder=clamp(bay*.57+mainRib*.54+belt*.38,0.,1.);
     float edge=1.-smoothstep(.0,.42+fw.y,abs(p.y+2.655));
     float underside=1.-smoothstep(-3.83,-2.44,p.y);
     vec3 casing=mix(vec3(.143,.239,.268),vec3(.448,.565,.618),.54+.46*n.y);
     casing=mix(vec3(.067,.137,.203),casing,day);
     if(!outside){
       c=mix(casing,steel,.22+.58*coverage);
     }else{
       vec3 paneColor=mix(tint,casing,.33+.14*glint);
       vec3 front=mix(paneColor,steel,clamp(coverage*.64+alloy*.14+girder*.81,0.,1.));
       front*=1.-.29*underside;
       front+=vec3(.38,.31,.22)*edge*.44;
       front+=vec3(1.0,.748,.46)*(girder*.307+edge*.614+.066)*(1.-day);
       front+=day*shiny*.51;
       c=mix(c,front,outsideView);
       tintAlpha=mix(tintAlpha,1.,outsideView);
     }
   }
   bool solid=coverage>=.591||outsideView>=.9999||(!outside&&outsideView>.0);
   #ifdef OPAQUE_CASSETTES
     if(!solid)discard;
     gl_FragColor=vec4(c,1.);
   #else
     if(solid)discard;
     gl_FragColor=vec4(c,mix(tintAlpha,1.,coverage));
   #endif
 }`});
 glass.forceSinglePass=true;
 return glass;
}
export function canopy({put,box,beam},alloy,frame,pearl){
 const vertices=[],normals=[],coords=[],index=[];
 const step=Math.PI/12,c=Math.cos(angle),s=Math.sin(angle);
 const sections=[];
 for(let j=-6;j<=B+6;j++){
   const tilt=(j<0?j:Math.max(0,j-B))*step;
   const u=-half+Math.max(0,Math.min(j,B))*STEP+cap*Math.sin(tilt),r=Math.cos(tilt);
   const line=[];
   for(let i=0;i<=N;i++){
     const a=i*A,pleat=!(j%2)||tilt||i>=17&&i<=29?0:.018;
     const p=ring(u,a,r*(1+pleat));line.push(p);
     const id=vertices.length/3;
     vertices.push(...p);
     // Smooth across each cap but leave the folded upper skin faceted.
     const x=Math.sin(tilt)+(tilt===0&&i<17?(j%2?.113:-.113):0);
     const z=p[1]===soffit?0:r*Math.cos(a)*ry/rz;
     normals.push(x*c+z*s,r*Math.sin(a),z*c-x*s);
     coords.push((j+6)*2,i*2);
     if(j> -6&&i>0)index.push(id-N-2,id-1,id,id-N-2,id,id-N-1);
   }
   sections.push(line);
   if(j===-6)continue;
   const previous=sections.at(-2);
   for(let k=0;k<N;k++){
     const end=j<=0||j>B;
     const door=(j===1||j===2)&&k>=20&&k<=23;
     const channel=k>=28&&k<=30&&Math.abs(Math.abs(u)-bridgeBay)<1.114;
     if(!channel&&j!==B+6&&!(door&&j===1)&&j%2===0&&!(end&&k>=19&&k<=28&&j!==0)){
       const main=j%8===0;
       beam(line[k],line[k+1],main?.123:.048,main?frame:alloy);
     }
     if(door)continue;
     if(end&&k%4===0&&k!==24)beam(previous[k],line[k],.061,frame);
     if(!end&&j%2===0&&!(k>=28&&k<=30&&Math.abs(Math.abs(u-STEP)-bridgeBay)<2.84)){
       const left=sections.at(-3);
       const diag=((j>>1)+k)%4===0,other=((j>>1)-k+64)%4===0;
       if(diag)beam(left[k],line[k+1],.068,frame);
       if(other)beam(left[k+1],line[k],.068,frame);
     }
   }
 }
 const g=new T.BufferGeometry();
 const {center:origin,scale}=gridPosition(g,vertices,436);
 g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(normals,v=>Math.round(Math.max(-1,Math.min(v,1))*127)),3,true));
 g.setAttribute('uv',new T.Uint8BufferAttribute(coords,2));g.setIndex(index);
 for(const opaque of [true,false]){
   const mesh=put(new T.Mesh(g,skin(opaque)),...origin);mesh.scale.setScalar(scale);
   mesh.userData.noMerge=true;
 }
 for(let i=0;i<N;i++){
   if(i===29||i===30){
      for(const [a,b] of [[-half,-bridgeBay-1.1],[-bridgeBay+1.1,bridgeBay-1.1],[bridgeBay+1.1,half]])
         beam(ring(a,i*A),ring(b,i*A),.053,alloy);
      continue;
   }
   if(i>=20&&i<24){
      beam(ring(-half+STEP*2,i*A),ring(half,i*A),.053,alloy);continue;
   }
   beam(ring(-half,i*A),ring(half,i*A),i%8===0?.124:.043,i%8===0?pearl:alloy);
 }
 // Three longitudinal trusses joined at each floor beam. The central
 // chord stays above the promenades, keeping both viewing ends open.
 const n=32,stepU=2*half/n;
 for(const offset of [-3.894,0,3.894]){
   const low=offset?-2.559:2.513,top=offset?2.477:4.453;
   const node=(j,d)=>at(-half+stepU*j,center+(d?top:low),offset);
   for(let d=0;d<2;d++){
     if(offset>0&&!d){
       for(const [a,b] of [[-half,-bridgeBay-1.068],[-bridgeBay+1.068,bridgeBay-1.068],[bridgeBay+1.068,half]])
         beam(at(a,center+low,offset),at(b,center+low,offset),.14,frame);
     }else beam(node(0,d),node(n,d),.14,frame);
   }
   for(let j=0;j<n;j++){
     if(j%2===0||j===n-1)beam(node(j,0),node(j,1),.133,alloy);
     beam(node(j,j%2),node(j+1,(j+1)%2),.118,frame);
     for(const d of [0,1])if(!(offset>0&&!d&&(j===11||j===21)))box(.317,.259,.214,alloy,...node(j,d),angle);
   }
 }
 for(let j=0;j<=n;j+=2){
   const u=-half+stepU*j;
   box(.143,.141,7.832,alloy,...at(u,center+2.468,0),angle);
   for(const k of [-1,1]){
     beam(at(u,center+2.468,k*3.894),at(u,center+4.438,0),.141,alloy);
     box(.134,.041,2.77,pearl,...at(u,center+2.372,1.937*k),angle);
   }
 }
}
