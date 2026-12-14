import {SectionStore} from './section-store.js';
import {roadAt} from './scenic-roads.js';
import * as T from 'three';
import {fills} from './structure-data.js';
import {streetPaint} from './asphalt.js';
import {sun} from './sun.js';

// Encode consecutive end sections once. Coincident centres with different
// normals, widths, heights or tile origins must never merge. Each section
// occupies five 16-bit components, even when it straddles an atlas row.
function packRetaining(bins){
 let count=0;
 for(const q of bins.values()){
   const a=q.rows=q.store.finish();
   q.heads=new Uint16Array(a.length/10);
   for(let i=0;i<a.length;i+=10){
     let same=i!==0;
     for(let j=0;same&&j<5;j++)same=a[i-5+j]===a[i+j];
     if(same)count--;
     q.heads[i/10]=count;count+=2;
   }
 }
 if(count>65536)throw Error('Retaining atlas full');
 const h=Math.max(1,Math.ceil(count*5/1024));
 const data=new Int16Array(1024*h);
 for(const q of bins.values()){
    const a=q.rows;
    for(let i=0;i<a.length;i+=10){
      const start=q.heads[i/10]*5;
      for(let j=0;j<10;j++)data[start+j]=a[i+j];
    }
 }
 return data;
}

// Only place a solid footing on the offline-tested earthen approaches.
// Each segment references a section pair with a single 16-bit address.
// The road strip owns the riding surface. The toe extends below the bank.
// The usual 2.16-unit masonry skirt would extend below a tunnel crown.
// These shallow spans sit on high ground. The ring audit checks the entire
// flared toe against both the soil and the crown at every rebuild.
export function overRing(id,i){
 return id===59146744&&i===4||id===1375242604&&i>=44&&i<=46||
   id===1375242606&&i>=7&&i<=11||id===1375242607&&i>=8&&i<=10;
}
export const shortToe=.604;
export function retaining(put){
 const bins=new Map(),query={};
 let lastBin,lastId,lastEnd;
 function side(p,i,q,cx,cz){
   const x=p[i][0],y=p[i][1],z=p[i][2],a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];
   const dx=x-a[0],dz=z-a[2],ux=b[0]-x,uz=b[2]-z;
   const k=1/(Math.hypot(dx,dz)||1),m=1/(Math.hypot(ux,uz)||1);
   // Endpoint normals meet on the same bisector as the paved strip.
   const r=1/Math.max(.84,1+k*m*(dx*ux+dz*uz));
   let cap=y;
   for(let side=-1;side<=1;side+=2){
     const off=side*r*q.radius/2048;
     const near=roadAt(x+(dz*k+uz*m)*off,z-(dx*k+ux*m)*off,y,null,query);
     if(near&&near.distance<near.r.widthAt(near.at)*.5+.056&&Math.abs(y-near.height)<.253)
        cap=Math.min(cap,near.height-.061);
   }
   const data=q.store;
   data.put(Math.round((x-cx)*128));data.put(Math.round((cap-64)*384));data.put(Math.round((z-cz)*128));
   data.put(Math.round((dz*k+uz*m)*r*q.radius));data.put(-Math.round((dx*k+ux*m)*r*q.radius));
 }
 function add(r,i,w){
   const runs=fills[r.id];
   if(!runs)return;
   for(let k=0;k<runs.length;k+=2){
     if(i<runs[k])return;
     if(i>runs[k+1])continue;
     const p=r.path.points,x=p[i][0],y=p[i][1],z=p[i][2];
     const shallow=overRing(r.sourcewayId,i);
     const cx=416*Math.round(x/416),cz=416*Math.round(z/416),id=cx*8192+cz+(shallow?.5:0);
     let q=bins.get(id);
     if(!q)bins.set(id,q={cx,cz,shallow,store:new SectionStore(10),low:Infinity,high:-Infinity});
     const radius=(w*.5-.007)*2048;
     q.low=Math.min(q.low,y);q.high=Math.max(q.high,y);
     // Consecutive spans in the same tile have an identical joint.
     // Reuse the end section, including the cut against a crossing street.
     if(q===lastBin&&lastId===r.id&&lastEnd===i-1&&q.radius===radius){
       q.store.repeatEnd(5);
     }else{
       q.radius=radius;
       side(p,i-1,q,cx,cz);
     }
     side(p,i,q,cx,cz);
     lastBin=q;lastId=r.id;lastEnd=i;return;
   }
 }
 function finish(audit){
   const vertex=new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0,-1,0,1,1,0,1,-1,1,1,1,1,1],3);
   const short=vertex.clone();
   for(let i=0;i<short.count;i++)short.setY(i,short.getY(i)*shortToe/2.16);
   const indices=new T.Uint16BufferAttribute([0,4,6,0,6,2,1,3,5,3,7,5,0,2,1,1,2,3,4,5,6,6,5,7],1);
   const data=packRetaining(bins);
   audit?.(bins,data);
   const sides=new T.DataTexture(data,256,data.length/1024,T.RGBAIntegerFormat,T.ShortType);
   sides.needsUpdate=true;
   const mat=new T.ShaderMaterial({uniforms:{...streetPaint,sun,sides:{value:sides}},side:T.DoubleSide,
     vertexShader:`
       uniform highp isampler2D sides;
       attribute float first;
       ivec4 sectionAt(int id){return texelFetch(sides,ivec2(id&255,id>>8),0);}
       varying vec3 wp;
       varying float below;
       void main(){
         int word=(int(first)+int(position.z))*5;
         int lo=word>>2,k=word&3;
         ivec4 a=sectionAt(lo),b=sectionAt(lo+1);
         ivec4 row=k==0?a:k==1?ivec4(a.yzw,b.x):k==2?ivec4(a.zw,b.xy):ivec4(a.w,b.xyz);
         vec3 v=vec3(row.xyz)/vec3(128.,384.,128.);
         below=position.y*2.16;
         v.xz+=vec2(row.w,b[k])*(position.x*(1.+.036*position.y)/2048.);
         v.y-=below+.006;
         wp=(modelMatrix*vec4(v,1.)).xyz;
         gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
       }`,
     fragmentShader:`
       uniform float day;uniform vec3 sun;uniform sampler2D aggregateMap;
       varying vec3 wp;
       varying float below;
       void main(){
         vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
         vec2 p=vec2(abs(N.z)>.64?wp.x:wp.z,wp.y);
         vec2 tile=p*vec2(1.82,5.21);
         tile.x+=floor(tile.y)*.5;
         vec2 line=abs(fract(tile+.5)-.5);
         float detail=1.-smoothstep(.086,.73,max(fwidth(tile.x),fwidth(tile.y)));
         float joint=1.-smoothstep(.006,.053,min(line.x,line.y*.52));
         vec3 grit=texture2D(aggregateMap,p*.486).rgb;
         float stain=texture2D(aggregateMap,p*vec2(.187,.026)).g;
         vec3 c=mix(vec3(.191,.178,.15),vec3(.484,.482,.447),grit.g);
         c*=1.-joint*detail*.64;
         c=mix(c,vec3(.12,.14,.082),smoothstep(.42,.83,stain)*smoothstep(.02,.68,below));
         c*=.4+.6*smoothstep(.047,.116,below);
         if(below<.051)c=vec3(.128,.122,.11);
         gl_FragColor=vec4(c*mix(.143,.62+.48*max(0.,dot(N,sun)),day),1.);
       }`});
   for(const q of bins.values()){
     const g=new T.InstancedBufferGeometry();
     g.setAttribute('position',q.shallow?short:vertex);g.setIndex(indices);
     g.setAttribute('first',new T.InstancedBufferAttribute(q.heads,1));
     g.instanceCount=q.heads.length;
     g.boundingSphere=new T.Sphere(new T.Vector3(0,(q.low+q.high)*.5-64,0),Math.hypot(308,(q.high-q.low)*.5+4));
     const obj=put(new T.Mesh(g,mat),q.cx,64,q.cz);
     obj.userData.noMerge=true;obj.userData.noReflection=true;
     obj.name='石砌挡墙 · 道路填方';
   }
   bins.clear();lastBin=null;
 }
 return {add,finish};
}
