import {pool} from '../data/gailan-basin.js';
import {resolveDisplay} from './display-edges.js';
import {waterVisibility} from './water-visibility.js';
import {EAST_SCALE,NORTH_SCALE} from '../data/site-survey.js';
import {carReflection} from './reflections.js';
import {day,mode,gold,sun,sunlight,skyCode} from './sun.js';
import {joints,silhouetteShader} from './actor-shadow.js';
import {daylight} from './daylight.js';
import {peopleShadows,streetShadows,shadowCode} from './shadow.js';
import {dusk} from './atmosphere.js';
import {riverLight,atmosphere,rings} from './river-light.js';
import * as T from 'three';

import {bikeMode,interior,carPosition,carGround,carMotion,foot,driveFade,skiff,propeller} from './vehicle-state.js';
const fullscreen='varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
const noise=`float hash12(vec2 a){
 vec3 p=fract(a.xyx*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float field(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash12(i),hash12(i+vec2(1.,0.)),f.x),mix(hash12(i+vec2(0.,1.)),hash12(i+1.),f.x),f.y);
}
float clouds(vec2 p){
 float result=0.;
 mat2 r=mat2(1.64,-1.23,1.23,1.64);
 float a=.52;
 for(int i=0;i<5;i++){result+=a*field(p);a*=.5;p=r*p+37.8;}
 return result;
}
`;
const nightShader=`
uniform sampler2D image,zbuffer,glareBuffer,veil,localLight;
uniform vec2 px;
uniform vec2 firstPixel;
uniform mat4 rayBasis,vp;
uniform vec3 eye;
uniform float time,camNear,camFar,dusk,driveFade,interior,bikeMode;
uniform vec4 carPosition,carGround,carMotion,footPoint;
varying vec2 uv0;
${noise}
float linearZ(float z){return camNear*camFar/(camNear+(1.-z)*(camFar-camNear));}
float depthAt(vec2 uv){return linearZ(texture2D(zbuffer,uv).r);}
// Unproject a camera-space ray before adding the eye back. This keeps
// distant water from alternating between pavement lighting and river haze.
vec3 worldRay(vec2 uv){return (rayBasis*vec4(uv*2.-1.,0.,1.)).xyz;}
${atmosphere}
${rings}
float occ(vec2 uv,float z,float footprint){
 vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
 vec4 near4=vec4(depthAt(uv-dx),depthAt(uv+dx),depthAt(uv-dy),depthAt(uv+dy))-z;
 vec2 grad=vec2(abs(near4.x)<abs(near4.y)?-near4.x:near4.y,abs(near4.z)<abs(near4.w)?-near4.z:near4.w);
 float spread=min(46.,.91/footprint);
 float angle=hash12(floor(uv/px))*6.283;
 vec2 axis=vec2(cos(angle),sin(angle));
 float amount=0.;
 for(int i=0;i<AO_TAPS;i++){
   float u=(float(i)+.55)/float(AO_TAPS);
   vec2 offset=floor(axis*(1.8+u*u*spread)+.5);
   float dz=z-depthAt(uv+px*offset);
   float r2=dot(offset,offset)*footprint*footprint+dz*dz;
   amount+=clamp(((dz+dot(grad,offset))-.006)*inversesqrt(r2+.00017)-.13,0.,1.)*max(0.,1.-r2*.49);
   axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
 }
 return 1.-min(.54,amount*1.49/float(AO_TAPS));
}
// Wet pavement uses perspective-correct depth intersections. The river has its
// own mirrored camera, so a tower above the current frame can still reflect.
vec3 wetStreet(vec3 c,vec3 p,vec3 ray,vec3 n,float dist,float foot){
 vec3 refl=reflect(ray,n);
 float a=field(p.xz*.71+5.);
 float f=field(p.xz*7.1);
 float wet=.225+.50*smoothstep(.39,.67,a)+.085*f;
 float ring=0.;
 if(foot<.054&&wet>.47){
   ring=rippleRing(p.xz*2.9,time*1.75)*(1.-smoothstep(.008,.054,foot));
   refl.xz+=ring*vec2(.048,.031);
   wet+=ring*.21;
 }
 float fres=.13+.68*pow(1.-abs(dot(ray,n)),3.);
 vec3 q=p+refl*max(.048,foot*1.9)+n*.052;
 float stride=max(.083,dist*.009);
 vec3 result=vec3(.015,.027,.043);
 for(int i=0;i<SSR_TAPS;i++){
   q+=stride*refl;
   vec4 s=vp*vec4(q,1.);
   vec2 uv=s.xy/s.w*.5+.5;
   if(any(lessThan(uv,vec2(.0)))||any(greaterThan(uv,vec2(1.)))||s.w<=0.)break;
   float gap=s.w-depthAt(uv);
   if(gap>0.&&gap<stride*2.1){
     uv+=vec2((f-.5)*.008,(a-.5)*.033);
     float edge=smoothstep(0.,.09,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
     vec3 hit=texture2D(image,uv).rgb*.36+texture2D(image,uv+px*vec2(1.,2.)).rgb*.32+texture2D(image,uv-px*vec2(1.,2.)).rgb*.32;
     result=mix(result,hit,edge);break;
   }
   stride*=1.32;
 }
 return c*(1.-.2*wet)+result*(fres*wet*(.36+.43*f))+.08*abs(ring)*vec3(.64,.77,.85);
}
vec3 film(vec3 c){
 c=max(c,vec3(0.));
 // Soft knee, with channel headroom for sodium vapour and warm window light.
 vec3 a=c*(2.19*c+.16)/(c*(2.06*c+.78)+.175);
 return clamp(a,0.,1.);
}
// A fragment quad can straddle a cable and the sky, or a pedestrian and
// the road. Prefer the neighbour at matching depth for the two tangents.
// When both sides are discontinuities, orient the subpixel face toward
// the eye rather than lighting it as a ground plane.
vec3 tangentAt(vec2 uv,vec2 offset,vec3 axis,vec3 stepRay,float z){
 float ahead=depthAt(uv+offset),back=depthAt(uv-offset);
 bool f=abs(ahead-z)<abs(back-z);
 float a=f?ahead:back;
 if(abs(a-z)>length(stepRay)*z*11.)return stepRay*z;
 return stepRay*a+axis*(f?a-z:z-a);
}
${skyCode}
${shadowCode}
${silhouetteShader}
${daylight}
void main(){
 // Source survey coordinates are east / up / north. Present the corrected
 // handedness once, without changing the shared reflection projection.
 vec2 screen=gl_FragCoord.xy+firstPixel;
 float last=float(textureSize(image,0).x)-.5;
 vec2 uv=vec2(1.-clamp(screen.x,.5,last)*px.x,clamp(screen.y*px.y,px.y*.5,1.-px.y*.5));
 float d=texture2D(zbuffer,uv).r;
 float z=linearZ(d);
 vec3 axis=worldRay(uv),p=eye+axis*z,ray=normalize(axis);
 float dist=length(axis)*z;
 vec3 color=texelFetch(image,ivec2(uv*vec2(textureSize(image,0))),0).rgb;
 vec3 ax=-dFdx(p),ay=dFdy(p);
 vec3 dx=-dFdx(axis),dy=dFdy(axis);
 if(dot(ax,ax)>dot(dx,dx)*z*z*2.81)ax=tangentAt(uv,vec2(px.x,0.),axis,dx,z);
 if(dot(ay,ay)>dot(dy,dy)*z*z*2.81)ay=tangentAt(uv,vec2(0.,px.y),axis,dy,z);
 vec3 n=normalize(cross(ax,ay)+vec3(0.,.00000001,0.));
 float foot=max(.0008,min(length(ax),length(ay)));
 float range=dist;
 bool sky=d>=1.;
 if(day>.5){gl_FragColor=vec4(daylightFrame(uv,color,p,n,ray,dist,z,foot,sky),1.);return;}
 if(sky)color=skyline(ray);
 else{
   // A depth-buffer step grows as z². Use the projected vertical error
   // near the river plane instead of a constant cutoff at high altitude.
   float bank=.27+min(1.24,abs(eye.y)*z*(1.8e-7/camNear));
   bool creek=p.z>1167.&&p.z<1262.&&p.x< -179.&&p.x> -418.&&abs(p.y-${pool.toFixed(3)})<.011;
   if(p.y>bank&&!creek){
     vec2 lightUV=(p.xz+vec2(155.,290.))*1.34/1024.;
     vec2 lightRB=texture2D(localLight,clamp(lightUV,.002,.998)).rg;
     vec3 local=vec3(lightRB.r,dot(lightRB,vec2(.41,.65)),lightRB.g);
     float up=max(0.,n.y);
     float energy=dot(color,vec3(.28,.57,.15));
     float diffuse=1.-smoothstep(.19,.78,energy);
     if(range<220.)color*=mix(1.,occ(uv,z,foot),diffuse*.98);
     float bounce=1.-smoothstep(1.,10.,abs(p.y-6.));
     float along=1.-smoothstep(25.,57.,abs(p.x));
     float under=1.-smoothstep(5.,28.,abs(p.z-5.));
     color+=vec3(.026,.008,.0018)*bounce*along*under*diffuse*(.35+.65*up);
     bool vehicle=carPosition.y>0.&&distance(p.xz,carPosition.xz)<(bikeMode>.5?.446:.966)&&p.y>carPosition.y+.048&&p.y<carPosition.y+.66;
     float cloth=0.;
     if(footPoint.w>1.5&&footPoint.y>0.&&distance(footPoint.xyz,p)<1.12){
       cloth=tailored(p-footPoint.xyz);
     }
     // The packed HDR buffer has no spare alpha. A grass blade's green
     // channel dominates red; wet tiles, stone and asphalt retain blue.
     // Reject leafy slopes before tracing the reflection ray.
     if(cloth<.3&&range<200. && up>.91 && p.y<33. && energy<.33 && !vehicle){
       float leaf=smoothstep(.148,.291,1.-color.r/max(.0032,color.g))*
         smoothstep(.696,.823,color.g/max(.0032,color.b));
       if(leaf<.988)color=mix(wetStreet(color,p,ray,n,range,foot),color,leaf);
     }
     if(footPoint.y>0. && range<3.){
       vec3 d=p-footPoint.xyz;
       float ground=1.-smoothstep(.017,.11,abs(d.y));
       if(footPoint.w>1.5&&dot(d,d)<.21)color*=1.-soleShadow(d)*up;
       else color*=1.-.53*exp(-dot(d.xz,d.xz)*58.)*up*ground;
     }
     // World-space headlamps and brake lights follow the actual deck slope.
     // Lighting existing depth samples costs no extra shadow map or draw pass.
     if(carPosition.y>0. && range<23. && !vehicle){
       vec2 q=p.xz-carPosition.xz;
       float a=dot(q,carMotion.xy);
       float b=abs(dot(q,vec2(carMotion.y,-carMotion.x)));
       float tilt=dot(q,vec2(carMotion.y,-carMotion.x))*carGround.x;
       float altitude=p.y-carPosition.y-a*carPosition.w-tilt-carGround.z;
       float road=1.-smoothstep(.038,.195,abs(altitude));
       bool bike=bikeMode>.5;
       float shade=bike?1.-smoothstep(-.034,.117,length(vec2(max(.0,abs(a)-.252),b))-.047):
          1.-smoothstep(.025,.19,max(b-.293,abs(a)-.673));
       color*=1.-.81*shade*up*road*exp(-carGround.y*3.48);
       altitude-=carGround.y;
       if(a>(bike?.287:.64)){
         float y=abs((altitude-.125)/(a*.076+.19));
         float s=(b-(bike?0.:.218))/(.107+.247*a);
         float beam=exp(-s*s-y*y)*smoothstep(bike?.31:.68,bike?1.276:1.94,a)*(1.-smoothstep(5.,16.,a));
         vec3 tint=vec3(.82,.936,1.);
         color+=beam*tint*(1.-.613*cloth)*(.053+.104*up+min(color*1.25,vec3(.27)));
       }else if(a<(bike?-.298:-.43)){
         float l=-a-(bike?.343:.72);
         float s=(b-(bike?0.:.225))/(.064+.133*max(l,0.));
         float mirror=exp(-s*s-max(0.,l)*1.23)*smoothstep(-.055,.11,l);
         float brake=carMotion.z;
         color+=vec3(1.,.021,.007)*(.19+brake*.52)*mirror*up*road;
         if(carMotion.w<-.1)color+=vec3(.37,.39,.41)*mirror*up*road;
       }
     }
     if(dusk>.0 && !vehicle && p.y>.31){
       vec3 sun=normalize(vec3(-.879,.34,-.475));
       float direct=max(dot(sun,n),0.);
       // Retain topography at grazing angles. Distant faces should
       // respond to the broad twilight, not form a plane of white glareBuffer.
       direct*=.92-.39*smoothstep(410.,1120.,range);
       float high=smoothstep(4.,49.,p.y);
       vec3 cold=vec3(.025,.047,.089)*(.28+.72*up+.43*high);
       vec3 warm=vec3(.139,.054,.021)*direct*(.31+.69*high);
       vec3 light=vec3(.26,.38,.49)+smoothstep(vec3(.0),vec3(.55),color)*1.83;
       float spec=pow(max(0.,dot(reflect(ray,n),sun)),32.)*(1.-smoothstep(26.,340.,range));
       color+=dusk*((cold+warm)*light*diffuse+vec3(.56,.153,.017)*spec*.145);
       color+=dusk*min(vec3(.067),color*vec3(.27,.43,.57))*(.28+.72*high);
     }
     float height=1.-smoothstep(17.,41.,p.y);
     color+=height*diffuse*(1.-.21*cloth)*(.016+.033*up+color*.29)*local;
     // Break up the hard edge of cool uplight beneath the galleries.
     color*=1.-.14*diffuse*(1.-up)*exp(-abs(p.y-5.9)*.63);
     float detail=1.-smoothstep(.025,.37,foot);
     if(detail>.0){
       vec2 plane=abs(n.y)>.65?p.xz:abs(n.x)>.68?p.zy:p.xy;
       float m=field(plane*vec2(13.,21.))-.5;
       float stains=field(plane*vec2(3.35,.65))-.5;
       float grit=hash12(floor(plane*74.))-.5;
       color*=1.+(m*.174+stains*.26+grit*.14)*detail*diffuse*(1.-.92*cloth);
     }
   }
   // Keep parallax on the surveyed ridges. High air clears faster than
   // the low, sodium-lit mist that collects on the river.
   float fog=1.-exp(-range*(.000205+.000282*exp(-max(0.,p.y)*.023)));
   float air=smoothstep(240.,1140.,range);
   float basin=exp(-abs(p.y-17.)*.022)*smoothstep(170.,780.,range);
   fog+=.038*basin*(1.-fog);
   fog*=smoothstep(14.,95.,range);
   float luminance=dot(color,vec3(.299,.587,.114));
   color*=1.+air*.14+smoothstep(.071,.33,luminance)*(.184+.61*air);
   vec3 scattered=mistColor(ray)*(.13+.76*smoothstep(110.,890.,range));
   color=mix(color,scattered,fog*(1.-.56*smoothstep(.058,.49,luminance))*(1.-.49*dusk));
   if(range>1850.)color=mix(color,skyline(ray),smoothstep(1850.,3300.,range));

 }
 vec3 bloom=texture2D(glareBuffer,uv).rgb;
 vec3 fogGlow=texture2D(veil,uv).rgb;
 float halo=.92-.21*smoothstep(62.,180.,range);
 color+=halo*(bloom*.29+fogGlow*.135);
 float br=max(color.r,max(color.g,color.b));
 float haze=exp(-abs(ray.y)*4.6)*smoothstep(80.,460.,range);
 color+=fogGlow*vec3(.11,.114,.132)*haze;
 // Amber lamps and deep blue ambient light keep independent white points.
 color=mix(color*vec3(.83,.99,1.07),color,smoothstep(.012,.18,br));
 // Fine rain against a backlight, without a full-screen overlay of large lines.
 vec2 drop=vec2(uv.x+.154*uv.y,uv.y)*vec2(437.,9.);
 float row=hash12(vec2(floor(drop.x),33.));
 drop.y+=time*(5.5+3.*row)+row*25.;
 vec2 da=fract(drop);
 float streak=(1.-smoothstep(.02,.19,abs(da.x-.52)))*(1.-smoothstep(.015,.19,abs(da.y-.5)));
 float amount=streak*(1.-interior)*smoothstep(.87,1.,hash12(floor(drop)));
 color+=(1.-dusk)*amount*(vec3(.013,.017,.021)+min(.42*fogGlow,vec3(.10)));
 vec2 q=(uv-.5)*vec2(1.28,1.);
 color*=1.05*(1.-dot(q,q)*.40);
 color=film(max(color-vec3(.0019,.00225,.0028),vec3(0.))*vec3(1.072,1.046,1.034));
 vec3 display=mix(12.92*color,1.055*pow(color,vec3(1./2.4))-.055,step(vec3(.0031308),color));
 display+=(hash12(floor(uv/px))-.5)*.009;
 gl_FragColor=vec4(mix(clamp(display,0.,1.),vec3(.027,.042,.071),driveFade),1.);
}`;

export const detail={value:0};
export function nightRenderer(R,scene,w,h,mobile,{lightMap,reflectionExclusions,river,waterline,pedestrians},compressed){
 const floatOK=R.extensions.has('EXT_color_buffer_float');
 // Packed, positive HDR has the same storage cost as RGBA8 and preserves
 // subpixel highlights above 1.0.
 const format=floatOK?{format:T.RGBFormat,type:T.HalfFloatType,internalFormat:'R11F_G11F_B10F'}:{};
 const target=(factor,depthBuffer=false)=>new T.WebGLRenderTarget(Math.round(w/factor),Math.round(h/factor),{...format,depthBuffer});
 const color=target(1,true),mirror=target(mobile?3.65:3.32,true);
 color.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
 const tight=target(4),tmp=target(4),wide=target(12),tempWide=target(12);
 const mirrored=new T.PerspectiveCamera(),flip=new T.Matrix4().makeScale(1,-1,1);
 const flipPlane=flip.clone().setPosition(0,-.04,0);
 const plane=new T.Vector4(),corner=new T.Vector4();
 // Looking up from under a raised pool also sees the underside of its
 // double-sided riverbed. Use the water plane as the near plane of this
 // pass only. The y row transforms the plane through the scaled camera.
 function clipBasin(datum){
   const e=mirrored.matrix.elements,proj=mirrored.projectionMatrix;
   plane.set(e[1],e[5],e[9],e[13]-datum+.002);
   if(plane.w>-.002)return;
   corner.set(Math.sign(plane.x),Math.sign(plane.y),1,1).applyMatrix4(mirrored.projectionMatrixInverse);
   const scale=plane.dot(corner);
   if(scale<.0002)return;
   plane.multiplyScalar(2/scale);
   const p=proj.elements;
   p[2]=plane.x;p[6]=plane.y;p[10]=plane.z+1;p[14]=plane.w;
   mirrored.projectionMatrixInverse.copy(proj).invert();
 }
 mirrored.matrixAutoUpdate=false;
 const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),null);quad.frustumCulled=false;screen.add(quad);
 const uniforms=values=>Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]));
 const u=uniforms({firstPixel:new T.Vector2(),carPosition,carGround,carMotion,footPoint:foot,joints,image:color.texture,zbuffer:color.depthTexture,glareBuffer:tight.texture,veil:wide.texture,
   mirrorMap:mirror.texture,localLight:lightMap,px:new T.Vector2(1/w,1/h),mirPx:new T.Vector2(1/mirror.width,1/mirror.height),
   rayBasis:new T.Matrix4(),vp:new T.Matrix4(),eye:new T.Vector3(),time:0,camNear:0,camFar:0});
 // Perspective interpolation gives a stable water position even at the far
 // bank. Drawing it last among opaque objects leaves only visible fragments
 // to shade and lets transparent lights blend over the real river colour.
 const surface=new T.ShaderMaterial({
   uniforms:{dusk,...sunlight,mirrorMap:u.mirrorMap,px:u.px,mirPx:u.mirPx,eye:u.eye,time:u.time,boat:{value:waterline},skiff:{value:skiff},propulsor:{value:propeller}},
   defines:{WATER_TAPS:mobile?6:12,BOATS:waterline.length},
   vertexShader:`varying vec3 surface;
     void main(){
       surface=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform sampler2D mirrorMap;
     uniform vec2 px,mirPx;
     uniform vec3 eye;
     uniform float time,dusk;
     varying vec3 surface;
     vec2 uv0;
     ${noise}
     ${rings}
     ${skyCode}
     ${riverLight}
     void main(){
       uv0=gl_FragCoord.xy*px;
       vec3 ray=surface-eye;
       gl_FragColor=vec4(water(surface,normalize(ray),length(ray)),1.);
     }`
 });
 for(const mesh of river){mesh.material=surface;mesh.renderOrder=10;}
 const wantsMirror=waterVisibility(R,river,color);
 const capture=carReflection(R,scene,mobile,reflectionExclusions);
 const shades=streetShadows(R,scene,mobile,river);
 const people=peopleShadows(R,mirror,pedestrians);
 Object.assign(u,shades.uniforms,people.uniforms,sunlight);
 u.bikeMode=bikeMode;u.dusk=dusk;u.driveFade=driveFade;u.interior=interior;
 const final=new T.ShaderMaterial({uniforms:u,vertexShader:fullscreen,fragmentShader:nightShader,
   defines:{AO_TAPS:mobile?4:10,SSR_TAPS:mobile?9:16},depthWrite:false,depthTest:false});
 const present=resolveDisplay(R,screen,flat,quad,final,fullscreen);
 const blur=new T.ShaderMaterial({uniforms:uniforms({source:null,direction:new T.Vector2(),threshold:0}),vertexShader:fullscreen,
 fragmentShader:`varying vec2 uv0;uniform sampler2D source;uniform vec2 direction;uniform float threshold;
 void main(){
   vec3 c=vec3(0.);float weight=0.;
   for(int i=-5;i<=5;i++){
     float f=float(i),a=exp(-f*f*.108);
     vec3 q=texture2D(source,uv0+direction*f).rgb;
     float lum=max(q.r,max(q.g,q.b));
     q*=mix(1.,smoothstep(.12+1.03*floor(threshold*.5),.61+1.09*floor(threshold*.5),lum)*.94,min(1.,threshold));
     c+=q*a;weight+=a;
   }
   gl_FragColor=vec4(c/weight,1.);
 }`,depthTest:false,depthWrite:false});
 function filter(src,dst,x,y,b){
   blur.uniforms.source.value=src.texture;blur.uniforms.threshold.value=b;
   blur.uniforms.direction.value.set(x/w,y/h);quad.material=blur;
   R.setRenderTarget(dst);R.render(screen,flat);
 }
 const mask=[],baseW=w;
 let aspect=0,tier=-1;
 function fit(ratio){
   // Portrait roaming trades horizontal for vertical pixels within the same
   // allocation budget. Fixed cameras always use the original 16:9 canvas.
   aspect=ratio;
   tier=detail.value;
   // The HDR image, depth, reflections, light shafts and shadows are
   // all pixel allocations. Bound their *combined* area in every aspect.
   const high=mobile?1120:compressed?1600:1376;
   const target=tier===1?Math.min(mobile?658:960,baseW):tier===2?high:Math.min(baseW,compressed?1440:1248);
   const width=Math.max(40,Math.round(Math.sqrt(target*target*(9/16)*ratio)));
   const height=Math.max(40,Math.round(width/ratio));
   if(w===width&&h===height)return;
   w=width;h=height;
   const down=(rt,factor)=>rt.setSize(Math.round(w/factor),Math.round(h/factor));
   down(color,1);down(mirror,tier===1?4.6:mobile?3.65:3.32);
   down(tight,4);down(tmp,4);down(wide,12);down(tempWide,12);
   R.setSize(w,h,false);
   u.px.value.set(1/w,1/h);u.mirPx.value.set(1/mirror.width,1/mirror.height);
 }
 // The stored building and bridge surveys share an older linear map
 // projection. Correct its anisotropy at the camera. One scale per world
 // axis also preserves the registration of all floor and collision queries.
 const view=new T.PerspectiveCamera(),axis=new T.Vector3(),origin=new T.Vector3();
 const metric=new T.Vector3(EAST_SCALE,1,NORTH_SCALE);
 const fromMetres=new T.Matrix4().makeScale(1/metric.x,1,1/metric.z);
 view.matrixAutoUpdate=false;
 function draw(source,seconds){
    source.updateMatrixWorld();
    source.getWorldDirection(axis).multiply(metric).normalize();
    view.position.copy(source.position);view.aspect=source.aspect;
    view.near=source.near;view.far=source.far;
    view.matrix.identity().lookAt(origin,axis,source.up).premultiply(fromMetres).setPosition(source.position);
    view.matrixWorldNeedsUpdate=true;
    view.projectionMatrix.copy(source.projectionMatrix);
    view.projectionMatrixInverse.copy(source.projectionMatrixInverse);
    if(view.aspect!==aspect||tier!==detail.value)fit(view.aspect);
    view.updateMatrixWorld();
    u.camNear.value=view.near;u.camFar.value=view.far;u.eye.value.copy(view.position);
    u.time.value=seconds;
    u.rayBasis.value.copy(view.matrixWorld).setPosition(0,0,0).multiply(view.projectionMatrixInverse);
    u.vp.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    shades.prepare(view,tier);
    capture(view);
    if(wantsMirror(view)){
      // Reflect both basis and projection. Keep camera shifts intact.
      mirrored.userData.riverReflection=true;
      // This valley and the main river are separated by a levee. Share
      // the target and ease back to the river datum beyond the valley.
      const shore=Math.max(-417-view.position.x,view.position.x+181,1169-view.position.z,view.position.z-1260);
      flipPlane.elements[13]=pool*2-(2*pool+.04)*T.MathUtils.smoothstep(shore,12,67);
      mirrored.matrix.multiplyMatrices(flipPlane,view.matrixWorld).multiply(flip);
      mirrored.position.setFromMatrixPosition(mirrored.matrix);
      mirrored.matrixWorldNeedsUpdate=true;
      mirrored.projectionMatrix.copy(view.projectionMatrix);
      mirrored.projectionMatrix.elements[9]*=-1;
      mirrored.projectionMatrixInverse.copy(mirrored.projectionMatrix).invert();
      if(flipPlane.elements[13]>0)clipBasin(flipPlane.elements[13]*.5);
      mirrored.near=view.near;mirrored.far=view.far;
      R.setClearColor(day.value?0xb5d7ea:0x172737,1);R.setRenderTarget(mirror);
      let n=0;
      for(let i=0;i<reflectionExclusions.length;i++){
        const obj=reflectionExclusions[i];
        if(obj.visible){obj.visible=false;mask[n++]=obj;}
      }
      R.render(scene,mirrored);
      for(let i=0;i<n;i++)mask[i].visible=true;
    }
    R.setClearColor(0x08111e,1);R.setRenderTarget(color);R.render(scene,view);
    people.prepare(view,tier,foot.y>0?foot:carPosition);
    filter(color,tmp,1.95,0,day.value?2:1);filter(tmp,tight,0,2.35,0);
    filter(tight,tempWide,12,0,0);filter(tempWide,wide,0,13,0);
    present(w,h);
 }
 draw.exclude=shades.exclude;draw.invalidate=shades.invalidate;return draw;
}
