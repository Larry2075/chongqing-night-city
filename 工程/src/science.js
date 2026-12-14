import * as T from 'three';
import {buildingPlot} from './city-map.js';
import {glazing} from './glazing.js';
import {sunlight} from './sun.js';

// Two outlines of OSM relation 9817953. A slanting, fan-shaped hall and
// a smaller straight wing across the square. The published range is 24–57 m.
// The direction of the incline, auditorium and skin are a visual estimate.
const shell=new T.ShaderMaterial({
 uniforms:{...sunlight},side:T.DoubleSide,
 vertexShader:`
   attribute vec4 section;
   varying vec4 skin;
   varying vec3 p;
   void main(){
     skin=section;p=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
 fragmentShader:`
   ${glazing}
   varying vec4 skin;
   varying vec3 p;
   float noise2(vec2 p){
     vec3 a=fract(vec3(p.xyx)*vec3(.129,.083,.071));
     a+=dot(a,a.zxy+39.73);
     return fract(a.x*(a.y+a.z));
   }
   float line(float x,float w,float dx){
     float e=max(.0002,.5*dx);
     return clamp((min(x+e,w)-max(x-e,-w))/(2.*e),0.,1.);
   }
   void main(){
     vec3 view=normalize(cameraPosition-p);
     vec3 n=normalize(cross(dFdx(p),dFdy(p)));
     float u=skin.x,y=skin.y,top=skin.z;
     float id=skin.w;
     vec2 delta=p.xz-vec2(-84.06191,370.11559);
     float r=length(delta);
     float arc=atan(delta.y,delta.x)+1.165;
     vec2 q=vec2(u,y);
     bool roof=abs(id-3.)<.3||abs(id-5.)<.3;
     bool second=id>3.5;
     if(roof)q=id<3.3?vec2(arc*58.-(r-56.)*.071,r-58.):vec2(dot(p.xz,vec2(.972,-.235)),dot(p.xz,vec2(.235,.972)));
     vec2 df=max(fwidth(q),vec2(.001));
     float lod=1.-smoothstep(.16,1.1,max(df.x,df.y));
     float pane=second?.774:.85;
     vec2 uv=q/vec2(pane,.713);
     vec2 fw=df/vec2(pane,.713),f=fract(uv)-.5;
     float col=noise2(floor(uv));
     float rib=line(.5-abs(f.x),.019,fw.x);
     float slab=line(.5-abs(f.y),.028,fw.y);
     vec3 glass=glazing(view,n,.35,col,.76,max(fw.x,fw.y));
     glass*=vec3(.504,.852,1.06);
     float fres=pow(1.-clamp(dot(view,n),0.,1.),3.);
     if(roof){
       float t=id<3.3?q.x*.316:q.y*.296;
       float gap=line(fract(t)-.5,.176,df.x*.31);
       if(id<3.3)gap*=smoothstep(48.8,50.,r)*(1.-smoothstep(65.1,66.2,r));
       vec3 metal=mix(vec3(.049,.063,.082),vec3(.595,.613,.592),day);
       metal*=1.-.109*slab*lod;
       vec3 sky=mix(vec3(.116,.332,.538),glass*.692,day);
       gl_FragColor=vec4(mix(metal,sky*(.852+.216*col-.43*slab*lod),gap),1.);return;
     }
     // A real view ray through the lobby. The inner sphere and the galleries
     // move behind the glass joints as the player goes past the hall.
     vec3 color=glass;
     float inset=1.-smoothstep(.18,.79,abs(dot(n,view)));
     float dark=line(fract(y*.32)-.5,.018,df.y*.32);
     float strip=step(.38,noise2(floor(uv*.25)));
     vec3 lit=mix(vec3(.022,.136,.335),vec3(.101,.373,.552),strip);
     if(!second){
       vec3 offset=p-vec3(-51.62,26.9,322.36);
       float path=dot(offset,view);
       float d=length(offset-view*path);
       if(path>.0&&d<5.776){
         vec3 point=offset-view*(path-sqrt(max(.0,33.362176-d*d)));
         float ribs=line(fract(point.y*7.)-.5,.343,df.y*7.);
         vec3 N=point/5.776;
         float beam=clamp(dot(N,vec3(.732,.583,-.316)),0.,1.);
         float rim=clamp(dot(N,view),0.,1.);
         vec3 copper=mix(vec3(.241,.036,.004),vec3(.983,.371,.081),.68*beam+.32*rim);
         copper*=.521+.479*ribs;
         copper+=vec3(.361,.234,.134)*pow(beam,12.);
         color=mix(glass,copper,.33*(1.-fres));
         lit=mix(lit,copper*1.183,.849*(1.-fres));
       }
     }
     lit*=.72+.28*col+.25*(1.-inset);
     lit+=dark*vec3(.36,.41,.405);
     color=mix(lit,color*(.87+.23*col)+.032*strip,day);
     color=mix(color,mix(vec3(.008,.024,.039),vec3(.067,.089,.101),day),min(1.,rib+slab)*lod);
     float ledge=1.-smoothstep(.07,.122,top-y);
     // Broken ribbons of stone wrap around the corner. Horizontal slot
     // windows line up across the chords of the curved eastern wall.
     float stone=0.;
     if(id<.5){
       float shoulder=5.31+max(0.,53.32-u)*.202;
       stone=smoothstep(17.65,17.71,u)*(1.-smoothstep(shoulder,shoulder+.06,y));
     }else if(abs(id-2.)<.24||id>5.5)stone=1.;
     if(stone>0.||y<.28){
       vec2 block=vec2(u/.764,y/.319);
       block.x+=floor(block.y)*.381;
       vec2 joint=fract(block)-.5;
       float tint=noise2(floor(block));
       float seams=max(line(.5-abs(joint.x),.014,df.x/.764),line(.5-abs(joint.y),.026,df.y/.319));
       float floorIndex=floor(y/1.84);
       float seed=noise2(vec2(floorIndex,id));
       float group=fract(u*.061+seed)-.5;
       float window=line(group,.115+.202*seed,df.x*.061)*line(fract(y/1.84)-.534,.128,df.y/1.84);
       vec3 cladding=mix(vec3(.433,.368,.297),vec3(.564,.561,.524),tint);
       cladding=mix(vec3(.613,.249,.061)*(.623+.64*exp(-y*.242))*(.69+.31*tint),cladding,day);
       cladding*=1.-.37*lod*seams;
       cladding=mix(cladding,color*vec3(.43,.46,.49),window*step(.171,y));
       color=mix(color,cladding,stone);
       if(y<.274)color=cladding*(.45+.15*day);
     }
     color+=ledge*vec3(.199,.314,.403);
     gl_FragColor=vec4(color,1.);
   }`
});

export function scienceHall(p,outline,{put,mat,box,beam,panel,district}){
 const large=p.id==='r9817953:1',ring=p.rings[0],n=ring.length;
 buildingPlot(p,outline);
 const xyz=[],profile=[],indices=[];
 const base=p.base,top=ring.map(([x,z])=>p.topAt(x,z));
 const mount=mat('#485967',{metalness:.61}),trim=mat('#adb6b7',{metalness:.77});
 const glow=mat('#c5e8f6',{emissive:'#65d8ff',emissiveIntensity:.728});
 const at=(i,y)=>[ring[i][0],y,ring[i][1]];
 // Keep the cap and vertical curtain on exactly the same roof vertices.
 const faces=T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[]);
 for(let i=0;i<n;i++){
   xyz.push(...at(i,top[i]));profile.push(0,top[i]-base,top[i]-base,large?3:5);
 }
 for(const tri of faces)indices.push(...tri);
 let along=0;
 for(let i=0;i<n;i++){
   const j=(i+1)%n;
   const [x,z]=ring[i],dx=ring[j][0]-x,dz=ring[j][1]-z;
   const d=Math.hypot(dx,dz),a=Math.atan2(-dz,dx);
   const pt=(t,y,s=0)=>[x+t*dx-dz*s/d,y,z+t*dz+dx*s/d];
   const cap=t=>top[i]+(top[j]-top[i])*t;
   const type=large?(i>=8&&i<=14?0:i>=15&&i<17||i>=6&&i<8?1:2):i===0?6:4;
   if(large&&i===8)along=0;
   const k=xyz.length/3;
   for(const b of [i,j])for(const h of [p.bottom,top[b]]){
     xyz.push(...at(b,h));profile.push(along+(b===j?d:0),h-base,top[b]-base,type);
   }
   indices.push(k,k+2,k+1,k+1,k+2,k+3);
   beam(pt(0,cap(0),.014),pt(1,cap(1),.014),.127,trim);
   beam(pt(0,cap(0)-.181,.033),pt(1,cap(1)-.181,.033),.082,mount);
   if(type===1||type===4||type===0&&i<11){
     const m=Math.ceil(d/1.711);
     for(let c=0;c<m;c++){
       const t=c/m;
       beam(pt(t,p.bottom,.018),pt(t,cap(t)-.07,.018),.059,mount);
     }
     for(let y=base+.713;y<Math.max(top[i],top[j])-.126;y+=.713){
       const t=Math.max(0,Math.min(1,(y+.12-top[i])/(top[j]-top[i]||.01)));
       const l=y+.12>top[i]?t:0,r=y+.12>top[j]?t:1;
       if((r-l)*d>.11)beam(pt(l,y,.072),pt(r,y,.072),.062,mount);
     }
   }
   if(large&&(i===6||i===15)||!large&&i===3){
     // These entrances face a sloped forecourt. Carry the sill down into
     // the graded surface and found each canopy support at its own level.
     const main=large&&i===6,n=main?10:8,step=.823;
     const h=main?19.456:large?19.626:18.697;
     const wide=(n+1.3)*step,deep=main?1.576:1.207,lintel=main?2.032:1.943;
     const where=(u,y,s)=>pt(.5+u/d,h+y,s);
     const slab=(u,y,s,w,b,t,m)=>box(w,b,t,m,...where(u,y,s),a);
     const metal=mat('#263847',{metalness:.61}),glass=mat('#234c60',{metalness:.52,roughness:.21,emissive:'#103d58',emissiveIntensity:.51});
     const brass=mat('#b39a66',{metalness:.64});
     const shaft=(u,lo,hi,s,w,t,m)=>slab(u,(lo+hi)*.5,s,w,hi-lo,t,m);
     slab(0,lintel,.5*deep,wide,.121,deep,mount);
     slab(0,lintel+.056,deep,wide+.13,.134,.157,trim);
     slab(0,lintel-.037,deep+.014,wide+.09,.049,.112,glow);
     slab(0,lintel-.132,.276,n*step+.07,.225,.353,metal);
     for(let k=0;k<=n;k++){
       const u=(k-n*.5)*step;
       shaft(u,-.703,lintel-.037,.213,.051,.117,trim);
       slab(u,lintel-.091,deep*.529,.047,.08,deep-.106,mount);
       if(k===n)continue;
       shaft(u+step*.5,-.701,lintel-.138,.144,step-.026,.043,glass);
       slab(u+step*.5,1.148,.193,step-.021,.043,.058,trim);
       slab(u+step*.5,.457,.181,step-.022,.048,.023,brass);
       if(k&&k<n-1){
         for(const t of [.088,step-.088])shaft(u+t,.286,.837,.235,.021,.044,trim);
         slab(u+step*.5,lintel-.121,deep*.529,.314,.037,.18,glow);
       }
       if(k%2===0)beam(where(u,lintel+.11,deep-.096),where(u,lintel+.81,.082),.035,mount);
     }
     for(const sign of [-1,1]){
       const u=sign*(wide*.5-.236),s=deep-.25;
       const [x,,z]=where(u,0,s),floor=district.soil.height(x,z)-h;
       shaft(u,floor-.225,lintel,s,.173,.169,mount);
       shaft(u,floor-.225,floor+.159,s,.289,.281,trim);
       shaft(u,lintel-.228,lintel,s,.273,.257,brass);
       district.block(x,z,.231,.233,h+floor-.177,h+lintel+.08);
     }
     if(main){
       const rise=lintel+1.131;
       slab(0,rise,.229,6.976,1.306,.311,mount);
       panel('重庆科技馆',...where(0,rise,.394),6.92,1.265,
        {angle:a,bg:'#193345',fg:'#f3fafb',subtitle:'CHONGQING   SCIENCE   AND   TECHNOLOGY   MUSEUM'});
       for(const side of [-1,1])slab(0,rise+side*.661,.35,6.978,.038,.112,glow);
     }
   }
   if(large&&i===15||!large&&i===3){
     const y=base+(large?6.24:3.93),w=large?7.15:4.173;
     box(w+.141,1.489,.21,mount,...pt(.5,y,.133),a);
     panel(large?'重庆科技馆':'B 区',...pt(.5,y,.254),w,1.414,
       {angle:a,bg:'#193345',fg:'#f3fafb',subtitle:large?'SCIENCE   AND   TECHNOLOGY   MUSEUM':''});
     box(w+.128,.046,.079,glow,...pt(.5,y-.726,.221),a);
   }
   along+=d;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('section',new T.Float32BufferAttribute(profile,4));g.setIndex(indices);
 const obj=put(new T.Mesh(g,shell),0,0,0);
 obj.userData.noMerge=true;obj.userData.hideInIllustration=true;obj.name=p.name;
}
