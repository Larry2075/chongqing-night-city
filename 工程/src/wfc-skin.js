import * as T from 'three';
import {glazing} from './glazing.js';
import {sunlight} from './sun.js';
import {gridPosition} from './grid-position.js';
import {turn,at,grade,crown,viewLevel} from './wfc-plan.js';

// Each chamfer starts on a corner of the lower square and resolves into
// a pair of folded faces at the crown. U is measured in curtain wall bays.
function skin(window){
 const m=new T.ShaderMaterial({uniforms:{...sunlight},side:T.DoubleSide,transparent:window,depthWrite:!window,
   defines:window?{SKY_ROOM:1}:{},
   vertexShader:`
    varying vec3 world;
    varying vec2 st;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      st=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,fragmentShader:`
    ${glazing}
    varying vec3 world;
    varying vec2 st;
    float bar(float x,float w,float d){
       float f=abs(fract(x+.5)-.5);
       float a=clamp(.5+(w-f)/max(.0001,d),0.,min(1.,2.*w/max(.0001,d)));
       return mix(a,2.*w,smoothstep(.63,1.17,d));
    }
    void main(){
       vec3 n=normalize(cross(dFdx(world),dFdy(world)));
       vec3 v=normalize(cameraPosition-world);
       n*=sign(dot(v,n));
       float r=(world.y-${grade})/${crown-grade};
       vec2 fw=fwidth(st),id=floor(st),q=fract(st);
       float seed=towerHash(dot(id,vec2(15.085,3.761)));
       float den=1.-smoothstep(.53,1.7,max(fw.x,fw.y));
       vec3 c=vec3(.0058,.015,.029);
       if(day>.5)c=glazing(v,n,32.57,.45+(seed-.5)*.56,r,fw.x)*vec3(.733,.924,.98);
       #ifdef SKY_ROOM
         float fres=pow(1.-clamp(abs(dot(v,n)),0.,1.),3.);
         c+=vec3(.14,.096,.056)*fres;
         gl_FragColor=vec4(c,.049+.194*fres);
       #else
         float edge=bar(st.x,.034,fw.x);
         float blade=bar(st.x*.25,.015,fw.x*.25);
         float transom=bar(st.y,.026,fw.y);
         float slab=bar(st.y+.106,.13,fw.y);
         float service=step(.956,r)+step(.972,fract((st.y+1.)/18.));
         float mech=clamp(service,0.,1.);
         float room=towerHash(floor(id.x*.25)*9.328+id.y);
         float occ=step(.548,.297*seed+.484*room+.219*towerHash(id.y*23.9));
         float blind=smoothstep(.03,.102,q.y)*(1.-smoothstep(.81,.84,q.y));
         float lamp=occ*mix(.671,blind,den)*(.15+.85*seed);
         lamp*=1.-.981*smoothstep(.0,.01,r-.898);
         vec3 lit=mix(vec3(1.04,.646,.32),vec3(.615,.79,1.),step(.528,room));
         c*=.82+.153*seed+.152*step(.5,q.x)*den;
         c+=lit*lamp*(1.-mech)*mix(.261,.033,day);
         c*=1.-.364*slab;
         vec3 alloy=mix(vec3(.083,.108,.139),vec3(.513,.59,.596),day);
         alloy*=.588+.42*max(.0,dot(n,sun));
         c=mix(c,alloy*(.62+.251*seed),mech*(.627+.36*bar(st.y*9.,.16,fw.y*9.)));
         c=mix(c,alloy*.72,transom*.75);
         c=mix(c,alloy,max(edge,blade));
         float lite=mix(.195,.746,smoothstep(.13,.964,r));
         float wash=pow(.5+.5*cos(15.*r+st.x*.207),3.);
         vec3 bronze=mix(vec3(.787,.449,.183),vec3(.19,.519,.93),smoothstep(.73,.96,r));
         float led=bar(st.x*.125,.009,fw.x*.125);
         c+=bronze*(.6+wash*.67)*lite*(blade*.524+led*1.313+edge*.225)*(1.-day);
         c+=vec3(.316,.508,.72)*smoothstep(.939,.97,r)*(1.-day)*(.126+blade*.47);
         gl_FragColor=vec4(c,1.);
       #endif
    }`});
 m.forceSinglePass=true;
 return m;
}
export const extent=8.128,straight=5.12,head=2.165;
function ribbon(){
 const xyz=[],st=[],faces=[];
 return {
   quad(a,b,c,d,i,width,j=i,end=width){
     const n=xyz.length/3;
     for(const [p,k] of [[a,i],[b,i+width],[c,j+end],[d,j]]){
        xyz.push(...p);
        st.push(k,(p[1]-grade-2.061)*71.42/(viewLevel-grade-2.061));
     }
     faces.push(n,n+1,n+2,n,n+2,n+3);
   },
   mount(put,clear){
     const g=new T.BufferGeometry();
     const {center,scale}=gridPosition(g,xyz,512);
     g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(faces);
     const m=put(new T.Mesh(g,skin(clear)),...center);
     m.scale.setScalar(scale);m.userData.noMerge=true;
     if(clear)m.castShadow=false;
   }
 };
}
// The lower rise uses the measured faces even where they deviate a
// little from a true square. All eight upper facets share one edge table.
export function cladding({put,beam},ring,{pearl,steel,shine}){
 const panes=ribbon(),glass=ribbon();
 const corners=[ring[3],ring[5],ring[0],ring[2]];
 const base=grade+2.053,fold=grade+56.3;
 const layer=(y,d,r,mid=0,peak=0)=>Array.from({length:4},(_,i)=>{
   const point=(u,y,v)=>{const [a,b]=turn(i,u,v);return at(a,y,b);};
   return [point(-d,y,r),point(0,y+peak,r+mid),point(d,y,r)];
 });
 const square=y=>corners.map(([x,z],i)=>{
   const [a,b]=corners[(i+1)%4];
   return [[x,y,z],[(a+x)*.5,y,(b+z)*.5],[a,y,b]];
 });
 const rings=[
    square(base),square(fold),
    layer(viewLevel-16.75,6.81,8.214,.07),
    layer(viewLevel-.209,straight,extent,0),
    layer(viewLevel+head,straight,extent),
    layer(crown-.785,4.45,7.76,.17,.731)
 ];
 const uv=[[0,16,32],[0,16,32],[3,16,29],[6,16,26],[6,16,26],[7,16,25]];
 const rim=(a,b,t,m)=>beam(a,b,t,m);
 for(let i=0;i<4;i++){
   function edge(layer,k){return layer[(i+(k===3))%4][k%3];}
   for(let j=1;j<rings.length;j++){
     const a=rings[j-1],b=rings[j],sx=uv[j-1],ex=uv[j];
     const line=(table,k)=>32*i+(k===3?32+table[0]:table[k]);
     for(let k=0;k<3;k++){
       if(j===1&&k===2)continue;
       const p=edge(a,k),q=edge(a,k+1),r=edge(b,k+1),s=edge(b,k);
       (j===4?glass:panes).quad(p,q,r,s,line(sx,k),line(sx,k+1)-line(sx,k),line(ex,k),line(ex,k+1)-line(ex,k));
       if(k!==1||j===5)rim(p,s,j===4?.079:.119,j===4?steel:j>=3?pearl:shine);
       if(j>=3)rim(s,r,j===4?.126:.086,pearl);
       if(j===1||j===2||j===3){
         for(let h=1;h<4;h++){
           const t=h/4;
           const between=(m,n)=>m.map((x,k)=>x+(n[k]-x)*t);
           rim(between(p,q),between(s,r),.056,steel);
         }
       }
     }
   }
   // The lettering is cut from strokes, avoiding a billboard texture.
   const letter=(x,y)=>{
      const [u,v]=turn(i,-x,8.352);return at(u,viewLevel-4.584+y,v);
   };
   for(const line of [
     [[-2.671,.686],[-2.286,-.686],[-1.877,.242],[-1.47,-.686],[-1.056,.686]],
     [[-.547,-.693],[-.547,.64],[.574,.64]],[[-.529,.064],[.359,.064]],
     [[2.339,.399],[2.074,.622],[1.462,.622],[1.071,.227],[1.071,-.212],[1.455,-.618],[2.074,-.618],[2.343,-.39]]
   ])for(let n=1;n<line.length;n++)rim(letter(...line[n-1]),letter(...line[n]),.193,pearl);
 }
 panes.mount(put,false);
 glass.mount(put,true);
 const cap=rings.at(-1).flat();
 const g=new T.BufferGeometry();
 const cornersXYZ=[...at(0,crown,0),...cap.flat()];
 g.setAttribute('position',new T.Float32BufferAttribute(cornersXYZ,3));
 g.setIndex(cap.flatMap((_,i)=>[0,i+1,(i+1)%cap.length+1]));
 g.computeVertexNormals();put(new T.Mesh(g,steel),0,0,0);
}
