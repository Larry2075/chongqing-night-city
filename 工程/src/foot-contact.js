// A smooth walking route keeps the camera steady on steep flights. The
// shoes, however, should plant on the stones. The builders emit the upper
// faces here in world coordinates. No meshes or scene objects survive.
export function treadSurfaces(){
 const stride=13,nearby=[];
 let faces=[],origin=0,bounds;
 const block=24*stride;
 // A few wide flights have a crossfall. Keep one sparse run of grades
 // instead of an extra normal on every tread in the city.
 let first=Infinity,last=-1,grades=[];
 function banked(x,y,z,width,depth,slope){
   const id=faces.length;
   if(id<first)first=id;
   grades[(id-first)/stride]=slope;last=id;
   box(x,y,z,width,depth,0);
 }
 function face(a,b,c,d,y){
   const x0=Math.min(a[0],b[0],c[0],d[0]),x1=Math.max(a[0],b[0],c[0],d[0]);
   const z0=Math.min(a[2],b[2],c[2],d[2]),z1=Math.max(a[2],b[2],c[2],d[2]);
   if((b[0]-a[0])*(d[2]-a[2])<(d[0]-a[0])*(b[2]-a[2]))[b,d]=[d,b];
   faces.push(x0,z0,x1,z1,y,a[0],a[2],b[0],b[2],c[0],c[2],d[0],d[2]);
 }
 function box(x,y,z,width,depth,yaw){
   const a=Math.sin(yaw),b=Math.cos(yaw);
   const pt=(u,v)=>[x+u*width*.5*b+v*depth*.5*a,y,z-u*width*.5*a+v*depth*.5*b];
   face(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),y);
 }
 function compact(){
   if(bounds)return;
   faces=Float32Array.from(faces);
   grades=Float32Array.from(grades,s=>s||0);
   bounds=new Float32Array(4*Math.ceil(faces.length/block));
   for(let i=0,j=0;i<faces.length;i+=block,j+=4){
     let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
     for(let k=i;k<Math.min(faces.length,i+block);k+=stride){
       a=Math.min(a,faces[k]);b=Math.min(b,faces[k+1]);
       c=Math.max(c,faces[k+2]);d=Math.max(d,faces[k+3]);
     }
     bounds[j]=a;bounds[j+1]=b;bounds[j+2]=c;bounds[j+3]=d;
   }
 }
 // A short list shared by all sole vertices of one actor, for this frame
 // only. Filter the storey as well as the plan to leave underpasses clear.
 function near(x,y,z){
    nearby.length=0;origin=y;
    for(let j=0,k=0;j<bounds.length;j+=4,k+=block){
      if(x<bounds[j]-.55||x>bounds[j+2]+.55||z<bounds[j+1]-.55||z>bounds[j+3]+.55)continue;
      const end=Math.min(faces.length,k+block);
      for(let i=k;i<end;i+=stride){
        if(x<faces[i]-.55||x>faces[i+2]+.55||z<faces[i+1]-.55||z>faces[i+3]+.55)continue;
        if(Math.abs(y-faces[i+4])<=.412)nearby.push(i);
      }
    }
    return nearby.length;
 }
 // If a landing is requested, find the closest point along the tread
 // centre line. Short brass strips support a sole but are not footsteps.
 function at(x,z,landing){
   let h;
   if(landing)landing.x=landing.z=0;
   outer:for(let k=0;k<nearby.length;k++){
     const i=nearby[k];
     if(x<faces[i]||z<faces[i+1]||x>faces[i+2]||z>faces[i+3])continue;
     let y=faces[i+4];
     if(i>=first&&i<=last)y+=grades[(i-first)/stride]*(x-.5*(faces[i]+faces[i+2]));
     if(!landing&&Math.abs(origin-y)>.216)continue;
     for(let j=i+5,p=i+11;j<=i+11;p=j,j+=2){
       if((faces[j]-faces[p])*(z-faces[p+1])<(x-faces[p])*(faces[j+1]-faces[p+1]))continue outer;
     }
     // At a projecting nosing the upper of two surfaces supports the boot.
     if(h!=null&&y<=h)continue;
     if(landing){
       const ax=faces[i+5],az=faces[i+6],bx=faces[i+7],bz=faces[i+8];
       const cx=faces[i+9],cz=faces[i+10],dx=faces[i+11],dz=faces[i+12];
       const u=bx-ax+cx-dx,v=bz-az+cz-dz,r=dx-ax+cx-bx,s=dz-az+cz-bz;
       const first=u*u+v*v>r*r+s*s;
       const nx=first?v:s,nz=first?-u:-r,n=nx*nx+nz*nz;
       const depth=Math.abs(v*r-u*s)*.5/Math.sqrt(n);
       if(depth<.067||depth>.231)continue;
       const off=(((ax+bx+cx+dx)*.25-x)*nx+((az+bz+cz+dz)*.25-z)*nz)/n;
       const rc=1/Math.sqrt(n),side=nx*rc,front=nz*rc;
       const u0=x+off*nx,v0=z+off*nz,look=depth*.736;
       const above=at(u0+side*look,v0+front*look)??y;
       const below=at(u0-side*look,v0-front*look)??y;
       const shift=Math.sign(above-below)*Math.max(.006,.065-depth*.5);
       landing.x=off*nx-side*shift;landing.z=off*nz-front*shift;
     }
     h=y;
   }
   return h;
 }
 return {face,box,banked,near,at,compact,get count(){return faces.length/stride;}};
}
