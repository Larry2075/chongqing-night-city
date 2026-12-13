import {packedNormals} from './surface-normals.js';
import {stationPaths} from './platforms.js';
export const service={position:null,offset:0,rider:{value:0}};
import * as T from 'three';
import {ropeAxis,ropePoint,ropeProgress,ropeYaw} from './rope-route.js';

// One instanced mesh for the two carriages. Local X runs along the cable.
// UVs select the enamel, glass, marker lamps, or a single small name plate.
function cabins(tex){
 const xyz=[],uv=[],index=[],styles=[];
 function quad(a,b,c,d,ink){
   const i=xyz.length/3;
   xyz.push(...a,...b,...c,...d);
   styles.push(ink,ink,ink,ink);uv.push(0,0,1,0,1,1,0,1);
   index.push(i,i+1,i+2,i,i+2,i+3);
 }
 function rect(x,y,z,w,h,d,ink){
   const pt=(i,j,k)=>[x+i*w*.5,y+j*h*.5,z+k*d*.5];
   for(const s of [-1,1]){
     quad(pt(-s,-1,s),pt(s,-1,s),pt(s,1,s),pt(-s,1,s),ink);
     quad(pt(s,-1,s),pt(s,-1,-s),pt(s,1,-s),pt(s,1,s),ink);
     quad(pt(-1,s,s),pt(1,s,s),pt(1,s,-s),pt(-1,s,-s),ink);
   }
 }
 for(const v of [-1,1]){
   rect(0,.462,.495*v,2.246,.027,.028,2);
   rect(0,.958,.306*v,2.12,.037,.043,5);
   rect(0,.103,.453*v,2.113,.037,.045,2);
   for(const u of [-1,1])rect(.977*u,.541,.409*v,.021,.92,.023,2);
 }
 // Passenger-facing route panel, brushed sills and a separate set of
 // grab rails. One instanced draw also supplies the view from the bank.
 for(const u of [-1,1]){
   rect(u*1.143,.48,0,.054,.068,.785,1);
   rect(u*1.123,.506,0,.065,.009,.761,2);
   rect(u*1.155,.306,0,.057,.176,.583,2);
   rect(u*1.122,.306,0,.022,.159,.565,1);
   const face=(x,y,z)=>[x*u,y,z*u];
   quad(face(1.109,.246,.263),face(1.109,.246,-.263),face(1.109,.37,-.263),face(1.109,.37,.263),7);
   for(const h of [.191,.417]){
     rect(1.187*u,h,0,.035,.008,.789,8);
     for(const s of [-1,1])rect(1.165*u,h,.343*s,.015,.011,.011,2);
   }
   rect(1.096*u,.566,0,.023,.023,.82,9);
   rect(1.099*u,.557,0,.024,.009,.82,8);
   for(const v of [-1,1]){
      rect(1.118*u,.566,.378*v,.085,.036,.038,1);
      rect(1.027*u,.542,.396*v,.023,.868,.023,9);
      rect(1.027*u,.56,.396*v,.036,.092,.036,1);
      rect(.613*u,.167,.427*v,.628,.143,.113,10);
      rect(.613*u,.246,.396*v,.661,.035,.193,2);
      rect(.613*u,.294,.486*v,.661,.122,.021,10);
      for(let i=-2;i<=2;i++)rect(.613*u+.105*i,.287,.471*v,.086,.097,.017,4);
   }
 }
 for(let j=-5;j<=5;j++)rect(0,.114,j*.079,2.17,.006,.006,4);
 for(const side of [-1,1]){
   rect(0,.913,.329*side,1.971,.021,.021,9);
   for(const x of [-.803,-.432,.039,.432,.803]){
     rect(x,.945,.329*side,.015,.08,.016,2);
     rect(x,.886,.329*side,.016,.053,.017,1);
     for(const s of [-1,1])rect(x+s*.029,.833,.329*side,.009,.063,.012,9);
     rect(x,.862,.329*side,.061,.011,.012,9);
     rect(x,.8,.329*side,.062,.011,.012,9);
   }
 }
 const rim=[[-1,-.72],[-.93,-1],[.93,-1],[1,-.72],[1,.72],[.93,1],[-.93,1],[-1,.72]];
 function section(y,dx,dz,h,wx,wz,ink){
   const point=(i,r,t,v)=>[rim[i%8][0]*r,v,rim[i%8][1]*t];
   for(let j=0;j<8;j++){
     quad(point(j+1,dx,dz,y),point(j,dx,dz,y),point(j,wx,wz,h),point(j+1,wx,wz,h),ink);
   }
 }
 section(.065,1.13,.508,.143,1.21,.57,1);
 section(.143,1.21,.57,.462,1.21,.57,0);
 section(.462,1.21,.57,.508,1.216,.573,2);
 section(.508,1.203,.566,.951,1.172,.538,3);
 section(.948,1.19,.561,.987,1.19,.561,5);
 section(.987,1.19,.56,1.045,1.13,.521,2);
 rect(0,.063,0,2.19,.086,.97,1);
 rect(0,1.045,0,2.16,.064,1.019,2);
 rect(0,1.077,0,1.96,.064,.78,4);
 for(let i=-6;i<=6;i++)rect(i*.146,1.109,0,.008,.014,.76,1);
 for(const s of [-1,1]){
   for(let j=-4;j<=4;j++)rect(j*.271,.725,s*.555,.021,.451,.041,1);
   for(const x of [-1.096,-.276,.276,1.096])rect(x,.56,.57*s,.021,.863,.018,2);
   rect(0,.31,s*.574,.516,.304,.008,1);
   rect(0,.32,s*.58,.48,.285,.013,0);
   rect(0,.538,s*.59,.018,.83,.011,2);
   rect(0,.935,s*.575,2.12,.017,.018,2);
   rect(s*1.194,.725,0,.047,.454,.021,1);
   rect(s*1.212,.326,0,.01,.127,.255,1);
   for(const k of [-1,1]){
     rect(1.204*s,.71,k*.404,.022,.456,.026,2);
     rect(1.21*s,.245,k*.326,.012,.047,.084,5);
     const x=s*k*.711;
     quad([x+s*.329,.205,s*.581],[x-s*.329,.205,s*.581],
       [x-s*.329,.403,s*.581],[x+s*.329,.403,s*.581],6);
   }
   // Two swing links and the roller carriage above the roof.
   rect(0,1.154,.248*s,1.05,.085,.042,1);
   rect(0,1.694,.249*s,.055,1.06,.062,2);
   rect(0,2.195,.249*s,.855,.123,.074,1);
   for(let k=-3;k<=3;k++)rect(k*.115,2.225,.251*s,.069,.076,.082,2);
   for(const k of [-1,1])for(let j=0;j<6;j++){
     const a=j/6,b=(j+1)/6;
     const frame=(v,u)=>[k*(.454*(1-v)+u),1.193+v*.68,s*.249];
     quad(frame(a,-.021),frame(a,.021),frame(b,.021),frame(b,-.021),1);
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('ink',new T.Uint8BufferAttribute(styles,1));
 g.setAttribute('uv',new T.Uint8BufferAttribute(uv,2));g.setIndex(index);
 packedNormals(g);
 const name=tex(384,128,c=>{
   c.fillStyle='#151313';c.fillRect(0,0,384,128);
   c.fillStyle='#fff';c.font='bold 47px "PingFang SC","Microsoft YaHei",sans-serif';
   c.textAlign='center';c.textBaseline='middle';c.fillText('长 江 索 道',192,31,317);
   c.font='bold 41px "PingFang SC","Microsoft YaHei",sans-serif';
   c.fillText('新华路  ↔  上新街',192,96,364);
 },[1,1],'mask');
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{nameplate:{value:name},rider:service.rider},
   vertexShader:`
     attribute float ink;
     varying vec3 n,p,t;
     varying float side;
     void main(){
       vec4 v=instanceMatrix*vec4(position,1.);
       n=mat3(instanceMatrix)*normal;p=v.xyz;t=vec3(uv,ink);
       side=float(gl_InstanceID);
       gl_Position=projectionMatrix*viewMatrix*v;
     }`,
   fragmentShader:`
     uniform sampler2D nameplate;uniform float rider;
     varying vec3 n,p,t;
     varying float side;
     void main(){
       vec3 N=normalize(n),v=normalize(cameraPosition-p);
       if(dot(N,v)<0.)N=-N;
       vec3 body=mix(vec3(.885,.079,.021),vec3(.022,.31,.502),side);
       vec3 c=body;
       float k=t.z;
       if(rider>.5&&side<.5&&abs(k-3.)<.2)discard;
       if(k>.5)c=vec3(.023,.037,.051);
       if(k>1.5)c=vec3(.45,.44,.38);
       if(k>2.5){
         vec3 r=reflect(-v,N);
         c=mix(vec3(.074,.119,.152),vec3(.37,.241,.128),smoothstep(.44,.97,t.y));
         c+=vec3(.102,.172,.239)*max(0.,r.y);
         float h=fract(t.x*8.)-.5;
         float head=1.-smoothstep(.026,.04,h*h+pow(abs(t.y-.464+.05*sin(floor(t.x*8.)*11.))*1.32,2.));
         c*=1.-.71*max(head,1.-smoothstep(.27,.38,t.y+2.56*h*h));
       }
       if(k>3.5)c=vec3(.16,.19,.213);
       if(k>4.5)c=vec3(1.87,1.18,.59);
       if(abs(k-6.)<.4)c=mix(body,vec3(1.,.87,.693),texture2D(nameplate,vec2(t.x,.5+.5*t.y)).r);
       if(abs(k-7.)<.4){
         vec2 uv=t.xy;
         float lamp=texture2D(nameplate,vec2(uv.x,.5*uv.y)).r;
         c=mix(vec3(.006,.014,.019),vec3(1.67,.53,.117),lamp);
         c*=1.-.573*smoothstep(.3,.37,abs(.5-fract(uv.y*31.)));
       }
       if(abs(k-8.)<.4)c=vec3(.162,.031,.009);
       if(abs(k-9.)<.4)c=vec3(.935,.439,.053);
       if(abs(k-10.)<.4)c=vec3(.058,.094,.115);
       float lit=.54+.39*max(N.y,0.)+.22*abs(N.x);
       if(k>6.5)lit+=.21;
       c=c*lit+vec3(.21,.31,.43)*(k>6.5?.16:1.)*pow(max(0.,1.-dot(v,N)),3.);
       gl_FragColor=vec4(c,1.);
     }`
 });
 const mesh=new T.InstancedMesh(g,material,2);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.userData.noMerge=true;
 return mesh;
}

export function buildRopeway({box,beam,mat,put,tex,TICK,panel,district}){
 stationPaths({box,beam,mat,panel,district});
 const cable=mat('#575662',{metalness:.66}),pillar=mat('#79777c');
 const guide=mat('#edbc73',{emissive:'#ffc464',emissiveIntensity:.96});
 const trim=mat('#873131'),slate=mat('#303641');
 const glass=mat('#2f4758',{emissive:'#38738c',emissiveIntensity:.16});
 const ivory=mat('#ffd796',{emissive:'#ffd599',emissiveIntensity:.89});
 const at=(t,s,v)=>{const {x,y,z}=ropePoint(t,s,v);return [x,y+2.18,z];};
 const N=84;
 for(const side of [-1,1]){
   for(const v of [-.249,.249]){
     let a=at(0,side,v);
     for(let i=1;i<=N;i++){
       const t=i===N?1:(9+(i-1)/(N-2)*(ropeAxis.length-15))/ropeAxis.length;
       const b=at(t,side,v);
       beam(a,b,.025,cable);a=b;
     }
   }
 }
 for(const [i,d,w] of [[0,15.84,11.9],[1,10.8,10.2]]){
   const toward=i?-1:1,shift=i?-1.18:-1.47;
   const location=(u,h,v)=>{
     const a=ropePoint(i+(u+shift)/ropeAxis.length*toward,0,v);
     return [a.x,(i?ropeAxis.south:ropeAxis.north)+h,a.z];
   };
   const piece=(d,w,h,m,u,y,v)=>box(d,h,w,m,...location(u,y,v),ropeYaw);
   piece(d,w,.112,pillar,0,-.051,0);
   piece(d+.41,w+.19,.38,slate,0,2.96,0);
   piece(d-1.06,w-1.55,.417,pillar,0,3.31,0);
   piece(d+.28,w+.1,.104,pillar,0,2.765,0);
   const bays=i?5:7;
   for(let k=0;k<=bays;k++){
     const u=d*(k/bays-.5);
     piece(.106,w-.24,.15,slate,u,2.678,0);
     for(const s of [-1,1]){
       piece(.112,2.77,.06,ivory,u,2.594,s*2.961);
       if(k===bays)continue;
       const center=u+.5*d/bays;
       piece(d/bays-.094,.091,1.4,glass,center,1.489,s*(w*.5-1.04));
       piece(d/bays-.077,.102,.067,guide,center,2.24,s*(w*.5-1.04));
       piece(.048,.097,1.44,slate,center,1.494,s*(w*.5-1.09));
       piece(.05,.38,.74,trim,center,.373,s*2.39);
     }
   }
   for(const v of [-1,1]){
     piece(d,1.04,2.7,trim,0,1.33,v*(w*.5-.52));
     for(let j=-2;j<=2;j++)piece(.27,.42,2.86,pillar,j*(d-.4)/4,1.39,v*2.47);
     piece(d,.082,.036,guide,0,.047,v*2.06);
     piece(d,.08,.16,slate,0,.64,v*2.42);
     piece(d,.034,.064,pillar,0,.75,v*2.42);
     for(let j=-3;j<=3;j++)piece(.088,.102,.703,pillar,d*j/7,.34,v*2.42);
     piece(d,.73,.135,slate,0,2.46,v*1.34);
   }
   piece(d,.93,.168,pillar,0,.038,0);
   const gap=3.289,door=.776;
   const a=gap-door+w*.5,b=w*.5-gap-door;
   piece(.35,a,2.65,slate,-d/2,1.34,-w*.5+a*.5);
   piece(.35,b,2.65,slate,-d/2,1.34, w*.5-b*.5);
   piece(.35,door*2,1.55,slate,-d/2,1.91,gap);
   for(const v of [-1,1]){
     if(v===1)continue;
     piece(.21,3.68,1.68,pillar,-d/2+.185,1.4,v*1.97);
     piece(.071,3.43,1.47,glass,-d/2+.322,1.4,v*1.97);
     for(let k=-2;k<=2;k++)piece(.07,.047,1.46,slate,-d/2+.353,1.4,v*1.97+.56*k);
     piece(.116,3.47,.081,ivory,-d/2+.36,2.15,1.97*v);
   }
   const text=i?'长江索道 · 上新街':'长江索道 · 新华路';
   panel(text,...location(d/2+.241,2.991,0),3.42,.42,
      {angle:ropeYaw+toward*Math.PI*.5,bg:'#852732',fg:'#fff2d6'});
 }
 const pair=cabins(tex);
 put(pair,0,0,0);
 const rot=new T.Quaternion(),euler=new T.Euler(),p=new T.Vector3(),m=new T.Matrix4(),unit=new T.Vector3(1,1,1);
 const point={};
 TICK.push((_,elapsed)=>{
   const sec=(elapsed??_)*.001,t=service.position??ropeProgress(sec+service.offset);
   for(let i=0;i<2;i++){
     const {x,y,z}=ropePoint(i?1-t:t,1-2*i,0,point);
     const sway=Math.sin(2.88*sec+3*i)*.009*Math.sin(t*Math.PI);
     rot.setFromEuler(euler.set(sway,ropeYaw,0,'YXZ'));
     p.set(x,y+.009,z);
     pair.setMatrixAt(i,m.compose(p,rot,unit));
   }
   pair.instanceMatrix.needsUpdate=true;
 });
}
