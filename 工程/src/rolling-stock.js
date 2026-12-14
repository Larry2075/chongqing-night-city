import * as T from 'three';
import {carriageSkin} from './railcar.js';
import {halfGauge,railHead,contactLine} from './rail-bed.js';
import {throughStation} from './gailanxi.js';
import {UNIT} from '../data/site-survey.js';

export const dispatch={unit:null,offset:new Float64Array(8)};
export const wheelRadius=.142,axleSpacing=.764,bogieBase=4.152,carLength=6.902;
const tyres=wheelRadius+railHead;
const alloy='#919ca0',seal='#191c23',joint='#34383e',flange='#c8ced0',under='#535762';
const cars=6;
// All running gear is shared. Each axle is placed independently on the
// actual 3-D guide curve, so a rigid car can span two different grades.
function parts(){
 const p=[],indices=[],colors=[];
 const color=new T.Color();
 function face(vertices,c){
   const first=p.length/3;
   color.set(c);
   const r=Math.round(color.r*255),g=Math.round(color.g*255),b=Math.round(color.b*255);
   for(const v of vertices){p.push(...v);colors.push(r,g,b);}
   for(let i=2;i<vertices.length;i++)indices.push(first,first+i-1,first+i);
 }
 function box(x,y,z,w,h,d,c,a=0){
   const C=Math.cos(a),S=Math.sin(a),r=[];
   for(const k of [-.5,.5])for(const j of [-.5,.5])for(const i of [-.5,.5]){
     r.push([x+i*w*C-j*h*S,y+j*h*C+i*w*S,z+k*d]);
   }
   for(const f of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[1,3,7,5],[4,6,2,0]])
     face(f.map(i=>r[i]),c);
 }
 function rod(x,y,X,Y,z,w,d,c){
   box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),w,d,c,Math.atan2(Y-y,X-x));
 }
 function finish(withColor=true){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();
   g.setAttribute('normal',new T.Int8BufferAttribute(Int8Array.from(g.attributes.normal.array,x=>Math.round(x*127)),3,true));
   if(withColor)g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));
   return g;
 }
 return {face,box,rod,finish};
}
function body(){
 const {face,finish}=parts();
 const section=[[.29,-.405],[.294,.405],[.342,.464],[.421,.493],[1.161,.493],[1.236,.478],
   [1.303,.423],[1.339,.341],[1.339,-.341],[1.303,-.423],[1.236,-.478],[1.161,-.493],
   [.421,-.493],[.342,-.464]];
 const at=(x,k)=>section.map(([y,z])=>[x,.814+(y-.814)*k,z*k]);
 const rings=[at(-3.325,.908),at(-3.25,1),at(3.25,1),at(3.325,.908)];
 for(let j=1;j<rings.length;j++)for(let i=0;i<section.length;i++){
   const a=rings[j-1],b=rings[j],n=(i+1)%section.length;
   face([a[i],b[i],b[n],a[n]],alloy);
 }
 face(rings[0],alloy);face(rings[3].reverse(),alloy);
 return finish(false);
}
function fixtures(){
 const {box,finish}=parts();
 box(0,.298,0,6.42,.068,.742,joint);
 box(0,.219,0,2.862,.144,.716,under);
 for(const f of [-1,1]){
   box(1.634*f,1.363,0,1.193,.066,.687,alloy);
   box(1.634*f,1.405,0,1.084,.046,.594,under);
   for(let j=-4;j<=4;j++)box(1.634*f+j*.114,1.428,0,.039,.018,.547,alloy);
   box(2.916*f,1.352,0,.072,.041,.603,joint);
   box(3.341*f,.366,0,.196,.111,.237,seal);
   box(0,1.259,.45*f,6.463,.018,.021,flange);
   box(0,.412,.489*f,6.458,.046,.026,under);
   box(0,1.342,.281*f,6.089,.019,.016,under);
   for(let j=-2;j<2;j++){
     box(.75+j*1.5,.422,.487*f,.542,.033,.061,flange);
     box(.75+j*1.5,1.282,.455*f,.592,.023,.036,seal);
   }
 }
 return finish();
}
function gangway(){
 const {box,finish}=parts();
 box(0,.82,0,.293,.802,.706,seal);
 for(let i=-2;i<=2;i++)box(i*.048,.82,0,.031,.837,.762,joint);
 return finish();
}
function truck(){
 const {box,rod,finish}=parts();
 box(0,.235,0,.936,.08,.47,seal);
 for(const f of [-1,1]){
   const z=.342*f;
   box(0,.205,z,.941,.082,.068,under);
   box(0,.232,z,.336,.08,.096,joint);
   box(0,.289,z,.28,.028,.121,seal);
   for(const s of [-1,1]){
     const x=s*axleSpacing*.5;
     box(x,tyres,z,.141,.148,.101,seal);
     box(x,tyres,z+.051*f,.099,.095,.033,alloy);
     rod(x,.145,x-s*.24,.215,z+.037*f,.036,.037,joint);
     for(let i=0;i<3;i++)box(s*.169,.217+i*.029,z,.076,.016,.134,i===1?alloy:seal);
   }
 }
 return finish();
}
function wheelset(){
 const {face,finish}=parts();
 const axle=([r,z],f,i)=>[Math.cos(i)*r,Math.sin(i)*r,z*f];
 const ext=.034;
 for(const f of [-1,1]){
   const shape=[[.044,0],[.044,halfGauge-.061],[wheelRadius-.022,halfGauge-.05],
     [wheelRadius,halfGauge-ext],[wheelRadius,halfGauge+ext],[wheelRadius-.022,halfGauge+.039],
     [.084,halfGauge+.027],[.056,halfGauge+.041],[.052,halfGauge+.095]];
   const paint=[joint,seal,under,flange,alloy,joint,under,alloy];
   for(let j=0;j<shape.length-1;j++){
     const r=2*Math.PI/28;
     for(let i=0;i<28;i++){
       const a=shape[j],b=shape[j+1];
       const v=[axle(a,f,i*r),axle(a,f,(i+1)*r),axle(b,f,(i+1)*r),axle(b,f,i*r)];
       face(f===1?v:v.reverse(),paint[j]);
     }
   }
 }
 return finish();
}
function collector(){
 const {box,rod,finish}=parts(),base='#953728',roof=contactLine-1.336;
 box(0,.018,0,.73,.036,.499,under);
 for(const f of [-1,1]){
   for(const j of [-1,1]){
     box(.25*f,.058,.169*j,.064,.062,.064,seal);
     box(.25*f,.081,.169*j,.08,.016,.08,base);
   }
   box(0,.093,.162*f,.648,.022,.051,joint);
   rod(-.256,.104,.282,.211,.145*f,.021,.024,base);
   rod(.282,.211,-.042,roof-.038,.145*f,.016,.026,alloy);
   box(.282,.211,.145*f,.048,.047,.053,joint);
   box(-.043,.34,.142*f,.107,.021,.058,joint);
 }
 box(-.043,roof-.026,0,.135,.031,.637,alloy);
 for(const x of [-.091,.004])box(x,roof-.009,0,.026,.018,.703,seal);
 return finish();
}
export function trainHead(route,index,seconds){
 if(route.stop)return throughStation(route,index,seconds);
 const L=route.path.length,v=(route.bridgeId==='chaotianmen'?56:48)/3.6*UNIT;
 return (seconds*v+L*(index%2?.58:.62)+45)%(L+170)-45;
}

export function rollingStock(scene,routes){
 const moving=[],n=routes.length*cars;
 const steel=new T.MeshPhongMaterial({color:0xffffff,specular:'#47535e',vertexColors:true,shininess:33});
 const doors=new Float32Array(routes.length);
 function instances(name,g,count,m=steel){
   const mesh=new T.InstancedMesh(g,m,count);
   mesh.name='导轨列车 · '+name;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.frustumCulled=false;mesh.userData.noMerge=true;
   moving.push(mesh);scene.add(mesh);return mesh;
 }
 const hull=instances('车厢',body(),n,carriageSkin(routes,doors));
 const small=instances('空调与裙板',fixtures(),n);
 small.instanceMatrix=hull.instanceMatrix;
 const pickup=instances('受电弓',collector(),routes.length*2);
 const joints=instances('折棚',gangway(),routes.length*5);
 const suspension=truck(),rims=wheelset();
 function near(name,g,count){
   const mesh=instances(name,g,count);
   mesh.frustumCulled=true;mesh.boundingSphere=new T.Sphere(new T.Vector3(),27);
   mesh.onBeforeRender=(r,w,c)=>{
     mesh.count=mesh.boundingSphere.center.distanceToSquared(c.position)<(c.userData.riverReflection?61:139)**2?count:0;
   };
   return mesh;
 }
 const gear=routes.map(()=>[near('转向架',suspension,cars*2),near('轮对',rims,cars*4)]);
 const matrix=new T.Matrix4(),rot=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3();
 const euler=new T.Euler(),unit=new T.Vector3(1,1,1);
 const zero=new T.Matrix4().makeScale(0,0,0);
 const u={p:[0,0,0]},v={p:[0,0,0]},t={p:[0,0,0]};
 function contact(path,s,out){
   const d=Math.max(0,Math.min(path.length,s));
   path.sample(d,out);
   if(d!==s){
     const c=(s-d)*Math.cos(out.pitch);
     out.p[0]+=Math.cos(out.yaw)*c;out.p[1]+=Math.sin(out.pitch)*(s-d);out.p[2]-=Math.sin(out.yaw)*c;
   }
   return out;
 }
 function place(x,y,z,yaw,pitch){
   p.set(x,y,z);q.setFromEuler(euler.set(0,yaw,pitch,'YXZ'));
   return matrix.compose(p,q,unit);
 }
 function chord(path,s,r){
   const a=contact(path,s-r,u).p,b=contact(path,s+r,v).p;
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
   return place((b[0]+a[0])*.5,(b[1]+a[1])*.5,(b[2]+a[2])*.5,
     Math.atan2(-dz,dx),Math.atan2(dy,Math.hypot(dx,dz)));
 }
 function update(seconds){
   for(let i=0;i<routes.length;i++){
     const route=routes[i],path=route.path,clock=seconds+dispatch.offset[i];
     const manual=dispatch.unit?.index===i?dispatch.unit:null;
     const s=manual?manual.s:trainHead(route,i,clock);
     const [trucks,axles]=gear[i];
     const mid=contact(path,s-2.5*carLength,t).p;
     trucks.boundingSphere.center.fromArray(mid);
     axles.boundingSphere.center.fromArray(mid);
     if(manual)doors[i]=manual.opening;
     else if(route.stop){
       const a=throughStation(route,i,clock-1.89),b=throughStation(route,i,clock+1.89);
       const fraction=Math.max(0,Math.min(1,1-(Math.abs(a-route.stop)+Math.abs(b-route.stop))/.529));
       doors[i]=fraction*fraction*(3-2*fraction);
     }
     for(let j=0;j<cars;j++){
       const d=s-j*carLength,show=d>=0&&d<=path.length;
       hull.setMatrixAt(i*cars+j,show?chord(path,d,bogieBase*.5):zero);
       if(j===1||j===4){
         const {p:a,yaw}=contact(path,d,t);
         const m=place(a[0],a[1]+1.336,a[2],yaw,0);
         pickup.setMatrixAt(2*i+(j===4?1:0),show?m:zero);
       }
       if(j<5)joints.setMatrixAt(i*5+j,show?chord(path,d-carLength*.5,.24):zero);
       for(let k=0;k<2;k++){
         const b=d+(k-.5)*bogieBase;
         trucks.setMatrixAt(j*2+k,show?chord(path,b,axleSpacing*.5):zero);
         for(let r=0;r<2;r++){
           const a=b+(r-.5)*axleSpacing,index=(j*2+k)*2+r;
           if(!show){axles.setMatrixAt(index,zero);continue;}
           const {p:w,yaw,pitch}=contact(path,a,t);
           place(w[0],w[1],w[2],yaw,pitch);
           matrix.multiply(rot.makeTranslation(0,tyres,0)).multiply(rot.makeRotationZ(-a/wheelRadius));
           axles.setMatrixAt(index,matrix);
         }
       }
     }
   }
   for(const mesh of moving)if(mesh!==small)mesh.instanceMatrix.needsUpdate=true;
 }
 update(0);
 return {hull,gear,pickup,doors,update};
}
