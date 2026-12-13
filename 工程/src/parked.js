// Footprint also used by the pedestrian collision test. fx,fz point
// along the road, so this is valid for parking on either carriageway.
export const halfLength=bike=>bike?.483:.948;
export const halfWidth=bike=>bike?.243:.463;
export function inVehicle(x,z,m){
 const dx=x-m.x,dz=z-m.z;
 return Math.abs(dx*m.fx+dz*m.fz)<halfLength(m.bike)&&Math.abs(dx*m.fz-dz*m.fx)<halfWidth(m.bike);
}

// Two points outside a rectangle need at most two corners for the
// shortest detour. Use a little extra clearance as the walker turns.
export function skirt(from,to,car,add){
 if(!car||Math.abs(from.y-car.y)>.58||Math.abs(from.x-car.x)>3||Math.abs(from.z-car.z)>3)return;
 const {x,z,fx,fz,bike}=car;
 const L=halfLength(bike),W=halfWidth(bike);
 const a=(from.x-x)*fx+(from.z-z)*fz,b=(from.x-x)*fz-(from.z-z)*fx;
 const c=(to.x-x)*fx+(to.z-z)*fz,d=(to.x-x)*fz-(to.z-z)*fx;
 function clear(u,v,r,s){
    // Slab test, treating contact at a single point as clear.
    const i=(r-u)||1e-9,j=(s-v)||1e-9;
    const l=(-L-u)/i,h=(L-u)/i,w=(-W-v)/j,q=(W-v)/j;
    return Math.max(0,Math.min(l,h),Math.min(w,q))>=Math.min(1,Math.max(l,h),Math.max(w,q));
 }
 if(clear(a,b,c,d))return;
 let best=Infinity,start,end;
 const f=L+.184,g=W+.167;
 const corners=[[f,g],[f,-g],[-f,-g],[-f,g]];
 for(let i=0;i<4;i++){
   const [u,v]=corners[i];
   if(!clear(a,b,u,v))continue;
   for(let j=-1;j<=1;j++){
     const k=(i+j+4)%4;
     const [r,s]=corners[k];
     if(!clear(r,s,c,d))continue;
     const cost=Math.hypot(u-a,v-b)+Math.abs(u-r)+Math.abs(v-s)+Math.hypot(c-r,d-s);
     if(cost<best){
        best=cost;start=i;end=k;
     }
   }
 }
 if(start==null)return;
 function corner(k){
    const [u,v]=corners[k];
    add({x:x+u*fx+v*fz,y:from.y,z:z+u*fz-v*fx});
 }
 corner(start);
 if(end!==start)corner(end);
}
