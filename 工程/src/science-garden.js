import * as T from 'three';
import {routes} from './scenic-roads.js';
import {kerb,verge} from './sidewalks.js';
import {toe,length,ux,uz,coordinates,axis,stride,flight,shelf,level,parkSquare} from '../data/science-paths.js';

const halfWidth=2.129;
const at=(s,y,t=0)=>{
 const [x,z]=axis(s,t);return [x,y,z];
};
const line=(l,r,a,b)=>[axis(l,a),axis(l,b),axis(r,b),axis(r,a)];
const angle=Math.atan2(-uz,ux);
export const stairTop=(x,z)=>level(coordinates(x,z)[0],true);
export function scienceGarden({box,mat,beam,district,put}){
 const rock=mat('#a5a096'),stone=mat('#c2bdb1'),gray=mat('#716f67'),bronze=mat('#a67647'),
   guard=mat('#48525b',{metalness:.38}),bulb=mat('#ffe6b3',{emissive:'#ffb36e',emissiveIntensity:1.071});
 const W=halfWidth;
 // Bridge the last few centimetres from the road-edge cut into the
 // planting bed. Use the same two triangles to draw and to walk each slab.
 const cap=[];
 function triangle(a,b,c){
   const u=b[0]-a[0],v=b[2]-a[2],m=c[0]-a[0],n=c[2]-a[2];
   const det=u*n-v*m,dx=((b[1]-a[1])*n-(c[1]-a[1])*v)/det,dz=((c[1]-a[1])*u-(b[1]-a[1])*m)/det;
   if(det<0)cap.push(...a,...b,...c);else cap.push(...b,...a,...c);
   district.terrain([a,b,c].map(([x,,z])=>[x,z]),(x,z)=>a[1]+dx*(x-a[0])+dz*(z-a[2]),true);
 }
 // Cap every exposed end. Double the side faces so the nosing is
 // visible from either bank even where the road bends away.
 function skirt(a,b){
   const c=[a[0],a[1]-.354,a[2]],d=[b[0],b[1]-.354,b[2]];
   cap.push(...a,...b,...c,...b,...d,...c,...b,...a,...c,...d,...b,...c);
 }
 function apron(road,s,side,step,count,depth){
   let left,right;
   for(let i=0;i<=count;i++){
     const at=s+(i-.5*count)*step,w=road.widthAt(at)*.5+verge(road,at,side);
     const a=road.sample(at,(w-.068)*side),b=road.sample(at,(w+depth)*side);
     const start=[a.x,a.y+kerb(road,at,side)+.01,a.z];
     const end=[b.x,district.soil.height(b.x,b.z)+.016,b.z];
     if(i){
       triangle(left,start,end);triangle(left,end,right);
       skirt(right,end);
       beam(left,start,.019,bronze);beam(right,end,.018,gray);
     }
     if(!i)skirt(start,end);
     if(i===count)skirt(end,start);
     beam(start,end,i===0||i===count?.041:.01,gray);
     left=start;right=end;
   }
 }
 apron(routes.north,32.96,1,.366,11,1.326);
 apron(routes.crossing,773.02,-1,.271,5,.633);
 const slab=new T.BufferGeometry();
 slab.setAttribute('position',new T.Float32BufferAttribute(cap,3));
 slab.computeVertexNormals();
 put(new T.Mesh(slab,rock),0,0,0).userData.hideInIllustration=true;
 // Three flights and four wide landings. Ground, rendered tread and
 // foot contact share stationing. The skirt extends into the graded soil.
 const edges=[0];
 for(let i=0;i<3;i++)for(let j=0;j<=12;j++)edges.push(shelf*(i+1)+flight*i+stride*j);
 edges.push(length);
 for(let i=0;i<edges.length-1;i++){
   const a=edges[i],b=edges[i+1],s=(a+b)*.5,w=b-a,y=level(s,true);
   const block=(d,t,h,m,k=0,u=s,span=w)=>box(span,h,d,m,...at(u,y+k-h*.5,t),angle);
   block(2*W-.014,0,.318,gray,-.027,s,w+.006);
   block(2*W,0,.061,stone);
   district.treads.box(...at(s,y),w,2*W,angle);
   if(w>.21){
     for(let u=0;u<8;u++)block(2*W,0,.008,gray,.001,s+(u-3.5)*w/8,.009);
     for(let t=-1.55;t<1.66;t+=.517)block(.009,t,.009,gray,.0015);
     for(const end of [a+.107,b-.107]){
       block(2*W-.329,0,.012,bronze,.003,end,.095);
       for(let u=-1;u<=1;u++)block(2*W-.351,0,.008,rock,.006,end+.028*u,.013);
     }
   }else block(W*2-.065,0,.009,gray,.003,b-.024,.027);
   for(const side of [-1,1]){
     block(.188,side*(W-.118),.145,rock,.038);
     if(w>.21)for(const u of [a+.3,b-.3])block(.137,side*(W-.118),.033,bulb,.051,u,.246);
   }
 }
 district.terrain(line(0,length,-W,W),stairTop,true);
 for(const side of [-1,1]){
   const v=side*(W-.118);
   // Avoid oversized invisible barriers by limiting the hit polygon
   // to the steel uprights and the narrow granite curb below them.
   for(let i=0;i<7;i++){
     const j=i>>1;
     const a=(shelf+flight)*j+(i%2?shelf:0),b=a+(i%2?flight:shelf);
     for(const lift of [.228,.371])beam(at(a,level(a)+lift,v),at(b,level(b)+lift,v),.022,lift<.32?guard:bronze);
     const n=i%2?3:5;
     for(let k=0;k<n;k++){
       const u=a+(b-a)*k/n;
       beam(at(u,level(u),v),at(u,level(u)+.374,v),.024,guard);
     }
     district.polygon([line(a,b,v-.061,v+.061)],level(b)-.121,level(a)+.382);
   }
   beam(at(length,toe[1],v),at(length,toe[1]+.377,v),.025,guard);
 }
 // Surveyed open pedestrian court. Recess the plinth below the lawn.
 const {x,z,y,r}=parkSquare;
 const point=(i,w,h)=>[x+Math.sin(i*Math.PI/26)*w,y+h,z+Math.cos(i*Math.PI/26)*w];
 const rim=[];
 for(let i=0;i<52;i++){
   const pa=point(i,r,0),pb=point(i+1,r,0);
   rim.push([pa[0],pa[2]]);
   const a=Math.PI*(i+.5)/26;
   const slab=(w,h,d,m,v,l)=>box(w,h,d,m,...point(i+.5,v,l),a);
   slab(2*r*Math.sin(Math.PI/52)+.005,.283,.287,gray,r*Math.cos(Math.PI/52)-.136,-.1415);
   if(!(i%2))beam(point(i,3.829,.008),point(i,5.743,.008),.018,bronze);
   for(const w of [5.974,5.906,3.77,3.62,.647,.612]){
     beam(point(i,w,.006),point(i+1,w,.006),w===3.77?.063:.021,w===5.906&&i%3===0?bulb:bronze);
   }
 }
 // A polygon cap is shared by the surface renderer and the walkable floor.
 district.terrain(rim,y,true);
 const disc=put(new T.Mesh(new T.CylinderGeometry(r,r,.272,52),rock),x,y-.136,z);
 disc.userData.hideInIllustration=true;
}
