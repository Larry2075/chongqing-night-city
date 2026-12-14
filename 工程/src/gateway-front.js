import * as T from 'three';
import {glazing} from './glazing.js';
import {sunlight} from './sun.js';
import {gridPosition} from './grid-position.js';
import {roof,grade} from './gateway-plan.js';

// Window subdivisions, reveals and the shops behind the glass use the
// same metre grid. One indexed strip covers all five levels of the mall.
function displays(){
 return new T.ShaderMaterial({uniforms:{...sunlight},side:T.DoubleSide,
 vertexShader:`
 varying vec2 space; varying vec3 eye; flat varying vec3 face;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   space=uv;eye=cameraPosition-p.xyz;face=normal;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,fragmentShader:`
 ${glazing}
 varying vec2 space; varying vec3 eye; flat varying vec3 face;
 float band(float x,float width,float aa){
   return clamp((min(x+aa,width)-max(x-aa,-width))/(2.*aa),0.,1.);
 }
 void main(){
   vec2 tile=floor(space),f=fract(space),aa=max(vec2(.00001),.5*fwidth(space));
   float fade=1.-smoothstep(.13,.61,max(aa.x,aa.y));
   vec3 v=normalize(eye),n=normalize(face),right=vec3(-n.z,0.,n.x);
   float k=towerHash(tile.x+tile.y*413.),interior=towerHash(floor(tile.x*.333)+tile.y*31.);
   float view=max(.12,abs(dot(v,n)));
   // A shallow vitrine in front of a ceiling, shelf lights and partitions.
   vec2 q=space-vec2(dot(v,right),v.y)*vec2(.62,.28)/view;
   vec2 room=fract(q),dp=clamp(fwidth(q)*.5,.0001,.7);
   float shelf=band(room.y-.193,.015,dp.y)+band(room.y-.514,.012,dp.y);
   float ceiling=band(f.y-.827,.012,aa.y)+.33*band(f.y-.803,.034,aa.y);
   float divider=band(room.x-.5,.414,dp.x);
   float shade=step(.58,interior)*smoothstep(.42+k*.29,.435+k*.29,f.y);
   float box=band(f.y-.344,.144,aa.y)*band(room.x-.5,.255,dp.x);
   vec3 lamp=mix(vec3(.98,.474,.175),vec3(.85,.739,.524),interior);
   float tone=(.38+.75*interior)*(.34+.49*divider-.31*shade-.36*box+.43*shelf);
   vec3 interiorLight=lamp*(mix(.38,tone,fade)+.86*ceiling*fade);
   float dark=step(.73,interior);
   vec3 backing=mix(interiorLight,interiorLight*vec3(.071,.142,.23),dark);
   vec3 environment=vec3(.023,.061,.092)*(.54+k*.36);
   if(day>.5)environment=glazing(v,n,91.,k,.42,max(aa.x,aa.y)*2.)*vec3(.72,.94,1.);
   vec3 c=environment+backing*(.48+.51*view)*(1.-day*.66);
   float frame=band(f.x-.5,.469,aa.x)*band(f.y-.5,.345,aa.y);
   float post=band(f.x-.5,.014,aa.x);
   float blind=band(fract(f.x*4.)-.5,.11,aa.x*4.);
   vec3 spandrel=mix(vec3(.033,.045,.052),vec3(.39,.36,.323),day);
   spandrel*=.92+.11*blind*fade+.34*band(f.y-.931,.011,aa.y);
   float edge=band(f.x-.043,.014,aa.x);
   c=mix(spandrel,c,mix(.67,frame*(1.-post),fade));
   c+=vec3(.26,.24,.18)*(edge+.73*post)*fade;
   c*=.62+.38*smoothstep(0.,.24,space.y);
   gl_FragColor=vec4(max(c,vec3(.002)),1.);
 }`});
}

export function arcadeFront({mat,box,beam,put,panel,district},ring){
 const trim=mat('#dacdb5',{metalness:.55,roughness:.25});
 const base=mat('#413e40'),brass=mat('#ae8860',{metalness:.63});
 const light=mat('#e3b282',{emissive:'#ffb979',emissiveIntensity:1.05});
 const rail=mat('#38434f',{metalness:.63});
 const vertices=[],normals=[],uv=[],indices=[];
 const storey=(roof-grade)/5;
 for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,t]=ring[(i+1)%ring.length];
   const dx=u-x,dz=t-z,len=Math.hypot(dx,dz),a=Math.atan2(-dz,dx),cx=dx/len,cz=dz/len;
   const p=(w,h,l=0)=>[x+cx*w+cz*l,h,z+cz*w-cx*l];
   const line=(h,b,d,l,m)=>box(len+.013,b,d,m,...p(len/2,h,l),a);
   const stair=i===27||i===29;
   // Leave the entire landing open at the top of the stair.
   if(i===28)continue;
   const n=Math.max(1,Math.round(len/.895)),start=vertices.length/3;
   for(let j=0;j<4;j++){
     const h=j&2?roof-.048:grade,l=j&1?len:0;
     vertices.push(...p(l,h,.047));normals.push(cz,0,-cx);
     uv.push(7*i+(j&1?n:0),j&2?5:0);
   }
   indices.push(start,start+1,start+2,start+1,start+3,start+2);
   for(let k=0;k<=5;k++){
     const y=grade+storey*k;
     // A projecting stone course, its recessed joint and a cove light.
     line(y-.004,k===5?.216:.113,k===5?.394:.217,.072,trim);
     if(k>0){
       line(y-.139,.099,.12,.088,base);
       line(y-.102,.029,.128,.103,light);
     }
     if(k<5)line(y+.111,.046,.15,.071,brass);
   }
   const m=Math.max(1,Math.ceil(len/2.78));
   for(let j=0;j<m;j++){
     const w=len*j/m;
     box(.118,roof-grade,.187,trim,...p(w,(roof+grade)/2,.107),a);
     if(len>1.31)box(.035,roof-grade-.23,.036,brass,...p(w+.047,(roof+grade)/2,.211),a);
   }
   if(!stair){
     // A continuous parapet, with a second rail below the bronze cap.
     line(roof+.444,.044,.056,.008,rail);
     line(roof+.235,.022,.034,.008,brass);
     for(let j=0;j<Math.ceil(len/.96);j++){
       box(.031,.438,.038,rail,...p(j*len/Math.ceil(len/.96),roof+.226,.008),a);
     }
     const plan=(q,d)=>{const [x,,z]=p(q,0,d);return [x,z];};
     district.polygon([[plan(0,-.055),plan(len,-.055),plan(len,.051),plan(0,.051)]],roof-.042,roof+.483);
   }
   if(stair||len<6.9)continue;
   const named={15:'滨江门',25:'重庆来福士',26:'朝天门',48:'嘉陵江畔',49:'两江汇',53:'重庆来福士',73:'渝中印象'}[i];
   if(named){
      const y=grade+storey*3+.91;
      const w=Math.min(len-.75,named.length*1.29);
      box(w+.136,1.35,.141,brass,...p(len*.5,y,.265),a);
      panel(named,...p(len*.5,y,.344),w,1.269,{angle:a+Math.PI,bg:'#1d343d',fg:'#ffdfac',
        subtitle:named==='重庆来福士'?'RAFFLES CITY CHONGQING':'CHAO TIAN MEN'});
   }
 }
 const g=new T.BufferGeometry();
 const {center,scale}=gridPosition(g,vertices,320);
 g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(normals,v=>Math.round(v*127)),3,true));
 g.setAttribute('uv',new T.Uint16BufferAttribute(uv,2));g.setIndex(indices);
 put(new T.Mesh(g,displays()),...center).scale.setScalar(scale);
}
