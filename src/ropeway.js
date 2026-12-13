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
 g.computeVertexNormals();
 const name=tex(256,64,c=>{
   c.fillStyle='#151313';c.fillRect(0,0,256,64);
   c.fillStyle='#fff';c.font='bold 47px "PingFang SC","Microsoft YaHei",sans-serif';
   c.textAlign='center';c.textBaseline='middle';c.fillText('长 江 索 道',128,31,242);
 },[1,1],'mask');
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{nameplate:{value:name}},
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
     uniform sampler2D nameplate;
     varying vec3 n,p,t;
     varying float side;
     void main(){
       vec3 N=normalize(n),v=normalize(cameraPosition-p);
       if(dot(N,v)<0.)N=-N;
       vec3 body=mix(vec3(.885,.079,.021),vec3(.022,.31,.502),side);
       vec3 c=body;
       float k=t.z;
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
       if(k>5.5)c=mix(body,vec3(1.,.87,.693),texture2D(nameplate,t.xy).r);
       float lit=.54+.39*max(N.y,0.)+.22*abs(N.x);
       c=c*lit+vec3(.21,.31,.43)*pow(max(0.,1.-dot(v,N)),3.);
       gl_FragColor=vec4(c,1.);
     }`
 });
 const mesh=new T.InstancedMesh(g,material,2);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.userData.noMerge=true;
 return mesh;
}

export function buildRopeway({box,beam,mat,put,tex,TICK,panel}){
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
   piece(.35,w,2.65,slate,-d/2,1.34,0);
   for(const v of [-1,1]){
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
   const sec=(elapsed??_)*.001,t=ropeProgress(sec);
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
