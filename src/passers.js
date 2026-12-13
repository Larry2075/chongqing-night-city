import * as T from 'three';
import {levels,coreHeight,UNIT} from '../data/site-survey.js';
import {jiabinAxis,jiabinZ} from './bank.js';
import {qiansimenX,riverwalks} from './river-route.js';
import {plazaArms,square,centralGrade} from './central-grade.js';
import {dusk} from './atmosphere.js';
import {foot} from './vehicle-state.js';

// People walk along the mapped promenades, not the lanes for motor traffic.
// Two lanes join at small semicircles; nobody pops back to a starting point.
function promenade(points,radius,gap,seed){
 let length=0;
 const links=[];
 for(let j=1;j<points.length;j++){
   const [x,y,z]=points[j-1],q=points[j];
   const dx=q[0]-x,dz=q[2]-z,span=Math.hypot(dx,dz);
   links.push({x,y,z,u:dx/span,v:dz/span,slope:(q[1]-y)/span,at:length,span});
   length+=span;
 }
 const half=length+Math.PI*radius;
 const count=Math.max(1,Math.floor(2*length/gap));
 return {links,length,radius,half,count,seed};
}
function circuits(){
 const bank=(a,b,d)=>[[a,jiabinZ(a)],...jiabinAxis.filter(([x])=>a<x&&x<b),[b,jiabinZ(b)]]
   .map(([x,z])=>[x,levels.jiabin+.004,z+d]);
 const bridge=d=>[26,261].map(z=>[qiansimenX(z)+d,coreHeight(27.25)+.004,z]);
 const squareWalks=plazaArms.map((points,i)=>{
   const track=points.map(([x,z])=>[x,centralGrade(x,z)+.028,z]);
   const {x,z,level}=square,[ax,,az]=track[0],k=5.64/Math.hypot(x-ax,z-az);
   track.unshift([x+(ax-x)*k,level+.076,z+(az-z)*k]);
   const last=track.pop(),prev=track.at(-1);
   const d=Math.hypot(last[0]-prev[0],last[2]-prev[2]);
   track.push(last.map((u,i)=>u+(prev[i]-u)*Math.min(.92,3.16/d)));
   return {...promenade(track,.789,i===1?3.58:4.17,17+7*i),plaza:true};
 });
 return [
   ...squareWalks,
   promenade(bank(-144,33,4.014),.291,7.44,47),
   promenade(bank(-31,21,-3.91),.303,4.69,83),
   promenade(bridge(3.336),.192,24.81,13),
   promenade(bridge(-3.336),.192,22.63,20),
   promenade(riverwalks.yuzhong.slice(12,19),.232,9.65,69),
   promenade(riverwalks.jiangbei.slice(1,13),.291,22.56,9),
   promenade(riverwalks.nanan.slice(3,14),.326,26.41,2)
 ];
}
function place(c,dist,p){
 const back=dist>=c.half;
 let s=back?dist-c.half:dist;
 const arc=Math.max(0,s-c.length)/c.radius,dir=back?-1:1;
 s=back?Math.max(0,c.length-s):Math.min(c.length,s);
 let link=c.links[0];
 for(let k=1;k<c.links.length&&c.links[k].at<=s;k++)link=c.links[k];
 const {x,y,z,at,slope,u,v}=link;
 const ahead=s-at+dir*Math.sin(arc)*c.radius,side=dir*Math.cos(arc)*c.radius;
 p.x=x+u*ahead-v*side;p.y=y+(s-at)*slope;p.z=z+v*ahead+u*side;
 p.yaw=Math.atan2(u,v)+(back?Math.PI:0)+arc;
}
function geometry(){
 const points=[],paint=[],indices=[];
 function patch(n,m,kind,part,at){
   const offset=points.length/3;
   for(let y=0;y<m;y++)for(let x=0;x<=n;x++){
     const [u,v,w,t=1]=at(x*Math.PI*2/n,y,x);
     points.push(u,v,w);paint.push(part,kind,t*120);
     if(x&&y){
       const j=offset+(n+1)*y+x;
       indices.push(j-n-2,j-n-1,j,j-n-2,j,j-1);
     }
   }
 }
 // Metres, relative to the sole. Part selects the free arm, either leg
 // or the top. A fourth coordinate shifts the centre of a horizontal ring.
 function lathe(n,kind,part,offset,profile){
   patch(n,profile.length,kind,part,(a,i)=>{
     const [y,w,d,z=0]=profile[i];
     return [w*Math.sin(a)+offset,y,d*Math.cos(a)+z];
   });
 }
 for(const side of [-1,1]){
   lathe(7,0,side,side*.096,[[.106,.054,.064],[.23,.063,.076],[.466,.079,.087,.04],
      [.62,.086,.102],[.878,.098,.114],[.949,.076,.08]]);
   lathe(7,5,side,side*.096,[[.004,.058,.129,.05],[.031,.063,.142,.05],[.06,.066,.136,.049]]);
   lathe(7,0,side,side*.096,[[.058,.066,.141,.05],[.088,.061,.14,.043],[.148,.058,.069],[.157,.03,.042]]);
 }
 lathe(10,1,0,0,[[.744,.151,.112],[.756,.22,.143],[.861,.204,.149],
   [1.024,.181,.125],[1.284,.207,.137],[1.374,.218,.113],[1.422,.11,.099],[1.429,.083,.078]]);
 lathe(8,2,0,0,[[1.393,.12,.1],[1.435,.133,.123],[1.484,.105,.121]]);
 lathe(9,3,0,0,[[1.443,.062,.079,.042],[1.49,.09,.105,.034],[1.614,.107,.114,.017],[1.674,.061,.086]]);
 lathe(9,0,0,0,[[1.447,.082,.057,-.062],[1.53,.119,.101,-.036],[1.616,.112,.133],
    [1.687,.08,.081],[1.711,.001,.003]]);
 lathe(8,1,2,-.211,[[.836,.058,.059,-.021],[1.075,.075,.082,-.042],[1.344,.079,.083],[1.391,.026,.041]]);
 lathe(7,3,2,-.211,[[.733,.027,.04],[.8,.052,.068,-.024],[.88,.046,.042,-.02]]);
 lathe(7,1,0,.213,[[1.015,.051,.055,.022],[1.09,.076,.084],[1.328,.082,.075],[1.384,.031,.035]]);
 lathe(8,1,0,.198,[[1.04,.073,.066],[1.101,.074,.083,.122],[1.167,.069,.077,.236]]);
 lathe(7,3,0,.19,[[1.118,.032,.046,.246],[1.174,.056,.058,.243],[1.232,.027,.049,.232]]);
 lathe(6,0,4,.179,[[1.016,.016,.018,.241],[1.23,.013,.013,.226],[2.118,.009,.009,.056]]);
 // A gently scalloped eight-panel umbrella with tension ridges at the ribs.
 const shape=[[1.836,.612],[1.951,.487],[2.032,.292],[2.087,.013],[2.119,0]];
 patch(32,5,4,3,(a,j,i)=>{
   const [y,r]=shape[j],seam=i%4===0;
   const w=r*(seam?1:.962);
   return [.142+w*Math.sin(a),y+(seam?-.022:0)+Math.cos(a)*r*.114,.061+w*Math.cos(a),seam?.68:1];
 });
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('fabric',new T.Int8BufferAttribute(paint,3));
 g.setIndex(indices);g.computeVertexNormals();
 const normals=Int8Array.from(g.attributes.normal.array,q=>Math.round(q*127));
 g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
 return g;
}
const vertex=`
 attribute vec3 fabric;
 attribute vec4 waypoint,gait;
 varying vec3 light;
 varying vec3 N,P;
 varying float shine;
 uniform float dusk;
 vec3 dye(float key){
   if(key<.5)return vec3(.25,.061,.045);
   if(key<1.5)return vec3(.031,.119,.137);
   if(key<2.5)return vec3(.065,.078,.13);
   if(key<3.5)return vec3(.46,.267,.11);
   if(key<4.5)return vec3(.285,.281,.239);
   if(key<5.5)return vec3(.107,.156,.148);
   return vec3(.132,.053,.109);
 }
 void main(){
   vec3 v=position;
   float part=fabric.x,id=fabric.y;
   float stepAngle=gait.x;
   float a=sin(stepAngle);
   float up=.019*cos(2.*stepAngle);
   if(abs(part)==1.){
     float t=clamp((.862-v.y)/.72,0.,1.);
     v.z+=a*part*.309*t+.075*sin(3.14*t)*max(0.,part*cos(stepAngle));
     v.y+=.142*max(0.,part*cos(stepAngle))*t+up*(1.-t);
   }else{
     v.y+=up;
     if(part==2.)v.z+=.206*a*clamp((1.36-v.y)*2.,0.,1.);
     if(part==3.){
       v.x+=.022*a;
       if(dusk>.5)v=vec3(.0,1.27,.0);
     }
     if(part==4.&&dusk>.5)v=vec3(.0,1.27,.0);
   }
   light=vec3(.019,.024,.038);
   if(id==1.)light=dye(gait.z);
   if(id==2.)light=dye(gait.w)*.73;
   if(id==3.)light=vec3(.36,.204,.119);
   if(id==4.)light=dye(gait.w)*fabric.z/95.;
   if(id==5.)light=vec3(.242,.216,.194);
   shine=id==4.?.36:.068;
   float s=sin(waypoint.w),c=cos(waypoint.w);
   mat2 turn=mat2(c,-s,s,c);
   v.xz=turn*v.xz;
   N=normal;N.xz=turn*N.xz;
   P=waypoint.xyz+v*gait.y;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`;
const fragment=`
 varying vec3 light;
 varying vec3 N,P;
 varying float shine;
 void main(){
   vec3 v=normalize(cameraPosition-P),n=normalize(N);
   if(dot(n,v)<0.)n=-n;
   vec3 sun=normalize(vec3(-.673,.82,.46));
   float d=.39+.41*max(.0,dot(sun,n))+.18*n.y;
   vec3 col=light*d;
   col+=vec3(.37,.51,.71)*(.14+shine)*pow(max(0.,1.-dot(n,v)),3.);
   col+=vec3(.96,.56,.31)*shine*pow(max(0.,dot(reflect(-v,n),sun)),29.);
   gl_FragColor=vec4(col,1.);
 }`;

export function buildPassers(scene){
 const paths=circuits(),p={};
 const material=new T.ShaderMaterial({uniforms:{dusk},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 const g=geometry(),max=paths.reduce((sum,c)=>sum+c.count,0);
 const stream=()=>new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
 const waypoint=stream(),gait=stream();
 g.setAttribute('waypoint',waypoint);g.setAttribute('gait',gait);
 const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;
 scene.add(mesh);
 function update(camera,seconds){
   const {x,y,z}=camera.position;
   let count=0;
   for(const path of paths){
     const {half,seed}=path;
     const speed=UNIT*(1.116+seed%9*.053);
     for(let i=0;i<path.count;i++){
       const k=(seed*1267+i*8783)%9127;
       const a=(i+.7*(k%487)/487)*2*half/path.count;
       const distance=a+seconds*speed;
       place(path,distance%(2*half),p);
       // People on the wide plaza move to the outside of their line when
       // passing the viewer. Leave the narrow bridge walks unchanged.
       if(path.plaza&&Math.abs(y-p.y)<2.2){
         const ox=-Math.cos(p.yaw),oz=Math.sin(p.yaw);
         const across=(x-p.x)*ox+(z-p.z)*oz;
         const ahead=(x-p.x)*oz-(z-p.z)*ox;
         if(Math.abs(ahead)<3.7&&Math.abs(across)<1.26){
           const a=Math.min(1,Math.max(0,(3.7-Math.abs(ahead))*.42));
           const gap=a*a*(3.-2.*a)*(across>0?-1:1)*(1.26-Math.abs(across));
           p.x+=ox*gap;p.z+=oz*gap;
         }
       }
       const d=(x-p.x)**2+(y-p.y-.38)**2+(z-p.z)**2;
       if(d>86*86||d<.163)continue;
       if(foot.y>0&&Math.abs(p.y-foot.y)<.12&&Math.hypot(p.x-foot.x,p.z-foot.z)<.27)continue;
       const scale=UNIT*(.92+.021*(k%9));
       waypoint.setXYZW(count,p.x,p.y+.003,p.z,p.yaw);
       gait.setXYZW(count,distance/(1.27*scale)*Math.PI*2,scale,k%7,Math.floor(k/8)%7);
       count++;
     }
   }
   g.instanceCount=count;mesh.visible=!!count;
   if(count){waypoint.needsUpdate=true;gait.needsUpdate=true;}
 }
 return {mesh,update};
}
