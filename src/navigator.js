import {geography} from '../data/geography.js';
import {routes,squareStation,westJunction} from './scenic-roads.js';
import {square} from './central-grade.js';
import {streetLines} from './vehicle-state.js';

// Vector navigation drawn directly from the scene's own OSM geometry.
// Heading is up, north follows the compass, the two banks stay registered.
export function navigator(canvas){
 const c=canvas.getContext('2d',{alpha:false});
 const land=new Path2D(),streets=new Path2D(),main=new Map();
 for(const ring of Object.values(geography.lands)){
   for(const [i,[x,z]] of ring.entries())i?land.lineTo(x,z):land.moveTo(x,z);
   land.closePath();
 }
 for(let i=0;i<streetLines.length;){
   const n=streetLines[i++];
   for(let j=0;j<n;j++){
     const x=streetLines[i++]/8,z=streetLines[i++]/8;
     if(j)streets.lineTo(x,z);else streets.moveTo(x,z);
   }
 }
 for(const r of Object.values(routes)){
   const path=new Path2D();
   for(const [i,[x,,z]] of r.xyz.entries())i?path.lineTo(x,z):path.moveTo(x,z);
   main.set(r,path);
 }
 const gate=routes.central.sample(squareStation);
 const plaza=new Path2D();
 plaza.moveTo(gate.x,gate.z);plaza.lineTo(square.x,square.z);
 // Only the three possible outgoing directions are needed at this junction.
 function outgoing(road,start,dir){
   const branch=new Path2D();
   for(let i=0;i<=180;i+=2){
     const {x,z}=road.sample(start+i*dir);
     if(i)branch.lineTo(x,z);else branch.moveTo(x,z);
   }
   return branch;
 }
 const toNorth=outgoing(routes.north,0,1);
 const toHuang=outgoing(routes.crossing,westJunction,-1);
 const toQian=outgoing(routes.crossing,westJunction,1);
 const arrow=new Path2D('M0 -12 L8 9 L0 5 L-8 9Z');
 let last=-1,frame='';
 function stroke(path,color,width){
   c.strokeStyle=color;c.lineWidth=width;c.stroke(path);
 }
 function dot(x,y,r,color){
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
 }
 function draw(m,now,force){
   if(!force&&now-last<86)return;
   const yaw=m.heading-m.slip*.75;
   const key=Math.round(m.x*3)+','+Math.round(m.z*3)+','+Math.round(yaw*210)+m.choice;
   if(!force&&key===frame)return;
   frame=key;last=now;
   const d=canvas.width,r=d*.5,f=d/160,zoom=.657-Math.min(.243,Math.abs(m.speed)*.011);
   c.fillStyle='#21505b';c.fillRect(0,0,d,d);
   const sx=Math.sin(yaw),sz=Math.cos(yaw);
   c.save();c.translate(r,r);c.scale(f,f);
   c.save();
   c.transform(sz,-sx,-sx,-sz,0,0);c.scale(zoom,zoom);c.translate(-m.x,-m.z);
   c.lineJoin='round';c.lineCap='round';
   c.fillStyle='#162435';c.fill(land);
   stroke(land,'#658281',1.45/zoom);
   stroke(streets,'#435061',1.13/zoom);
   for(const path of main.values())stroke(path,'#90a6ab',2.44/zoom);
   const active=main.get(m.road);
   stroke(active,'#0b1925',6.4/zoom);
   stroke(active,'#f6bc6f',3.16/zoom);
   if(m.choice){
     const north=m.road===routes.north;
     const route=!north&&m.alternate?toNorth:(north?m.alternate:m.dir<0)?toHuang:toQian;
     stroke(route,'#0b1925',6.4/zoom);
     stroke(route,'#93fadd',3.65/zoom);
   }
   if(m.road.loop){
     c.setLineDash([2/zoom,4/zoom]);
     stroke(plaza,'#93fadd',1.9/zoom);
     c.setLineDash([]);
     dot(gate.x,gate.z,3.2/zoom,'#93fadd');
   }
   const end=m.road.loop?square:m.road.sample(m.dir>0?m.road.length:0);
   dot(end.x,end.z,4.3/zoom,'#ffe4bb');
   dot(end.x,end.z,2.1/zoom,'#162435');
   c.restore();
   const nx=-sx*66,ny=-sz*66;
   dot(nx,ny,9,'#09151e');c.fillStyle='#e6f4ed';c.textAlign='center';c.font='bold 10px system-ui';c.fillText('N',nx,ny+3.6);
   c.rotate(m.heading-yaw);
   c.lineJoin='round';stroke(arrow,'#081016',4);c.fillStyle='#9ff9e0';c.fill(arrow);
   c.restore();
 }
 return draw;
}
