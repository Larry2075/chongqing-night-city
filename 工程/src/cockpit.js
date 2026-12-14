import {uploadOnce} from './static-storage.js';
import * as T from 'three';
import {UNIT} from '../data/site-survey.js';
import {instrumentMap,instruments} from './instruments.js';
import {rev} from './dashboard.js';
import {windscreen} from './windscreen.js';

const mix=(a,b,t)=>a+(b-a)*t;
const tau=2*Math.PI;

// All cabin dimensions in metres. The vehicle uses forward +Z, right +X,
// and a driver on the left. Merge stitched surfaces into five draw calls.
function shapes(material){
 const xyz=[],indices=[],uv=[],ids=[];
 function patch(id,n,m,fn){
   const k=xyz.length/3;
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const u=i/n,v=j/m;
     xyz.push(...fn(u,v));uv.push(u,v);ids.push(id);
     const a=k+j*(n+1)+i;
     if(i&&j)indices.push(a-n-2,a-n-1,a,a-n-2,a,a-1);
   }
 }
 function box(id,x,y,z,w,h,d,angle=0,tilt=0){
   const c=Math.cos(angle),s=Math.sin(angle),b=Math.sin(tilt),a=Math.cos(tilt);
   const f=(u,v,t)=>{
     const xx=(u-.5)*w,yy=(v-.5)*h,zz=(t-.5)*d;
     const p=yy*a-zz*b;
     return [x+xx*c-s*p,y+s*xx+c*p,z+zz*a+yy*b];
   };
   for(const l of [0,1]){
     patch(id,1,1,(u,v)=>f(u,v,l));patch(id,1,1,(u,v)=>f(l,v,u));patch(id,1,1,(u,v)=>f(u,l,v));
   }
 }
 function panel(id,x,y,z,w,h,tilt=0,yaw=0,r=.008){
   patch(id,1,10,(u,v)=>{
     const edge=Math.max(0,1-Math.min(v,1-v)*h/r);
     const dx=(u-.5)*(w-2*r*(1-Math.sqrt(Math.max(0,1-edge*edge))));
     const dy=h*(v-.5),dz=dy*Math.sin(tilt);
     return [x+dx*Math.cos(yaw)+dz*Math.sin(yaw),y+dy*Math.cos(tilt),z-dx*Math.sin(yaw)+dz*Math.cos(yaw)];
   });
 }
 function bead(id,x,y,z,rx,ry,rz){
   patch(id,16,9,(u,v)=>{
     const a=(v-.5)*Math.PI;
     return [x+rx*Math.cos(tau*u)*Math.cos(a),y+ry*Math.sin(a),z+rz*Math.sin(tau*u)*Math.cos(a)];
   });
 }
 function mesh(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setAttribute('style',new T.Uint8BufferAttribute(ids,1));
   g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
   uploadOnce(g);
   const o=new T.Mesh(g,material);o.frustumCulled=false;
   return o;
 }
 return {mesh,panel,patch,box,bead};
}
function shell(material){
 const {patch,panel,mesh,bead,box}=shapes(material);
 // Bonnet leading into the outer fenders.
 patch(4,36,12,(u,v)=>{
   const x=(u-.5)*(1.718-.115*v);
   return [x+.369,-.335-.159*v+.076*x*x+.036*Math.exp(-((Math.abs(x)-.658)**2)*281),.87+1.544*v-.17*x*x];
 });
 for(const s of [-1,1]){
   patch(3,2,16,(u,v)=>{
     const x=s*(.533+u*.011-.053*v);
     return [x+.369,-.329-.159*v+.076*x*x,.879+v*1.543-.17*x*x];
   });
   // Door roll, pillars and trim, declining toward the corner windows.
   const x=.373+s*.822;
   box(0,x,-.426,.248,.123,.362,1.109);
   box(2,x-s*.024,-.264,.234,.113,.018,1.056);
   box(8,x-s*.048,-.288,.234,.051,.0033,1.056);
   for(let j=0;j<3;j++){
     patch([0,3,2][j],3,11,(u,v)=>{
       const a=.37+s*(.873-v*.139-.024*Math.sin(v*3));
       const depth=mix(.921,.324,v);
       const w=j===0?.104:j===1?.032:.008;
       const d=j===0?0:j===1?-.066:-.083;
       return [a+s*((u-.5)*w+d),mix(-.277,.418,v),depth+.042*Math.cos(v*4)+((u-.5)*w+d)*.069];
     });
   }
 }
 box(0,.372,.437,.368,1.53,.133,.578);
 box(3,.372,.368,.594,1.588,.031,.069);
 // Layered dash profile with a padded hood above the instrument binnacle.
 const hood=x=>Math.exp(-Math.pow(x/.268,4));
 const profile=[
   [1.158,-.313,3],[1.12,-.256,0],[.907,-.248,0],[.814,-.222,0],[.752,-.215,0],
   [.708,-.216,2],[.682,-.228,0],[.68,-.258,8],[.68,-.262,0],
   [.681,-.266,2],[.683,-.279,9],[.677,-.348,2],[.677,-.355,0],[.629,-.382,0],[.654,-.656,0]
 ];
 for(let i=0;i<profile.length-1;i++){
   const [z0,y0,id]=profile[i],[z1,y1]=profile[i+1];
   patch(id,56,1,(u,v)=>{
     const x=mix(-.571,1.313,u);
     const sweep=.108*Math.pow(Math.abs(x-.371),2);
     const height=hood(x)*Math.exp(-((mix(z0,z1,v)-.81)**2)*74);
     return [x,mix(y0,y1,v)+.057*height+.051*sweep,.172*hood(x)+mix(z0,z1,v)-sweep];
   });
 }
 panel(3,0,-.287,.814,.527,.187,.173);
 panel(6,0,-.294,.788,.424,.135,.166,0,.008);
 panel(2,.424,-.284,.625,.396,.226,.153,.19,.024);
 panel(3,.424,-.284,.622,.388,.223,.153,.19,.021);
 panel(7,.424,-.284,.619,.349,.184,.153,.19,.014);
 for(let j=-2;j<=2;j++)panel(2,.42+j*.058,-.425,.566,.038,.012,.334,.19,.004);
 panel(12,.42,-.426,.563,.019,.007);
 box(3,.392,-.795,.305,.265,.433,.73);
 // Rear-view mirror and mounting block.
 box(3,.206,.214,.471,.023,.091,.022,.0,-.21);
 box(3,-.507,-.212,.556,.232,.03,.048,-.403);
 box(3,-.491,-.317,.719,.15,.196,.586);
 box(3,-.482,-.353,.689,.135,.135,.447);
 panel(3,-.534,-.218,.684,.396,.074,0,-.97);
 patch(3,1,1,(u,v)=>[-.508+.031*u,-.341+.128*v,.216+u*.44]);
 box(0,-.466,-.348,.571,.172,.151,.482);
 panel(3,.209,.143,.442,.217,.0645,-.094,.182,.015);
 panel(5,.209,.143,.436,.205,.0537,-.094,.182,.009);
 bead(8,.204,.115,.429,.002,.001,.001);
 // Outer rear-view mirror on the driver's side.
 panel(4,-.643,-.122,.584,.235,.146,.051,-.327,.041);
 panel(3,-.641,-.122,.572,.222,.128,.051,-.327,.032);
 panel(14,-.64,-.122,.565,.205,.111,.051,-.327,.027);
 return mesh();
}
function steering(material){
 const {patch,box,bead,panel,mesh}=shapes(material);
 // Flattened lower chord and a padded, stitched rim.
 function ring(id,start,end,radius,offset=0){
   patch(id,Math.max(3,Math.floor((end-start)*72)),12,(u,v)=>{
     const a=mix(start,end,u)*tau,b=tau*v;
     const r=.179+radius*Math.cos(b)+offset;
     const grip=.0067*Math.pow(Math.abs(Math.cos(a)),7);
     return [r*Math.cos(a),Math.max(-.158+r-.179,r*Math.sin(a)),(radius+grip)*Math.sin(b)];
   });
 }
 ring(10,0,1,.0205);
 ring(8,.242,.258,.0213);
 for(const sign of [-1,1]){
   box(2,sign*.115,-.013,.002,.132,.042,.031,sign*.077);
   box(3,sign*.114,-.007,-.005,.122,.041,.031,sign*.074);
   panel(2,sign*.114,-.007,-.022,.033,.008,-.1);
   for(const n of [-1,1])bead(8,sign*.094,-.008+.011*n,-.022,.002,.0016,.001);
   box(2,.038*sign,-.09,.002,.027,.126,.018,-sign*.32);
   box(3,.121*sign,.028,.04,.033,.072,.019,-sign*.116);
 }
 bead(0,0,-.006,-.011,.084,.068,.035);
 for(const s of [-1,1]){
   box(2,s*.012,-.003,-.047,.032,.006,.002,s*.56);
   box(2,s*.009,-.013,-.047,.022,.003,.002,s*.56);
 }
 return mesh();
}
function drivingHands(material,rack,wheel){
 const sleeves=[],anchor=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3(0,0,1),tangent=new T.Vector3();
 for(const side of [-1,1]){
    const hand=shapes(material),sleeve=shapes(material);
    // Palm at nine and three. Fingers curl around the rim, with a folded thumb.
    const x=side*.18;
    hand.bead(10,x,.012,-.018,.037,.056,.021);
    hand.bead(10,x+side*.025,.011,-.006,.017,.046,.022);
    hand.bead(10,x,-.021,-.041,.033,.036,.031);
    hand.bead(2,x,-.016,-.064,.018,.005,.002);
    hand.bead(10,x-side*.023,.029,-.022,.018,.034,.016);
    hand.bead(10,x-side*.031,.049,-.008,.013,.026,.016);
    for(let i=0;i<4;i++){
       const y=.046-i*.022;
       const t=x-side*.006*(i===0?1:0);
       hand.bead(10,t+side*.022,y,.002,.018,.012,.022);
       hand.bead(10,t+side*.006,y,.019,.022,.012,.011);
       hand.bead(3,t+side*.022,y,-.017,.013,.008,.007);
    }
    wheel.add(hand.mesh());
    const sections=[[0,.05,11],[.13,.062,11],[.186,.054,11],[.24,.06,11],[.42,.053,11],[.45,.056,11],
       [.49,.054,11],[.75,.045,10],[.763,.044,10],[.847,.042,10],[.874,.04,3],[.89,.04,10],[1.,.031,10]];
    for(let j=1;j<sections.length;j++){
      const [z,r]=sections[j-1],[z1,r1,id]=sections[j];
      sleeve.patch(id,14,1,(u,v)=>{
        const a=u*tau,q=mix(r,r1,v)*(1+.026*Math.cos(a*5+j));
        return [q*Math.cos(a),q*Math.sin(a),mix(z,z1,v)];
      });
    }
    const arm=sleeve.mesh();rack.add(arm);sleeves.push({arm,side});
 }
 return ()=>{
   for(const {arm,side} of sleeves){
     anchor.set(side*.265,-.179,-.474);
     end.set(side*.179,-.019,-.042).applyQuaternion(wheel.quaternion);
     arm.position.copy(anchor);
     tangent.subVectors(end,anchor);arm.scale.z=tangent.length();
     arm.quaternion.setFromUnitVectors(axis,tangent.normalize());
   }
 };
}

export function cockpit(paint,radar){
 const readout={value:new T.Vector4()},route={value:new T.Vector4()},heading={value:new T.Vector2()};
 const map=instrumentMap(radar);
 const material=instruments(paint,readout,route,heading,{value:map});
 const group=new T.Group(),rack=new T.Group(),wheel=steering(material);
 const glass=windscreen();
 group.add(rack,shell(material),glass.mesh);rack.add(wheel);
 const arms=drivingHands(material,rack,wheel);
 rack.position.set(0,-.348,.579);
 rack.rotation.x=.26;group.scale.setScalar(UNIT);
 const eye=new T.Vector3();let drawn=-1;
 function update(m,g,cam,look){
    group.visible=true;
    if(g.mapTime!==drawn){map.needsUpdate=true;drawn=g.mapTime;}
    const speed=Math.min(1,Math.abs(m.speed)/35);
    const pitch=m.pitch+m.lean*.61;
    group.rotation.set(-pitch,m.heading,m.bank+m.roll*.68,'YXZ');
    const y=(m.taxi?1.249:1.152)+.006*Math.sin(m.distance*2.63)*speed;
    group.position.set(m.x,m.y+m.ride+m.bob+m.air,m.z).add(eye.set(-.369,y,-.114).multiplyScalar(UNIT).applyQuaternion(group.quaternion));
    const nod=m.accel*.00146+m.impact*.021;
    cam.position.copy(group.position).add(eye.set(.025*m.roll,.002-.017*m.impact,-nod).multiplyScalar(UNIT).applyQuaternion(group.quaternion));
    wheel.rotation.z=-m.steer*(1.16-.415*speed);
    arms();glass.update(g.time,g.glassDry);
    heading.value.set(m.fx,m.fz);
    readout.value.set(Math.abs(m.speed)*3.6,rev(m),m.gear,g.time);
    const a=g.path?.guide;
    const dir=a?Math.atan2(a.x-m.x,a.z-m.z)-m.heading:0;
    route.value.set(Math.sin(dir),Math.cos(dir),+!!a,m.taxi?g.job?.passenger?g.job.quote:0:-1);
    const phone=Math.max(0,1.25-cam.aspect);
    cam.fov=68+speed*4+phone*13;
    cam.rotation.set(-.086+pitch-g.lift*.45,m.heading+Math.PI+look,m.bank*.73+m.roll*.47,'YXZ');
    cam.up.set(0,1,0).applyQuaternion(cam.quaternion);
 }
 return {group,update};
}
