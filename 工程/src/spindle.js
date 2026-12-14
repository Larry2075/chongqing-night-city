import * as T from 'three';
import {streetPaint} from './asphalt.js';
import {day,sun,gold} from './sun.js';
import {gridPosition} from './grid-position.js';
import {webAxis} from './twin-truss.js';
import {pierDrop} from './twin-plan.js';

// Two curved shells, with an open slot around a steel anchor box.
// The visible opening under the first anchor, not the top of the
// footing in the river, determines where the two shafts converge.
function skin(){
 return new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{day,sun,gold,aggregate:streetPaint.aggregateMap},
   vertexShader:`
     attribute vec2 section;
     varying vec3 pts;
     varying vec2 mark;
     void main(){
       vec4 w=modelMatrix*vec4(position,1.);
       pts=w.xyz;mark=section;
       gl_Position=projectionMatrix*viewMatrix*w;
     }`,
   fragmentShader:`
     uniform sampler2D aggregate;
     uniform vec3 sun;
     uniform float day,gold;
     varying vec3 pts;
     varying vec2 mark;
     float rule(float line,float breadth){
       float s=max(fwidth(line),.00005);
       return (1.-smoothstep(breadth-s,breadth+s,abs(line)))*(1.-smoothstep(.049,.31,s));
     }
     void main(){
       vec3 N=normalize(cross(dFdx(pts),dFdy(pts)));
       float a=abs(mark.x),b=abs(mark.y);
       vec2 uv=vec2(dot(pts.xz,vec2(.691,.362)),pts.y);
       vec2 pore=texture2D(aggregate,uv*vec2(.41,.36)).rg-.5;
       float leak=texture2D(aggregate,uv*vec2(.418,.016)).r;
       float face=smoothstep(.64,.915,b);
       float groove=rule(b-.461,.028)*smoothstep(.77,.93,a);
       float seam=rule(fract(pts.y*.988+.5)-.5,.0038);
       float jointMask=rule(a-.513,.008)*face;
       float rim=rule(a-.76,.041)*face;
       float warm=clamp(dot(sun,N),0.,1.);
       float mottling=1.+.18*pore.r+.117*pore.g-.201*smoothstep(.635,.84,leak);
       vec3 stone=vec3(.618,.567,.505)*mottling;
       stone*=1.-.26*seam-.57*groove-.12*jointMask;
       stone*=.62+.38*smoothstep(-1.,-.63,mark.x);
       float edge=pow(1.-clamp(dot(N,normalize(cameraPosition-pts)),0.,1.),4.);
       vec3 lit=stone*(vec3(.693,.787,.875)+vec3(.435,.388,.29)*warm)+.042*edge;
       lit*=mix(vec3(1.),vec3(1.142,1.,.854),gold);
       vec3 night=stone*vec3(.143,.167,.214)+vec3(.896,.421,.118)*(.285+.414*rim+.548*groove+.23*edge)*stone;
       gl_FragColor=vec4(mix(night,lit,day),1.);
     }`
 });
}

function mantle({height,half},t){
 const outside=half+1.063-half*(.208*t+.792*t**1.392);
 const inside=.437+(half-1.467)*Math.max(0,1-(t/.638)**1.714)**.896;
 return {y:-.051+(height+.051)*t,w:(inside+outside)*.5,r:(outside-inside)*.5,d:2.049-1.041*t*t};
}
const shape=[[1,0],[.992,.386],[.963,.671],[.903,.854],[.796,.936],[.582,.981],[0,1],
 [-.582,.981],[-.796,.936],[-.903,.854],[-.963,.671],[-.992,.386],[-1,0],[-.992,-.386],
 [-.963,-.671],[-.903,-.854],[-.796,-.936],[-.582,-.981],[0,-1],[.582,-.981],[.796,-.936],[.903,-.854],[.963,-.671],[.992,-.386]];
function casting(plan){
 const pos=[],mark=[],ix=[],n=shape.length;
 for(const side of [-1,1]){
   const count=31;
   for(let i=0;i<=count;i++){
     const t=i<=20?.638*i/20:.638+.362*(i-20)/(count-20);
     const {w,r,d,y}=mantle(plan,t),base=pos.length/3;
     for(let j=0;j<n;j++){
       const [u,v]=shape[j];
       pos.push(v*d,y,side*(w+u*r));mark.push(Math.round(u*127),Math.round(v*127));
       const l=base+j,h=base+(j+1)%n;
       if(i)ix.push(l-n,l,h-n,h-n,l,h);
       if((!i||i===count)&&j>0&&j<n-1)ix.push(base,l,h);
     }
   }
 }
 const g=new T.BufferGeometry();
 const {center,scale}=gridPosition(g,pos,1280);
 g.setIndex(ix);g.setAttribute('section',new T.Int8BufferAttribute(mark,2,true));
 return {g,center,scale};
}

export function spindles(kit,shop,plan,title){
 const {beam,box,civil,panel,put}=kit;
 const {steel,plate,zinc,copper,lamp,filament,vermilion,red,ruby,seal}=shop;
 const {deck,height,half,ax,az,towers,pairs}=plan;
 const {g,center,scale}=casting(plan),finish=skin(),yaw=Math.atan2(-az,ax),a=Math.atan2(ax,az);
 for(const {x,z} of towers){
   const at=(o,h,d=0)=>[x-az*o+ax*d,deck+h,z+ax*o+az*d];
   const B=(o,h,t,w,H,d,m)=>box(d,H,w,m,...at(o,h,t),yaw);
   const obj=put(new T.Mesh(g,finish),...at(center[2],center[1],center[0]),0,yaw);
   obj.scale.setScalar(scale);obj.userData.noMerge=true;obj.name=title+' · 曲面塔柱';
   const seat=deck-pierDrop;
   for(const side of [-1,1]){
     const w=side*half,[u,,v]=at(w,0);
     const lo=civil.column(u,v,a,deck+.026,2.19,4.12,2.15,4.14,true);
     const base=Math.max(civil.soil(u,v)+.741,Math.min(1.66,lo+2.461));
     // The two inward corbels carry the truss bearings. No solid
     // horizontal block across the two shafts below the rail level.
     const offset=side*(half-.897),[p,,q]=at(offset,0);
     civil.section(p,q,a,seat-2.448,seat-.438,.93,3.731,3.483,4.197,5);
     civil.section(p,q,a,seat-.51,seat-.254,3.579,4.169,3.533,4.326,1);
     civil.section(p,q,a,seat-.335,seat-.275,3.607,4.399,3.607,4.399,3);
     const [cx,,cz]=at(side*webAxis,0);
     civil.bearing(cx,cz,a,seat,.973,2.305,.279);
     for(const f of [-1,1]){
       const R=(h,o=0)=>at(w+o,h-deck,f*(2.045-.038*Math.min(1,(h-base)/11)));
       beam(R(base),R(deck),.076,filament);
       for(let k=base;k<seat-1.2;k+=1.714)beam(R(k,-.643),R(k,.643),.037,steel);
       B(w,-.546,f*2.069,1.403,.082,.084,zinc);
       B(w,-.465,f*2.097,1.162,.061,.071,lamp);
     }
     // Visible cover strips run past the curve into the two tips.
     const edge=(t,l=1,v=0)=>{
       const {w,r,d,y}=mantle(plan,t);
       return at(side*(w+r*l),y,v*d);
     };
     for(let i=0;i<22;i++){
       const t=i/22,b=(i+1)/22;
       beam(edge(t,1.003),edge(b,1.003),.046,filament);
       for(const f of [-1,1]){
         beam(edge(t,.775,f*.957),edge(b,.775,f*.957),.066,filament);
         beam(edge(t,-.774,f*.952),edge(b,-.774,f*.952),.074,plate);
       }
     }
     // Individual outward-facing letters. A small shoe at each lift
     // keeps the name-plates tangent to the changing cross section.
     for(let j=0;j<title.length;j++){
       const t=.309-1.079*j/height;
       box(1.106,1.066,.204,plate,...edge(t,1.074),yaw);
       panel(title[j],...edge(t,1.205),1.037,1.008,{bg:'#623935',fg:'#ffe2a9',angle:yaw+(side<0?Math.PI:0)});
     }
     const tip=mantle(plan,1);
     B(side*tip.w,height-.075,0,tip.r*2.034,.188,tip.d*1.976,zinc);
     B(side*tip.w,height+.021,0,tip.r*1.898,.071,tip.d*1.814,filament);
     B(side*tip.w,height+.322,0,.089,.603,.089,steel);
     B(side*tip.w,height+.648,0,.169,.123,.169,ruby);
   }
   // Open-ended saddle, one guide pipe per stay, with a maintenance
   // platform and illuminated lip under the anchor box.
   const start=pairs[0].rise-.894,end=pairs.at(-1).rise+.619;
   B(0,(start+end)*.5,0,1.227,end-start,1.75,plate);
   for(const f of [-1,1]){
     B(0,(start+end)*.5,f*.913,.876,end-start,.09,seal);
     B(0,start,f*1.29,1.989,.19,1.764,steel);
     B(0,start,f*2.181,1.985,.086,.071,filament);
     for(let i=-2;i<=2;i++)B(i*.458,start+.252,f*2.094,.037,.43,.036,zinc);
     B(0,start+.452,f*2.094,1.871,.044,.041,zinc);
     for(const {rise,d} of pairs){
       const slope=Math.atan2(rise-.276,d*plan.ds*plan.stretch);
       const neck=(l,u=0)=>at(u,rise-Math.sin(slope)*l,f*Math.cos(slope)*l);
       const reach=1.021/Math.cos(slope);
       B(0,rise-.367,f*.921,.979,.127,.246,copper);
       for(const u of [-.265,.265])beam(neck(reach-.439,u),neck(reach+.29,u),.098,steel);
       beam(neck(reach-.611),neck(reach+.469),.378,red);
       beam(neck(reach+.448),neck(reach+.521),.411,copper);
       beam(neck(reach+.505),neck(reach+1.062),.258,vermilion);
       beam(neck(reach+1.056),neck(reach+1.116),.268,zinc);
     }
   }
 }
}
