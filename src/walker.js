import * as T from 'three';
import {UNIT,levels} from '../data/site-survey.js';
import {mountActor} from './scene.js';
import {jiabinZ} from './bank.js';
import {foot} from './vehicle-state.js';

// A traveller in a waterproof shell. All measurements below are in metres.
// The packed mesh uses rigid anatomical segments and a single draw.
const tau=Math.PI*2;
const ochre='#e98b24',sun='#ffb83d',trim='#8d461b',boots='#241f20',sole='#574639',gum='#b5a181';
const webbing='#1a222c',hardware='#a5afaa',reflector='#e8d7b5',jeans='#243346',seam='#111c2c';
const jacket='#ed9920',skin='#bc7550';
const vertex=`
 attribute float joint;
 attribute vec4 coat;
 uniform mat4 pose[12];
 varying vec4 fabric;
 varying vec3 N;
 varying vec3 point;
 void main(){
   mat4 basis=pose[int(joint+.5)];
   point=(modelMatrix*basis*vec4(position,1.)).xyz;
   N=normalize(mat3(modelMatrix)*mat3(basis)*normal);
   fabric=coat;
   gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`;
const fragment=`
 varying vec4 fabric;
 varying vec3 N;
 varying vec3 point;
 void main(){
   vec3 n=normalize(N),v=normalize(cameraPosition-point);
   if(dot(n,v)<0.)n=-n;
   float edge=pow(1.-max(0.,dot(n,v)),3.2);
   vec3 key=normalize(vec3(-.62,.91,.12));
   float fill=.42+.29*max(0.,n.y)+.41*max(0.,dot(n,key));
   float scatter=max(0.,dot(reflect(-v,n),key));
   vec3 c=fabric.rgb*fill;
   c+=vec3(.38,.52,.77)*(.19+.43*fabric.a)*edge;
   c+=vec3(1.,.62,.26)*pow(scatter,41.)*(.02+.23*fabric.a);
   c+=vec3(.97,.63,.29)*.054*max(.0,-n.x)*fabric.a;
   gl_FragColor=vec4(c,1.);
 }`;

function garment(){
 const xyz=[],cells=[],inks=[],bones=[];
 let bone=0;
 const color=new T.Color();
 function grid(shade,n,m,vertexAt,sheen=.27){
   color.set(shade);
   const base=bones.length;
   for(let j=0;j<=m;j++)for(let k=0;k<=n;k++){
     const i=base+j*(n+1)+k;
     const [x,y,z]=vertexAt(k/n,j/m,j);
     xyz.push(x,y,z);bones.push(bone);
     inks.push(color.r*255,color.g*255,color.b*255,sheen*255);
     if(k&&j)cells.push(i-n-2,i-n-1,i,i-n-2,i,i-1);
   }
 }
 function shape(shade,rows,x=0,z=0,segments=16,sheen=.28,power=1){
   const oval=t=>Math.sign(t)*Math.pow(Math.abs(t),power);
   grid(shade,segments,rows.length-1,(u,v,j)=>{
     const [y,w,d,offset=0]=rows[j],a=u*tau;
     const q=1+.017*Math.sin(a*3+j*.51);
     return [x+w*oval(Math.cos(a))*q,y,z+offset+d*oval(Math.sin(a))*q];
   },sheen);
 }
 function cord(shade,a,b,r,sheen=.11){
   const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p);
   const right=new T.Vector3(Math.abs(d.y)>.8*d.length()?1:0,Math.abs(d.y)>.8*d.length()?0:1,0);
   right.cross(d).normalize();const up=new T.Vector3().crossVectors(d,right).normalize();
   grid(shade,6,1,(u,v)=>p.clone().addScaledVector(d,v).addScaledVector(right,r*Math.cos(u*tau)).addScaledVector(up,r*Math.sin(u*tau)).toArray(),sheen);
 }
 // The jacket is relative to the hips. Small changes of section form the
 // gathered hem, belt, rain flap, folds at the waist and rounded shoulders.
 shape(seam,[[-.152,.05,.081],[-.143,.195,.13],[-.026,.181,.123],[.02,.13,.079]]);
 shape(ochre,[[-.145,.181,.132],[-.137,.215,.149],[-.104,.209,.154],[-.064,.201,.143],[-.038,.216,.146],
   [.048,.181,.135],[.076,.19,.146],[.134,.181,.135],[.281,.193,.128],[.354,.213,.141],
   [.437,.231,.128],[.488,.216,.105],[.517,.158,.093],[.522,.059,.045]],0,0,20,.51);
 shape(trim,[[-.134,.216,.15],[-.119,.216,.154]],0,0,20);
 shape(sun,[[.417,.232,.129],[.451,.229,.128],[.503,.198,.106],[.533,.118,.083]],0,0,18,.6);
 cord(webbing,[0,-.113,.155],[0,.51,.129],.008);
 for(const s of [-1,1]){
   cord(trim,[s*.084,.013,.133],[s*.17,.102,.071],.007);
   cord(webbing,[s*.168,.486,-.08],[s*.164,.507,.04],.028);
   cord(webbing,[s*.164,.507,.04],[s*.151,.241,.111],.027);
   cord(webbing,[s*.151,.241,.111],[s*.18,.077,.044],.021);
   cord(hardware,[s*.139,.333,.119],[s*.174,.331,.103],.011,.51);
 }
 // Sewn day pack, lid, webbing loops, zip pocket and a leather label.
 shape('#222b38',[[.037,.06,.064],[.042,.148,.077],[.068,.163,.088],[.36,.156,.09],
    [.433,.127,.065],[.466,.093,.047],[.479,.04,.026]],0,-.188,16,.11,.56);
 shape('#303d46',[[.28,.135,.035],[.301,.148,.041],[.392,.142,.053],[.438,.116,.04],[.452,.07,.016]],0,-.228,12,.22,.4);
 shape('#303b43',[[.078,.095,.022],[.086,.126,.031],[.222,.127,.034],[.254,.093,.022]],0,-.277,12,.16,.37);
 shape('#ac6b36',[[.131,.036,.007],[.172,.036,.007]],0,-.31,10,.28,.32);
 for(const s of [-1,1]){
   cord(webbing,[s*.089,.406,-.289],[s*.092,.232,-.302],.013);
   cord(hardware,[s*.108,.276,-.303],[s*.076,.276,-.303],.009,.69);
   cord(reflector,[s*.09,.311,-.278],[s*.09,.342,-.285],.009,.78);
   cord(webbing,[s*.17,.111,-.2],[s*.178,.095,.072],.012);
 }
 bone=1;
 // A deep hood shields the forehead. Facial proportions are kept small
 // and recessed under the rim so it reads clearly in the rain.
 shape(ochre,[[-.039,.114,.111],[-.014,.16,.138],[.054,.141,.141],[.126,.127,.144],
   [.216,.118,.136],[.292,.078,.102],[.311,.024,.045],[.31,.001,.001]],0,-.018,20,.42);
 shape(trim,[[.043,.09,.066],[.071,.107,.079],[.179,.112,.076],[.235,.097,.061],[.268,.047,.035]],0,.074,16,.26);
 shape(skin,[[.043,.027,.028,.018],[.064,.059,.053,.009],[.115,.079,.078],[.182,.081,.076],[.21,.063,.067]],0,.084,18,.12);
 shape('#2d2020',[[.158,.082,.063],[.195,.084,.069],[.248,.057,.041]],0,.086,16,.21);
 for(const s of [-1,1]){
   cord(boots,[s*.023,.132,.159],[s*.058,.134,.145],.005);
   cord(boots,[s*.012,.092,.162],[s*.025,.095,.155],.003);
 }
 shape(skin,[[.105,.009,.009],[.111,.015,.018],[.144,.006,.005]],0,.161,8);
 shape(sun,[[.192,.114,.119],[.201,.118,.123],[.216,.106,.093]],0,.068,16,.51);
 shape(ochre,[[.005,.14,.108],[.041,.151,.126],[.063,.11,.104]],0,.023,14,.49);
 for(let i=0;i<2;i++){
   bone=i*5+2;
   shape(jeans,[[-1.08,.063,.064],[-.964,.078,.082],[-.865,.069,.085],[-.65,.087,.09],
     [-.49,.091,.101],[-.173,.111,.11],[-.08,.097,.09],[0,.063,.04]],0,0,12,.12);
   bone++;
   shape(jeans,[[-1.04,.051,.061],[-.97,.068,.076],[-.86,.058,.066],[-.7,.062,.072],
     [-.49,.069,.081,-.013],[-.386,.077,.084,-.012],[-.162,.065,.078],[-.061,.079,.08],[.041,.071,.071]],0,0,12,.12);
   shape(seam,[[-.96,.069,.077],[-.897,.062,.073]],0,0,12,.1);
   bone++;
   shape(boots,[[-.093,.06,.136,.047],[-.079,.066,.153,.047],[-.045,.064,.132,.044],
     [-.019,.062,.11,.03],[.038,.069,.07],[.1,.052,.058]],0,0,14,.23,.69);
   shape(sole,[[-.109,.045,.121,.047],[-.101,.071,.151,.047],[-.078,.071,.152,.047]],0,0,14,.09,.6);
   shape(gum,[[-.081,.072,.151,.047],[-.069,.069,.15,.047]],0,0,14,.21,.6);
   for(let j=0;j<3;j++)cord(gum,[-.036,-.021+j*.011,.132-j*.022],[.036,-.021+j*.011,.132-j*.022],.004);
   bone++;
   shape(jacket,[[-1.052,.071,.076],[-.937,.086,.082],[-.775,.074,.078],[-.424,.084,.093],
       [-.132,.091,.096],[.062,.073,.076],[.162,.028,.038],[.181,.006,.006]],0,0,13,.43);
   shape(sun,[[-.57,.081,.094],[-.497,.086,.095]],0,0,12,.47);
   bone++;
   shape(ochre,[[-1.05,.06,.062],[-.919,.058,.061],[-.778,.069,.077],[-.69,.064,.072],
      [-.509,.077,.078],[-.31,.079,.082],[-.22,.072,.076],[-.062,.082,.084],[.092,.065,.058]],0,0,13,.5);
   shape(trim,[[-1.04,.062,.065],[-.93,.063,.065]],0,0,12,.34);
   shape(webbing,[[-1.558,.011,.019,.019],[-1.483,.032,.039,.016],[-1.314,.037,.056],
     [-1.14,.039,.048],[-.986,.035,.041]],0,0,11,.21);
 }
 const g=new T.BufferGeometry();
 g.setIndex(cells);
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('coat',new T.Uint8BufferAttribute(inks,4,true));
 g.setAttribute('joint',new T.Uint8BufferAttribute(bones,1));
 g.computeVertexNormals();
 g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(g.attributes.normal.array,v=>Math.round(127*v)),3,true));
 for(const b of [...Object.values(g.attributes),g.index])b.onUpload(function(){this.array=null;});
 g.boundingSphere=new T.Sphere(new T.Vector3(0,.91,0),1.15);
 return g;
}

export function createWalker(district){
 const pose=Array.from({length:12},()=>new T.Matrix4());
 const mesh=new T.Mesh(garment(),new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader:fragment,uniforms:{pose:{value:pose}},side:T.DoubleSide
 }));
 mesh.visible=false;mesh.scale.setScalar(UNIT);mountActor(mesh);
 const chase=new T.PerspectiveCamera(56,16/9,.052,3600);
 const clamp=T.MathUtils.clamp;
 const axis=new T.Vector3(),stretch=new T.Vector3(),anchor=new T.Vector3();
 const swivel=new T.Euler(0,0,0,'YXZ');
 let prev=-1,speed=0,angle=0,cycle=.25,arm=1.23;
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
 function hide(){mesh.visible=false;foot.y=-10;prev=-1;}
 function follow(view,ground,now,reset){
   const {x,z}=view.position;
   const dx=x-mesh.position.x,dz=z-mesh.position.z;
   const dt=clamp(now-prev,0,.08);
   const distance=Math.hypot(dx,dz)/UNIT;
   const yaw=view.rotation.y;
   reset=reset||prev<0||distance>1.5;
   if(reset){
     angle=yaw+Math.PI;speed=0;cycle=.25;arm=1.23;
   }else{
     speed=T.MathUtils.damp(speed,clamp(distance/Math.max(.006,dt),0,5),17,dt);
     if(distance>.002){
       const turn=Math.atan2(dx,dz)-angle;
       angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*13));
     }
   }
   prev=now;
   const jog=T.MathUtils.smoothstep(speed,2,4.5),moving=T.MathUtils.smoothstep(speed,.02,1.4);
   const stride=1.51+.84*jog;
   if(!reset)cycle=(cycle+distance/stride)%1;
   const phase=cycle*tau;
   const hip=.922-(.018+.016*jog)*Math.cos(phase*2)*moving-.023*jog+.003*Math.sin(now*2.44);
   const tilt=.038+.018*speed;
   pose[0].makeRotationFromEuler(swivel.set(tilt,-.101*Math.cos(phase)*moving,.032*Math.sin(phase)*moving))
     .setPosition(0,hip,0);
   pose[1].makeRotationX(-tilt*.69-clamp(view.rotation.x,-.65,.65)*.38)
     .setPosition(0,.492,.02).premultiply(pose[0]);
   const ca=Math.cos(angle),sa=Math.sin(angle);
   for(let i=0;i<2;i++){
     const j=2+5*i,side=2*i-1;
     const f=(cycle+i*.5)%1;
     // Match the stationary half of each step to the distance travelled.
     // During the swing, raise the toe and solve the knee against the tread.
     const swing=Math.max(0,f*2-1);
     const sweep=f<.5?.25-f:T.MathUtils.smoothstep(swing,0,1)*.5-.25;
     const step=side*.052*(1-moving)+sweep*stride*moving;
     const lift=Math.sin(swing*Math.PI)*(.169+jog*.185)*moving;
     const lateral=side*.105;
     const floor=onPath(x+UNIT*(ca*lateral+sa*step),z+UNIT*(ca*step-sa*lateral),ground);
     const ankle=.111+lift+clamp(floor,-.22,.225);
     const dy=ankle-hip,d=Math.hypot(dy,step);
     const bow=Math.sqrt(Math.max(.001,.445**2-d*d*.25));
     const ky=hip+dy*.5+step*bow/d,kz=step*.5-dy*bow/d;
     link(j,lateral,hip,0,ky-hip,kz);
     link(j+1,lateral,ky,kz,ankle-ky,step-kz);
     pose[j+2].makeRotationX(lift*(.81-swing*1.57)).setPosition(lateral,ankle,step);
     const sx=side*.222,sy=hip+.446,sz=.022+tilt*.38;
     const upper=-step*.6-.057,lower=.106-step*.26+jog*.108;
     const drop=-Math.sqrt(Math.max(.016,.311**2-upper**2));
     link(j+3,sx,sy,sz,drop,upper);
     link(j+4,sx,sy+drop,sz+upper,-Math.sqrt(Math.max(.005,.271**2-lower**2)),lower);
   }
   mesh.position.set(x,ground,z);mesh.rotation.y=angle;
   const fov=clamp(view.fov,53,84);
   if(chase.aspect!==view.aspect||chase.fov!==fov){
     chase.aspect=view.aspect;chase.fov=fov;chase.updateProjectionMatrix();
   }
   chase.rotation.set(clamp(view.rotation.x*.69-.238,-.97,.37),yaw,0,'YXZ');
   chase.getWorldDirection(axis);
   const offset=.113*Math.min(1,view.aspect);
   anchor.set(x+offset*Math.cos(yaw),ground+.447,z-offset*Math.sin(yaw));
   let reach=1.23;
   for(let d=.18;d<=1.32;d+=.135){
     const cx=anchor.x-axis.x*d,cy=anchor.y-axis.y*d,cz=anchor.z-axis.z*d;
     const atQuay=cx>-162&&cx<37&&Math.abs(cy-levels.jiabin-.4)<.21;
     if((atQuay&&Math.abs(cz-jiabinZ(cx)-5.05)<.205)||district.blocked(cx,cy,cz,.092,true)){
       reach=d-.16;break;
     }
   }
   arm=Math.min(reach,T.MathUtils.damp(arm,reach,6,dt));
   mesh.visible=arm>.66;
   if(!mesh.visible){foot.y=-10;return view;}
   foot.set(x,ground,z,1);
   chase.position.copy(anchor).addScaledVector(axis,-arm);
   return chase;
 }
 return {follow,hide};
}
