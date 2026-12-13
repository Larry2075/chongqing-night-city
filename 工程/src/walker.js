import {portrait,faceShader} from './portrait.js';
import {packedNormals} from './surface-normals.js';
import {uploadOnce} from './static-storage.js';
import * as T from 'three';
import {day} from './sun.js';
import {UNIT,levels} from '../data/site-survey.js';
import {mountActor} from './scene.js';
import {jiabinZ} from './bank.js';
import {foot} from './vehicle-state.js';

// A traveller in a waterproof shell. All measurements below are in metres.
// The packed mesh uses rigid anatomical segments and a single draw.
const pi=Math.PI,tau=pi*2;
const ochre='#2a3841',sun='#b54526',trim='#131e23',boots='#d3cec3',sole='#292f33',gum='#d4d1bd';
const webbing='#162127',hardware='#858c87',reflector='#e1ddc9',jeans='#313e4e',seam='#222d34';
const jacket='#973923',skin='#c5855e';
const vertex=`
 attribute vec2 binding;
 uniform float cargo,guest,riding;
 uniform vec4 swatch[112];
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
   point=(modelMatrix*basis*vec4(local,1.)).xyz;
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
 uniform float day;
 ${faceShader}
 varying vec4 fabric;
 varying vec3 N;
 varying vec3 point,local;
 flat varying float detail;
 void main(){
   vec3 n=normalize(N),v=normalize(cameraPosition-point);
   if(dot(n,v)<0.)n=-n;
   float edge=pow(clamp(1.-dot(n,v),0.,1.),3.2);
   vec3 key=normalize(vec3(-.62,.91,.12));
   float fill=.42+.29*max(0.,n.y)+.41*max(0.,dot(n,key));
   float scatter=max(0.,dot(reflect(-v,n),key));
   vec3 c=fabric.rgb*fill;
   c+=vec3(.38,.52,.77)*(.19+.43*fabric.a)*edge;
   c+=vec3(1.,.62,.26)*pow(scatter,41.)*(.02+.23*fabric.a);
   c+=vec3(.97,.63,.29)*.054*max(.0,-n.x)*fabric.a;
   if(day>.5){
     c=fabric.rgb*(.628+.19*n.y+.338*max(.0,dot(n,normalize(v+key))))+edge*vec3(.061,.066,.078);
     c+=vec3(1.,.82,.619)*pow(scatter,47.)*.18*fabric.a;
   }
   vec3 st=local;
   float pixel=max(.0001,length(fwidth(st)));
   float resolution=1.-smoothstep(.001,.009,pixel);
   float fiber=sin(2030.*st.x-1691.*st.z+1781.*st.y)*sin(dot(st,vec3(621.,1009.,-871.)));
   if(detail==8.||detail==9.){
     bool arm=detail==8.&&local.y<-.042;
     float h=local.y*(detail==9.?.51:arm?.31:1.);
     float ridge=sin(38.*st.x+16.*st.z)+sin(52.*h+17.*st.x+21.*st.z);
     float ripples=sin(h*149.+29.*st.x+22.*st.z+2.*ridge);
     float crease=pow(.5+.5*ripples,5.);
     float f=detail==9.?1.-smoothstep(.04,.251,abs(h+.392)):
       arm?1.:1.-smoothstep(.14,.41,abs(h-.148));
     float rim=pow(1.-min(1.,abs(dot(n,v))),2.61);
     float ao=detail==8.?smoothstep(-.08,.141,h):1.;
     c*=.922+.089*ao+.137*f*(.494-crease)+.091*resolution*fiber+.058*ridge*f;
     c+=vec3(.079,.093,.129)*rim;
     float seam=abs(abs(local.x)-.0094);
     if(st.z>.093&&h>.0&&detail==8.)c*=1.-.52*area(seam-.0015,pixel);
   }else if(detail==1.){
     c*=.963+.12*resolution*fiber;
     if(local.z<-.221){
       float band=min(abs(local.y-.111),abs(local.y-.227));
       float stitch=area(band-.0014,pixel)*step(.42,fract(local.x*149.));
       c+=stitch*resolution*vec3(.206,.149,.079);
       float stamp=area(abs(local.x+.138)-.035,pixel)*area(abs(local.y-.166)-.012,pixel);
       c*=1.-stamp*(.336+.4*step(0.,sin(419.*local.x)));
     }
   }else if(detail==7.){
     float d=abs(local.y+.073-.011*sin(local.z*25.));
     c*=1.-.298*resolution*area(d-.002,pixel);
     float side=smoothstep(.055,.067,abs(local.x));
     float mark=side*area(abs(local.z-.039+.811*local.y)-.035,pixel);
     c*=1.-mark*vec3(.476,.436,.381);
     c*=1.-.631*(1.-smoothstep(-.113,-.048,local.y));
   }
   if(detail==4.)c=face(fabric.rgb,local,n,v,key);
   else if(detail==5.)c=haircut(fabric.rgb,local,n,v,key)+edge*.044;
   else if(detail==6.||detail==3.){
     float ao=detail==3.?1.-smoothstep(-1.238,-1.042,local.y):1.-.6*smoothstep(.529,.682,local.y);
     c=fabric.rgb*(.66+.34*ao)*(.449+.137*n.y+.586*max(0.,dot(normalize(v+key),n)));
   }
   gl_FragColor=vec4(c,1.);
 }`;

// Many vertices share a swatch. Keep a single byte index next to the
// packed bone/group ID. The palette also preserves very dark hair colours.
const swatch=new Float32Array(112*4);
function garment(){
 const max=8736;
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
     const tone=layer===8||layer===9;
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
 // Fitted technical jacket with a rib knit waist, contrasting yoke, zip
 // and a diagonal messenger strap. All values relative to the hip joint.
 const boneWhite='#dae1d7',stripe='#f18b46',under='#1c2427',reflect='#aebcc5';
 shape(seam,[[-.129,.127,.096],[-.109,.175,.123],[-.028,.177,.116],[.05,.125,.087]]);
 shape(under,[[-.092,.18,.146],[-.076,.186,.148],[-.025,.184,.14],[.006,.179,.128]],0,0,20);
 layer=8;
 shape(ochre,[[-.042,.184,.135],[-.016,.21,.151],[.025,.206,.137],[.053,.181,.121],
   [.087,.189,.131],[.125,.169,.122],[.203,.181,.131],[.29,.207,.138],[.362,.222,.145],
   [.42,.229,.132],[.464,.213,.119],[.51,.162,.098],[.527,.078,.071]],0,0,22,.19);
 shape(sun,[[.371,.222,.148],[.402,.232,.142],[.45,.235,.14],[.484,.213,.122],[.52,.14,.099],[.536,.087,.079]],0,0,24,.28);
 shape(boneWhite,[[.364,.228,.154],[.376,.232,.156]],0,0,24,.31);
 shape(under,[[.5,.104,.107],[.53,.108,.103],[.568,.101,.103],[.574,.086,.083]],0,0,19,.31);
 layer=6;
 shape(skin,[[.494,.072,.069],[.567,.064,.058],[.629,.061,.059],[.677,.051,.053]],0,.019,17,.14);
 layer=0;
 cord('#101719',[0,-.067,.139],[0,.054,.147],.008);
 cord('#101719',[0,.054,.147],[0,.411,.155],.009);
 cord('#101719',[0,.411,.155],[0,.535,.106],.007);
 cord(hardware,[0,.449,.148],[.011,.417,.16],.006);
 for(const s of [-1,1]){
   cord(under,[s*.11,.055,.113],[s*.151,.151,.076],.006);
   cord(trim,[s*.119,.069,.118],[s*.149,.143,.088],.002,.39);
   cord(under,[s*.073,.405,-.14],[s*.181,.418,-.098],.003);
   cord(under,[s*.162,.35,.097],[s*.179,.41,.099],.005);
 }
 // Cross-body webbing stays flush with the shoulder when the spine turns.
 layer=1;
 function ribbon(path,w,col){
   grid(col,1,path.length-1,(u,v,j)=>{
     const [x,y,z]=path[j];return [x+(u-.5)*w,y,z];
   },.09);
 }
 const harness=[[-.167,.036,-.11],[-.119,.161,-.175],[-.016,.293,-.158],
  [.074,.389,-.156],[.143,.469,-.125],[.147,.516,-.073],[.14,.534,.006],
  [.125,.495,.1],[.079,.375,.151],[-.021,.27,.159],[-.117,.161,.122],[-.166,.077,.094],[-.192,.065,.014],[-.179,.059,-.081]];
 ribbon(harness,.059,webbing);
 ribbon(harness.map(([x,y,z])=>[x+.018,y,z*1.009]),.004,'#586664');
 cord(hardware,[.024,.344,-.163],[.081,.357,-.158],.005,.51);
 cord(hardware,[.004,.322,-.165],[.063,.334,-.161],.005,.62);
 // Soft canvas sling with a zip pull, clasp and stitched label.
 shape('#403c30',[[.033,.117,.023],[.047,.166,.042],[.087,.185,.061],[.206,.175,.067],
  [.239,.146,.057],[.253,.114,.039]],-.053,-.166,24,.11,.56);
 shape('#747259',[[.087,.169,.018],[.103,.182,.032],[.212,.178,.042],[.248,.154,.03],
  [.257,.11,.013]],-.058,-.202,21,.14,.34);
 shape('#c9ad74',[[.148,.044,.006],[.184,.044,.006]],-.138,-.245,9,.13,.29);
 cord('#182127',[-.215,.117,-.239],[.103,.119,-.238],.005);
 cord(hardware,[.017,.118,-.24],[.023,.083,-.246],.005,.56);
 cord(webbing,[.069,.216,-.245],[.055,.071,-.229],.014);
 cord(reflector,[.044,.191,-.251],[.075,.194,-.251],.007,.38);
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
   shape(jeans,[[-1.08,.063,.064],[-.964,.078,.082],[-.865,.069,.085],[-.65,.087,.09],
     [-.49,.091,.101],[-.173,.111,.11],[-.08,.097,.09],[0,.063,.04]],0,0,12,.12);
   bone++;
   shape(jeans,[[-1.04,.04,.05],[-.959,.054,.056],[-.851,.064,.066],[-.73,.061,.074],[-.691,.066,.075],
     [-.49,.069,.081,-.013],[-.386,.077,.084,-.012],[-.162,.065,.078],[-.061,.079,.08],[.041,.071,.071]],0,0,12,.12);
   const s=i*2-1;
   cord('#475464',[s*.07,-.35,-.012],[s*.058,-.827,-.018],.0031);
   shape('#2b3342',[[-.251,.076,.081,-.008],[-.207,.077,.084,-.014]],0,0,12,.085);
   shape(seam,[[-.86,.065,.071],[-.807,.064,.072]],0,0,12,.1);
   bone++;
   layer=7;
   shape(boots,[[-.093,.06,.136,.047],[-.079,.066,.153,.047],[-.045,.064,.132,.044],
     [-.019,.064,.111,.038],[.021,.068,.087,.014],[.066,.071,.082],[.081,.055,.064]],0,0,14,.23,.69);
   shape(sole,[[-.109,.006,.012,.047],[-.109,.053,.132,.047],[-.101,.071,.151,.047],[-.084,.072,.151,.047]],0,0,14,.09,.6);
   shape(gum,[[-.09,.075,.162,.047],[-.067,.074,.161,.047],[-.058,.066,.147,.047]],0,0,14,.21,.6);
   shape('#5c6671',[[.036,.071,.085,.013],[.045,.071,.083,.009]],0,0,14,.23,.7);
   shape('#8e7758',[[-.062,.053,.03,.026],[-.036,.044,.027,.02],[-.019,.031,.018]],s*.026,-.073,8,.23,.55);
   for(let j=0;j<5;j++){
     const h=-.022+j*.011,d=.158-j*.0121;
     cord('#f6f3e8',[-.036,h,d],[.036,h+.004,d-.003],.0045);
   }
   layer=8;
   bone++;
   shape(jacket,[[-1.179,.013,.013],[-1.124,.058,.061],[-1.052,.071,.076],[-.937,.086,.082],[-.775,.074,.078],[-.424,.084,.093],
       [-.132,.091,.096],[.062,.073,.076],[.162,.028,.038],[.181,.006,.006]],0,0,13,.43);
   shape(sun,[[-.57,.081,.094],[-.497,.086,.095]],0,0,12,.47);
   shape(boneWhite,[[-.582,.087,.095],[-.568,.088,.099]],0,0,12,.32);
   shape(under,[[-.921,.087,.087],[-.875,.085,.084]],0,0,12,.16);
   // A woven patch close to the upper arm.
   if(s<0){
     shape('#31363a',[[-.381,.016,.049],[-.134,.016,.053]],-.084,.015,10,.17,.4);
     for(let j=0;j<3;j++)cord(j===1?stripe:boneWhite,[-.102,-.317+j*.054,.046],[-.101,-.289+j*.054,-.007],.004);
   }
   bone++;
   shape(ochre,[[-1.05,.06,.062],[-.919,.058,.061],[-.778,.069,.077],[-.69,.064,.072],
      [-.509,.077,.078],[-.31,.079,.082],[-.22,.072,.076],[-.062,.082,.084],[.092,.065,.058],[.164,.012,.013]],0,0,13,.5);
   shape(trim,[[-1.04,.062,.065],[-.93,.063,.065]],0,0,12,.34);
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
export function createWalker(district,guest=false){
 const pose=Array.from({length:12},()=>new T.Matrix4());
 const cargo={value:0},blink={value:0},riding={value:0};
 function gaze(seconds){
    riding.value=0;
    const cycle=(seconds+(guest?.715:0))%8.14;
    const gap=Math.min(Math.abs(cycle-1.93),Math.abs(cycle-6.341));
    blink.value=1.-T.MathUtils.smoothstep(gap,.018,.095);
 }
 const mesh=new T.Mesh(bodyGeometry??=garment(),new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:fragment,uniforms:{day,blink,riding,swatch:{value:swatch},pose:{value:pose},guest:{value:Number(guest)},cargo},side:T.DoubleSide
 }));
 mesh.visible=false;mesh.scale.setScalar(UNIT);mountActor(mesh);
 const chase=new T.PerspectiveCamera(56,16/9,.052,3600);
 const clamp=T.MathUtils.clamp;
 const axis=new T.Vector3(),stretch=new T.Vector3(),anchor=new T.Vector3();
 const swivel=new T.Euler(0,0,0,'YXZ'),swivelArm=new T.Matrix4();
 const run=new Float32Array(3);
 let prev=-1,speed=0,angle=0,cycle=.25,arm=1.23,raised=0;
 function link(index,x,y,z,dy,dz){
   pose[index].makeRotationX(Math.atan2(-dz,-dy))
     .scale(stretch.set(1,Math.hypot(dy,dz),1)).setPosition(x,y,z);
 }
 function onPath(x,z,ground){
   let delta=.22,level=ground;
   for(const h of district.floors(x,z)){
     const d=Math.abs(h-ground);
     if(d<delta){delta=d;level=h;}
   }
   return (level-ground)/UNIT;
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
     angle=yaw+Math.PI;speed=0;cycle=.25;arm=1.23;raised=0;
   }else{
     speed=T.MathUtils.damp(speed,clamp(distance/Math.max(.006,dt),0,6.3),17,dt);
     if(distance>.002){
       const turn=Math.atan2(dx,dz)-angle;
       angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*13));
     }
   }
   prev=now;
   const jog=T.MathUtils.smoothstep(speed,2.36,5.61),moving=T.MathUtils.smoothstep(speed,.02,1.4);
   const stride=1.633+1.907*jog;
   if(!reset)cycle=(cycle+distance/stride)%1;
   const phase=cycle*tau;
   const airborne=clamp((actor?.h||0)*8.3,0,1);
   const idle=1.-moving;
   const relax=Math.sin(now*1.47);
   const walkHip=.94+.018*Math.cos(phase*2)*moving;
   const hip=walkHip+(.912-.048*Math.cos(2*(phase-.73))-walkHip)*jog+
     .004*Math.sin(now*2.44)-.06*airborne;
   const tilt=.03+.024*speed+.063*jog+.067*airborne;
   pose[0].makeRotationFromEuler(swivel.set(tilt,-.139*Math.cos(phase)*moving+.077*idle*relax,.039*Math.sin(phase)*moving+.027*idle))
     .setPosition(.012*idle+.021*Math.sin(phase)*moving,hip,0);
   const look=Math.atan2(Math.sin(yaw+Math.PI-angle),Math.cos(yaw+Math.PI-angle));
   pose[1].makeRotationFromEuler(swivel.set(-tilt*.69-clamp(view.rotation.x,-.65,.65)*.38,
      clamp(look,-.68,.68)+.106*Math.cos(phase)*moving+.106*Math.sin(now*1.73)*idle,-.014*idle))
     .setPosition(0,.492,.02).premultiply(pose[0]);
   const ca=Math.cos(angle),sa=Math.sin(angle);
   for(let i=0;i<2;i++){
     const j=2+5*i,side=2*i-1;
     const f=(cycle+i*.5)%1;
     // Match the stationary half of each step to the distance travelled.
     // During the swing, raise the toe and solve the knee against the tread.
     const swing=Math.max(0,f*2-1);
     const sweep=f<.5?.25-f:T.MathUtils.smoothstep(swing,0,1)*.5-.25;
     if(jog>0)runPose(f,run);
     const normal=side*.067*(1-moving)+sweep*1.633*moving;
     const step=(normal+jog*(run[0]-normal))*(1.-airborne)+side*.252*airborne;
     const lift=Math.sin(swing*Math.PI)*.149*moving;
     const climb=(lift+jog*(run[1]-.111-lift))*(1.-airborne)+.176*airborne*(1.+.56*side);
     const swingAngle=lift*(1.24-swing*2.18);
     const footAngle=(swingAngle+jog*(run[2]-swingAngle))*(1.-airborne)+.121*airborne;
     const lateral=side*(.091+.044*idle);
     const floor=airborne>0?0:onPath(x+UNIT*(ca*lateral+sa*step),z+UNIT*(ca*step-sa*lateral),ground);
     const ankle=.111+climb+clamp(floor,-.22,.225);
     const dy=ankle-hip,d=Math.hypot(dy,step);
     const bow=Math.sqrt(Math.max(.001,.445**2-d*d*.25));
     const ky=hip+dy*.5+step*bow/d,kz=step*.5-dy*bow/d;
     link(j,lateral,hip,0,ky-hip,kz);
     link(j+1,lateral,ky,kz,ankle-ky,step-kz);
     pose[j+2].makeRotationFromEuler(swivel.set(footAngle,side*(.082*idle+.038),0))
       .setPosition(lateral,ankle,step);
     const sx=side*.221,sy=hip+.426+.013*side*relax*idle,sz=.017+tilt*.38;
     const armPhase=-Math.cos((f+.126)*tau);
     const lead=armPhase*.843-.154;
     const bend=1.413+armPhase*.665;
     const u=clamp(-step*.49-.055-.018*relax*idle,-.218,.204);
     const drive=jog*(1.-airborne*.814);
     const upper=u+(.311*Math.sin(lead)-u)*drive;
     const elbow=clamp(.104-step*.213+.048*airborne,.048,.249);
     const lower=elbow+(.271*Math.sin(bend)-elbow)*drive;
     const fore=-Math.sqrt(.271**2-elbow**2)*(1.-drive)-.271*Math.cos(bend)*drive;
     const drop=-Math.sqrt(Math.max(.016,.311**2-upper**2));
     const flare=.049+.072*jog+.32*airborne;
     link(j+3,sx,sy,sz,drop,upper);
     pose[j+3].premultiply(swivelArm.makeRotationZ(side*flare)).setPosition(sx,sy,sz);
     link(j+4,sx-side*drop*Math.sin(flare),sy+drop*Math.cos(flare),sz+upper,fore,lower);
     pose[j+4].multiply(swivelArm.makeRotationY(side*.38));
   }
   mesh.position.set(x,ground,z);mesh.rotation.set(0,angle,0,'YXZ');
   if(guest){mesh.visible=true;return;}
   const fov=clamp(view.fov,53,84);
   if(chase.aspect!==view.aspect||chase.fov!==fov){
     chase.aspect=view.aspect;chase.fov=fov;chase.updateProjectionMatrix();
   }
   const pitch=clamp(view.rotation.x*.69-.238,-.97,.37);
   const offset=.171*Math.min(1,view.aspect);
   anchor.set(x+offset*Math.cos(yaw),ground+.494,z-offset*Math.sin(yaw));
   const target=1.19+.25*jog+.24*Math.max(0,1.28-view.aspect);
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
       if((atQuay&&Math.abs(cz-jiabinZ(cx)-5.05)<.205)||district.blocked(cx,cy,cz,.092,true)){
         reach=d-.16;break;
       }
     }
     if(reach>.66||pitch<-.687)break;
   }
   arm=Math.min(reach,T.MathUtils.damp(arm,reach,6,dt));
   mesh.visible=arm>.66;
   if(!mesh.visible){foot.y=-10;return view;}
   foot.set(x,ground,z,1);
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
        reach(j+3,s*.229,h+.446,0,s*.254,h+.175,.135);
        reach(j+4,s*.254,h+.175,.135,s*.176,h+.222,.352);
        continue;
      }
      link(j+3,s*.231,h+.446,0,i?-.129:-.31,i?.232:-.016);
      link(j+4,s*.231,h+(i?.317:.136),i?.232:-.016,i?.26:-.239,i?.064+.086*Math.sin(t*6.19):.131);
   }
 }
 const elbow=new T.Quaternion(),down=new T.Vector3(0,-1,0);
 function reach(i,x,y,z,tx,ty,tz){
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
     reach(j+3,x,y,z,ex,ey,ez);
     reach(j+4,ex,ey,ez,tx,ty,tz);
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
   reach(j,start.x,start.y,start.z,mid.x,mid.y,mid.z);
   reach(j+1,mid.x,mid.y,mid.z,end.x,end.y,end.z);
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
   mesh.visible=true;prev=-1;cargo.value=+!!parcel;riding.value=inside?2:1;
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
