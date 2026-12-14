import {silhouette} from './actor-shadow.js';
import {limbs,outerwear} from './outerwear.js';
import {portrait,faceShader} from './portrait.js';
import {packedNormals} from './surface-normals.js';
import {uploadOnce} from './static-storage.js';
import * as T from 'three';
import {day,sun as skyDirection,gold} from './sun.js';
import {UNIT,levels} from '../data/site-survey.js';
import {mountActor} from './scene.js';
import {jiabinZ} from './bank.js';
import {foot} from './vehicle-state.js';

// A traveller in a waterproof shell. All measurements below are in metres.
// The packed mesh uses rigid anatomical segments and a single draw.
const pi=Math.PI,tau=pi*2;
const sun='#b54526',skin='#ba8060';
const vertex=`
 attribute vec2 binding;
 uniform float cargo,guest,riding;
 uniform vec3 movement;
 uniform vec4 swatch[136];
 uniform mat4 pose[12];
 varying vec4 fabric;
 varying vec3 N;
 varying vec3 point,local;
 flat varying float detail;
 void main(){
   local=position*(1./16384.);
   float kit=floor(binding.x/16.),joint=mod(binding.x,16.);
   detail=kit;
   bool arm=joint==5.||joint==6.||joint>=10.;
   if(riding< -1.5&&joint==1.||riding>.5&&(joint==1.||kit==3.||kit==6.||(riding>1.5&&!arm))){
     gl_Position=vec4(-2.,-2.,-2.,1.);return;
   }
   if((riding<-.5&&joint==11.&&kit==3.)||(cargo<-.5&&!arm)||(cargo<0.&&kit==3.)){
     gl_Position=vec4(-2.,-2.,-2.,1.);return;
   }
   mat4 basis=pose[int(joint+.5)];
   vec3 fitted=local;
   if(kit==3.){
     float side=joint==6.?-1.:1.;
     float k=smoothstep(1.304,1.608,-local.y)*movement.x;
     fitted.x-=side*.038*k;
     fitted.y+=k*.19;
     fitted.z*=1.-.112*k;
   }else if(kit==1.&&local.z<-.101){
     float f=1.-smoothstep(.144,.312,local.y);
     fitted.xyz+=vec3(.015*movement.z,.014*movement.y,-.016*max(0.,-movement.y))*f;
   }else if(kit==11.){
     float k=1.-smoothstep(.291,.546,local.y);
     fitted.z+=.013*k*movement.y;
     fitted.x+=.024*k*movement.z;
   }
   if(kit==6.){
     float upper=smoothstep(.538,.649,local.y);
     mat4 skull=pose[1];
     skull[3]-=skull*vec4(.0,.492,.02,0.);
     basis=basis*(1.-upper)+skull*upper;
   }
   point=(modelMatrix*basis*vec4(fitted,1.)).xyz;
   vec3 corrected=normal;
   corrected.y/=max(.01,dot(basis[1].xyz,basis[1].xyz));
   N=normalize(mat3(modelMatrix)*mat3(basis)*corrected);
   fabric=swatch[int(binding.y)];
   if(guest>.5){
      if(fabric.r>fabric.g*3.3&&fabric.g<.124&&(kit<3.||kit==8.))fabric.rgb=vec3(.124,.302,.274);
      if(fabric.r<.053&&fabric.b>fabric.r&&point.y>.0)fabric.rgb*=vec3(2.13,2.03,1.6);
   }
   if((kit==10.&&cargo<1.5)||(kit==2.&&(cargo<.5||cargo>1.5))||(kit==1.&&(cargo>.5||guest>.5))){
      gl_Position=vec4(-2.,-2.,-2.,1.);return;
   }
   gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`;
const fragment=`
 uniform float day,gold,cargo,guest;
 uniform vec3 skyDirection;
 uniform float blink,attention;
 ${faceShader}
 varying vec4 fabric;
 varying vec3 N;
 varying vec3 point,local;
 flat varying float detail;
 void main(){
   vec3 n=normalize(N),v=normalize(cameraPosition-point);
   if(dot(n,v)<0.)n=-n;
   float edge=pow(clamp(1.-dot(n,v),0.,1.),3.2);
   vec3 key=normalize(mix(vec3(-.62,.91,.12),skyDirection,day));
   float fill=.42+.29*max(0.,n.y)+.41*max(0.,dot(n,key));
   float scatter=max(0.,dot(reflect(-v,n),key));
   vec3 c=fabric.rgb*fill;
   c+=vec3(.38,.52,.77)*(.065+.29*fabric.a)*edge;
   c+=vec3(1.,.62,.26)*pow(scatter,41.)*(.02+.23*fabric.a);
   c+=vec3(.97,.63,.29)*.054*max(.0,-n.x)*fabric.a;
   if(day>.5){
     c=fabric.rgb*(.521+.199*n.y+.394*max(.0,dot(n,key))+.117*max(.0,dot(n,v)))+edge*vec3(.031,.035,.049);
     c+=vec3(1.,.82,.619)*pow(scatter,47.)*.18*fabric.a;
   }
   vec3 st=local;
   float pixel=max(.0001,length(fwidth(st)));
   float resolution=1.-smoothstep(.001,.009,pixel);
   float fiber=sin(2030.*st.x-1691.*st.z+1781.*st.y)*sin(dot(st,vec3(621.,1009.,-871.)));
   // Fine cloth disappears before it can alias in the chase camera.
   float closeUp=1.-smoothstep(.002,.016,pixel);
   if(detail==8.||detail==9.||detail==12.){
     bool arm=detail==12.;
     float h=local.y*(detail==9.?.51:arm?.31:1.);
     float ridge=sin(29.*st.x+21.*st.z-33.*h)+sin(39.*h+23.*st.x+21.*st.z);
     float diagonal=sin(h*47.-32.*st.x+.81*sin(56.*st.z));
     float ripples=sin(h*126.+36.*st.x+18.*st.z+1.59*ridge+.92*diagonal);
     float crease=pow(.5+.5*ripples,5.);
     float f=detail==9.?.31+.69*(1.-smoothstep(.04,.251,abs(h+.392))):
       arm?1.:1.-smoothstep(.14,.41,abs(h-.148));
     float rim=pow(1.-min(1.,abs(dot(n,v))),2.61);
     float ao=detail==8.?smoothstep(-.08,.141,h):1.;
     c*=.868+.134*ao+.348*f*(.281-crease)+.23*resolution*fiber+.064*ridge*f;
     c+=vec3(.016,.026,.034)*rim;
     if(detail==8.){
       // The contact darkening under a seam must stay fixed to the
       // jacket, including in partial shade and when the torso twists.
       float occ=.39*smoothstep(.146,.224,abs(st.x))*(1.-smoothstep(.361,.485,h));
       if(st.z<-.021){
         float fold=length((st.xy-vec2(0.,.412))*vec2(5.31,7.26));
         occ+=.56*(1.-smoothstep(.711,1.16,fold));
         if(guest<.5&&cargo<.5){
            vec2 p=abs(st.xy-vec2(-.049,.128))-vec2(.131,.081);
            occ+=.56*(1.-smoothstep(.008,.074,length(max(p,0.))));
         }else if(cargo>.5&&cargo<1.5){
            occ+=.537*(1.-smoothstep(.27,.421,h));
         }
       }else{
         float strap=abs(h-.294-.832*st.x);
         if(guest<.5&&cargo<.5)occ+=.537*(1.-smoothstep(.013,.058,strap));
         occ+=.26*bell(vec2(st.x,h-.456),vec2(.12,.074));
         occ+=.27*bell(vec2(abs(st.x)-.116,h-.151),vec2(.026,.073));
         float cord=abs(abs(st.x)-.086)-.0018;
         occ+=.31*area(cord,pixel+.004)*smoothstep(.342,.418,h);
       }
       c*=max(.392,1.-occ);
       float rimLine=abs(abs(st.y-.371)-.012);
       float stitch=area(rimLine-.0007,pixel)*step(.48,fract(st.x*173.+st.z*54.));
       c+=closeUp*stitch*vec3(.111,.114,.089);
     }
     if(detail==9.){
       float seam=area(abs(st.z+.019)-.004,pixel)*smoothstep(.056,.084,abs(st.x));
       c*=1.-.45*seam;
       c*=.761+.243*smoothstep(-1.16,-.84,st.y);
       c*=.601+.399*smoothstep(.015,.164,abs(st.y));
       float vein=abs(abs(st.x)-.058);
       float pleat=area(vein-.0011,pixel+.0008)*step(.34,fract(st.y*65.));
       c+=closeUp*pleat*vec3(.031,.035,.033);
     }
     if(arm){
       c*=.777+.225*smoothstep(-1.,-.626,st.y);
       float elbow=sin(h*106.-45.*st.x+24.*st.z);
       c*=1.+.126*elbow*(1.-smoothstep(.03,.13,abs(h+.26)));
     }
     float seam=abs(abs(local.x)-.0094);
     if(st.z>.093&&h>.0&&detail==8.)c*=1.-.52*area(seam-.0015,pixel);
   }else if(detail==1.){
     c*=.91+.176*resolution*fiber;
     c*=.848+.151*(1.-smoothstep(-.241,-.161,st.z));
     if(local.z<-.221){
       float band=min(abs(local.y-.096),abs(local.y-.225));
       float stitch=area(band-.00096,pixel)*step(.32,fract(local.x*175.));
       c+=stitch*resolution*vec3(.132,.098,.064);
       float y=st.y-.132,x=st.x+.136;
       float badge=area(abs(x)-.027,pixel)*area(abs(y)-.019,pixel)*step(st.z,-.278);
       float mountain=area(abs(y+.002-abs(fract(37.*x)-.5)*.029)-.0023,pixel);
       c*=1.-badge*(.22+.154*step(.67,fract(st.x*214.)));
       c+=vec3(.565,.372,.176)*mountain*badge;
       c*=1.-.462*exp(-112.*abs(st.y-.189));
       float chain=area(abs(st.y-.201)-.004,pixel);
       float teeth=.5+.5*sin(1497.*st.x);
       c+=chain*vec3(.051,.045,.033)*(.382+teeth*resolution);
       float pocket=bell(st.xy-vec2(.065,.144),vec2(.05,.061));
       c*=1.-pocket*.411*smoothstep(-.277,-.237,st.z);
       c*=.611+.389*smoothstep(.047,.146,st.y);
     }
   }else if(detail==7.){
     float d=abs(local.y+.073-.011*sin(local.z*25.));
     c*=1.-.298*resolution*area(d-.002,pixel);
     float side=smoothstep(.055,.067,abs(local.x));
     float mark=side*area(abs(local.z-.039+.811*local.y)-.035,pixel);
     c*=1.-mark*vec3(.476,.436,.381);
     c*=1.-.631*(1.-smoothstep(-.113,-.048,local.y));
     float chevron=abs(fract(38.*(st.z+.364*abs(st.x)))-.5);
     float tread=area(chevron-.186,pixel*23.)*area(st.y+.097,pixel);
     c*=1.-tread*.673;
     c+=vec3(.023,.021,.016)*tread*closeUp;
   }
   if(detail==13.)c*=.84+.077*resolution*sin(local.y*1687.);
   if(detail==11.){
      float v=st.y-.445*abs(st.x);
      float crease=sin(85.*v+2.16*sin(st.x*28.+st.y*12.)+.23*cos(152.*st.y));
      c*=.914+.131*crease+.175*resolution*fiber;
      c*=.681+.319*smoothstep(.311,.545,st.y);
      float fold=area(abs(st.x-.014*sin(21.*st.y))-.0016,pixel);
      c*=1.-.38*fold;
      float twin=area(abs(abs(st.x-.014*sin(21.*st.y))-.0052)-.00086,pixel)*step(.35,fract(st.y*141.));
      c+=vec3(.178,.093,.057)*twin*closeUp;
      float y=st.y+.014*sin(st.x*25.)+.016*cos(st.x*9.);
      c*=1.-.331*bell(vec2(st.x,y-.539),vec2(.116,.018));
   }
   if(detail==4.)c=face(fabric.rgb,local,n,v,key,vec4(blink,attention,1.,0.));
   else if(detail==5.)c=haircut(fabric.rgb,local,n,v,key)+edge*.044;
   else if(detail==6.||detail==3.){
     vec3 bounce=vec3(.423,.469,.556)*(.746+.321*n.y);
     float direct=.239+day*(.028+1.024*max(0.,.81*dot(n,key)+.19));
     if(detail==6.){
       // Cast shadow of the jaw and the lip of the hood.
       float throat=smoothstep(-.029,.062,st.z);
       float occ=smoothstep(.494,.596,st.y)*(1.-.57*throat);
       float tendon=bell(vec2(abs(st.x)-.052,st.y-.57),vec2(.016,.052));
       c=fabric.rgb*vec3(.935,.822,.898)*(bounce+vec3(.843,.753,.664)*direct*(.33+.62*occ));
       c*=.673+.218*occ+.086*tendon;
     }else{
       float cuff=smoothstep(1.,1.251,-st.y);
       c=fabric.rgb*vec3(.987,.935,1.024)*(bounce+vec3(.843,.753,.664)*direct);
       c*=.564+.436*cuff;
     }
   }
   c*=mix(vec3(1.),vec3(1.25,.968,.788),gold);
   gl_FragColor=vec4(c,1.);
 }`;

// Many vertices share a swatch. Keep a single byte index next to the
// packed bone/group ID. The palette also preserves very dark hair colours.
const swatch=new Float32Array(136*4);
const soles=[];
// Keep just the outsole below the threads of the laces, in the same
// signed 16-bit coordinates as the body. A convex hull alone misses
// contacts along narrow projecting stair nosings and across landings.
function soleProfile(xyz,bones,count){
 for(let foot=0;foot<2;foot++){
   const code=7*16+4+5*foot,points=[];
   for(let i=0;i<count;i++)if(bones[i*2]===code&&xyz[3*i+1]<-.075*16384){
     points.push(xyz[3*i],xyz[3*i+1],xyz[3*i+2]);
   }
   // Test the boundary and centre before accepting a local plane. The
   // remaining points stay in the packet for stair treads and broken ground.
   const first=new Set();
   for(let i=0;i<32;i++){
      const u=Math.cos(tau*i/32),v=Math.sin(tau*i/32);
      let top=-Infinity,id;
      for(let j=0;j<points.length;j+=3){
        const q=u*points[j]+v*points[j+2];
        if(q>top){top=q;id=j;}
      }
      first.add(id);
   }
   let centre=Infinity,heel=0;
   for(let j=0;j<points.length;j+=3){
     const r=points[j]**2+(points[j+2]-810)**2;
     if(r<centre){centre=r;heel=j;}
   }
   first.add(heel);
   const xyz16=new Int16Array(points.length);
   let n=0;
   const pack=i=>{xyz16[n++]=points[i];xyz16[n++]=points[i+1];xyz16[n++]=points[i+2];};
   for(const i of first)pack(i);
   const limit=n;
   for(let i=0;i<points.length;i+=3)if(!first.has(i))pack(i);
   soles[foot]={xyz16,limit};
 }
}
function garment(){
 const max=25500;
 const xyz=new Int16Array(max*3),cells=new Uint16Array(max*6);
 const bones=new Uint8Array(max*2),palette=new Map();
 let count=0,size=0,layer=0;
 let bone=0;
 const color=new T.Color();
 function grid(shade,n,m,vertexAt,sheen=.27,wrap=n>=3){
   const key=shade+sheen;
   let ink=palette.get(key);
   if(ink===undefined){
     ink=palette.size;
     if(ink>=swatch.length/4)throw Error('Actor palette overflow');
     palette.set(key,ink);
     color.set(shade).toArray(swatch,ink*4);swatch[ink*4+3]=sheen;
   }
   const width=wrap?n:n+1;
   for(let j=0;j<=m;j++)for(let k=0;k<width;k++){
     const [x,y,z]=vertexAt(k/n,j/m,j);
     const i=count++,b3=3*i;
     xyz[b3]=Math.round(x*16384);xyz[b3+1]=Math.round(y*16384);xyz[b3+2]=Math.round(z*16384);
     bones[i*2]=bone+layer*16;bones[i*2+1]=ink;
     if(j&&(k||wrap)){
       const p=k?i-1:i+width-1;
       cells[size++]=p-width;cells[size++]=i-width;cells[size++]=i;
       cells[size++]=p-width;cells[size++]=i;cells[size++]=p;
     }
   }
 }
 function shape(shade,rows,x=0,z=0,segments=16,sheen=.28,power=1){
   const oval=t=>Math.sign(t)*Math.pow(Math.abs(t),power);
   grid(shade,segments,rows.length-1,(u,v,j)=>{
     const [y,w,d,offset=0]=rows[j],a=u*tau;
     const tone=layer===8||layer===9||layer===12;
     const q=1+.013*Math.sin(a*3+j*.51)+(tone?.019*Math.sin(6*a+3.47*j)+.01*Math.sin(8*a-1.46*j):0);
     return [x+w*oval(Math.cos(a))*q,y,z+offset+d*oval(Math.sin(a))*q];
   },sheen);
 }
 function cord(shade,a,b,r,sheen=.11){
   const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p);
   const right=new T.Vector3(Math.abs(d.y)>.8*d.length()?1:0,Math.abs(d.y)>.8*d.length()?0:1,0);
   right.cross(d).normalize();const up=new T.Vector3().crossVectors(d,right).normalize();
   grid(shade,6,1,(u,v)=>p.clone().addScaledVector(d,v).addScaledVector(right,r*Math.cos(u*tau)).addScaledVector(up,r*Math.sin(u*tau)).toArray(),sheen);
 }
 const boneWhite='#dae1d7',under='#1c2427',reflect='#aebcc5';
 const atelier={grid,shape,cord,layer:v=>layer=v};
 outerwear(atelier,skin);
 // Rigid insulated parcel only appears on delivery jobs.
 layer=2;
 shape('#242d31',[[-.062,.134,.049],[-.041,.204,.109],[.353,.204,.109],[.377,.193,.101]],0,-.217,20,.106,.26);
 shape('#df772e',[[.032,.194,.016],[.071,.201,.038],[.314,.197,.031],[.33,.193,.018]],0,-.313,20,.257,.26);
 shape('#fcad53',[[.302,.213,.122],[.357,.211,.125],[.386,.203,.113],[.392,.186,.094]],0,-.219,20,.155,.28);
 for(const y of [.091,.256])cord(reflect,[-.188,y,-.35],[.188,y,-.35],.008,.69);
 cord(boneWhite,[-.062,.153,-.354],[-.014,.227,-.354],.011);
 cord(boneWhite,[-.014,.227,-.354],[.032,.153,-.354],.011);
 cord(boneWhite,[.032,.153,-.354],[.071,.21,-.354],.011);
 // The person waiting at the kerb carries the same kraft paper bag
 // the recipient holds after delivery. It shares all character buffers.
 layer=10;
 shape('#c6905a',[[.134,.001,.001],[.14,.137,.079],[.347,.139,.078],[.383,.116,.057],
    [.406,.114,.027],[.413,.103,.003]],0,.394,14,.162,.213);
 shape('#986533',[[.342,.142,.081],[.361,.139,.075]],0,.394,14,.095,.184);
 for(const z of [.369,.417]){
   cord('#76502f',[-.061,.392,z],[-.042,.463,z],.0056);
   cord('#76502f',[-.042,.463,z],[.042,.463,z],.0056);
   cord('#76502f',[.042,.463,z],[.061,.392,z],.0056);
 }
 shape(boneWhite,[[.196,.067,.006],[.322,.067,.006]],0,.471,12,.26,.263);
 cord(sun,[-.046,.22,.479],[-.017,.293,.479],.007);
 cord(sun,[-.017,.293,.479],[.015,.22,.479],.007);
 cord(sun,[.015,.22,.479],[.039,.267,.479],.007);
 layer=0;bone=1;
 portrait(grid,v=>layer=v,skin);
 for(let i=0;i<2;i++){
   bone=i*5+2;layer=9;
   const s=i*2-1;
   limbs(atelier,s,()=>bone++);
   layer=3;
   // Curled fingers share the forearm joint. The little finger turns
   // first and the thumb opposes the index on the inside of the palm.
   shape(skin,[[-1.393,.011,.028],[-1.341,.023,.04],[-1.27,.027,.045],
     [-1.161,.024,.041],[-1.043,.032,.037],[-.98,.035,.041]],0,0,11,.14,.723);
   for(let f=0;f<4;f++){
     const z=-.031+.021*f,wide=[.0084,.0098,.0102,.0094][f];
     const len=[.224,.285,.316,.295][f],curl=.039-f*.005;
     grid(skin,6,5,(u,v)=>{
        const a=u*tau,r=wide*(1.063-.234*v)*(v>.93?.329:1);
        const x=.007-.006*v-curl*v*v+.005*Math.sin(v*3.6);
        return [s*x+Math.cos(a)*r,-1.303-v*len,z*(1+v*.117)+Math.sin(a)*r];
     },.136);
   }
   grid(skin,7,5,(u,v)=>{
     const r=.017*(1.-.476*v)*(v<1?1:.437);
     return [s*(-.01-.022*v)+Math.cos(tau*u)*r,-1.158-v*.256,
       .021+.034*Math.sin(v*2.06)+Math.sin(tau*u)*r];
   },.12);
   layer=0;
   if(i===0){
     shape(under,[[-1.087,.047,.053],[-1.014,.053,.051]],0,0,12,.354);
     shape('#99a6a0',[[-1.112,.015,.021],[-.981,.019,.031]],-.043,0,10,.74);
   }
 }
 const g=new T.BufferGeometry();
 if(count>max||size>cells.length)throw Error('Actor mesh capacity exceeded');
 g.setIndex(new T.BufferAttribute(cells.slice(0,size),1));
 g.setAttribute('position',new T.BufferAttribute(xyz.slice(0,count*3),3));
 soleProfile(xyz,bones,count);
 g.setAttribute('binding',new T.BufferAttribute(bones.slice(0,count*2),2));
 packedNormals(g);
 uploadOnce(g);
 g.boundingSphere=new T.Sphere(new T.Vector3(0,.91,0),1.15);
 return g;
}

// Contact, toe-off, heel recovery and the next landing. Hermite tangents
// use the full stride (metres per cycle), not the length of a single step.
// The heel travels backwards at ground speed throughout its contact phase.
const runKeys=[
 [0,.407,.127,-.14,-3.54,-.326,1.5],
 [.116,-.004,.11,.024,-3.54,.021,2.2],
 [.25,-.478,.24,.794,-3.54,1.712,5.7],
 [.37,-.665,.473,1.23,-.146,1.835,2.1],
 [.467,-.602,.608,1.332,1.063,.25,-.79],
 [.584,-.36,.546,1.078,2.73,-1.008,-3.2],
 [.731,.075,.356,.42,3.74,-1.53,-5.42],
 [.837,.439,.209,-.066,2.471,-1.087,-2.72],
 [.918,.554,.153,-.246,-.55,-.398,.173],
 [1,.407,.127,-.14,-3.54,-.326,1.5]
];
function runPose(t,out){
 let i=1;
 while(i<runKeys.length-1&&runKeys[i][0]<t)i++;
 const a=runKeys[i-1],b=runKeys[i],dt=b[0]-a[0],u=(t-a[0])/dt;
 const f=u*u*(3-2*u),r=dt*u*(1-u);
 for(let j=1;j<4;j++)out[j-1]=a[j]+(b[j]-a[j])*f+r*((1-u)*a[j+3]-u*b[j+3]);
}


let bodyGeometry;
export function createWalker(surface,guest=false){
 const {district}=surface,{treads}=district;
 const pose=Array.from({length:12},()=>new T.Matrix4());
 const movement={value:new T.Vector3()};
 const cargo={value:0},blink={value:0},attention={value:0},riding={value:0};
 function gaze(seconds){
    riding.value=0;movement.value.set(0,0,0);
    const cycle=(seconds+(guest?.715:0))%8.14;
    const gap=Math.min(Math.abs(cycle-1.93),Math.abs(cycle-6.341));
    attention.value=.619*Math.sin(seconds*.81)+.566*Math.tanh(Math.sin(seconds*2.167)*4);
    blink.value=1.-T.MathUtils.smoothstep(gap,.018,.095);
 }
 const mesh=new T.Mesh(bodyGeometry??=garment(),new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:fragment,uniforms:{day,skyDirection,gold,blink,attention,movement,riding,swatch:{value:swatch},pose:{value:pose},guest:{value:Number(guest)},cargo},side:T.DoubleSide
 }));
 mesh.visible=false;mesh.scale.setScalar(UNIT);mountActor(mesh);
 const chase=new T.PerspectiveCamera(56,16/9,.052,3600);
 const clamp=T.MathUtils.clamp;
 const axis=new T.Vector3(),stretch=new T.Vector3(),anchor=new T.Vector3();
 const swivel=new T.Euler(0,0,0,'YXZ'),swivelArm=new T.Matrix4();
 const run=new Float32Array(3),stance=new Float32Array(10);
 const takeoff={},targetFoot={};
 let pelvis=0,planted=false;
 let prev=-1,speed=0,angle=0,cornering=0,impulse=0,cycle=.25,arm=1.23,raised=0,lens=0;
 function link(index,x,y,z,dy,dz){
   pose[index].makeRotationX(Math.atan2(-dz,-dy))
     .scale(stretch.set(1,Math.hypot(dy,dz),1)).setPosition(x,y,z);
 }
 function onPath(x,z,ground){
   const value=treads.at(x,z)??surface.level(x,z,ground,true,.169);
   return value==null?0:(value-ground)/UNIT;
 }
 function hide(){riding.value=0;mesh.visible=false;mesh.rotation.set(0,0,0,'YXZ');if(!guest)foot.y=-10;prev=-1;}
 function follow(view,ground,now,reset,actor,delivery){
   gaze(now);cargo.value=Number(!!delivery);
   const {x,z}=view.position;
   const dx=x-mesh.position.x,dz=z-mesh.position.z;
   const dt=clamp(now-prev,0,.08);
   const distance=Math.hypot(dx,dz)/UNIT;
   const yaw=view.rotation.y;
   reset=reset||prev<0||distance>1.5;
   if(reset){
     angle=yaw+Math.PI;speed=cornering=impulse=0;cycle=.25;arm=1.23;raised=0;lens=actor?.zoom||0;
   }else{
     const before=speed;
     speed=T.MathUtils.damp(speed,clamp(distance/Math.max(.006,dt),0,6.3),17,dt);
     // Lean a little ahead of a change of speed and into a bend.
     impulse=T.MathUtils.damp(impulse,clamp((speed-before)/Math.max(.1,dt*11),-1,1),8,dt);
     let curve=0;
     if(distance>.002){
       const turn=Math.atan2(dx,dz)-angle;
       const delta=Math.atan2(Math.sin(turn),Math.cos(turn));
       angle+=delta*(1-Math.exp(-dt*13));
       curve=clamp(delta*2.3,-1,1);
     }
     cornering=T.MathUtils.damp(cornering,curve,8.2,dt);
   }
   prev=now;
   const stairs=!actor?.h&&treads.near(x,ground,z);
   const flight=actor?.stairs>.001?actor.stairs:0;
   const jog=T.MathUtils.smoothstep(speed,2.36-flight*.944,5.61-flight*2.916);
   const moving=T.MathUtils.smoothstep(speed,.02,1.4-flight*.446);
   const stride=(1.633+1.907*jog)*(1-flight)+(.973+.338*jog)*flight;
   if(!reset)cycle=(cycle+distance/stride)%1;
   const phase=cycle*tau;
   const airborne=clamp((actor?.h||0)*8.3,0,1);
   const idle=1.-moving;
   movement.value.set(.26+.139*moving+.455*jog,Math.sin(phase*2-.36)*moving,Math.cos(phase-.36)*moving);
   const relax=Math.sin(now*1.47),weight=Math.sin(.783*now+.82);
   const breath=.79*Math.sin(now*2.21)+.21*Math.sin(now*4.42-.633);
   const ca=Math.cos(angle),sa=Math.sin(angle);
   const walkHip=.989-(.042+.021*Math.cos(phase*2))*moving;
   let hip=walkHip+(.926-.041*Math.cos(2*(phase-.73))-walkHip)*jog+
     .0034*Math.sin(now*2.44)-.065*airborne;
   // Fit the long axis of each shoe to the SAME deck, paving or terrain
   // used by walk(). Enforce heel and toe clearance through toe-off. Stairs
   // are stepped up with the sole instead of treated as a near-vertical ramp.
   const bodyY=flight>.013?clamp((actor.eyeBase-ground)/UNIT,-.144,.144):0;
   hip+=bodyY-.03*flight*moving;
   const sameSpot=!airborne&&!moving&&distance===0&&ground===mesh.position.y;
   const hold=planted&&sameSpot&&!reset;
   planted=sameSpot;
   let grade=0;
   for(let i=0;i<2;i++){
     const side=2*i-1,k=i*5,f=(cycle+i*.5)%1;
     const swing=Math.max(0,f*2-1);
     const sweep=f<.5?.25-f:T.MathUtils.smoothstep(swing,0,1)*.5-.25;
     if(jog>0)runPose(f,run);
     const normal=side*.071*idle+sweep*1.633*moving;
     let step=(normal+jog*(run[0]-normal))*(1.-airborne)+side*.252*airborne;
     const lift=Math.sin(swing*Math.PI)*(.101+.044*(1-swing))*moving;
     let climb=(lift+jog*(run[1]-.11-lift))*(1.-airborne)+.176*airborne*(1.+.56*side);
     const swingAngle=lift*(1.53-swing*2.71);
     let pitch=(swingAngle+jog*(run[2]-swingAngle))*(1.-airborne)+.193*airborne;
     let lateral=side*(.081+.043*idle);
     const toeOut=side*(.105*idle+.038);
     let stepping;
     if(flight>0&&moving&&!airborne){
       // During each planted half-cycle travel cancels stance exactly.
       // During swing, locate BOTH fixed endpoints first, then interpolate
       // in world space so a projecting nose cannot snatch the moving foot.
       const old=(.25-f)*stride,land=old+stride,travel=T.MathUtils.smoothstep(swing,.16,.84);
       const stepAt=(s,result)=>{
         const v=UNIT*(s+.051),u=UNIT*lateral;
         const X=x+ca*u+sa*v,Z=z+ca*v-sa*u;
         return treads.at(X,Z,result)??surface.level(X,Z,ground,true,.347)??ground;
       };
       const start=stepAt(old,takeoff),end=stepAt(land,targetFoot);
       if(swing>0){
         const rise=end-start;
         const mix=rise>0?T.MathUtils.smoothstep(swing,0,.874):T.MathUtils.smoothstep(swing,.126,1);
         stepping=(start+mix*rise-ground)/UNIT;
       }
       const u=(takeoff.x+(targetFoot.x-takeoff.x)*travel)/UNIT;
       const v=(takeoff.z+(targetFoot.z-takeoff.z)*travel)/UNIT;
       const desired=(old+stride*travel+sa*u+ca*v)*moving+side*.071*idle;
       lateral+=(ca*u-sa*v)*flight*moving;
       step+=(desired-step)*flight;
       climb+=(Math.sin(Math.PI*swing)*(.181+.033*jog)*moving-climb)*flight;
       pitch+=(-Math.tanh((end-start)*15)*Math.sin(swing*pi)*.223*moving-pitch)*flight;
     }
     let ankle=.11+climb,bank=0;
     if(hold){
       ankle=stance[k+1];pitch=stance[k+2];bank=stance[k+4];
     }else if(!airborne){
       const X=x+UNIT*(ca*lateral+sa*step),Z=z+UNIT*(ca*step-sa*lateral);
       const hx=UNIT*Math.sin(angle+toeOut),hz=UNIT*Math.cos(angle+toeOut);
       const heel=onPath(X-.08*hx,Z-.08*hz,ground);
       const toe=onPath(X+.172*hx,Z+.172*hz,ground);
       const left=onPath(X-.054*hz,Z+.054*hx,ground);
       const right=onPath(X+.054*hz,Z-.054*hx,ground);
       const centre=(left+right)*.5;
       const q=(toe-heel)/.252;
       grade+=clamp(q,-.48,.48)*.5;
       const flat=(1.-T.MathUtils.smoothstep(climb,.036,.195))*(stairs?.251:1);
       pitch-=Math.atan(q)*flat*(1.-T.MathUtils.smoothstep(Math.abs(q),.47,.88));
       bank=Math.atan((right-left)/.108)*flat*(1.-T.MathUtils.smoothstep(Math.abs(right-left),.037,.079));
       // Measure the full sole after bank, pitch and toe-out. A projected
       // ankle and two probes miss the heel when it rotates over a kerb.
       const M=pose[4+5*i].makeRotationFromEuler(swivel.set(pitch,toeOut,bank)).elements;
       const {xyz16:shoe,limit}=soles[i];
       const cs=Math.cos(toeOut),sn=Math.sin(toeOut),roll=(right-left)/.108;
       const gx=roll*cs+q*sn,gz=q*cs-roll*sn;
       let contact=-Infinity;
       // An affine surface needs a few samples, not a spatial query at
       // every vertex. If the checks disagree by even 0.2 mm fall back to
       // the individual heights. Treads always use the detailed path.
       let plane=!stairs&&Math.abs(centre+.172*q-toe)<.0002;
       for(let j=0;j<shoe.length;j+=3){
         const x=shoe[j]/16384,y=shoe[j+1]/16384,z=shoe[j+2]/16384;
         const u=M[0]*x+M[4]*y+M[8]*z,v=M[2]*x+M[6]*y+M[10]*z;
         let level=centre+gx*u+gz*v;
         if(!plane||j<limit){
            const actual=onPath(X+UNIT*(ca*u+sa*v),Z+UNIT*(ca*v-sa*u),ground);
            if(Math.abs(actual-level)>.0002)plane=false;
            level=actual;
         }
         contact=Math.max(contact,level-(M[1]*x+M[5]*y+M[9]*z));
       }
       const liftBase=stepping==null?centre:centre+(stepping-centre)*flight;
       ankle=Math.max(contact+.001,.11+climb+liftBase);
     }
     if(!airborne){
       const reach=ankle+Math.sqrt(Math.max(.135,.89**2-step*step));
       const weight=1.-T.MathUtils.smoothstep(climb,.021,.208);
       hip-=Math.max(0,hip-reach-.011*moving)*weight;
     }
     stance[k]=step;stance[k+1]=ankle;stance[k+2]=pitch;stance[k+3]=lateral;stance[k+4]=bank;
   }
   if(flight>0&&!reset&&!airborne){
      // Ease out short discontinuities as the weight changes legs.
      const wish=ground+UNIT*hip;
      const next=T.MathUtils.damp(pelvis,Math.max(wish,ground+UNIT*(.711+bodyY)),18,dt);
      hip+=flight*(next-wish)/UNIT;
   }
   pelvis=ground+UNIT*hip;
   const tilt=.023+.021*speed+.064*jog+.071*airborne+.14*grade*moving+.082*impulse+.012*idle*breath;
   const sway=-.027*Math.sin(phase)*moving+idle*(.008+.028*weight);
   const bank=.063*Math.sin(phase+.42)*moving+.041*idle*weight-(.047+.114*jog)*cornering;
   pose[0].makeRotationFromEuler(swivel.set(tilt,-.122*Math.cos(phase)*moving+idle*(.023*relax+.047*weight),bank))
     .setPosition(sway,hip,.002);
   const look=Math.atan2(Math.sin(yaw+Math.PI-angle),Math.cos(yaw+Math.PI-angle));
   pose[1].makeRotationFromEuler(swivel.set(-tilt*.71-clamp(view.rotation.x,-.65,.65)*.31,
      clamp(Math.sin(look)*1.1+.237*cornering,-.76,.76)+.091*Math.cos(phase)*moving+.085*Math.sin(now*1.29)*idle,-bank*.641))
     .setPosition(0,.492,.02).premultiply(pose[0]);
   for(let i=0;i<2;i++){
     const j=2+5*i,side=2*i-1,k=i*5,f=(cycle+i*.5)%1;
     const step=stance[k],ankle=stance[k+1],footAngle=stance[k+2],lateral=stance[k+3];
     const dy=ankle-hip,d=Math.hypot(dy,step);
     // Pelvis and ankle have different lateral positions. The knee
     // lies on the intersection circle of the two leg segments.
     const root=sway+.096*side,bx=lateral-root;
     const bow=Math.sqrt(Math.max(.001,.445**2-(d*d+bx*bx)*.25));
     const kx=(root+lateral)*.5,ky=hip+dy*.5+step*bow/d,kz=step*.5-dy*bow/d;
     aimBone(j,root,hip,0,kx,ky,kz);
     aimBone(j+1,kx,ky,kz,lateral,ankle,step);
     pose[j+2].makeRotationFromEuler(swivel.set(footAngle,side*(.105*idle+.038),stance[k+4]))
       .setPosition(lateral,ankle,step);
     anchor.set(side*.199,.424+.008*side*weight*idle+.004*breath,.009).applyMatrix4(pose[0]);
     const sx=anchor.x,sy=anchor.y,sz=anchor.z;
     const armPhase=-Math.cos((f+.126)*tau);
     const lead=armPhase*.843-.154;
     const bend=1.413+armPhase*.665;
     const u=clamp(-step*(.58-.414*idle)-.044+idle*(.018*side-.012*relax-.006*breath),-.226,.204);
     const drive=jog*(1.-airborne*.814);
     const upper=u+(.311*Math.sin(lead)-u)*drive;
     const elbow=clamp(.111-step*.213+.048*airborne+(.014*relax-.016*side)*idle,.048,.249);
     const lower=elbow+(.271*Math.sin(bend)-elbow)*drive;
     const fore=-Math.sqrt(.271**2-elbow**2)*(1.-drive)-.271*Math.cos(bend)*drive;
     const drop=-Math.sqrt(Math.max(.016,.311**2-upper**2));
     const flare=.143+.149*jog+.42*airborne+.033*side*weight*idle;
     link(j+3,sx,sy,sz,drop,upper);
     pose[j+3].premultiply(swivelArm.makeRotationZ(side*flare)).setPosition(sx,sy,sz);
     link(j+4,sx-side*drop*Math.sin(flare),sy+drop*Math.cos(flare),sz+upper,fore,lower);
     pose[j+4].multiply(swivelArm.makeRotationY(side*(.306+.133*idle*relax)));
   }
   mesh.position.set(x,ground,z);mesh.rotation.set(0,angle,0,'YXZ');
   if(guest){mesh.visible=true;return;}
   lens=T.MathUtils.damp(lens,actor?.zoom||0,12,dt);
   const close=T.MathUtils.smoothstep(-lens,.25,.96);
   const fov=clamp(view.fov,53,84)-close*12;
   if(chase.aspect!==view.aspect||chase.fov!==fov){
     chase.aspect=view.aspect;chase.fov=fov;chase.updateProjectionMatrix();
   }
   ground+=UNIT*bodyY;
   const enclosed=!!surface.info(x,z,ground)?.tunnel;
   const pitch=clamp(view.rotation.x*.69-.238,-.97,.37);
   let offset=(.171-.161*close)*Math.min(1,view.aspect);
   if(enclosed){
     // In a single-lane tube a driver can step out right next to the
     // wall. Place the camera over the free shoulder on that same level.
     const c=Math.cos(yaw),s=Math.sin(yaw);
     let best=-1,choice=offset;
     for(const v of [offset,-offset,0]){
       let d=0;
       while(d<1.29&&!surface.camera(x+v*c+s*d,ground+.544+d*.225,z-v*s+c*d))d+=.21;
       if(d>best){choice=v;best=d;}
       if(d>=1.29)break;
     }
     offset=choice;
   }
   anchor.set(x+offset*Math.cos(yaw),ground+.472+close*.074,z-offset*Math.sin(yaw));
   const target=1.19+lens+.25*jog+.24*Math.max(0,1.28-view.aspect)*(1.-close);
   const minimum=Math.min(.59,target*.71);
   let reach=target;
   raised=T.MathUtils.damp(raised,0,8,dt);
   // Lift the arm over a handrail before switching into first person.
   // A wall still blocks the second ray so it cannot see through a facade.
   for(let test=0;test<2;test++){
     if(test)raised=.253;
     chase.rotation.set(Math.max(-1.075,pitch-raised),yaw,0,'YXZ');
     chase.getWorldDirection(axis);
     reach=target;
     for(let d=.18;d<=reach+.085;d+=.135){
       const cx=anchor.x-axis.x*d,cy=anchor.y-axis.y*d,cz=anchor.z-axis.z*d;
       const atQuay=cx>-162&&cx<37&&Math.abs(cy-levels.jiabin-.4)<.21;
       if((atQuay&&Math.abs(cz-jiabinZ(cx)-5.05)<.205)||(enclosed?surface.camera(cx,cy,cz):district.blocked(cx,cy,cz,.092,true))){
         reach=d-.16;break;
       }
     }
     if(reach>minimum||pitch<-.687)break;
   }
   arm=Math.min(reach,T.MathUtils.damp(arm,reach,6,dt));
   mesh.visible=arm>minimum;
   if(!mesh.visible){foot.y=-10;return view;}
   silhouette(pose,sa,ca,actor?.h||0);
   foot.set(x,mesh.position.y-(actor?.h||0),z,2);
   chase.position.copy(anchor).addScaledVector(axis,-arm);
   return chase;
 }
 function rest(q,look,time){
   gaze(time);mesh.visible=true;prev=-1;cargo.value=0;
   mesh.position.set(q.x+.038*Math.sin(q.yaw),q.y,q.z+.038*Math.cos(q.yaw));mesh.rotation.y=q.yaw;
   const h=.608+.003*Math.sin(time*2.78);
   pose[0].makeRotationFromEuler(swivel.set(.147,look*.116,-.02)).setPosition(0,h,0);
   pose[1].makeRotationFromEuler(swivel.set(-.157+.04*Math.sin(time*.63),look*.534,.046))
     .setPosition(0,.492,.02).premultiply(pose[0]);
   for(let i=0;i<2;i++){
     const j=2+i*5,s=i*2-1,lat=.13*s,step=.437+s*.057;
     link(j,lat,h,0,-.049,.427);
     link(j+1,lat,h-.049,.427,.161-h,step-.427);
     pose[j+2].makeRotationY(.093*s).setPosition(lat,.112,step);
     link(j+3,.222*s,h+.403,.062,-.266,.183);
     link(j+4,.222*s,h+.137,.245,-.064,.235);
   }
   foot.set(q.x,q.y,q.z,1);
 }
 const lead={position:new T.Vector3(),rotation:{x:0,y:0}};
 function board(q,t){
   gaze(t);
   if(q.hiding){hide();return;}
   if(q.walking){
     lead.position.set(q.x,q.y,q.z);
     lead.rotation.y=q.yaw+(q.exit?0:Math.PI);
     follow(lead,q.y,t,false);
     return;
   }
   // Set the planted foot first. Solve the knees and the two arm links
   // as the passenger shifts weight past the sill and into the rear seat.
   mesh.visible=true;mesh.position.set(q.x,q.y,q.z);mesh.rotation.y=q.yaw;
   angle=q.yaw;prev=t;speed=0;
   const bend=T.MathUtils.smoothstep(q.step,.168,.553);
   const hip=.941-.329*bend;
   const lean=bend*.927;
   pose[0].makeRotationX(lean).setPosition(0,hip,0);
   pose[1].makeRotationX(-lean*.42).setPosition(0,.49,.031).premultiply(pose[0]);
   for(let i=0;i<2;i++){
     const j=2+i*5,side=i*2-1,lead=side===q.side;
     const hand=lead?1:0;
     const raised=T.MathUtils.smoothstep(q.step,lead?.19:.398,lead?.448:.643);
     const forward=.063*side+.466*raised;
     const ankle=.11+raised*.249+.117*Math.sin(Math.PI*raised);
     const x=.121*side,dy=ankle-hip,d=Math.hypot(dy,forward);
     const k=Math.sqrt(Math.max(.001,.445**2-d*d*.25))/d;
     const ky=dy*.5+forward*k,kz=forward*.5-dy*k;
     link(j,x,hip,0,ky,kz);link(j+1,x,hip+ky,kz,dy-ky,forward-kz);
     pose[j+2].makeRotationX(.56*Math.sin(raised*Math.PI)).setPosition(x,ankle,forward);
     const h=hip+.434*Math.cos(lean),z=.434*Math.sin(lean);
     const dz=.047+hand*.177+.13*bend;
     const drop=-Math.sqrt(.098-dz*dz);
     link(j+3,.224*side,h,z,drop,dz);
     link(j+4,.224*side,h+drop,z+dz,-.216+.152*hand,.151+.12*hand);
   }
 }
 function wait(q,at,t,parcel=false){
   gaze(t);cargo.value=parcel?2:0;
   prev=-1;
   if(!q){hide();return;}
   mesh.visible=true;mesh.position.set(q.x,q.y+.002,q.z);
   mesh.rotation.y=Math.atan2(at.x-q.x,at.z-q.z);
   const h=.944+.003*Math.sin(t*2.6);
   pose[0].makeRotationY(parcel?0:-.086).setPosition(0,h,0);
   pose[1].makeRotationY(.133*Math.sin(t*1.9)).setPosition(0,h+.495,.032);
   for(let i=0;i<2;i++){
      const j=2+i*5,s=2*i-1;
      link(j,s*.12,h,0,-.42,.044);
      link(j+1,s*.12,h-.42,.044,-.412,s*.061-.044);
      pose[j+2].makeRotationY(s*.097).setPosition(s*.12,.109,s*.061);
      if(parcel){
        aimBone(j+3,s*.229,h+.446,0,s*.254,h+.175,.135);
        aimBone(j+4,s*.254,h+.175,.135,s*.176,h+.222,.352);
        continue;
      }
      link(j+3,s*.231,h+.446,0,i?-.129:-.31,i?.232:-.016);
      link(j+4,s*.231,h+(i?.317:.136),i?.232:-.016,i?.26:-.239,i?.064+.086*Math.sin(t*6.19):.131);
   }
 }
 const elbow=new T.Quaternion(),down=new T.Vector3(0,-1,0);
 function aimBone(i,x,y,z,tx,ty,tz){
   axis.set(tx-x,ty-y,tz-z);
   const d=axis.length();
   pose[i].makeRotationFromQuaternion(elbow.setFromUnitVectors(down,axis.normalize()))
     .scale(stretch.set(1,d,1)).setPosition(x,y,z);
 }
 function helm(frame,state,time,inside=false){
   gaze(time);mesh.visible=true;prev=-1;cargo.value=inside?-1:-.126;
   // The knees fold under the dash. Elbows flex as each hand follows
   // an opposing arc on the wheel, using the same avatar as on shore.
   mesh.position.set(.49,.217,-.034).multiplyScalar(UNIT)
     .applyQuaternion(frame.quaternion).add(frame.position);
   mesh.rotation.copy(frame.rotation);
   const bank=state.roll*.59,h=.564+.003*Math.sin(time*3.19);
   pose[0].makeRotationFromEuler(swivel.set(.164,state.steer*.083,bank)).setPosition(0,h,0);
   pose[1].makeRotationFromEuler(swivel.set(-.187+.017*Math.sin(time*2.17),state.steer*.23,-bank*.6))
     .setPosition(0,.492,.027).premultiply(pose[0]);
   for(let i=0;i<2;i++){
     const j=2+i*5,s=i?1:-1;
     link(j,s*.122,h,0,-.035,.421);
     link(j+1,s*.122,h-.035,.421,.14-h,.18);
     pose[j+2].makeRotationX(.133).setPosition(s*.122,.108,.601);
     const rot=state.steer*1.074,c=Math.cos(rot),sn=Math.sin(rot);
     const x=s*.225-.39*bank,y=h+.434,z=.076;
     const tx=s*.168*c+.039*sn,ty=.768-s*.168*sn+.039*c,tz=.464;
     const ez=.25,ex=(x+tx)*.5+s*.064,ey=(y+ty)*.5-.137;
     aimBone(j+3,x,y,z,ex,ey,ez);
     aimBone(j+4,ex,ey,ez,tx,ty,tz);
   }
 }
 // The two-wheel stance uses the same joints. Solve each reach in 3-D
 // because the grip runs in an arc about the raked steering column.
 const wrist=new T.Vector3(),hipJoint=new T.Vector3(),mid=new T.Vector3();
 const axisTo=new T.Vector3(),bow=new T.Vector3();
 function hinged(start,end,pole,a,b,j){
   axisTo.subVectors(end,start);
   const d=axisTo.length();
   axisTo.multiplyScalar(1/d);
   const t=.5*(d+(a*a-b*b)/d);
   pole.addScaledVector(axisTo,-axisTo.dot(pole)).normalize();
   mid.copy(start).addScaledVector(axisTo,t).addScaledVector(pole,Math.sqrt(Math.max(.00031,a*a-t*t)));
   aimBone(j,start.x,start.y,start.z,mid.x,mid.y,mid.z);
   aimBone(j+1,mid.x,mid.y,mid.z,end.x,end.y,end.z);
 }
 // For a hand-held dish solve the two arms to the palm centres,
 // then retract the cuffs to the wrist. Fingers wrap below the bowl
 // and around the raised utensil without stretching the sleeve.
 function taste(pos,yaw,look,time,bite,bowl,tip,inside,pinch){
   gaze(time);mesh.visible=true;prev=-1;cargo.value=0;riding.value=inside?-2:-1;
   mesh.position.set(pos.x,pos.y,pos.z);mesh.rotation.set(0,yaw,0,'YXZ');
   const hip=.94+.003*Math.sin(time*2.63);
   pose[0].makeRotationX(.084+.067*bite).setPosition(.0,hip,.0);
   pose[1].makeRotationFromEuler(swivel.set(.254-.139*bite,.041+look*.237,-.046))
     .setPosition(0,.492,.036).premultiply(pose[0]);
   for(let i=0;i<2;i++){
      const j=2+i*5,s=i*2-1;
      link(j,s*.127,hip,0,-.417,.051);
      link(j+1,s*.127,hip-.417,.051,.529-hip,s*.046-.051);
      pose[j+2].makeRotationY(.141*s).setPosition(s*.127,.112,s*.046);
      hipJoint.set(.227*s,.432,.034).applyMatrix4(pose[0]);
      if(i){
        const grip=.128,angle=.857-.681*bite;
        pinch.makeRotationZ(Math.atan(angle)).setPosition(tip.x+grip,tip.y+grip*angle,tip.z-grip*.049);
        wrist.set(.077,-.059,.044).applyMatrix4(pinch);
      }
      else wrist.set(bowl.x-.072,bowl.y+.009,bowl.z-.036);
      hinged(hipJoint,wrist,bow.set(s*.842,-.943,.317),.31,i?.281:.356,j+3);
      if(!i)pose[j+4].scale(stretch.set(1,.786,1));
   }
   foot.set(pos.x,pos.y,pos.z,1);
 }
 function saddle(frame,fork,cap,m,time,inside,parcel){
   movement.value.set(0,0,0);mesh.visible=true;prev=-1;cargo.value=+!!parcel;riding.value=inside?2:1;
   mesh.position.setFromMatrixPosition(frame.matrixWorld);
   mesh.quaternion.setFromRotationMatrix(swivelArm.extractRotation(frame.matrixWorld));
   const speed=Math.abs(m.speed),t=clamp(speed/30,0,1);
   const turn=m.steer,lean=m.roll;
   const tuck=.311+.29*t+.034*m.boost,dx=-lean*.098;
   const y=.931+.004*Math.sin(time*3.122),z=-.221-.026*t;
   pose[0].makeRotationFromEuler(swivel.set(tuck,turn*.092,lean*.261)).setPosition(dx,y,z);
   pose[1].makeRotationFromEuler(swivel.set(-.82*tuck,turn*.241,-.58*lean))
     .setPosition(0,.492,.026).premultiply(pose[0]);
   cap.position.setFromMatrixPosition(pose[1]);cap.quaternion.setFromRotationMatrix(pose[1]);
   for(let i=0;i<2;i++){
     const j=2+i*5,side=2*i-1;
     const footDown=i?0:1.-T.MathUtils.smoothstep(speed,.46,2.61);
     const ankle=.423-.312*footDown,step=-.221+.205*footDown;
     wrist.set(side*(.251+.077*footDown),ankle,step);
     hipJoint.set(.106*side+dx*.66,y,z);
     bow.set(.143*side,0,1);
     hinged(hipJoint,wrist,bow,.435,.445,j);
     pose[j+2].makeRotationFromEuler(swivel.set(.146*(1-footDown),side*.182,0)).setPosition(wrist);
     hipJoint.set(.211*side,.431,.021).applyMatrix4(pose[0]);
     wrist.set(.319*side,1.12,.237).applyQuaternion(fork.quaternion).add(fork.position);
     bow.set(.637*side,-1,-.752);
     hinged(hipJoint,wrist,bow,.315,.268,j+3);
   }
 }

 return {follow,hide,wait,board,rest,helm,saddle,taste,mesh};
}
