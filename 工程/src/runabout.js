import * as T from 'three';
import {instrumentMap,instrumentLegend,legendCode} from './instruments.js';
import {builder} from './coupe.js';
import {UNIT} from '../data/site-survey.js';
import {sunlight} from './sun.js';

// The same 10-byte interleaved-equivalent vertex budget as the car. One
// opaque draw includes the turning helm, varnished deck and instruments.
function lacquer(state,screen=false){
 const paint=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:screen,depthWrite:!screen,uniforms:{...sunlight,helm:state,navigation:{value:null},legend:{value:instrumentLegend()}},
  vertexShader:`
  attribute float finish;
  uniform vec4 helm;
  varying vec3 local,world,N;
  flat varying int part;
  void main(){
    vec3 v=position*4.5,n=normal;
    part=int(finish+.1);
    if(part>=23&&helm.w<0.){
      gl_Position=vec4(-2.,-2.,-2.,1.);return;
    }
    if((part>=19&&part<=21)||part>=23){
      float c=cos(helm.y),s=sin(helm.y);
      mat2 M=mat2(c,-s,s,c);
      v.xy=M*(v.xy-vec2(.49,.985))+vec2(.49,.985);
      n.xy=M*n.xy;
    }
    local=v;N=normalize(mat3(modelMatrix)*n);
    vec4 p=modelMatrix*vec4(v/4.5,1.);
    world=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`,
  fragmentShader:`
  uniform float day,gold;
  uniform sampler2D legend,navigation;
  ${legendCode}
  uniform vec3 sun;
  uniform vec4 helm;
  varying vec3 local,world,N;
  flat varying int part;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  vec3 enamel(vec3 r){
    float angle=atan(r.z,r.x)*5.41,v=r.y;
    float a=floor(angle),floorLight=hash(vec2(a,42.));
    float skyline=step(.101+.29*floorLight,v);
    float below=smoothstep(-.36,.02,v);
    vec3 sky=mix(vec3(.036,.061,.105),vec3(.237,.42,.686),day)*(.51+smoothstep(.08,.89,v));
    vec2 q=vec2(angle*11.,v*39.);
    float led=step(.717,hash(floor(q)))*(.87+.13*sin(66.*v));
    vec3 city=mix(vec3(.036,.05,.067)+led*vec3(.624,.42,.237),vec3(.093,.19,.244),day);
    vec3 c=mix(city,sky,skyline);
    c=mix(vec3(.039,.102,.099)*(.22+day),c,below);
    c+=vec3(.61,.86,.99)*exp(-abs(v-.406)*24.)*.68;
    c+=vec3(1.,.52,.176)*exp(-abs(v-.066)*39.)*(.32+.68*floorLight);
    c+=day*vec3(1.,.86,.71)*pow(clamp(dot(r,sun),0.,1.),151.)*3.;
    return c;
  }
  void main(){
    vec3 n=normalize(N),v=normalize(cameraPosition-world);
    n=dot(v,n)<0.?-n:n;
    float up=clamp(n.y,0.,1.);
    vec3 r=reflect(-v,n);
    float key=max(0.,dot(n,normalize(vec3(-.47,.86,.53))));
    float daylight=max(dot(n,sun),0.);
    vec3 light=mix(vec3(.132,.178,.233)+key*vec3(.21,.21,.228),
     vec3(.35,.471,.58)+vec3(1.,.849,.693)*daylight,day);
    light+=vec3(.088,.064,.029)*up;
    float edge=pow(1.-max(.0,dot(n,v)),3.);
    float shine=clamp(.06+.56*edge,.0,.73);
    vec3 sky=enamel(r),c=vec3(.015,.041,.078);
    int id=part;
    float a=1.,s=1.;
    vec3 glow=vec3(0.);
    if(id==1)c=vec3(.798,.821,.769);
    if(id==2)c=vec3(.039,.337,.356);
    if(id==3||id==18){
      vec2 uv=id==3?local.xz:local.yx;
      float x=uv.x*13.15+.024*sin(uv.y*2.61);
      float grain=sin(uv.y*3.33+sin(x*9.4)*2.34+x*58.);
      float wood=.739+.282*hash(vec2(floor(x),.3))+.104*grain;
      float knot=hash(floor(vec2(uv.x*182.,uv.y*23.+2.*sin(x*12.))));
      wood+=.182*(knot-.5)*(.5+.5*sin(uv.y*37.+x*3.));
      float seam=smoothstep(.438-fwidth(x),.499,abs(fract(x)-.5));
      seam*=1.-smoothstep(.13,.66,fwidth(x));
      c=mix((id==3?vec3(.276,.104,.043):vec3(.192,.058,.021))*wood,
        id==3?vec3(.994,.653,.339):vec3(.052,.023,.011),seam);
      if(id==18){
         float edge=abs(local.y-.835);
         c*=.38+.71*(1.-smoothstep(.076,.242,edge));
      }
      shine*=.74;
    }
    if(id==4||id==20){c=vec3(.234,.248,.263);shine=.927;}
    if(id==5||id==15){
      c=id==5?vec3(.824,.708,.539):vec3(.184,.081,.044);
      c*=.92+.13*hash(floor(local.xz*415.));
      shine*=.32;
    }
    if(id==23||id==24||id==25){
      c=id==23?vec3(.367,.167,.089):id==24?vec3(.264,.101,.043):vec3(.481,.254,.17);
      c*=.961+.092*hash(floor(local.xy*1277.));
      shine*=.18;
    }
    if(id==6||id==19){c=vec3(.013,.018,.024);shine*=.31;}
    if(id==7)c=vec3(.129,.186,.198);
    if(id==8)glow=vec3(1.24,.562,.195);
    if(id==9)glow=vec3(.334,1.039,1.476);
    if(id==10)glow=vec3(1.54,.036,.019);
    if(id==11)glow=vec3(.016,1.341,.413);
    if(id==12){c=vec3(.013,.059,.089);shine=.81;a=.139+.43*edge;}
    if(id==13||id==14){
      vec2 q=(local.xy-vec2(id==13?.35:.63,1.113))*10.;
      float d=length(q),t=clamp(.5+atan(q.x,q.y)/4.91,0.,1.);
      float velocity=floor(.5+abs(helm.x)*3.6);
      float rpm=clamp(.84+.148*abs(helm.x)+1.34*helm.z,0.,8.);
      float pointer=id==13?velocity/140.:rpm/8.;
      float n=id==13?7.:8.;
      float i=floor(t*n+.5);
      float phi=(i/n-.5)*4.91;
      vec2 digit=(q-.61*vec2(sin(phi),cos(phi)))/vec2(.131,.196);
      float nv=i*(id==13?20.:1.);
      float tens=floor(nv/10.);
      float number=nv>=100.?glyph(digit+vec2(.914,0.),1.):0.;
      if(nv>=10.)number+=glyph(digit+vec2(nv>=100.?0.:.46,0.),mod(tens,10.));
      number+=glyph(digit-vec2(nv>=100.?.914:nv>9.?.46:0.,0.),mod(nv,10.));
      float tau=abs(atan(q.x,q.y));
      float mask=1.-smoothstep(2.45,2.48,tau);
      float tickT=abs(fract(t*n+.5)-.5);
      float tick=max((1.-smoothstep(.076,.19,abs(fract(t*n*5.+.5)-.5)))*smoothstep(.831,.846,d)*.656,
        (1.-smoothstep(.015,.053,tickT))*smoothstep(.724,.762,d));
      vec3 hue=mix(vec3(.638,1.04,1.047),vec3(1.,.18,.041),smoothstep(.813,.846,t));
      glow=hue*((tick*mask+smoothstep(.939,.978,d)*.48)*step(d,1.)+number*.93);
      float phi2=(pointer-.5)*4.91;
      float n0=dot(q,vec2(cos(phi2),-sin(phi2)));
      float n1=dot(q,vec2(sin(phi2),cos(phi2)));
      float needle=(1.-smoothstep(.006,.037,abs(n0)))*step(n1,.784)*step(-.207,n1);
      glow+=vec3(1.3,.157,.037)*needle;
      glow=mix(vec3(.079,.093,.102),glow,smoothstep(.094,.127,d));
      glow+=vec3(.387,.487,.502)*(1.-smoothstep(.0,.038,abs(d-.115)));
      vec2 scale=id==13?vec2(.737,.147):vec2(1.06,.147);
      glow+=vec3(.701,1.,.997)*label((q+vec2(0.,.315))/scale,id==13?42.:148.,id==13?75.:115.);
      c=vec3(.007,.013,.017);shine*=.12;
    }
    if(id==16){
      vec2 q=(local.xy-vec2(-.116,.956))/vec2(.494,.306)+.5;
      glow=texture2D(navigation,clamp(q,vec2(.005),vec2(.995))).rgb*1.91;
      glow+=vec3(.019,.045,.051);
      c=vec3(.009,.017,.027);shine*=.36;
    }
    if(id==22){
      glow=vec3(.61,.928,.834)*label((local.xy-vec2(-.717,.984))/vec2(.498,.082),361.,119.);
      c=vec3(.013,.021,.024);shine*=.48;
    }
    if(id==17||id==21){c=vec3(.658,.358,.085);sky*=vec3(1.,.67,.363);shine=.508;}
    float transom=1.-smoothstep(-3.644,-3.319,local.z);
    float f=exp(-abs(local.y-.346)*6.)*transom;
    vec3 color=c*light+sky*shine;
    color*=.59+.41*smoothstep(-.16,.347,local.y);
    color+=vec3(.023,.152,.194)*f;
    color+=glow*(1.-day*.479);
    color+=vec3(.116,.061,.019)*exp(-2.4*abs(local.y-.602))*(1.-day)*(.77+.23*up);
    gl_FragColor=vec4(color,a);
  }`
 });
 paint.forceSinglePass=true;return paint;
}

const pi=Math.PI;
function hull(state){
 const b=builder(4.5),glass=builder(4.5),{patch,bar,block}=b;
 // Sheer, chine and flare at each station, in metres.
 const table=[
  [-3.65,1.071,.72],[-3.47,1.22,.766],[-2.86,1.319,.777],[-1.87,1.353,.795],[-.54,1.372,.817],
  [.65,1.334,.845],[1.24,1.271,.874],[2.16,1.109,.922],[2.98,.799,.998],
  [3.63,.379,1.085],[3.97,.079,1.134],[3.988,.008,1.139]
 ];
 function dims(z){
   let i=1;
   while(i<table.length-1&&z>table[i][0])i++;
   const a=table[i-1],b=table[i],t=Math.max(0,(z-a[0])/(b[0]-a[0]));
   return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
 }
 function side(s,z,lift=0,dw=0){const [w,y]=dims(z);return [s*(w+dw),y+lift,z];}
 for(const s of [-1,1]){
   const layers=[[-.517,.053,0],[-.156,.716,0],[.039,.905,6],[.101,.929,2],[.135,.938,4],
     [.382,.99,0],[.416,.999,17],[.732,1.,0],[.794,1.012,1],[.853,1.014,4],[.934,1,1],[.96,1,17],[1.,.992,1]];
   const station=(j,k)=>{
     const [z,w,h]=table[j],[y,f]=layers[k];
     const u=Math.max(0,(z-1.33)/2.658);
     return [w*f*s, (y<0?y:y*h)+(1.-Math.max(0,y))*.491*u**3,z+(1-f)*.162*(z<0?1:-1)];
   };
   for(let i=1;i<layers.length;i++){
     patch(layers[i][2],table.length-1,1,(u,v,j,k)=>station(j,i+k-1));
     patch(layers[i][2],1,1,(u,v,j,k)=>{
       const [x,y,z]=station(0,i+k-1);return [x*u,y,z];
     });
   }
   patch(3,16,1,(u,v)=>{
     const z=-2.61+3.916*u,[w,h]=dims(z);
     return [s*(1.018+(w*.983-1.018)*v),h+.009,z];
   });
   patch(1,16,1,(u,v)=>{
     const z=-2.61+3.916*u,[,h]=dims(z);
     return [s*1.026,.18+(h-.174)*v,z];
   });
   patch(17,16,1,(u,v)=>{
     const z=-2.61+3.916*u,[w,h]=dims(z);
     return [s*(1.026+.029*v),h+.013,z];
   });
   // Recessed engine vents, fairleads and deck fittings.
   for(const z of [-3.176,-2.721,-1.147,1.436,2.684]){
     const [x,y]=side(s,z,.034,-.168);
     block(4,x,y,z,.068,.044,.24);
     bar(4,[x,y,z-.079],[x,y+.065,z-.079],.031);
     bar(4,[x,y,z+.079],[x,y+.065,z+.079],.031);
     bar(4,[x,y+.065,z-.139],[x,y+.065,z+.139],.046);
   }
   const [x,y]=side(s,1.53,.056,-.046);
   block(4,x,y,1.53,.135,.115,.331);
   block(s<0?10:11,x+s*.021,y+.016,1.53,.126,.09,.248);
   for(let j=0;j<7;j++){
     const z=-2.43+j*.089;
     const [x,y]=side(s,z,-.253,-.022);
     block(6,x,y,z,.037,.113,.053);
   }
   for(let j=0;j<6;j++){
     const a=1.78+j*.328,b=a+.328;
     if(j%2===0||j===5)bar(4,side(s,a,0,-.119),side(s,a,.168,-.111),.031);
     bar(4,side(s,a,.168,-.111),side(s,b,.168,-.111),.035);
   }
   for(const z of [-2.349,-1.642,-.751,.127,.906]){
     const y=dims(z)[1];
     bar(8,[s*1.006,y-.105,z-.236],[s*1.006,y-.105,z+.236],.022);
   }
 }
 for(const [a,b] of [[-3.65,-2.598],[1.298,3.987]])
   patch(3,26,12,(u,v)=>{
     const z=a+(b-a)*u,[w,h]=dims(z),s=v*2-1;
     return [s*w*.989,h+.009+.047*(1-s*s),z];
   });
 block(3,0,.179,-.661,2.09,.073,4.032);
 block(5,0,.447,-2.531,2.066,.664,.149);
 block(0,0,.734,-3.643,2.252,.167,.074);
 block(4,0,.582,-3.681,2.101,.064,.054);
 block(6,0,.439,-3.615,2.179,.189,.181);
 block(9,0,.469,-3.713,1.596,.022,.052);
 block(17,0,.436,-3.715,.361,.107,.039);
 block(3,0,.22,-3.863,2.12,.116,.493);
 block(4,0,.182,-4.116,2.122,.057,.063);
 for(const s of [-1,1]){
   block(4,.851*s,.12,-3.882,.153,.14,.446);
   block(8,.951*s,.794,-3.625,.157,.062,.095);
   bar(4,[.706*s,.288,-3.945],[.706*s,.378,-3.74],.037);
 }
 // A raked windscreen including two return panels.
 const windshield=(t,v)=>[t*(1.231-.095*v),.875+.522*v-.059*t*t,1.379-.323*v-.288*t*t];
 glass.patch(12,22,1,windshieldNormalized);
 function windshieldNormalized(u,v){return windshield(2*u-1,v);}
 for(const v of [0,1])for(let i=0;i<16;i++){
   const t=i/8-1;
   bar(4,windshield(t,v),windshield(t+.125,v),v?.032:.065);
 }
 for(const s of [-1,1]){
   const tip=[s*1.217,.829,.027];
   glass.patch(12,1,1,(u,v)=>u?tip:windshield(s,v));
   bar(4,tip,windshield(s,1),.031);
   bar(7,windshield(s,0),windshield(s,1),.048);
 }
 bar(4,windshield(0,0),windshield(0,1),.029);
 const cushion=(x,y,z,w,h,d,tilt=0,kind=5)=>{
   const curve=u=>Math.sign(u)*Math.pow(Math.abs(u),.325);
   patch(kind,14,8,(u,v)=>{
     const a=u*2*pi,b=v*pi-pi*.5;
     const p=curve(Math.sin(a)*Math.cos(b)),q=curve(Math.sin(b)),r=curve(Math.cos(a)*Math.cos(b));
     return [x+.5*w*p,y+.5*h*q,z+.5*d*r-.5*q*tilt];
   });
 };
 for(const s of [-1,1]){
   const x=s*.483;
   block(7,x,.35,.028,.27,.276,.256);
   cushion(x,.582,.029,.664,.181,.611);
   cushion(x,.816,-.242,.664,.56,.184,.113);
   cushion(x,.926,-.266,.684,.041,.217,.01,15);
   cushion(x,.539,-1.889,.985,.202,.716);
   cushion(x,.795,-2.281,1.03,.568,.228,.082);
   cushion(x,.864,-2.297,1.039,.035,.24,0,15);
   cushion(x,.861,-2.97,.969,.135,.619);
   bar(4,[s*.899,.956,-2.686],[s*.899,.956,-3.364],.042);
 }
 // Mahogany dashboard and a three-spoke wheel connected to the helm.
 block(18,0,.792,1.173,2.06,.548,.296);
 block(6,0,1.084,1.163,1.957,.112,.32);
 block(6,.49,1.092,1.061,.591,.324,.225);
 for(const [j,x] of [.35,.63].entries()){
   const disc=(radius,z,angle)=>[x+radius*Math.cos(angle),1.113+radius*Math.sin(angle),z];
   patch(4,30,1,(u,v)=>disc(.118,.951-v*.035,2*pi*u));
   patch(17,30,1,(u,v)=>disc(.119-v*.016,.916,2*pi*u));
   patch(13+j,30,1,(u,v)=>disc(.103*v,.919,2*pi*u));
 }
 block(7,-.116,.956,1.001,.571,.373,.116);
 block(6,-.116,.956,.949,.557,.357,.061);
 patch(16,1,1,(u,v)=>[-.116+.494*(u-.5),.956+.306*(v-.5),.917]);
 block(6,-.718,.984,1.026,.564,.101,.049);
 patch(22,1,1,(u,v)=>[-.717+.532*(u-.5),.984+.085*(v-.5),.999]);
 for(let i=0;i<7;i++){
   const x=-.339+i*.074;
   block(6,x,.708,1.,.062,.066,.061);
   block(i<1?8:9,x,.714,.965,.019,.016,.011);
 }
 block(4,0,.594,1.016,1.958,.013,.053);
 block(4,-.67,.823,1.009,.559,.016,.052);
 block(17,-.115,.741,.986,.579,.019,.065);
 bar(4,[.49,.985,.936],[.49,.985,.536],.064);
 for(let j=0;j<3;j++){
   const t=2*pi*j/3+.487;
   bar(20,[.49,.985,.52],[.49+.159*Math.cos(t),.985+.159*Math.sin(t),.52],.037,.019);
 }
 patch(19,36,7,(u,v)=>{
   const r=.177+.018*Math.cos(2*pi*v);
   return [.49+r*Math.cos(2*pi*u),.985+r*Math.sin(2*pi*u),.52+.018*Math.sin(2*pi*v)];
 });
 block(21,.49,.985,.491,.093,.091,.044);
 // Each hand wraps around the wheel. The wrist joint and grip use the
 // very same steering angle. Hide these vertices when the boat is empty.
 for(const sign of [1,-1]){
   const loc=(a,b,z)=>[.49+sign*(.167+a*.938-b*.35),.985+.06+a*.35+b*.938,.52+z];
   function grip(id,x,y,z,w,h,d,n=7,m=5){
     patch(id,n,m,(u,v)=>{
       const a=u*2*pi,b=v*pi-pi*.5;
       return loc(x+w*Math.cos(a)*Math.cos(b),y+h*Math.sin(b),z+d*Math.sin(a)*Math.cos(b));
     });
   }
   grip(23,.002,-.018,-.064,.036,.039,.048,9,6);
   grip(23,.009,-.005,-.037,.036,.053,.036,12,8);
   grip(23,.025,.006,-.02,.022,.047,.036,9,6);
   grip(23,-.007,.033,-.027,.021,.034,.021);
   grip(23,-.024,.041,-.012,.017,.025,.016);
   grip(25,-.034,.05,-.021,.007,.01,.004);
   for(let i=0;i<4;i++){
     const y=.037-.021*i,a=.024-(i-1)*(i-1)*.0013;
     grip(23,a,y,-.023,.018,.013,.023);
     grip(23,a+.002,y,.002,.018,.012,.022);
     grip(23,.012,y,.021,.022,.011,.011);
     grip(24,a-.004,y-.006,-.036,.009,.003,.004);
   }
 }
 bar(7,[.921,.575,.51],[.921,.856,.468],.034);
 block(6,.921,.867,.469,.069,.082,.148);
 const obj=b.mesh(lacquer(state));
 const clear=glass.mesh(lacquer(state,true));
 return [obj,clear];
}

export function runabout(){
 const frame=new T.Group(),state={value:new T.Vector4()};
 frame.scale.setScalar(UNIT);frame.name='江岚 · 快艇';
 const [body,glass]=hull(state);
 frame.add(body,glass);frame.visible=false;
 let stamp=-1;
 function navigate(canvas,t){
   const uniform=body.material.uniforms.navigation;
   const map=uniform.value??=instrumentMap(canvas);
   if(t!==stamp){map.needsUpdate=true;stamp=t;}
 }
 function place(a,time,driving){
   state.value.set(a.speed||0,(a.steer||0)*1.074,Math.abs(a.thrust||0),driving?time:-1);
   const planing=Math.min(1,Math.abs(a.speed||0)*.117),wave=time*(1+.471*planing);
   const lift=.021*Math.sin(2.3*wave)+.009*Math.sin(3.68*wave+.7);
   frame.position.set(a.x,lift+.019*planing,a.z);
   const pitch=(a.pitch||0)+.009*Math.sin(wave*2.1+.7),bank=(a.roll||0)+.016*Math.sin(1.96*wave);
   frame.rotation.set(pitch,a.heading??a.yaw,bank,'YXZ');
   frame.visible=true;
 }
 return {frame,place,navigate};
}
