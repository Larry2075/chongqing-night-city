import {riverLight,atmosphere,rings} from './river-light.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import * as T from 'three';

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
uniform sampler2D image,zbuffer,glare,veil,localLight;
uniform vec2 px;
uniform mat4 invVP,vp;
uniform vec3 eye;
uniform float time,camNear,camFar;
varying vec2 uv0;
${noise}
float linearZ(float z){return camNear*camFar/(camFar-z*(camFar-camNear));}
float depthAt(vec2 uv){return linearZ(texture2D(zbuffer,uv).r);}
vec3 world(vec2 uv,float d){vec4 p=invVP*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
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
void main(){
 vec2 uv=uv0;
 float d=texture2D(zbuffer,uv).r;
 vec3 p=world(uv,d),ray=normalize(p-eye);
 float dist=distance(p,eye),z=linearZ(d);
 vec4 sample0=texelFetch(image,ivec2(gl_FragCoord.xy),0);
 vec3 color=sample0.rgb;
 vec3 ax=dFdx(p),ay=dFdy(p);
 vec3 n=normalize(cross(ax,ay)+vec3(0.,.00000001,0.));
 float foot=max(.0008,min(length(ax),length(ay)));
 float range=dist;
 bool sky=d>=1.;
 if(sky)color=skyline(ray);
 else{
   // Suppress the wet-ground pass on the river. This loose band only guards
   // nearby effects, so depth precision no longer determines the water colour.
   if(p.y>.27||range>260.){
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
     if(range<200. && up>.91 && p.y<33. && energy<.33){
       color=wetStreet(color,p,ray,n,range,foot);
     }
     float height=1.-smoothstep(17.,41.,p.y);
     color+=height*diffuse*(.016+.033*up+color*.29)*local;
     // Break up the hard edge of cool uplight beneath the galleries.
     color*=1.-.14*diffuse*(1.-up)*exp(-abs(p.y-5.9)*.63);
     float detail=1.-smoothstep(.025,.37,foot);
     if(detail>.0){
       vec2 plane=abs(n.y)>.65?p.xz:abs(n.x)>.68?p.zy:p.xy;
       float m=field(plane*vec2(13.,21.))-.5;
       float stains=field(plane*vec2(3.35,.65))-.5;
       float grit=hash12(floor(plane*74.))-.5;
       color*=1.+(m*.174+stains*.26+grit*.14)*detail*diffuse;
     }
   }
   float fog=1.-exp(-range*(.00069+.00050*exp(-max(0.,p.y)*.024)));
   float basin=exp(-abs(p.y-17.)*.022)*smoothstep(170.,780.,range);
   fog+=.13*basin*(1.-fog);
   fog*=smoothstep(14.,95.,range);
   color=mix(color,mistColor(ray)*(.18+.71*smoothstep(110.,800.,range)),fog);
   if(range>845.)color=mix(color,skyline(ray),smoothstep(845.,1540.,range));

 }
 vec3 bloom=texture2D(glare,uv).rgb;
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
 float amount=streak*smoothstep(.87,1.,hash12(floor(drop)));
 color+=amount*(vec3(.013,.017,.021)+min(.42*fogGlow,vec3(.10)));
 vec2 q=(uv-.5)*vec2(1.28,1.);
 color*=1.05*(1.-dot(q,q)*.40);
 color=film(max(color-vec3(.0019,.00225,.0028),vec3(0.))*vec3(1.072,1.046,1.034));
 vec3 display=mix(12.92*color,1.055*pow(color,vec3(1./2.4))-.055,step(vec3(.0031308),color));
 display+=(hash12(floor(uv/px))-.5)*.009;
 gl_FragColor=vec4(clamp(display,0.,1.),1.);
}`;

export function nightRenderer(R,scene,w,h,mobile,{lightMap,reflectionExclusions,river,waterline}){
 const floatOK=R.extensions.has('EXT_color_buffer_float');
 // Packed, positive HDR has the same storage cost as RGBA8 and preserves
 // subpixel highlights above 1.0.
 const format=floatOK?{format:T.RGBFormat,type:T.HalfFloatType,internalFormat:'R11F_G11F_B10F'}:{};
 const target=(factor,depthBuffer=false)=>new T.WebGLRenderTarget(Math.round(w/factor),Math.round(h/factor),{...format,depthBuffer});
 const color=target(1,true),mirror=target(mobile?3.5:2.6,true);
 color.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
 const tight=target(4),tmp=target(4),wide=target(12),tempWide=target(12);
 const mirrored=new T.PerspectiveCamera(),flip=new T.Matrix4().makeScale(1,-1,1);
 const flipPlane=flip.clone().setPosition(0,-.04,0);
 mirrored.matrixAutoUpdate=false;
 const aaTarget=new T.WebGLRenderTarget(w,h,{type:T.UnsignedByteType,depthBuffer:false});
 const aa=new T.ShaderMaterial({...FXAAShader,uniforms:T.UniformsUtils.clone(FXAAShader.uniforms),depthTest:false,depthWrite:false});
 aa.uniforms.resolution.value.set(1/w,1/h);
 aa.uniforms.tDiffuse.value=aaTarget.texture;
 const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),null);quad.frustumCulled=false;screen.add(quad);
 const uniforms=values=>Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]));
 const u=uniforms({image:color.texture,zbuffer:color.depthTexture,glare:tight.texture,veil:wide.texture,
   mirrorMap:mirror.texture,localLight:lightMap,px:new T.Vector2(1/w,1/h),mirPx:new T.Vector2(1/mirror.width,1/mirror.height),
   invVP:new T.Matrix4(),vp:new T.Matrix4(),eye:new T.Vector3(),time:0,camNear:0,camFar:0});
 // Perspective interpolation gives a stable water position even at the far
 // bank. Drawing it last among opaque objects leaves only visible fragments
 // to shade and lets transparent lights blend over the real river colour.
 const surface=new T.ShaderMaterial({
   uniforms:{mirrorMap:u.mirrorMap,px:u.px,mirPx:u.mirPx,eye:u.eye,time:u.time,boat:{value:waterline}},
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
     uniform float time;
     varying vec3 surface;
     vec2 uv0;
     ${noise}
     ${rings}
     ${riverLight}
     void main(){
       uv0=gl_FragCoord.xy*px;
       vec3 ray=surface-eye;
       gl_FragColor=vec4(water(surface,normalize(ray),length(ray)),1.);
     }`
 });
 for(const mesh of river){mesh.material=surface;mesh.renderOrder=10;}
 const final=new T.ShaderMaterial({uniforms:u,vertexShader:fullscreen,fragmentShader:nightShader,
   defines:{AO_TAPS:mobile?4:10,SSR_TAPS:mobile?9:16},depthWrite:false,depthTest:false});
 const blur=new T.ShaderMaterial({uniforms:uniforms({source:null,direction:new T.Vector2(),threshold:0}),vertexShader:fullscreen,
 fragmentShader:`varying vec2 uv0;uniform sampler2D source;uniform vec2 direction;uniform float threshold;
 void main(){
   vec3 c=vec3(0.);float weight=0.;
   for(int i=-5;i<=5;i++){
     float f=float(i),a=exp(-f*f*.108);
     vec3 q=texture2D(source,uv0+direction*f).rgb;
     float lum=max(q.r,max(q.g,q.b));
     q*=mix(1.,smoothstep(.12,.61,lum)*.94,threshold);
     c+=q*a;weight+=a;
   }
   gl_FragColor=vec4(c/weight,1.);
 }`,depthTest:false,depthWrite:false});
 function filter(src,dst,x,y,b){
   blur.uniforms.source.value=src.texture;blur.uniforms.threshold.value=b;
   blur.uniforms.direction.value.set(x/w,y/h);quad.material=blur;
   R.setRenderTarget(dst);R.render(screen,flat);
 }
 const mask=[],baseW=w,baseH=h;
 let aspect=16/9;
 function fit(ratio){
   // Portrait roaming trades horizontal for vertical pixels within the same
   // allocation budget. Fixed cameras always use the original 16:9 canvas.
   aspect=ratio;
   const width=ratio===16/9?baseW:Math.floor(Math.sqrt(baseW*baseH*ratio));
   const height=ratio===16/9?baseH:Math.floor(width/ratio);
   if(w===width&&h===height)return;
   w=width;h=height;
   const down=(rt,factor)=>rt.setSize(Math.round(w/factor),Math.round(h/factor));
   down(color,1);down(mirror,mobile?3.5:2.6);
   down(tight,4);down(tmp,4);down(wide,12);down(tempWide,12);down(aaTarget,1);
   R.setSize(w,h,false);
   aa.uniforms.resolution.value.set(1/w,1/h);
   u.px.value.set(1/w,1/h);u.mirPx.value.set(1/mirror.width,1/mirror.height);
 }
 return function draw(view,seconds){
    if(view.aspect!==aspect)fit(view.aspect);
    view.updateMatrixWorld();
    u.camNear.value=view.near;u.camFar.value=view.far;u.eye.value.copy(view.position);
    u.time.value=seconds;
    u.invVP.value.multiplyMatrices(view.matrixWorld,view.projectionMatrixInverse);
    u.vp.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    // Reflect both basis and projection. Off-axis projection is used by the dolly zoom.
    mirrored.matrix.multiplyMatrices(flipPlane,view.matrixWorld).multiply(flip);
    mirrored.position.setFromMatrixPosition(mirrored.matrix);
    mirrored.matrixWorldNeedsUpdate=true;
    mirrored.projectionMatrix.copy(view.projectionMatrix);
    mirrored.projectionMatrix.elements[9]*=-1;
    mirrored.projectionMatrixInverse.copy(mirrored.projectionMatrix).invert();
    mirrored.near=view.near;mirrored.far=view.far;
    R.setClearColor(0x172737,1);R.setRenderTarget(mirror);
    for(const obj of reflectionExclusions)if(obj.visible){obj.visible=false;mask.push(obj)}
    R.render(scene,mirrored);
    for(const obj of mask)obj.visible=true;
    mask.length=0;
    R.setClearColor(0x08111e,1);R.setRenderTarget(color);R.render(scene,view);
    filter(color,tmp,1.95,0,1);filter(tmp,tight,0,2.35,0);
    filter(tight,tempWide,12,0,0);filter(tempWide,wide,0,13,0);
    quad.material=final;R.setRenderTarget(aaTarget);R.render(screen,flat);
    quad.material=aa;R.setRenderTarget(null);R.render(screen,flat);
 };
}
