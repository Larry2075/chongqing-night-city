import * as T from 'three';
import {court,yaw,lanePoint,circuit} from './fuxing-plan.js';
import {UNIT} from '../data/site-survey.js';
import {dusk} from './atmosphere.js';

// Keep these visitors in the ordinary two-level crowd batches. The only
// extra near-camera draw contains the two rackets and one shuttlecock.
const swing=d=>.769+1.244*Math.exp(-((d-.103)**2)/.0246)-.404*Math.exp(-((d+.196)**2)/.0221);
const X=1.875,hop=1.218,hit=swing(0);
const players=[-1,1].map(sign=>{
 const [x,y,z]=court(X+sign*.138,sign*1.556);
 const a=yaw+(sign===1?Math.PI:0);
 return {x,y:y+.003,z,yaw:a,c:Math.cos(a),s:Math.sin(a)};
});
const arc=2*Math.PI;
function racket(i,a,out){
 // Same shoulder pivot, elbow, scale and hand coordinates as the skin.
 const p=players[i],co=Math.cos(a),si=Math.sin(a),k=a+1.166;
 const v=UNIT*(.522*si+.064*co);
 out.x=p.x-UNIT*p.c*.232+p.s*v;
 out.z=p.z+UNIT*p.s*.232+p.c*v;
 out.y=p.y+UNIT*(1.306-.522*co+.064*si);
 const ahead=Math.sin(k),up=-Math.cos(k);
 out.dx=p.s*ahead;out.dz=p.c*ahead;out.dy=up;
 return out;
}
const heads=[0,1].map(i=>{
 const t=racket(i,hit,{}),h=UNIT*.507;
 return [t.x+t.dx*h,t.y+t.dy*h,t.z+t.dz*h];
});
// Flight under gravity with linear air resistance. Solve the launch
// velocity from the two moving racket faces at the instants of contact.
export function flight(t,out){
 const pass=Math.floor(t/hop),u=pass&1?1:0,v=1-u;
 const dt=t-hop*pass,k=1.14,frac=(1-Math.exp(-k*dt))/(1-Math.exp(-k*hop));
 for(let i=0;i<3;i++)out[i]=heads[u][i]+(heads[v][i]-heads[u][i])*frac;
 out[1]+=9.81*UNIT/k*(hop*frac-dt);
 return out;
}
export function parkPeople(scene){
 const bounds={x0:196,x1:232,z0:901,z1:939};
 const loops=[{...bounds,runner:true,count:5,seed:612,half:circuit*.5},
   {...bounds,rally:true,count:2,seed:47,half:1}];
 const geo=new T.BoxGeometry(),m=new T.MeshPhongMaterial({vertexColors:false});
 const net=new T.InstancedMesh(geo,m,100);
 net.frustumCulled=false;net.name='桥下 · 羽毛球';net.userData.noReflection=true;
 net.instanceMatrix.setUsage(T.DynamicDrawUsage);
 scene.add(net);
 const q=new T.Quaternion(),D=new T.Vector3(),P=new T.Vector3(),S=new T.Vector3(),
   up=new T.Vector3(0,1,0),matrix=new T.Matrix4(),color=new T.Color(),hand={};
 const a=[],b=[],orb=[],tip=[],mask=[false,false],angles=[0,0];
 let count=0;
 function stick(a,b,w,c){
   D.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);S.set(w,D.length(),w);
   P.set(a[0]+D.x*.5,a[1]+D.y*.5,a[2]+D.z*.5);
   q.setFromUnitVectors(up,D.normalize());
   net.setMatrixAt(count,matrix.compose(P,q,S));
   net.setColorAt(count++,color.setHex(c));
 }
 function draw(i,angle){
   const t=racket(i,angle,hand),p=players[i];
   function loc(a,l,w){
     a[0]=t.x+UNIT*(t.dx*l+p.c*w);
     a[1]=t.y+UNIT*t.dy*l;
     a[2]=t.z+UNIT*(t.dz*l-p.s*w);
   }
   loc(a,-.081,0);loc(b,.155,0);stick(a,b,.012,0x343543);
   loc(a,.424,0);stick(a,b,.006,0xfdf8ec);
   const rim=i?0xefa92f:0xf44d32;
   for(let j=0;j<20;j++){
     loc(a,.507+.123*Math.cos(arc*j/20),.103*Math.sin(arc*j/20));
     loc(b,.507+.123*Math.cos(arc*(j+1)/20),.103*Math.sin(arc*(j+1)/20));
     stick(a,b,.0054,rim);
   }
   for(let j=-3;j<4;j++){
     const w=j*.246,f=Math.sqrt(1-w*w);
     loc(a,.507-.123*f,.103*w);loc(b,.507+.123*f,.103*w);stick(a,b,.0017,0xd6ebe2);
     loc(a,.507+.123*w,-.103*f);loc(b,.507+.123*w,.103*f);stick(a,b,.0017,0xd6ebe2);
   }
 }
 function move(p,i,t,runner){
   if(runner){
     const s=(t*(.613+.051*i)+i*19.164+7)%circuit,off=i%2?.239:-.242;
     const [x,y,z]=lanePoint(s,off),[X,Y,Z]=lanePoint((s+.028)%circuit,off);
     p.x=x;p.z=z;p.y=y;p.grade=(Y-y)/Math.hypot(X-x,Z-z);p.yaw=Math.atan2(X-x,Z-z);
     p.phase=t*(.613+.051*i);return;
   }
   const d=(t/hop-i+201)%2-1;
   const angle=swing(d);
   const o=players[i];
   p.x=o.x;p.z=o.z;p.y=o.y-.003;p.yaw=o.yaw;p.grade=0;
   p.phase=angles[i]=angle;
 }
 function show(t,x,y,z){
   count=0;
   if(dusk.value>.49&&(x-222)**2+(z-905)**2+(y-9)**2<32**2&&(mask[0]||mask[1])){
     for(let i=0;i<2;i++)if(mask[i])draw(i,angles[i]);
     flight(t,orb);flight(t+.003,tip);
     D.set(tip[0]-orb[0],tip[1]-orb[1],tip[2]-orb[2]).normalize();
     for(let j=0;j<3;j++)a[j]=orb[j]+D.getComponent(j)*.011;
     stick(orb,a,.014,0xffef77);
     for(let j=0;j<8;j++){
       b[0]=orb[0]-D.x*.021+Math.cos(j*arc/8)*.011;
       b[1]=orb[1]-D.y*.021+Math.sin(j*arc/8)*.011;
       b[2]=orb[2]-D.z*.021;
       stick(orb,b,.004,0xfffcd5);
     }
     net.instanceMatrix.needsUpdate=net.instanceColor.needsUpdate=true;
   }
   net.visible=!!count;net.count=count;
   mask[0]=mask[1]=false;
 }
 return {loops,move,mask,show};
}
