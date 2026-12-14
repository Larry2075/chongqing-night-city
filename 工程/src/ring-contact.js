// A strip can lie below two other streets and double back below itself.
// Query the triangles in the same order and on the same grid as the GPU.
// No 3D raycaster, second terrain grid or retained construction graph.
import {cellIndex} from './spatial.js';

let sheet,labels,stations,flags,grid,fans;
export const network=Object.create(null);
const cell=12;
export function fitUnderground({ways,xyz,count:n,fans:seams}){
  fans=seams;
  const boxes=new Int16Array(n*4);
  sheet=new Int16Array(xyz.length/2);stations=new Uint16Array(n);flags=new Uint8Array(n);
  labels=[];
  let i=0;
  for(const r of Object.values(ways)){
    const tag=labels.push([r.key,r.name,r.width,r.l])-1;
    const start=i;
    if(r.frame){
      const a=r.entry,b=r.exit;
      network[r.key]={first:start,last:start+r.rows.length-1,length:r.l,
        enter:a&&!a.highway?a.a+1.62:null,leave:b&&!b.highway?b.b-1.65:null,
        name:r.name,width:r.width};
    }
    for(const q of r.rows){
      const a=6*i;
      for(let k=0;k<6;k++)sheet[a+k]=xyz[2*a+k];
      stations[i]=Math.round(q.s*48);flags[i]=tag*4+q.walls;
      if(i>start){
        const j=(i-1)*4;
        let west=1e4,north=1e4,east=-1e4,south=-1e4;
        for(let k=a-6;k<a+6;k+=3){
          const x=sheet[k]/128-104,z=sheet[k+2]/128-242;
          west=Math.min(west,x);east=Math.max(east,x);
          north=Math.min(north,z);south=Math.max(south,z);
        }
        boxes[j]=Math.floor((west-.93)/cell);boxes[j+1]=Math.floor((east+.93)/cell);
        boxes[j+2]=Math.floor((north-.93)/cell);boxes[j+3]=Math.floor((south+.93)/cell);
      }
      i++;
    }
    flags[i-1]=255;
    boxes[(i-1)*4]=1; // empty range
  }
  for(let j=n*6;j<sheet.length;j+=6)for(let k=0;k<6;k++)sheet[j+k]=xyz[2*j+k];
  grid=cellIndex(boxes,n,cell);
}
function possible(x,z,y){
  return grid&&x>=-309&&x<=118&&z>=-480&&z<=-7&&y>=5.3&&y<=25;
}
function tri(x,z,k,b,c,out){
  const ax=sheet[k],az=sheet[k+2],vx=sheet[b]-ax,vz=sheet[b+2]-az,ux=sheet[c]-ax,uz=sheet[c+2]-az;
  const den=vx*uz-vz*ux;
  if(!den)return;
  x-=ax;z-=az;
  const s=(x*uz-z*ux)/den;
  if(s<-.00001||s>1.00001)return;
  const t=(z*vx-x*vz)/den;
  if(t<-.00001||s+t>1.00001)return;
  const h=sheet[k+1];
  if(out){out.mix=s;out.t=t;}
  return 16+(h+s*(sheet[b+1]-h)+t*(sheet[c+1]-h))/1024;
}
function face(x,z,k,b,c,out){
 const f=fans.get(k);
 if(!f)return tri(x,z,k,b,c,out);
 for(let j=0;j<f.length-2;j+=2){
   const y=tri(x,z,f[j],b,f[j+2],out);
   if(y==null)continue;
   if(out)out.t=f[j+1]*(1-out.mix-out.t)+f[j+3]*out.t;
   return y;
 }
}
export function insideRing(x,z,y,delta=.44,out){
 if(!possible(x,z,y))return;
 const idx=grid.bin(x,z),X=(x+104)*128,Z=(z+242)*128;
 for(let n=grid.offsets[idx];n<grid.offsets[idx+1];n++){
    const i=grid.ids[n],k=i*6;
    if(Math.abs(16+sheet[k+1]/1024-y)>delta+.97)continue;
    const first=face(X,Z,k,k+6,k+3,out);
    const h=first??face(X,Z,k+9,k+3,k+6,out);
    if(h==null||Math.abs(h-y)>delta)continue;
    if(out){
       const [key,name,width,length]=labels[flags[i]>>2];
       const t=first==null?1-out.mix:out.mix,v=first==null?1-out.t:out.t;
       const dx=sheet[k+6]+sheet[k+9]-sheet[k]-sheet[k+3];
       const dz=sheet[k+8]+sheet[k+11]-sheet[k+2]-sheet[k+5];
       const at=(stations[i]+t*(stations[i+1]-stations[i]))/48;
       out.ring=key;out.name=name;out.radius=width;out.station=at;
       out.size=length;out.h=h;out.heading=Math.atan2(dx,dz);
       out.distance=Math.abs(v*2-1)*width;
    }
    return h;
 }
}
// The two sidewalls at a merge have separate ends. The empty span
// between them remains open to vehicles and pedestrians on that level.
export function ringWall(x,z,y,r){
 if(!possible(x,z,y))return false;
 const idx=grid.bin(x,z),X=(x+104)*128,Z=(z+242)*128,limit=(128*r)**2;
 for(let n=grid.offsets[idx];n<grid.offsets[idx+1];n++){
   const i=grid.ids[n];
   for(let side=0;side<2;side++){
     if(!(flags[i]&(1<<side)))continue;
     const a=i*6+side*3,dx=sheet[a+6]-sheet[a],dz=sheet[a+8]-sheet[a+2];
     const u=X-sheet[a],v=Z-sheet[a+2],t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
     if((u-t*dx)**2+(v-t*dz)**2>limit)continue;
     const h=16+(sheet[a+1]+t*(sheet[a+7]-sheet[a+1]))/1024;
     if(y>=h-.038&&y<h+1.625)return true;
   }
 }
 return false;
}

// Centreline for the inset and navigation. Reuse floor coordinates,
// including the pair of asymmetric cheeks at every fork.
export function onRing(key,s,out={},bias=0){
 const {first,last,length}=network[key];
 s=Math.max(0,Math.min(length,s));
 let a=first,b=last;
 while(b-a>1){
   const m=(a+b)>>1;
   if(stations[m]<=s*48)a=m;else b=m;
 }
 const t=Math.max(0,Math.min(1,(s*48-stations[a])/(stations[b]-stations[a])));
 const k=6*a;
 const left=1-bias,right=1+bias;
 const x=left*sheet[k]+right*sheet[k+3],y=left*sheet[k+1]+right*sheet[k+4],z=left*sheet[k+2]+right*sheet[k+5];
 const u=left*sheet[k+6]+right*sheet[k+9]-x,h=left*sheet[k+7]+right*sheet[k+10]-y,v=left*sheet[k+8]+right*sheet[k+11]-z;
 const d=Math.hypot(u,v);
 out.x=(x+t*u)/256-104;out.y=(y+t*h)/2048+16.006;out.z=(z+t*v)/256-242;
 out.pitch=Math.atan2(h/8,d);out.heading=Math.atan2(u,v);out.fx=u/d;out.fz=v/d;
 out.ring=key;out.station=s;
 return out;
}
export function traceRing(c,x,z,span){
 const q={};
 for(const key in network){
   const {first,last,enter,leave}=network[key];
   let started=false;
   const point=(u,v)=>{
     if(!started)c.moveTo(u,v);else c.lineTo(u,v);
     started=Math.abs(u-x)<span+14&&Math.abs(v-z)<span+14;
   };
   if(enter!=null){onRing('ring',enter,q);point(q.x,q.z);}
   for(let i=first*6;i<=last*6;i+=6)
     point((sheet[i]+sheet[i+3])/256-104,(sheet[i+2]+sheet[i+5])/256-242);
   if(leave!=null){onRing('ring',leave,q);point(q.x,q.z);}
 }
}
