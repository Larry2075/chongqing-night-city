// Terminal controls © OpenStreetMap contributors, ODbL. In the model's
// WGS84 projection. The surface sections are ways 1026750588/589.
// Continue inside the four adjoining tunnels so the ends of the train
// enter the hillside before they can be removed from the draw list.
import {rise} from './bank.js';

const joins=[
 [[-203.387,1401.49],[-205.378,1415.049]],
 [[-201.563,1402.12],[-203.655,1418.402]],
 [[-338.84,1112.084],[-350.694,1092.084]],
 [[-337.215,1111.49],[-343.495,1100.429]]
];
function tunnel([[x,z],[a,b]]){
 const k=8.35/Math.hypot(a-x,b-z);
 return [x+(a-x)*k,z+(b-z)*k];
}
export function railAxis(line,index){
 if(index)return [tunnel(joins[3]),joins[3][0],...line,tunnel(joins[1])];
 return [tunnel(joins[0]),...line,joins[2][0],tunnel(joins[2])];
}
// Station level is unchanged. Model a smooth grade along the eastern
// half of the valley. The recorded tunnel mouths constrain both ends.
export const railGrade=z=>14.02+2.907*rise(1100,1226,z)+.94*rise(1295,1370,z);
function entrance(a,b,north){
 const x=(a[0][0]+b[0][0])*.5,z=(a[0][1]+b[0][1])*.5;
 const ax=tunnel(a),bx=tunnel(b);
 const turn=Math.atan2(x-(ax[0]+bx[0])*.5,z-(ax[1]+bx[1])*.5);
 const fx=Math.sin(turn),fz=Math.cos(turn),y=railGrade(z);
 function at(u,t){return [x+u*fz+t*fx,z-u*fx+t*fz];}
 return {x,z,fx,fz,turn,north,y,at};
}
export const railwayGates=[entrance(joins[2],joins[3],false),entrance(joins[0],joins[1],true)];
// The rail reserve runs down the former simplified centre of JiangGai
// Avenue. Take both drivable lanes along the eastern carriageway until
// the line is high enough to run overhead.
export function stationStreet(points){
 for(const q of points){
   const t=5.956*rise(1079.4,1105.7,q[1])*rise(1184.5,1140.9,q[1]);
   q[0]+=.864*t;q[1]-=.504*t;
 }
}

// d follows the track toward Toutang. The two OSM paths have slightly
// different lengths. Their mean locates the girders and sound enclosure.
export function railFrame(line,d){
 const [west,east]=line,L=east.path.length;
 const a=east.path.sample(d),b=west.path.sample((1-d/L)*west.path.length);
 const x=(a.p[0]+b.p[0])*.5,z=(a.p[2]+b.p[2])*.5;
 const fx=Math.cos(a.yaw)-Math.cos(b.yaw),fz=Math.sin(b.yaw)-Math.sin(a.yaw);
 const turn=Math.atan2(fx,fz),nx=Math.cos(turn),nz=-Math.sin(turn),y=railGrade(z);
 const at=(u=0,v=0,t=0)=>[x+nx*u-nz*t,y+v,z+nz*u+nx*t];
 const spacing=Math.abs((a.p[0]-b.p[0])*nx+(a.p[2]-b.p[2])*nz);
 return {d,x,y,z,nx,nz,turn,at,spacing};
}

// Station limits, outside offset and coping over the south tunnel.
export const portalWing=[
  [-12.18,-11.37,2.523,1.587],[-11.37,-10.37,2.667,2.087],
  [-10.37,-9.34,2.758,2.723],[-9.34,-8.07,2.857,3.117],
  [-8.07,-6.646,2.947,3.262],[-6.646,-5.22,2.947,3.177],
  [-5.22,-4.124,2.932,3.111],[-4.124,-2.56,2.764,2.816]
];
