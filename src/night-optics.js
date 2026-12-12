import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import * as T from 'three';

const fullscreen='varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
const nightShader=`
uniform sampler2D image,zbuffer,mirrorMap,glare,veil,localLight;
uniform vec2 px,mirPx;
uniform mat4 invVP,vp;
uniform vec3 eye;
uniform float time,camNear,camFar;
varying vec2 uv0;
float hash12(vec2 a){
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
float linearZ(float z){return camNear*camFar/(camFar-z*(camFar-camNear));}
float depthAt(vec2 uv){return linearZ(texture2D(zbuffer,uv).r);}
vec3 world(vec2 uv,float d){vec4 p=invVP*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
vec3 mistColor(vec3 dir){
 float riverside=.5+.5*dir.x;
 return mix(vec3(.011,.058,.092),vec3(.018,.072,.099),riverside)
     + vec3(.057,.019,.014)*pow(max(dot(dir,normalize(vec3(-.6,.06,-.8))),0.),12.);
}
vec3 skyline(vec3 d){
 float h=max(d.y,0.);
 vec2 q=d.xz/(.115+h)+vec2(time*.008,0.);
 float a=mix(.56,clouds(q*.88+vec2(.11,8.1)),smoothstep(-.025,.076,d.y));
 float glow=exp(-h*8.5);
 vec3 horizon=mistColor(d)*(.88+.4*a);
 vec3 deep=mix(vec3(.002,.009,.029),vec3(.017,.038,.073),a*a);
 vec3 sky=mix(deep,horizon,glow);
 float light=pow(clamp(.27+1.14*a,0.,1.),3.);
 return sky*mix(.6,1.15,light)+vec3(.008,.008,.015)*light;
}
// Ripples are functions of the river plane, never of the pixels or camera time step.
vec3 water(vec3 p,vec3 ray,float dist){
 vec2 q=p.xz;
 float farW=smoothstep(24.,550.,dist);
 float aa=1.-smoothstep(.12,1.8,length(fwidth(q)));
 float phase=time*.58;
 vec2 flow=mat2(.91,-.41,.41,.91)*q;
 float swell=field(flow*vec2(.084,.38)+vec2(phase*.1,phase*.28));
 float ripple=field(flow*vec2(.59,2.24)+vec2(.3*phase,-phase)+swell*2.);
 float fine=field(flow*vec2(1.68,7.7)+vec2(phase,phase*1.63)+ripple*2.);
 float r=(swell-.5)*.89+(ripple-.5)*.87+(fine-.5)*aa;
 float crosswind=field(q.yx*vec2(.096,.34)-phase*.4)-.5;
 vec2 offset=vec2(.008*crosswind+.005*(fine-.5)*aa,.054*r+.015*crosswind);
 vec2 uv=vec2(uv0.x,1.-uv0.y)+offset*mix(1.06,.61,farW);
 vec3 reflection=vec3(0.);
 float sum=0.;
 float random=hash12(floor(uv0/px));
 float spec=.52+.82*ripple+.26*aa*(fine-.5);
 // A vertically elongated reflection kernel, jittered by the short waves.
 for(int i=0;i<WATER_TAPS;i++){
   float f=(float(i)+random)/float(WATER_TAPS)*2.-1.;
   float w=1.-abs(f)*.86;
   vec2 nearUv=uv+vec2(f*.006,f*(.047+.037*abs(r)));
   vec3 m=texture2D(mirrorMap,clamp(nearUv,mirPx,1.-mirPx)).rgb;
   reflection+=w*m;
   sum+=w;
 }
 reflection/=sum;
 // Lower wind on the inner quay stretches individual lanterns along the view ray.
 float density=pow(smoothstep(.26,.86,ripple),2.);
 reflection*=1.1+.4*density;

 float edge=smoothstep(0.,.085,uv.y)*(1.-smoothstep(.94,1.,uv.y));
 vec3 ambient=mix(vec3(.003,.014,.021),vec3(.006,.015,.03),smoothstep(-60.,90.,q.x-328.-.18*(q.y-205.)));
 float fres=.37+.55*pow(1.-clamp(-ray.y,0.,1.),3.);
 vec3 col=ambient+reflection*spec*fres*edge;
 col+=vec3(.009,.017,.026)*smoothstep(.52,.85,ripple)*swell;
 return col;
}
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
 return c*(1.-.2*wet)+result*(fres*wet*(.36+.43*f));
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
 vec4 sample0=texture2D(image,uv);
 vec3 color=sample0.rgb;
 vec3 ax=dFdx(p),ay=dFdy(p);
 vec3 n=normalize(cross(ax,ay)+vec3(0.,.00000001,0.));
 float foot=max(.0008,min(length(ax),length(ay)));
 float range=dist;
 bool sky=d>=1.;
 if(sky)color=skyline(ray);
 else{
   if(sample0.a<.05) color=water(p,ray,dist);
   else{
     vec2 lightUV=(p.xz+vec2(155.,290.))*1.34/1024.;
     vec3 local=texture2D(localLight,clamp(lightUV,.002,.998)).rgb;
     float up=max(0.,n.y);
     float energy=dot(color,vec3(.28,.57,.15));
     float diffuse=1.-smoothstep(.19,.78,energy);
     if(range<230.)color*=mix(1.,occ(uv,z,foot),diffuse*.91);
     if(range<200. && up>.91 && p.y<33. && energy<.33){
       color=wetStreet(color,p,ray,n,range,foot);
     }
     float height=1.-smoothstep(17.,41.,p.y);
     color+=height*diffuse*(.014+.032*up+color*.38)*local;
     float detail=1.-smoothstep(.025,.37,foot);
     if(detail>.0){
       vec2 plane=abs(n.y)>.65?p.xz:abs(n.x)>.68?p.zy:p.xy;
       float m=field(plane*vec2(13.,21.))-.5;
       float stains=field(plane*vec2(3.35,.65))-.5;
       float grit=hash12(floor(plane*74.))-.5;
       color*=1.+(m*.174+stains*.26+grit*.14)*detail*diffuse;
     }
   }
   float fog=1.-exp(-range*(.00088+.00039*exp(-max(0.,p.y)*.018)));
   fog*=smoothstep(14.,95.,range);
   color=mix(color,mistColor(ray)*(.32+.51*smoothstep(100.,820.,range)),fog);
   if(range>845.)color=mix(color,skyline(ray),smoothstep(845.,1540.,range));

 }
 vec3 bloom=texture2D(glare,uv).rgb;
 vec3 fogGlow=texture2D(veil,uv).rgb;
 float halo=1.-.31*smoothstep(62.,180.,range);
 color+=halo*(bloom*.41+fogGlow*.21);
 // Fine rain against a backlight, without a full-screen overlay of large lines.
 vec2 drop=vec2(uv.x+.154*uv.y,uv.y)*vec2(370.,7.);
 float row=hash12(vec2(floor(drop.x),33.));
 drop.y+=time*(5.5+3.*row)+row*25.;
 vec2 da=fract(drop);
 float streak=(1.-smoothstep(.02,.19,abs(da.x-.52)))*(1.-smoothstep(.015,.19,abs(da.y-.5)));
 float amount=streak*smoothstep(.87,1.,hash12(floor(drop)));
 color+=amount*(vec3(.018,.023,.031)+min(.25*fogGlow,vec3(.095)));
 vec2 q=(uv-.5)*vec2(1.28,1.);
 color*=.988*(1.-dot(q,q)*.35);
 color=film(max(color-vec3(.0025,.0028,.0031),vec3(0.))*vec3(1.045,1.048,1.058));
 vec3 display=mix(12.92*color,1.055*pow(color,vec3(1./2.4))-.055,step(vec3(.0031308),color));
 display+=(hash12(floor(uv/px))-.5)*.009;
 gl_FragColor=vec4(clamp(display,0.,1.),1.);
}`;

export function nightRenderer(R,scene,w,h,mobile,{lightMap,reflectionExclusions}){
 const floatOK=R.extensions.has('EXT_color_buffer_float');
 const type=floatOK?T.HalfFloatType:T.UnsignedByteType;
 const target=(factor,depthBuffer=false)=>new T.WebGLRenderTarget(Math.round(w/factor),Math.round(h/factor),{type,depthBuffer});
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
 const final=new T.ShaderMaterial({uniforms:u,vertexShader:fullscreen,fragmentShader:nightShader,
   defines:{WATER_TAPS:mobile?6:12,AO_TAPS:mobile?4:10,SSR_TAPS:mobile?9:16},depthWrite:false,depthTest:false});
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
 const mask=[];
 return function draw(view,seconds){
    view.updateMatrixWorld();
    u.camNear.value=view.near;u.camFar.value=view.far;u.eye.value.copy(view.position);
    u.time.value=seconds;
    u.invVP.value.multiplyMatrices(view.matrixWorld,view.projectionMatrixInverse);
    u.vp.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    // Reflect both basis and projection. Off-axis projection is used by the dolly zoom.
    mirrored.matrix.multiplyMatrices(flipPlane,view.matrixWorld).multiply(flip);
    mirrored.matrixWorldNeedsUpdate=true;
    mirrored.projectionMatrix.copy(view.projectionMatrix);
    mirrored.projectionMatrix.elements[9]*=-1;
    mirrored.projectionMatrixInverse.copy(mirrored.projectionMatrix).invert();
    mirrored.near=view.near;mirrored.far=view.far;
    R.setClearColor(0x283b4b,1);R.setRenderTarget(mirror);
    for(const obj of reflectionExclusions)if(obj.visible){obj.visible=false;mask.push(obj)}
    R.render(scene,mirrored);
    for(const obj of mask)obj.visible=true;
    mask.length=0;
    R.setClearColor(0x08111e,1);R.setRenderTarget(color);R.render(scene,view);
    filter(color,tmp,2.8,0,1);filter(tmp,tight,0,3.8,0);
    filter(tight,tempWide,12,0,0);filter(tempWide,wide,0,13,0);
    quad.material=final;R.setRenderTarget(aaTarget);R.render(screen,flat);
    quad.material=aa;R.setRenderTarget(null);R.render(screen,flat);
 };
}
