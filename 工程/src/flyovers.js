import {SectionStore} from './section-store.js';
import * as T from 'three';
import {streetPaint} from './asphalt.js';
import {sun} from './sun.js';
import {seats,risers} from './structure-data.js';
import {retaining} from './retaining.js';
import {mouth} from './ramp-layout.js';
import {roadAt} from './scenic-roads.js';

// Every pair of cross-sections carries two independent tangents. A skew
// bend uses exactly the same cross-section at the end of one span and
// the start of the next, including at the boundary of two draw batches.
function profile(){
 const a=[[-1,.316],[-1,.104],[-1,-.168],[-.816,-.227],[-.688,-.452],[.688,-.452],
          [.816,-.227],[1,-.168],[1,.104],[1,.316]];
 const verts=[],ix=[],n=a.length;
 for(const t of [0,1])for(const [x,y] of a)verts.push(x,y,t);
 for(let i=1;i<n;i++)ix.push(i-1,n+i-1,i,i,n+i-1,n+i);
 return {p:new T.Float32BufferAttribute(verts,3),ix:new T.Uint16BufferAttribute(ix,1)};
}
function skin(){
 return new T.ShaderMaterial({
   uniforms:{...streetPaint,sun},side:T.DoubleSide,
   vertexShader:`attribute vec4 corner;
     attribute vec4 next;
     attribute vec4 normalPair;
     varying vec3 wp,span;
     void main(){
       vec2 o=mix(normalPair.xy,normalPair.zw,position.z)/2048.;
       vec3 v=mix(corner.xyz,next.xyz,position.z)*vec3(.0078125,1./448.,.0078125);
       v.y+=56.;
       bool fence=(int(next.w)&(position.x<0.?1:2))!=0;
       float h=fence?position.y:min(position.y,-.019);
       v.y+=h;
       span=vec3(h,corner.w/8.+position.z*length(next.xz-corner.xz)/128.,position.x*length(o));
       wp=(modelMatrix*vec4(v,1.)).xyz;
       // Add the transverse offset in world coordinates. Both ends use
       // exactly the same float even if their tile origins differ. Do not
       // shift along the tangent: it would open daylight between spans.
       wp.xz+=position.x*o;
       gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
     }`,
   fragmentShader:`uniform float day;uniform sampler2D aggregateMap;uniform vec3 sun;
     varying vec3 wp,span;
     void main(){
       float h=span.x,u=span.y,v=span.z;
       vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
       float fine=1.-smoothstep(.014,.092,length(fwidth(span)));
       vec2 uv=vec2(u,n.y<-.87?v:h);
       vec2 grain=texture2D(aggregateMap,uv*.59).rg;
       float drip=texture2D(aggregateMap,uv*vec2(.261,.061)).r;
       float seam=1.-smoothstep(.005,.021,abs(fract(u*.329)-.5)*3.04);
       vec3 c=mix(vec3(.193,.208,.225),vec3(.472,.455,.414),smoothstep(-.366,-.063,h));
       c*=.89+.27*grain.r-.36*smoothstep(.577,.726,drip)-.368*seam*fine;
       float rib=1.-smoothstep(.012,.052,abs(fract(v*1.92)-.5));
       c*=1.-.45*rib*step(h,-.441)*fine;
       if(h>.138)c=vec3(.426,.443,.453)*(.69+.32*grain.g);
       if(h>.21)c*=.37+.63*smoothstep(.234,.305,h);
       float marker=(1.-smoothstep(.05,.13,abs(fract(u*.763)-.5)))*smoothstep(.164,.198,h)*step(h,.267);
       float light=1.-smoothstep(.013,.026,abs(h+.101));
       if(h>-.136&&h<-.065)c*=.357;
       vec3 gold=vec3(1.,.488,.125)*(marker+.48*light);
       float lightness=.694+.41*max(0.,dot(sun,n))+.28*n.y;
       gl_FragColor=vec4(mix(c*.176+gold,c*lightness+gold*.318,day),1.);
     }`
 });
}
export function flyovers({put,civil}){
 const bins=new Map(),banks=retaining(put);
 const probe=new T.Vector3(),start={},end={},roadProbe={},section={};
 function push(q,p,t){
   const w=Math.hypot(p.nx,p.nz)+.052,x=p.x-q.cx,z=p.z-q.cz;
   q.bounds.expandByPoint(probe.set(x-w,p.y-.5,z-w));
   q.bounds.expandByPoint(probe.set(x+w,p.y+.383,z+w));
   q.rows.put(Math.round(x*128));q.rows.put(Math.round((p.y-56)*448));
   q.rows.put(Math.round(z*128));q.rows.put(t);
 }
 function slab(a,b,d,flags=0){
   const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
   const cx=400*Math.round(x/400),cz=400*Math.round(z/400),id=cx*10000+cz;
   let q=bins.get(id);
   if(!q)bins.set(id,q={cx,cz,rows:new SectionStore(12),bounds:new T.Box3()});
   push(q,a,Math.round(d*8));push(q,b,flags);
   q.rows.put(Math.round(a.nx*2048));q.rows.put(Math.round(a.nz*2048));
   q.rows.put(Math.round(b.nx*2048));q.rows.put(Math.round(b.nz*2048));
 }
 // Two scratch sections survive only until the next call to slab.
 function cross(r,s,q){
   r.sample(s,0,q);
   const w=r.widthAt(s)*.5+.12;
   q.nx=q.fz*w;q.nz=-q.fx*w;
 }
 function avenue(r,d,u){
   cross(r,d,start);cross(r,u,end);
   slab(start,end,d);
 }
 function joint(p,k,width,q){
   const v=p[k],a=p[Math.max(0,k-1)],b=p[Math.min(k+1,p.length-1)];
   const dx=b[0]-a[0],dz=b[2]-a[2],r=(width*.5+.019)/(Math.hypot(dx,dz)||1);
   q.x=v[0];q.y=v[1];q.z=v[2];q.nx=dz*r;q.nz=-dx*r;
 }
 function street(road,i,width){
   banks.add(road,i,width);
   const p=road.path.points,id=road.sourcewayId;
   if(road.key||id===831047035)return;
   if(!road.bridge){
     const segments=risers[id];
     if(!segments)return;
     let relevant=false;
     for(let j=0;j<segments.length;j+=2)if(i>=segments[j]-1&&i<=segments[j+1]+1)relevant=true;
     if(!relevant)return;
   }
   const a=start,b=end,d=road.path.lengths[i-1];
   joint(p,i-1,width,a);joint(p,i,width,b);
   let flags=0;
   if(road.bridge&&id!==1537557907&&id!==458576568&&d>3.62&&d<road.path.length-4.78&&road.name!=='嘉陵江滨江路'&&
      id!==345984418&&id!==533423647&&a.y-civil.soil(a.x,a.z)>.67){
     for(const k of [-1,1]){
       if((id===533423652||id===1414226581)&&k>0)continue;
       const p=roadAt(a.x+k*a.nx,a.z+k*a.nz,a.y,null,roadProbe);
       if(p&&Math.abs(p.height-a.y)<.81){
         if(p.distance<p.r.widthAt(p.at)*.5+.62)continue;
         if(p.r.id==='crossing'){
           const q=p.r.sample(p.at,0,section),side=(a.x-q.x)*q.fz-(a.z-q.z)*q.fx;
           if(mouth(p.at,q,side)&&p.distance<p.r.widthAt(p.at)*.5+1.31)continue;
         }
       }
       flags|=k<0?1:2;
     }
   }
   slab(a,b,d,flags);
 }
 function finish(){
   banks.finish();
   const {p,ix}=profile(),m=skin();
   for(const {cx,cz,bounds,rows} of bins.values()){
     const g=new T.InstancedBufferGeometry();
     g.setAttribute('position',p);g.setIndex(ix);
     const data=new T.InstancedInterleavedBuffer(rows.finish(),12);
     for(const [i,key] of ['corner','next','normalPair'].entries())
       g.setAttribute(key,new T.InterleavedBufferAttribute(data,4,i*4));
     g.instanceCount=data.count;
     g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
     const o=put(new T.Mesh(g,m),cx,0,cz);
     o.name='高架 · 连续变坡箱梁';o.userData.noMerge=true;
   }
   bins.clear();
   for(let i=0;i<seats.length;i+=7){
     const [x,z,h,a,w,u,v]=seats.slice(i,i+7);
     civil.table(x/64,z/64,a/2048,h/512,w/128,u===v?[u/128]:[u/128,v/128]);
   }
 }
 return {street,avenue,finish};
}
