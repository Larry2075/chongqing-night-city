import * as T from 'three';
import {routes,streetName} from './scenic-roads.js';
import {day} from './sun.js';

// Both the signal heads and the vehicle simulation use the game clock.
// Durations and street furniture are game design, not a signal survey.
const stops=[];
const clock={value:0};
const period=28;
function crossing(primary,branch,offset){
 const r=routes[primary],link=routes[branch],j=r.junctions.find(q=>q.other===link);
 function arm(road,s,other,station,phase,green){
   for(const dir of road.loop?[1]:[1,-1]){
     const k=Math.max(1.85,other.widthAt(station)*.5);
     const at=s-dir*(k+2.47);
     if(at<2.5||at>road.length-2.5)continue;
     const stop={r:road,dir,at,phase,green,name:streetName(other,station)};
     (road.signals??=[]).push(stop);stops.push(stop);
   }
 }
 arm(r,j.at,link,j.stop,offset,14);
 arm(link,j.stop,r,j.at,offset+11,8);
}
crossing('central','beiqu',9);
crossing('central','cangbai',5);
crossing('central','minzu',3);
crossing('central','xinhua',7);
crossing('datong','xinhua',12);
crossing('peninsula','minzu',1);
crossing('north','wujiang',12);
crossing('north','jianggai',9);
crossing('south','longmen',4);
crossing('south','tenglong',10);
crossing('crossing','north',0);

export function signalLimit(c,time,v){
 const {r,s,dir}=c.q;if(!r.signals)return v;
 for(const p of r.signals){
    if(p.dir!==dir)continue;
    const gap=(p.at-s)*dir-c.length;
    if(gap<-.05||gap>18)continue;
    const phase=(time+p.phase)%period;
    if(phase<p.green||phase<p.green+1.8&&gap<c.velocity*.72)continue;
    const room=Math.max(0,gap-.23);
    v=Math.min(v,Math.sqrt(4.53*room),room*2.8);
 }
 return v;
}
export function signals({box,beam,mat,put,panel,TICK}){
 const dark=mat('#222626'),grey=mat('#727d7e',{metalness:.46}),silver=mat('#acadb2');
 const verts=[],uv=[],clockData=[],indices=[];
 const white=mat('#d5d1c6',{emissive:'#9a9487',emissiveIntensity:.087});
 for(const {r,at,dir,phase,green,name} of stops){
   const s=at+1.37*dir,q=r.sample(s);
   const heading=q.heading+(dir<0?Math.PI:0),w=r.widthAt(s)*.5;
   const post=w+.34,mid=r.loop?0:w*.485;
   const pt=(u,y,d=0)=>[q.x+dir*(u*q.fz+d*q.fx),q.y+y,q.z+dir*(d*q.fz-u*q.fx)];
   const shape=(u,y,d,X,Y,Z,m)=>box(X,Y,Z,m,...pt(u,y,d),heading);
   shape(post,.204,0,.167,.35,.167,grey);
   shape(post,1.487,0,.075,2.85,.075,silver);
   shape(post,2.729,0,.103,.172,.107,grey);
   shape((post+mid-.74)*.5,2.748,0,post-mid+.78,.059,.073,grey);
   beam(pt(post,2.14),pt(mid+.18,2.747),.038,grey);
   shape(mid,2.644,-.114,1.057,.392,.172,dark);
   shape(mid,2.86,-.188,1.084,.046,.286,grey);
   for(const x of [-.49,-.169,.169,.49])shape(mid+x,2.647,-.249,.023,.287,.117,dark);
   const k=verts.length/3;
   for(const [u,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     verts.push(...pt(mid+u*.49,2.645+y*.163,-.21));uv.push(u*1.5,y*.5);clockData.push(phase,green);
   }
   indices.push(k,k+1,k+2,k,k+2,k+3);
   if(post-mid>1.34){
     const width=Math.min(post-mid-.69,1.53);
     const sign=post-width*.5-.084;
     shape(sign,2.576,-.081,width+.035,.386,.083,grey);
     panel(name,...pt(sign,2.578,-.141),width,.356,{bg:'#185a83',fg:'#f5fffd',angle:heading+Math.PI});
   }
   function line(d,u,width,depth){
     const p=r.sample(d,u);
     box(width,.007,depth,white,p.x,p.y+.041,p.z,p.heading).rotateX(-p.pitch);
   }
   line(at,r.loop?0:w*.5*dir,(r.loop?2:1)*w-.311,.132);
   if(!r.loop){
     const b=r.widthAt(s)*.5;
     for(let u=-b+.293;u<b-.15;u+=.398)line(s,u,.192,1.55);
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('phase',new T.Float32BufferAttribute(clockData,2));geo.setIndex(indices);
 const shader=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{day,time:clock},
   vertexShader:`attribute vec2 phase;uniform float time;varying vec2 v;varying float lit;
   void main(){v=uv;float t=mod(time+phase.x,28.);lit=t<phase.y?1.:t<phase.y+1.8?0.:-1.;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float day;varying vec2 v;varying float lit;
   void main(){
     float id=floor(v.x+.5),r=length(v-vec2(id,0.)),a=clamp(fwidth(r),.003,.4);
     vec3 tint=id<-.5?vec3(1.,.013,.002):id>.5?vec3(.009,1.,.26):vec3(1.,.42,.012);
     float on=step(abs(lit-id),.125);
     float lens=1.-smoothstep(.365-a,.365+a,r);
     float rim=1.-smoothstep(.406-a,.406+a,r);
     vec3 bulbs=vec3(.008+.017*rim)+tint*(.035+on*(3.74-day*.8))*(lens+.108*rim);
     gl_FragColor=vec4(bulbs,1.);}`
 });
 const heads=put(new T.Mesh(geo,shader),0,0,0);
 heads.userData.noMerge=true;heads.userData.noShadow=true;
 TICK.push((_,elapsed)=>{clock.value=elapsed*.001});
}
