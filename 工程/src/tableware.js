import * as T from 'three';
import {builder} from './coupe.js';
import {day} from './sun.js';
import {stalls,serviceHeight} from './stalls.js';
import {along} from './market-route.js';
import {bankAngle} from './bank.js';
import {UNIT} from '../data/site-survey.js';

const PI=Math.PI,TAU=PI*2;
const {cos,sin}=Math;
const vertex=`
attribute float finish;
uniform vec3 bowl,tip;
uniform mat4 pinch;
uniform float bite,nibble,choice;
flat varying float kind,flavour;
varying vec3 view,n,local;
void main(){
  vec3 v=position*.32;
  local=v;
  float k=kind=finish;
  vec3 N=normal;
  #ifdef USE_INSTANCING
    float f=floor(float(gl_InstanceID)/5.);flavour=f+10.;
  #else
    float f=choice;flavour=f;
  #endif
  bool chop=f<2.||f==4.;
  if(k>=8.){
    #ifdef USE_INSTANCING
      gl_Position=vec4(2.);return;
    #else
      if((k==8.&&!chop)||(k==9.&&chop)||(k==10.&&nibble<.01)||(k==11.&&(nibble<.01||f>1.))){
         gl_Position=vec4(2.);return;
      }
      if(k==12.||k==13.){
        v=(pinch*vec4(v,1.)).xyz;
        N=mat3(pinch)*N;
      }else if(k<=9.){
        v.y-=v.x*.681*bite;
        v.z-=.049*v.x;
      }else if(k==10.)v*=nibble;
      else v.y*=nibble*(.193+.89*bite);
      if(k<=11.)v+=tip;
    #endif
  }else{
    if(k==7.&&f==2.)v.y+=.018;
    if(k==3.&&f!=2.||k==4.&&f>=2.||k==5.&&f!=3.||k==6.&&f!=4.||k==7.&&f==3.){
       gl_Position=vec4(2.);return;
    }
    #ifndef USE_INSTANCING
      v+=bowl;
    #endif
  }
  #ifdef USE_INSTANCING
    v=(instanceMatrix*vec4(v,1.)).xyz;
    N=mat3(instanceMatrix)*N;
  #endif
  vec4 p=modelMatrix*vec4(v,1.);
  view=cameraPosition-p.xyz;n=normalize(mat3(modelMatrix)*N);
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
const fragment=`
uniform float day;
flat varying float kind,flavour;
varying vec3 view,n,local;
float toss(vec2 p){vec3 a=fract(p.xyx*vec3(.1721,.1414,.193));a+=dot(a,a.zyx+72.3);return fract((a.x+a.z)*a.y);}
void main(){
  vec3 N=normalize(n),V=normalize(view);if(dot(N,V)<0.)N=-N;
  float k=kind,f=mod(flavour,10.);
  bool sweet=f>1.;
  vec3 porcelain=vec3(.819,.781,.642);
  vec3 indigo=vec3(.027,.102,.179);
  vec3 caramel=vec3(.634,.164,.029);
  vec3 dough=vec3(.846,.629,.276);
  vec3 glaze=vec3(.147,.056,.012);
  vec3 c=porcelain;
  float gloss=.185;
  if(k==0.){
    // Underglaze rim and four-leaf ornament in the outside wall.
    vec2 uv=vec2(atan(local.z,local.x)*2.228,local.y*23.1);
    vec2 q=fract(uv)-.5;
    float flower=length(q)-.21-.088*cos(atan(q.y,q.x)*4.);
    float mark=min(abs(local.y-.074),abs(local.y-.017));
    if(mark<.0026||local.y>.038&&local.y<.069&&flower<.023)c=indigo;
  }
  if(k==1.)c=mix(indigo,vec3(.52,.22,.063),float(f==4.));
  if(k==2.){
    vec2 p=local.xz;
    float radius=length(p);
    float wave=sin(p.x*161.+cos(p.y*138.64))*sin(114.*p.y+2.*sin(71.*p.x));
    float j=toss(floor(p*571.)),t=toss(floor(p*75.));
    float oil=.243+.54*sin(wave*2.05+sin(p.x*42.)+.57*cos(p.y*36.1));
    vec3 base=f==3.?vec3(.724,.488,.225):sweet?glaze:mix(vec3(.268,.018,.002),vec3(.63,.081,.003),.47+oil*.5);
    c=base*(.791+.171*wave+.15*t+.119*j);
    // Spice flecks, sesame seeds, peanuts and sliced spring onion.
    for(int i=0;i<2;i++){
       vec2 q=vec2(p.x*1.34+p.y*.66,p.x*.66-p.y*1.34)*(i==0?36.5:73.);
       vec2 id=floor(q);
       float a=toss(id),b=toss(id+.57);
       vec2 r=fract(q)-.5-.536*(vec2(toss(id+.46),toss(id+4.7))-.5);
       float R=length(r*vec2(.936,1.18));
       bool garnish=a<.27&&(!sweet||f==2.);
       if(garnish&&R<.214&&i==0&&R>.097){
         c=f==2.?vec3(.576,.038,.008):vec3(.065,.281,.014)*(.493+b);
       }else if(a>.741&&R<.106+b*.168){
         vec3 seed=f==3.?porcelain:sweet?caramel:vec3(.713,.324,.063);
         c=seed*(.336+.83*b+.333*j);
       }else if(b>.87&&R<.291)c+=vec3(.097,.024,.003);
    }
    c*=1.-.543*smoothstep(.073,.111,radius);
    if(flavour>9.){
      if(f<2.&&sin(462.*radius+3.7*wave)>.535&&radius<.081)c=mix(c,dough,.8);
      if(f==3.&&(radius<.023||length(vec2(fract(atan(p.y,p.x)*.7958)-.5, (radius-.059)*14.)*vec2(.89,1.))<.319))c=porcelain;
      if(f==4.&&abs(p.x)<.077&&abs(p.y)<.05&&fract(p.x*32.29)>.17)c=dough;
    }
    gloss=.046+.156*j*j;
  }
  if(k==3.){
     // Broken gel reflects the sky along the torn edges. Brown syrup
     // settles in the gaps and the lower half of each piece.
     vec2 p=local.xz;
     float r=toss(floor(p*691.));
     float foam=sin(p.x*232.+N.y*2.)*cos(p.y*205.7+cos(104.*p.x));
     float clarity=smoothstep(.072,.102,local.y);
     c=mix(vec3(.423,.122,.022),vec3(.943,.657,.291),.531*clarity+.277+foam*.22);
     c=mix(c,vec3(1.,.855,.726),clamp(.53*pow((1.-abs(dot(N,V))),3.)+.54*float(r>.94),.0,.85));
     gloss=.94;
  }
  if(k==4.){
    c=f==0.?vec3(.808,.38,.081):vec3(.446,.206,.039);
    c*=.638+.353*smoothstep(.072,.08,local.y)+.154*N.y;
  }
  if(k==5.)c=vec3(.951,.862,.672);
  if(k==6.){
    vec2 u=local.xz;
    float q=toss(floor(u*650.));
    float s=sin(u.y*181.+u.x*44.+sin(78.*u.x)+q*.17);
    c=mix(vec3(.573,.18,.032)*(.825+.544*q),glaze,smoothstep(.589,.694,s));
    if(q>.971)c=vec3(.896,.702,.388);
  }
  if(k==7.){
    float pick=sin(local.z*71.+local.x*42.);
    c=f==4.?vec3(.142,.026,.003):f==2.?(pick<-.472?vec3(.212,.065,.016):pick<.16?vec3(.945,.667,.27):vec3(.898,.048,.012)):
      pick<.09?vec3(.653,.022,.002):vec3(.082,.312,.017);
  }
  if(k==8.)c=local.x>.186?indigo:vec3(.337,.126,.019);
  if(k>=10.)c=f==3.?porcelain:f==4.?caramel:dough;
  if(k==12.||k==13.){
    float fill=.61+.161*N.y+.173*N.x;
    float underside=.73+.27*smoothstep(-.041,.005,local.y);
    c=k==12.?vec3(.551,.241,.123):vec3(.632,.313,.222);
    c*=fill*underside;
    c+=.016*toss(floor(local.xy*2661.));gloss=.06;
  }
  float exposure=clamp(.504+N.y*.26+.199*N.z+.062*N.x,.132,.956);
  float rim=1.-abs(dot(N,V));
  float spec=pow(max(0.,dot(N,normalize(V+normalize(vec3(-.497,.614,.757))))),118.);
  vec3 sun=mix(vec3(1.06,.766,.533),vec3(1.08,1.09,1.112),day);
  vec3 colour=c*sun*exposure+vec3(.737,.661,.61)*(spec+.063*rim*rim)*gloss;
  gl_FragColor=vec4(colour,1.);
}`;
function hardware(uniforms,counter=false){
 const {mesh,bar,block,patch}=builder(.32);
 function turn(id,rows,n=29){
   patch(id,n,rows.length-1,(u,v,i,j)=>[cos(u*TAU)*rows[j][0],rows[j][1],sin(u*TAU)*rows[j][0]]);
 }
 if(counter){
   // Fourteen segments are plenty at counter distance. None of these
   // 25 bowls needs a gripping hand, a utensil or individual noodles.
   turn(0,[[.053,.002],[.061,.021],[.088,.034],[.113,.075]],14);
   turn(1,[[.113,.075],[.117,.082],[.105,.079]],14);
   turn(2,[[.105,.079],[0,.079]],14);
   return mesh(null).geometry;
 }
 // Foot ring, gently flared bowl, ink line, rolled lip and inner well.
 turn(0,[[0,.008],[.049,.008],[.051,.001],[.057,.001],[.06,.018],
  [.083,.029],[.094,.039],[.107,.058],[.116,.077],[.115,.082],[.11,.081],[.1,.055],[0,.018]]);
 turn(1,[[.1162,.076],[.1168,.081],[.115,.083],[.111,.082]]);
 turn(2,[[.108,.072],[0,.072]]);
 function piece(id,x,y,z,w,h,d,n=7,m=4){
    patch(id,n,m,(a,b)=>{
      const r=sin(b*PI);
      return [x+w*cos(a*TAU)*r,y+h*cos(b*PI),z+d*sin(a*TAU)*r];
    });
 }
 for(let i=0;i<8;i++){
    // Rolled noodles, rings of scallion and chilli oil.
    patch(4,32,4,(a,b)=>{
      const t=a*TAU,r=.041+.016*sin(i*1.243)+.029*cos(t*3+i*1.76)+.011*sin(5*t+i)+.00263*cos(b*TAU);
      return [r*cos(t+.97*i)+.008*sin(i*2.122),.075+.0048*cos(3*t+.63*i)+.00267*sin(b*TAU),r*sin(t+.97*i)];
    });
    if(i>4)continue;
    piece(5,.057*cos(i*TAU/5),.074,.057*sin(i*TAU/5),.024,.021,.024,10,6);
    block(6,(i-2)*.031,.078,0,.028,.025,.109-.013*Math.abs(i-2));
 }
 piece(5,0,.081,.003,.028,.023,.028,10,5);
 for(let i=0;i<18;i++){
    const t=i*2.39996,r=.0187*Math.sqrt(i);
    const x=cos(t)*r,z=sin(t)*r;
    patch(3,6,2,(a,b)=>{
       const q=a*TAU+t,edge=.0225*(.719+.372*b+.15*cos(q*3.11+t));
       return [x+edge*cos(q),.065+b*.028+.0032*sin(q*2.+i)+.005*cos(t*.913),z+edge*sin(q)];
    });
    // A fan over the irregular facets closes each gently bulging top.
    patch(3,6,1,(a,b)=>{
       const q=a*TAU+t,edge=.0225*(1.091+.15*cos(q*3.11+t))*(1-b);
       return [x+edge*cos(q),.093+.0032*(1-b)*sin(q*2.+i)+.005*cos(t*.913)+b*.006,z+edge*sin(q)];
    });
 }
 for(let i=0;i<22;i++){
    const a=i*2.119,r=.021+.041*(.5+.5*cos(i*1.17));
    piece(7,cos(a)*r,.083+.005*sin(a*7),sin(a)*r,.007,.004,.005,5,3);
 }
 for(const s of [-1,1]){
    bar(8,[0,0,.0054*s],[.222,.19,.017*s],.0054,.0067,7);
 }
 bar(9,[.012,.004,.0],[.188,.163,.0],.013,.018,8);
 piece(9,0,-.003,0,.036,.009,.024,12,5);
 piece(10,0,.009,.0,.014,.015,.014,9,6);
 for(const z of [-.004,.004]){
   patch(11,18,5,(a,b)=>[.006*sin(a*9.)+.0023*cos(b*TAU),-.087*a+.0027*cos(6*a),z+.0027*sin(b*TAU)]);
 }
 // A dedicated grip lives with the utensil, so normal walking does
 // not keep a second set of hand vertices in memory. Profile coordinates
 // are in millimetres, with the two sticks passing along the X axis.
 function digit(rows,n=8,flat=.977){
   const p=rows.map(([x,y,z])=>new T.Vector3(x,y,z).multiplyScalar(.001));
   const axes=p.map((a,j)=>{
     const d=p[Math.min(p.length-1,j+1)].clone().sub(p[Math.max(0,j-1)]).normalize();
     const g=new T.Vector3(0,0,1);
     if(Math.abs(d.z)>.973)g.set(0,1,0);
     const u=d.clone().cross(g).normalize();
     return [u,d.clone().cross(u).normalize()];
   });
   patch(12,n,p.length-1,(u,v,i,j)=>{
      const w=.001*rows[j][3],r=.001*(rows[j][4]||rows[j][3]*flat);
      return p[j].clone().addScaledVector(axes[j][0],w*cos(u*TAU)).addScaledVector(axes[j][1],r*sin(u*TAU)).toArray();
   });
 }
 digit([[96,-72,45,18,25],[82,-61,44,34,28],[64,-44,42,35,28],[47,-32,38,39,26],[26,-24,33,39,22],[14,-23,30,34,19],[5,-22,31,16,12]],12);
 digit([[39,-2,41,15],[23,3,35,13],[5,14,31,12],[-12,19,21,11],[-22,18,8,10],[-29,11,-3,9],[-32,8,-8,7],[-34,7,-11,2]]);
 digit([[29,-15,39,14],[13,-11,32,12],[-4,-8,28,11],[-18,-7,21,10],[-29,-9,14,10],[-34,-10,5,9],[-35,-10,-2,7],[-34,-9,-6,2]]);
 digit([[21,-27,37,13],[6,-25,33,11],[-8,-25,25,10],[-18,-24,14,10],[-23,-25,3,9],[-20,-23,-5,7],[-16,-19,-7,3]]);
 digit([[26,-40,36,12],[9,-41,32,10],[-4,-41,26,9],[-12,-41,16,9],[-15,-40,5,8],[-9,-38,0,7],[-5,-36,-1,3]]);
 digit([[71,-42,31,17],[52,-29,19,20],[43,-18,5,18],[34,-11,-7,15],[19,-1,-17,13],[8,5,-21,12],[-2,6,-20,11],[-9,5,-18,8],[-11,4,-16,2]],10);
 piece(13,.002,.006,-.031,.0091,.0068,.0023,10,5);
 return mesh(null).geometry;
}
function vapour(uniforms,table){
 const g=new T.PlaneGeometry(1,1);
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`
    uniform float clock;
    varying vec2 mark;
    varying float density;
    void main(){
      float i=float(gl_InstanceID);
      vec3 p=(modelViewMatrix*instanceMatrix*vec4(.0,.123,.0,1.)).xyz;
      float t=fract(clock*.626+fract(i*.218));
      p.x+=.012*sin(t*4.+i*.732)+position.x*(.091+.046*t);
      p.y+=.169*t+position.y*.152;
      mark=position.xy*2.;density=sin(t*3.14159)*step(.0,-p.z)*.134;
      if(i>=10.&&i<15.||i>=20.)density=0.;
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
    varying vec2 mark;
    varying float density;
    void main(){
      vec2 p=mark;
      p.x+=.163*sin(3.*p.y+2.91*mark.x);
      gl_FragColor=vec4(1.,.961,.837,density*pow(max(.0,1.-dot(p,p)),2.));
    }`});
 const obj=new T.InstancedMesh(g,m,table.count);
 obj.instanceMatrix=table.instanceMatrix;obj.frustumCulled=false;return obj;
}
export function service(mount){
 const bowl=new T.Vector3(),tip=new T.Vector3();
 const pinch=new T.Matrix4();
 const uniforms={pinch:{value:pinch},bowl:{value:bowl},tip:{value:tip},bite:{value:0},nibble:{value:0},choice:{value:0},day,clock:{value:0}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 const table=new T.InstancedMesh(hardware(uniforms,true),material,stalls.length*5);
 let dish;
 const tray=new T.Object3D();
 tray.scale.setScalar(UNIT);
 for(const {x,i} of stalls){
    for(let j=0;j<5;j++){
       tray.position.set(...along(x+(j-2)*.118,serviceHeight+.002,5.382+.026*sin(j*4.633+i)));
       tray.rotation.y=-bankAngle+i*.313+j*1.74;tray.updateMatrix();table.setMatrixAt(i*5+j,tray.matrix);
    }
 }
 table.computeBoundingSphere();
 const steam=vapour(uniforms,table);
 const Counter=new T.Group();Counter.add(table,steam);mount(Counter);
 function hide(){Counter.visible=false;}
 function show(time,eating){
   Counter.visible=true;uniforms.clock.value=time;
   if(eating&&!dish){
     dish=new T.Mesh(hardware(uniforms),material);dish.scale.setScalar(UNIT);
     dish.frustumCulled=false;Counter.add(dish);
   }
   if(dish)dish.visible=eating;
 }
 function hold(actor,flavour,bite,nibble){
   dish.position.copy(actor.position);dish.quaternion.copy(actor.quaternion);
   uniforms.choice.value=flavour;uniforms.bite.value=bite;uniforms.nibble.value=nibble;
 }
 return {bowl,tip,pinch,hold,show,hide};
}
