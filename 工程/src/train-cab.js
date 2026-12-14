import * as T from 'three';
import {clamp} from './ground.js';

// Cab coordinates match the carriage hull. Components, instruments and
// interior lights are only allocated on the first playable train trip.
const metal='#99acb1',slate='#435058',rubber='#16212b',ivory='#ede9d8',trim='#263640',
      coal='#0c1218',line='#f7f6ed',azure='#187697',yellow='#efab39',knob='#68787a';
function interior(){
 const pieces=[],colors=[],M=new T.Matrix4(),q=new T.Quaternion(),rot=new T.Euler(),v=new T.Vector3(),size=new T.Vector3();
 const B=(x,y,z,w,h,d,c,tilt=0,bank=0,turn=0)=>{
   q.setFromEuler(rot.set(bank,turn,tilt,'ZXY'));
   pieces.push(M.compose(v.set(x,y,z),q,size.set(w,h,d)).clone());colors.push(c);
 };
 const finish=()=>{
   const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),pieces.length);
   const c=new T.Color();
   for(let i=0;i<pieces.length;i++){mesh.setMatrixAt(i,pieces[i]);mesh.setColorAt(i,c.set(colors[i]));}
   mesh.frustumCulled=false;mesh.name='车内设施';return mesh;
 };
 return {B,finish};
}
function dashboard(){
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=88;
 const c=canvas.getContext('2d',{alpha:false});
 const tex=new T.CanvasTexture(canvas);
 tex.repeat.x=-1;tex.offset.x=1;tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 const mesh=new T.Mesh(new T.PlaneGeometry(.659,.132),new T.MeshBasicMaterial({map:tex}));
 mesh.rotation.set(0,-Math.PI*.5,-.503,'ZYX');
 mesh.position.set(3.007,.844,0);
 let shown;
 const text=(x,y,font,value,paint='#d1edf6')=>{
   c.font=font;c.fillStyle=paint;c.fillText(value,x,y);
 };
 const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 function update(a){
   const d=Math.ceil(a.range),tag=(a.atStation?'泊':a.end?'停':a.brake?'闸':a.speed?'行':'候')+a.kph+' '+d+a.index;
   if(shown===tag)return;
   shown=tag;
   fill(0,0,384,88,'#101619');
   const white='#e0edf1',cyan='#7eead8',gold='#ffa943',fg=a.brake?gold:cyan;
   for(const x of [0,135,270]){
     fill(x,0,114,88,'#1d323f');fill(x+2,3,110,15,'#325162');
     fill(x+2,19,110,65,'#111c28');
   }
   text(6,14,'bold 10px sans-serif',a.site.zone+'   |   重庆轨道',white);
   text(6,44,'600 16px sans-serif',a.atStation?'溉澜溪':a.to.replace('方向',''),white);
   text(6,63,'bold 11px sans-serif','区间余程',cyan);
   text(60,63,'bold 12px monospace',d+' m',white);
   fill(5,71,103,5,'#3c4b52');fill(5,71,103*a.run/(a.run+d||1),5,cyan);
   text(140,14,'bold 10px sans-serif','速度    /    km·h⁻¹',white);
   c.beginPath();c.arc(192,70,43,Math.PI,Math.PI*2);c.strokeStyle='#58646a';c.lineWidth=4;c.stroke();
   c.beginPath();c.arc(192,70,43,Math.PI,Math.PI*(1+a.kph/a.cap));c.strokeStyle=cyan;c.stroke();
   c.textAlign='center';text(192,66,'bold 29px monospace',a.kph,white);c.textAlign='left';
   fill(175,72,34,10,'#234641');text(180,80,'bold 9px monospace',a.brake?'BRK':'MAN',cyan);
   text(275,14,'bold 10px sans-serif','列车监控    /    06',white);
   text(276,39,'bold 14px sans-serif',a.brake?'减速':a.kph?'运行':'待发',fg);
   text(327,39,'bold 12px sans-serif',a.opening>.01?'门开':'门闭',a.opening>.01?gold:white);
   for(let i=0;i<6;i++){
      fill(277+i*16.8,49,14.4,13,cyan);fill(278+i*16.8,50,12.4,11,'#153432');
      text(281+i*16.8,59,'bold 10px monospace',i+1,cyan);
      fill(277+i*16.8,65,14.4,5,a.opening>.01?gold:cyan);
   }
   tex.needsUpdate=true;
 }
 return {mesh,update};
}
function locomotive(){
 const {B,finish}=interior(),panel=dashboard(),root=new T.Group();
 B(2.748,.452,0,1.088,.071,.911,slate);
 B(2.716,1.271,0,1.008,.086,.861,ivory);
 B(2.213,.86,0,.074,.814,.906,slate);
 B(2.218,.864,0,.079,.717,.332,rubber);
 B(2.238,1.015,0,.059,.27,.24,metal);
 B(3.193,.655,0,.152,.272,.929,trim);
 B(3.167,1.214,0,.118,.082,.915,trim,-.143);
 B(3.174,1.182,0,.032,.023,.891,rubber,-.143);
 B(3.271,.967,.051,.038,.482,.022,trim,.269);
 B(3.248,.81,-.165,.019,.008,.403,coal,.21,.19);
 B(3.226,.819,-.195,.018,.009,.246,rubber,.204,-.505);
 for(const side of [-1,1]){
   const s=side;
   B(3.157,.97,.435*s,.137,.581,.049,slate,.249);
   B(3.143,.997,.413*s,.055,.551,.014,coal,.265);
   B(2.712,1.179,.45*s,.896,.133,.072,metal);
   B(2.596,.99,.46*s,.049,.466,.045,rubber);
   B(2.441,.845,.45*s,.248,.748,.064,ivory);
   B(2.833,.693,.443*s,.69,.244,.078,knob);
   B(2.836,.795,.439*s,.711,.052,.08,rubber);
   B(2.867,1.217,.268*s,.48,.014,.049,line);
   B(2.848,1.209,.32*s,.461,.02,.014,metal);
   B(2.922,1.196,.217*s,.308,.013,.329,slate,0,.114*s);
   B(2.932,1.184,.217*s,.31,.009,.325,rubber,0,.114*s);
   B(2.874,.783,.384*s,.335,.053,.111,rubber);
   B(2.894,.818,.387*s,.187,.024,.094,metal);
   B(2.882,.837,.387*s,.114,.012,.017,coal);
   for(let i=0;i<4;i++)B(2.827+.034*i,.832,.416*s,.003,.008,.012,coal);
   B(2.897,.871,.385*s,.015,.077,.015,rubber,-.317*s);
   B(2.909,.902,.385*s,.052,.036,.079,s===1?coal:slate);
   B(2.909,.903,.341*s,.038,.026,.011,s===1?yellow:metal);
 }
 B(2.994,.612,0,.297,.335,.751,trim);
 B(3.051,.818,0,.082,.196,.712,coal,-.503);
 B(3.107,.881,0,.086,.065,.767,trim,-.243);
 B(3.086,.921,0,.064,.014,.771,rubber);
 B(2.842,.766,0,.243,.066,.737,slate,.052);
 B(2.741,.738,0,.031,.061,.743,rubber);
 for(const s of [-1,1]){
   B(3.035,.833,s*.116,.034,.193,.035,rubber,-.503);
   for(let j=0;j<8;j++)B(3.005+.009*j,.774+.015*j,s*.117,.021,.008,.017,j%4===2?yellow:knob,-.503);
 }
 for(let j=-7;j<8;j++){
   B(2.853,.802,j*.042,.041,.017,.033,rubber);
   B(2.852,.814,j*.042,.03,.01,.026,j===-7?'#de3a29':j===-6?yellow:j>4?'#5ce8b7':knob);
   for(const y of [-.006,0,.006])B(2.852+y,.8194,j*.042,.002,.002,.013+(j%3)*.002,ivory);
   B(2.896,.809,j*.042,.006,.011,.017,j%3===1?yellow:metal);
 }
 for(let i=-2;i<=2;i++)B(2.793,.803,i*.04,.023,.013,.029,metal);
 root.add(finish(),panel.mesh);
 return {root,update:panel.update};
}

function saloon(){
 const {B,finish}=interior();
 B(0,.39,0,6.49,.075,.948,knob);
 B(0,1.246,0,6.493,.069,.893,ivory);
 for(const s of [-1,1]){
   B(s*3.214,.815,0,.088,.838,.911,ivory);
   B(s*3.146,.811,0,.071,.779,.482,rubber);
   B(s*3.107,.814,0,.032,.744,.419,metal);
   B(s*3.091,.91,0,.036,.393,.307,trim);
   B(0,1.129,s*.441,6.37,.207,.073,ivory);
   B(0,.563,s*.46,6.37,.284,.032,ivory);
   B(0,1.197,s*.224,6.194,.029,.098,line);
   B(0,1.176,s*.298,6.191,.04,.035,metal);
   B(0,1.054,s*.269,6.191,.016,.018,yellow);
   B(0,1.098,s*.405,6.318,.034,.012,azure);
   B(0,1.144,s*.394,6.318,.011,.025,rubber);
   for(let i=-2;i<3;i++){
     const x=i*1.5;
     const w=i===-2||i===2?.429:.895;
     B(x,.519,s*.391,w,.144,.128,metal);
     B(x,.579,s*.391,w+.003,.031,.153,azure);
     B(x,.649,s*.44,w,.134,.034,azure,0,.172*s);
     B(x,1.001,s*.424,w,.028,.039,rubber);
     B(x,.718,s*.424,w,.023,.039,rubber);
     for(const j of [-1,1]){
       const u=x+j*w*.5;
       B(u,.884,s*.44,.033,.41,.05,rubber);
       B(u,.831,s*.311,.011,.489,.011,yellow);
       B(u,.628,s*.377,.014,.048,.139,metal);
     }
   }
   for(let i=-10;i<=10;i++){
     B(i*.284,.997,.269*s,.012,.125,.012,trim);
     B(i*.284,.939,.269*s,.068,.012,.014,yellow);
     for(const k of [-1,1])B(i*.284+k*.019,.968,.269*s,.009,.061,.012,yellow,.397*k);
   }
   for(let i=-2;i<2;i++){
     const x=.75+1.5*i;
     B(x,.816,s*.445,.509,.785,.029,metal);
     B(x,.915,s*.424,.427,.286,.031,trim);
     B(x,.977,s*.407,.401,.029,.012,line);
     B(x,.812,s*.401,.012,.747,.024,rubber);
     B(x,1.141,s*.423,.644,.091,.063,line);
     B(x,1.144,s*.387,.542,.014,.015,'#d44130');
     for(let j=-3;j<=3;j++)B(x+j*.068,1.144,s*.379,.015,.026,.016,rubber);
   }
 }
 return finish();
}
export function conductor(mount){
 const cab=locomotive();
 cab.root.name='司机室';mount(cab.root);
 let car;
 function hide(){cab.root.visible=false;if(car)car.visible=false;}
 const Y=new T.Vector3(0,1,0),q=new T.Quaternion(),e=new T.Euler(),step={p:[0,0,0]};
 function draw(camera,a,p,g){
   hide();
   const pitch=p.pitch,phone=clamp(1.38-camera.aspect,0,1),shake=Math.min(1,a.speed*.074);
   const jolt=shake*(.00172*Math.sin(a.run*1.34)+.0017*Math.sin(a.run*.346));
   const yaw=a.heading-Math.PI*.5;
   if(g.view!==2){
     const on=g.view===1;
     const room=on?(car??=saloon()):cab.root;
     if(on&&!car.parent)mount(car);
     room.visible=true;room.position.set(p.x,p.y,p.z);
     room.rotation.set(0,yaw,a.pitch,'YXZ');
     if(!on)cab.update(a);
     camera.position.set(on?.063:2.534,on?.931:1.031+jolt,on?-.148:-.067);
     camera.position.applyQuaternion(room.quaternion).add(room.position);
     const delta=p.yaw+(on?Math.PI+.449:-Math.PI*.5);
     q.setFromEuler(e.set((on?-.064:-.145)+pitch,delta,jolt*.61,'YXZ'));
     camera.quaternion.copy(room.quaternion).multiply(q);
     camera.fov=(on?70:57)+phone*13;
   }else{
     const {p:w,yaw:r}=a.route.path.sample(a.s+6.179,step);
     const off=clamp(.823+p.yaw*.377,-.237,1.272);
     const h=clamp(1.043+pitch,.335,1.488);
     camera.position.set(w[0]-Math.sin(r)*off,w[1]+h,w[2]-Math.cos(r)*off);
     camera.lookAt(p.x+2.284*Math.sin(a.heading),p.y+.774+a.pitch*2.284,p.z+2.284*Math.cos(a.heading));
     camera.fov=42+phone*18;
   }
   camera.up.copy(Y).applyQuaternion(camera.quaternion);
   camera.updateProjectionMatrix();return camera;
 }
 return {draw,hide};
}
