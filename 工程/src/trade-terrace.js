import * as T from 'three';
import {gridPosition} from './grid-position.js';
import {sunlight} from './sun.js';
import {seats} from './quay.js';
import {trade,deck,tip,starlight,rooftopSeat} from './trade-plan.js';

const {xy,rect,point:p,yaw:a}=trade,signs=[-1,1];
const at=(x,h,v)=>p(x,v,deck+h);

function terrace({district,put},outline){
 const g=new T.BufferGeometry(),points=[],uv=[],index=[];
 for(const q of outline){
    const [x,z]=q;
    points.push(x,deck,z);uv.push(...trade.local(q).map(x=>Math.round(x*1024)));
 }
 const v2=outline.map(q=>new T.Vector2(...q));
 for(const t of T.ShapeUtils.triangulateShape(v2,[]))index.push(...t);
 const {center,scale}=gridPosition(g,points,1024);
 g.setAttribute('coord',new T.Int16BufferAttribute(uv,2));g.setIndex(index);
 const surface=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...sunlight},vertexShader:`
   attribute vec2 coord;
   varying vec2 plan;varying vec3 pos;
   void main(){
     vec4 W=modelMatrix*vec4(position,1.);
     plan=coord/1024.;pos=W.xyz;
     gl_Position=projectionMatrix*viewMatrix*W;
   }`,fragmentShader:`
    uniform float day;uniform vec3 sun;
    varying vec2 plan;varying vec3 pos;
    float edge(float d,float w){
       float aa=max(fwidth(d),.001);
       return clamp(.5+(w-abs(d))/aa,0.,min(1.,w*2./aa));
    }
    float id(float f){return fract(41.581*fract(.1193*f)*fract(8.14*f+.38));}
    void main(){
       vec2 q=plan+vec2(.05,6.173);
       float r=length(q),phi=atan(q.y,q.x);
       float w=fract((phi/6.28318+.5)*60.);
       float band=edge(r-3.546,.063)+edge(r-3.779,.022)+edge(r-3.272,.016);
       float tick=edge(w-.5,.039)*step(3.38,r)*step(r,3.76);
       vec3 L=normalize(cameraPosition-pos);
       vec2 tiles=vec2(plan.x*2.217,plan.y*1.267);
       float seed=id(dot(floor(tiles),vec2(2.75,1.32)));
       float joint=max(edge(fract(tiles.x+.5)-.5,.006),edge(fract(tiles.y+.5)-.5,.007));
       float silver=pow(max(0.,dot(L,reflect(-sun,vec3(0.,1.,0.)))),38.);
       float grit=id(dot(floor(plan*128.),vec2(31.72,19.152)));
       vec3 base=mix(vec3(.159,.181,.215),vec3(.372,.326,.311),seed)*(.813+grit*.131);
       base*=1.-joint*.62;
       if(r<3.416)base=mix(vec3(.282,.246,.198),vec3(.471,.273,.129),.42+.32*cos(8.*r+.7*phi))*(.914+.086*seed-joint*.283);
       vec3 light=mix(vec3(.066,.428,.806),vec3(.918,.103,.309),.5+.5*cos(phi*3.2+.22));
       vec3 night=base*vec3(.184,.243,.314)+light*(.039+.187/(1.+13.*abs(r-3.62)));
       vec3 c=mix(night,base*vec3(.92,.936,.99)+silver*.17,day);
       c=mix(c,mix(light*1.77,vec3(.701,.58,.304),day),min(1.,band+tick));
       gl_FragColor=vec4(c,1.);
    }`});
 const obj=put(new T.Mesh(g,surface),...center);obj.scale.setScalar(scale);
 obj.userData.noMerge=true;obj.name='世贸 · 天台 131';
 district.terrain(outline,deck,false,true);
 district.polygon([outline],deck-.23,deck-.074);
}
function perimeter({district,box},m,outline){
 function rail(q,d){
    const [x,z]=q,[X,Z]=d,L=Math.hypot(x-X,z-Z),angle=Math.atan2(z-Z,X-x);
    const dx=(X-x)/L,dz=(Z-z)/L;
    const at=(f,y,t)=>[x+dx*f-dz*t,deck+y,z+dz*f+dx*t];
    const line=(y,t,b,h,c)=>box(L+.01,h,b,c,...at(L/2,y,t),angle);
    const post=(j,w,h,t,c)=>box(w,h,w,c,...at(j,h/2,t),angle);
    const n=Math.ceil(L/.759);
    line(-.137,0,.235,.307,m.shadow);
    line(.034,0,.149,.088,m.shadow);
    line(.079,0,.114,.027,m.icy);
    line(.411,0,.041,.029,m.metal);
    line(.385,0,.041,.016,m.dark);
    for(let j=0;j<=n;j++){
       const v=L*j/n;
       post(v,.029,.407,0,m.metal);
       if(j%4===0)post(v,.016,.413,.035,m.pink);
    }
    for(const t of [.155,.232,.298])line(t,0,.016,.012,m.dark);
    const ring=[[0,-.071],[L,-.071],[L,.07],[0,.07]].map(([u,v])=>[x+dx*u-dz*v,z+dz*u+dx*v]);
    district.polygon([ring],deck-.193,deck+.443);
 }
 for(let i=0;i<outline.length;i++){
    const q=outline[i],d=outline[(i+1)%outline.length];
    if(Math.abs(trade.local(q)[1])+Math.abs(trade.local(d)[1])<.001){
       for(const t of [q,d])rail(t,xy(Math.sign(trade.local(t)[0])*.728,0));
    }else rail(q,d);
 }
}
export function roof(kit,m,body){
 const {district,box,panel,beam}=kit,r=body.rings[0];
 terrace(kit,r);perimeter(kit,m,r);
 for(const q of starlight){
   const seat=rooftopSeat(q),{x,z,yaw}=seat,c=Math.cos(yaw),s=Math.sin(yaw);
   const bar=(u,h,v,w,t,d,m)=>box(w,t,d,m,x+u*c+v*s,deck+h,z-u*s+v*c,yaw);
   for(let j=0;j<6;j++)bar(0,.161,.087-j*.041,1.13,.044,.037,m.bronze);
   for(const sign of signs){
      bar(sign*.451,.076,0,.079,.156,.22,m.dark);
      bar(sign*.451,.222,-.106,.037,.279,.043,m.shadow);
   }
   for(let j=0;j<3;j++)bar(0,.216+j*.062,-.101,1.11,.046,.034,m.gold);
   bar(0,.058,.107,.859,.024,.031,m.amber);
   const ring=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>[x+u*c*.551+v*s*.12,z-u*s*.551+v*c*.12]);
   district.polygon([ring],deck-.06,deck+.381);
   seats.push(seat);
 }
 // Service room, slatted canopy, lit sign and a triangulated mast. Its
 // silhouette is a visual approximation within the published total height.
 const bar=(x,h,v,w,t,d,c)=>box(w,t,d,c,...at(x,h,v),a);
 const v=-12.323,lo=1.389,room=rect(-.326,v,4.702,2.516);
 bar(-.326,lo*.5,v,4.694,lo,2.513,m.black);
 district.polygon([room],deck-.097,deck+lo);
 for(let i=0;i<15;i++){
   bar(-2.551+i*.318,.629,v+1.259,.049,1.26,.121,m.gold);
 }
 for(const s of signs){
    const x=-.326+s*2.361;
    bar(x,lo*.5,v,.174,lo,2.471,m.shadow);
    bar(x,lo*.5,v+1.231,.083,lo,.129,m.pink);
    bar(x,lo*.5,v+2.392,.097,lo,.148,m.shadow);
    district.polygon([rect(x,v+2.392,.157,.193)],deck-.034,deck+lo);
 }
 bar(-.326,lo+.043,v+.697,5.103,.139,4.252,m.dark);
 for(let j=0;j<11;j++)bar(-.326,lo-.041,v+1.408+j*.122,4.673,.056,.043,j%3?m.gold:m.pearl);
 bar(-.326,lo+.014,v+2.809,5.136,.077,.081,m.pink);
 bar(-.326,.644,v+1.429,3.326,.837,.121,m.bronze);
 panel('天 台　1 3 1',...at(-.326,.629,v+1.501),3.227,.744,{angle:a,bg:'#102739',fg:'#ffceb7',subtitle:'CHONGQING     /     262 M'});
 const center=-.982,h=tip-deck-.091;
 bar(center,1.571,v,1.572,.347,1.293,m.metal);
 function mast(i,k){
    const t=i*2*Math.PI/3,r=.497-.038*k;
    return at(center+r*Math.cos(t),1.657+k*.524,v+r*Math.sin(t));
 }
 for(let i=0;i<3;i++)for(let j=0;j<8;j++){
    beam(mast(i,j),mast(i,j+1),.047,m.metal);
    beam(mast(i,j),mast(i+1,j),.036,m.shadow);
    beam(mast(i,j),mast(i+1,j+1),.022,j%2?m.icy:m.metal);
 }
 bar(center,5.816,v,.606,.104,.604,m.metal);
 bar(center,(h+5.8)*.5,v,.085,h-5.8,.088,m.metal);
 bar(center,h,v,.147,.181,.153,m.pink);
}
