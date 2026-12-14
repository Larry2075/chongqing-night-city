// Exact envelope of the rendered road strips against the TIN.
// A pair of planes has its greatest vertical overlap at a corner of the
// clipped polygon. The graph solver sets the grades. This pass only cuts
// into the small uphill banks still visible through a curve or lane edge.
import {transportRoutes,replacedByAvenue,streetSegment} from '../src/transport.js';
import {strips} from '../src/pavement.js';

const bin=x=>Math.floor(x/5),key=(x,z)=>x*4096+z;
function render(face){
 const pieces=[];
 const pavement=strips();
 for(const road of transportRoutes){
   if(road.detail||replacedByAvenue(road)||road.path.length<.2)continue;
   const {points:p,lengths:d}=road.path,w=(road.name.includes('朝天门大桥下层')?2:road.lanes)*1.225+.18;
   const spacing=road.kind==='residential'?15.2:11.25;
   for(let i=1;i<p.length;i++)if(streetSegment(road,p[i-1],p[i]))
     pavement.add(p[i-1],p[i],w,0,0,d[i-1]/spacing,d[i]/spacing);
 }
 pavement.flush((mesh,x,y,z)=>{
   mesh.position.set(x,y,z);
   // pavement sets the scale after put(). Resolve positions below.
   pieces.push(mesh);
   return mesh;
 });
 for(const piece of pieces){
   const {x,y,z}=piece.position,s=piece.scale,g=piece.geometry;
   const v=g.attributes.position.array;
   const vertices=Array.from({length:v.length/3},(_,i)=>({
     x:x+v[i*3]*s.x,y:y+v[i*3+1]*s.y,z:z+v[i*3+2]*s.z
   }));
   let a,b;
   for(const k of g.index.array){
     if(k===65535){a=b=null;continue;}
     const c=vertices[k];
     if(a)face(a,b,c);
     a=b;b=c;
   }
 }
}
// Each vertex stores ground barycentrics (v,w), plus the corresponding
// two road coordinates. Clip in road coordinates, keep both interpolants.
const P=new Float64Array(32),Q=new Float64Array(32);
function vertex(i,p,u,v,w){
 const x=p.x-u.x,z=p.z-u.z;
 P[i]=v;P[i+1]=w;P[i+2]=x*u.ax+z*u.az;P[i+3]=x*u.bx+z*u.bz;
}
function clip(a,b,n,edge){
 if(!n)return 0;
 let i=n-4,d=edge===4?1-a[i+2]-a[i+3]:a[i+edge],out=0;
 for(let j=0;j<n;j+=4){
   const e=edge===4?1-a[j+2]-a[j+3]:a[j+edge];
   if((d<0)!==(e<0)){
     const ratio=d/(d-e);
     for(let k=0;k<4;k++)b[out++]=a[i+k]+ratio*(a[j+k]-a[i+k]);
   }
   if(e>=0)for(let k=0;k<4;k++)b[out++]=a[j+k];
   d=e;i=j;
 }
 return out;
}
export function faceIndex(){
 const cells=new Map();
 let faces=0,serial=0;
 function face(a,b,c,meta){
  const dx=b.x-a.x,dz=b.z-a.z,ux=c.x-a.x,uz=c.z-a.z;
  const area=dx*uz-dz*ux;
  if(Math.abs(area)<1e-9)return;
  const l=Math.min(a.x,b.x,c.x),r=Math.max(a.x,b.x,c.x),t=Math.min(a.z,b.z,c.z),u=Math.max(a.z,b.z,c.z);
  const p={x:a.x,z:a.z,y:a.y,ax:uz/area,az:-ux/area,bx:-dz/area,bz:dx/area,dy:b.y-a.y,ey:c.y-a.y,l,r,t,u,seen:-1,meta};
  for(let i=bin(l);i<=bin(r);i++)for(let j=bin(t);j<=bin(u);j++){
     const id=key(i,j);
     if(!cells.has(id))cells.set(id,[]);
     cells.get(id).push(p);
  }
  faces++;
 }
 function contacts(vertices,tris,apply,hit){
  let peak=-Infinity,contacts=0,pieces=0,worst,breaches=0;
  const edits=new Map();
  function cut(p,d){
    if(d>.00001&&d>(edits.get(p)||0))edits.set(p,d);
  }
  for(let i=0;i<tris.length;i+=3){
    const a=vertices[tris[i]],b=vertices[tris[i+1]],c=vertices[tris[i+2]];
    const l=Math.min(a.x,b.x,c.x),r=Math.max(a.x,b.x,c.x),t=Math.min(a.z,b.z,c.z),u=Math.max(a.z,b.z,c.z);
    if(l>1110||r< -665||t>1460||u< -530)continue;
    serial++;
    for(let x=bin(l);x<=bin(r);x++)for(let z=bin(t);z<=bin(u);z++){
      const list=cells.get(key(x,z));if(!list)continue;
      for(const p of list){
        if(p.seen===serial||p.r<l||p.l>r||p.u<t||p.t>u)continue;
        p.seen=serial;
        vertex(0,a,p,0,0);vertex(4,b,p,1,0);vertex(8,c,p,0,1);
        const n=clip(P,Q,clip(Q,P,clip(P,Q,12,2),3),4);
        if(n<12)continue;
        pieces++;
        for(let k=0;k<n;k+=4){
          const v=Q[k],w=Q[k+1],f=1-v-w;
          const height=f*a.y+v*b.y+w*c.y,level=p.y+p.dy*Q[k+2]+p.ey*Q[k+3];
          const overlap=height-level;
          contacts++;
          if(overlap>peak){
            peak=overlap;worst=[f*a.x+v*b.x+w*c.x,f*a.z+v*b.z+w*c.z,height,level].map(d=>+d.toFixed(3));
          }
          if(overlap>0){
            breaches++;
            hit?.(p.meta,f*a.x+v*b.x+w*c.x,f*a.z+v*b.z+w*c.z,height,level);
          }
          if(!apply||overlap<-.024)continue;
          const d=(overlap+.026)/(f*f+v*v+w*w);
          cut(a,f*d);cut(b,v*d);cut(c,w*d);
        }
      }
    }
  }
  let deep=0;
  for(const [p,d] of edits){
    deep=Math.max(deep,d);
    p.y-=Math.ceil(d*128)/128;
  }
  return {faces,pieces,contacts,breaches,peak:+peak.toFixed(6),worst,edits:edits.size,deep:+deep.toFixed(3)};
 }
 return {add:face,cut:contacts};
}

let secondary;
export function cutStreets(vertices,tris,apply=true){
 if(!secondary){
   secondary=faceIndex();
   render(secondary.add);
 }
 return secondary.cut(vertices,tris,apply);
}
